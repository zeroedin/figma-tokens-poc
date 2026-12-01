// Copies the built felt-design-tokens CSS into the site's static assets and
// records provenance. Generated CSS is never edited here.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const source = join(root, 'node_modules/felt-design-tokens/dist/css');
const target = join(root, 'static/tokens');

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(source, target, { recursive: true });

// The package spec tracks a branch, so record the commit npm resolved it to.
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const resolved = lock?.packages?.['node_modules/felt-design-tokens']?.resolved ?? '';
const ref = resolved.includes('#') ? resolved.split('#').pop() : 'main';

const globalCss = readFileSync(join(target, 'global.css'));
const hash = createHash('sha256').update(globalCss).digest('hex');

writeFileSync(
  join(target, 'manifest.json'),
  `${JSON.stringify(
    {
      source: 'https://github.com/project-felt/design-tokens',
      ref,
      globalCssSha256: hash,
      syncedAt: new Date().toISOString(),
    },
    null,
    2,
  )}\n`,
);

console.log(`[tokens] synced ${ref.slice(0, 7)} -> static/tokens`);
