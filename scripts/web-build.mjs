#!/usr/bin/env node
/**
 * Exports the app for the web into server/public/app, where the server serves it at /app.
 *
 * Expo puts package assets (the Bricolage fonts) under assets/node_modules/…, and the Vercel
 * CLI never uploads a folder named node_modules. So they move to assets/vendor/…, and every
 * reference in the exported files is rewritten to match.
 */
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = 'server/public/app';
rmSync(out, { recursive: true, force: true });
execSync(`npx expo export -p web --output-dir ${out}`, { stdio: 'inherit' });

const from = join(out, 'assets', 'node_modules');
if (existsSync(from)) {
  renameSync(from, join(out, 'assets', 'vendor'));
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
  let rewritten = 0;
  for (const file of walk(out).filter((f) => /\.(js|html|json|css)$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    const next = text.replaceAll('/assets/node_modules/', '/assets/vendor/');
    if (next !== text) {
      writeFileSync(file, next);
      rewritten++;
    }
  }
  console.log(`web-build: moved package assets to assets/vendor, rewrote ${rewritten} file(s)`);
}
