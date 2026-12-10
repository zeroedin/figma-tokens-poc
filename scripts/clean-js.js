// Removes generated JavaScript. Authored site scripts live in static/js/site
// beside their emitted .js files, so only generated files are deleted.
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

rmSync(join(root, 'static/js/components'), { recursive: true, force: true });

const site = join(root, 'static/js/site');
if (existsSync(site)) {
  for (const entry of readdirSync(site)) {
    if (entry.endsWith('.js')) rmSync(join(site, entry), { force: true });
  }
}
