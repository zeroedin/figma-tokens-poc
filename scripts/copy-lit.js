// Copies the Lit runtime packages into static/vendor so the browser can load
// them through the page import map. Only runtime ESM is copied: development
// builds, type declarations, Node entry points, and source maps are skipped.
import { cpSync, readdirSync, rmSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const packages = ['lit', 'lit-html', 'lit-element', '@lit/reactive-element', '@lit-labs/ssr-dom-shim'];
const source = join(root, 'node_modules');
const target = join(root, 'static/vendor');

rmSync(target, { recursive: true, force: true });

const skip = (path, base) => {
  const rel = relative(base, path);
  if (/(^|\/)(development|node|src|test)(\/|$)/.test(rel)) return true;
  return /\.(map|ts)$/.test(rel) || rel.endsWith('.d.ts');
};

for (const name of packages) {
  const from = join(source, name);
  const to = join(target, name);
  cpSync(from, to, { recursive: true, filter: (path) => !skip(path, from) });
}

console.log(`[vendor] copied ${readdirSync(target).length} Lit packages`);
