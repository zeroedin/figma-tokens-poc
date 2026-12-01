/**
 * Installs the icon registry used when `felt-icon` renders on the server.
 *
 * Imported by `felt-icon.ssr.ts` before the element module, so `render()` can
 * resolve icon content synchronously. The files are read from disk rather than
 * bundled, which keeps the browser modules free of the icon sets.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

type IconRegistryEntry = { viewBox: string; content: string };

const root = process.cwd();
const iconsRoot = resolve(root, 'node_modules/@rhds/icons');
const sets = ['ui', 'microns', 'standard', 'social'] as const;
const icons = new Map<string, IconRegistryEntry>();

for (const set of sets) {
  for (const file of readdirSync(join(iconsRoot, set))) {
    if (!file.endsWith('.svg')) continue;
    const name = file.slice(0, -4);
    const source = readFileSync(join(iconsRoot, set, file), 'utf8');
    const match = source.match(/<svg[^>]*\bviewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/);
    if (match) {
      icons.set(`${set}/${name}`, { viewBox: match[1], content: match[2].trim() });
    }
  }
}

globalThis.FELT_ICONS = icons;
