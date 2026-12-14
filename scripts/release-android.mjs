#!/usr/bin/env node
/**
 * Cut an Android release: bump the version, build the APK with EAS, publish it on GitHub Releases.
 *
 *   pnpm release:android           # patch: 1.0.0 → 1.0.1
 *   pnpm release:android minor     # 1.0.1 → 1.1.0
 *   pnpm release:android major     # 1.1.0 → 2.0.0
 *
 * The order is deliberate: the version is bumped *before* the build, and the build has to report
 * that same version before anything is published. The APK lands under the stable asset name the
 * website downloads — `sober-spend-android.apk` — so
 * https://github.com/<repo>/releases/latest/download/sober-spend-android.apk
 * always serves the newest one, without a redeploy.
 */
import { execFileSync } from 'node:child_process';
import { createWriteStream, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const APP_JSON = join(ROOT, 'app.json');
const PROFILE = 'preview';
const ASSET = 'sober-spend-android.apk';
const BUMPS = ['patch', 'minor', 'major'];

function fail(message) {
  throw new Error(message);
}

function run(command, args) {
  execFileSync(command, args, { cwd: ROOT, stdio: 'inherit' });
}

function capture(command, args) {
  return execFileSync(command, args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function repoSlug() {
  try {
    const url = capture('git', ['remote', 'get-url', 'origin']);
    const match = url.match(/github\.com[:/]([^/]+\/[^/.]+)/);
    if (match) return match[1];
  } catch {
    // No origin: fall through to the known repository.
  }
  return 'NormVg/sober-spend';
}

function bumpVersion(version, bump) {
  const parts = version.split('.').map(Number);
  if (parts.length !== 3 || !parts.every(Number.isInteger)) {
    fail(`app.json's expo.version is not x.y.z (it is "${version}"). Fix it, then run again.`);
  }
  const [major, minor, patch] = parts;
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

function humanSize(bytes) {
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

/** EAS prints the finished build as JSON on stdout when `--json` is passed; logs go to stderr. */
function buildApk() {
  const raw = execFileSync(
    'npx',
    [
      'eas-cli@latest',
      'build',
      '--platform',
      'android',
      '--profile',
      PROFILE,
      '--non-interactive',
      '--json',
    ],
    {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  );
  const start = raw.search(/[[{]/);
  if (start === -1) fail('EAS did not return JSON. See the build output above.');
  const body = JSON.parse(raw.slice(start));
  return Array.isArray(body) ? body[body.length - 1] : body;
}

async function download(url, destination) {
  const response = await fetch(url);
  if (!response.ok || !response.body) {
    fail(`Could not download the APK (${response.status} ${response.statusText}).`);
  }
  await pipeline(Readable.fromWeb(response.body), createWriteStream(destination));
}

function releaseNotes({ next, previous, size }) {
  const range = previous ? [`${previous}..v${next}`] : [];
  let log = '';
  try {
    log = capture('git', ['log', '--oneline', '--no-merges', ...range, '-n', '20']);
  } catch {
    // A shallow clone, or no commits yet: the install line is still worth publishing.
  }
  const changes = log
    .split('\n')
    .filter(Boolean)
    .map((line) => `- ${line.replace(/^[0-9a-f]{7,} /, '')}`);

  return [
    `**Android ${next}** · ${ASSET} · ${size}`,
    '',
    'Download the APK below and open it on your phone. Android asks once to allow installing from ' +
      'this source; after that, updates install over the app and your ledger stays as it is.',
    '',
    '### What changed',
    ...(changes.length ? changes : ['- First release.']),
  ].join('\n');
}

async function main() {
  const bump = (process.argv[2] ?? 'patch').toLowerCase();
  if (!BUMPS.includes(bump)) {
    fail(`Expected one of ${BUMPS.join(', ')} — got "${bump}".`);
  }

  const repo = repoSlug();
  const app = JSON.parse(readFileSync(APP_JSON, 'utf8'));
  const current = app.expo?.version;
  const next = bumpVersion(current, bump);

  console.log(`\n▸ Android ${current} → ${next} (${repo}, ${PROFILE})\n`);

  // A release commit must contain the bump and nothing else, so the tree has to be clean first.
  const dirty = capture('git', ['status', '--porcelain']);
  if (dirty) {
    fail(`Commit or stash your changes first:\n\n${dirty}\n`);
  }
  if (capture('git', ['tag', '-l', `v${next}`])) {
    fail(`Tag v${next} already exists. Nothing was changed.`);
  }
  try {
    capture('gh', ['auth', 'status']);
  } catch {
    fail('GitHub CLI is not signed in. Run `gh auth login`, then try again.');
  }
  if (capture('gh', ['release', 'list', '--repo', repo, '--limit', '1']).includes(`v${next}`)) {
    fail(`A release for v${next} already exists on ${repo}.`);
  }

  let committed = false;
  try {
    // 1. Bump before the build: the APK's versionName comes from here.
    app.expo.version = next;
    writeFileSync(APP_JSON, `${JSON.stringify(app, null, 2)}\n`);
    console.log(`▸ app.json → ${next}\n`);

    // 2. Build.
    console.log('▸ Building the APK with EAS — this takes a while…\n');
    const build = buildApk();
    if (!build || build.status !== 'FINISHED') {
      fail(`The build ended as ${build?.status ?? 'unknown'}; nothing was published.`);
    }
    if (build.appVersion !== next) {
      fail(
        `The build reports version ${build.appVersion}, but app.json says ${next}. ` +
          'Nothing was published — check that EAS used the bumped app.json.',
      );
    }
    const apkUrl = build.artifacts?.buildUrl;
    if (!apkUrl) fail('The build finished without an APK to download; nothing was published.');
    if (build.appBuildVersion) console.log(`▸ Build ${build.appBuildVersion} finished`);

    // 3. Download the artifact and attach it under the stable name.
    const distDir = join(ROOT, 'dist');
    mkdirSync(distDir, { recursive: true });
    const apkPath = join(distDir, ASSET);
    console.log(`▸ Downloading ${ASSET}\n`);
    await download(apkUrl, apkPath);
    const size = humanSize(statSync(apkPath).size);

    // 4. Commit, tag, push — so the tag points at the version that was built.
    const previous = (() => {
      try {
        return capture('git', ['describe', '--tags', '--abbrev=0']);
      } catch {
        return '';
      }
    })();
    run('git', ['add', 'app.json']);
    run('git', ['commit', '-m', `release: Android ${next}`]);
    committed = true;
    run('git', ['tag', `v${next}`]);
    const branch = capture('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
    run('git', ['push', 'origin', branch]);
    run('git', ['push', 'origin', `v${next}`]);

    // 5. Publish. `--latest` is what makes /releases/latest/download/… serve this APK.
    console.log('\n▸ Publishing on GitHub Releases\n');
    run('gh', [
      'release',
      'create',
      `v${next}`,
      apkPath,
      '--repo',
      repo,
      '--title',
      `Sober Spend ${next}`,
      '--notes',
      releaseNotes({ next, previous, size }),
      '--latest',
      '--verify-tag',
    ]);

    console.log(`\n✔ v${next} is live (${size}).`);
    console.log(`  https://github.com/${repo}/releases/latest/download/${ASSET}\n`);
  } catch (error) {
    if (!committed) {
      try {
        capture('git', ['checkout', '--', 'app.json']);
        console.error('\nRestored app.json — no version bump was left behind.');
      } catch {
        // Nothing was written; nothing to restore.
      }
    }
    throw error;
  }
}

await main().catch((error) => {
  console.error(`\n✖ ${error instanceof Error ? error.message : error}\n`);
  process.exitCode = 1;
});
