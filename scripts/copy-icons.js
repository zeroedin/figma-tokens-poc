// Serves the @rhds/icons modules the browser imports. The page import map
// maps `@rhds/icons/` to `/icons/rhds/`, so felt-icon can load
// `@rhds/icons/<set>/<icon>.js` without a hand-maintained loader map.
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const source = join(root, 'node_modules/@rhds/icons');
const target = join(root, 'static/icons/rhds');
const sets = ['ui', 'microns', 'standard', 'social'];

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

let count = 0;

for (const set of sets) {
  mkdirSync(join(target, set), { recursive: true });
  for (const file of readdirSync(join(source, set))) {
    if (!file.endsWith('.js')) continue;
    cpSync(join(source, set, file), join(target, set, file));
    count += 1;
  }
}

console.log(`[icons] copied ${count} icon modules to static/icons/rhds`);
