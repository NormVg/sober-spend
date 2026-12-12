#!/usr/bin/env node
/**
 * Exports the app for the web into server/public/app, where the server serves it at /app.
 *
 * Expo puts package assets (the Bricolage fonts) under assets/node_modules/…, and the Vercel
 * CLI never uploads a folder named node_modules. So they move to assets/vendor/<file>, and
 * every reference in the exported files is rewritten to match.
 */
import { execSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

const out = 'server/public/app';
rmSync(out, { recursive: true, force: true });
execSync(`npx expo export -p web --output-dir ${out}`, { stdio: 'inherit' });

const from = join(out, 'assets', 'node_modules');
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

if (existsSync(from)) {
  // pnpm nests node_modules again inside .pnpm, so flatten: file names already carry a hash.
  const vendor = join(out, 'assets', 'vendor');
  mkdirSync(vendor, { recursive: true });
  const moves = walk(from).map((file) => {
    const url = '/' + relative(join(out, '..'), file).split(sep).join('/');
    const name = basename(file);
    renameSync(file, join(vendor, name));
    return [url.replace(/^\/[^/]+/, ''), `/assets/vendor/${name}`];
  });
  rmSync(from, { recursive: true, force: true });
  let rewritten = 0;
  for (const file of walk(out).filter((f) => /\.(js|html|json|css)$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    let next = text;
    for (const [oldUrl, newUrl] of moves) next = next.replaceAll(oldUrl, newUrl);
    if (next !== text) {
      writeFileSync(file, next);
      rewritten++;
    }
  }
  process.stdout.write(
    `web-build: ${moves.length} package assets moved to assets/vendor, ${rewritten} file(s) rewritten\n`,
  );
}
