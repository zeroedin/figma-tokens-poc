// Copies authored CSS and site assets into static/ for Alloy to serve verbatim,
// and emits a tiny JS module per shared or host CSS file that exports its text.
// Plain-only files are copied but never exported, so they cannot be inlined
// into a shadow root. The Lit elements import the bare
// `@felt/styles/<name>.css` specifier and the page import map rewrites it to
// the generated module.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, watch } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const components = join(root, 'src/components');
const componentCss = join(components, 'css');
const lit = join(components, 'lit');
const site = join(root, 'src/site');
const target = join(root, 'static/css');
const modules = join(target, 'modules');

const writeModule = (css, file) => {
  const name = file.replace(/\.css$/, '');
  writeFileSync(join(modules, `${name}.js`), `export default ${JSON.stringify(css)};\n`);
};

const copy = () => {
  rmSync(join(target, 'components'), { recursive: true, force: true });
  rmSync(modules, { recursive: true, force: true });
  mkdirSync(join(target, 'components'), { recursive: true });
  mkdirSync(modules, { recursive: true });

  for (const entry of readdirSync(componentCss)) {
    if (!entry.endsWith('.css')) continue;
    const source = join(componentCss, entry);
    cpSync(source, join(target, 'components', entry));
    if (entry.endsWith('.plain.css')) continue;
    writeModule(readFileSync(source, 'utf8'), entry);
  }

  for (const component of readdirSync(lit, { withFileTypes: true })) {
    if (!component.isDirectory()) continue;
    for (const entry of readdirSync(join(lit, component.name))) {
      if (!entry.endsWith('.host.css')) continue;
      const source = join(lit, component.name, entry);
      writeModule(readFileSync(source, 'utf8'), entry);
    }
  }

  for (const entry of readdirSync(site)) {
    if (entry.endsWith('.css') || entry.endsWith('.svg')) {
      cpSync(join(site, entry), join(target, entry));
    }
  }

  console.log(`[css] copied ${readdirSync(join(target, 'components')).length} component files and ${readdirSync(modules).length} modules`);
};

copy();

if (process.argv.includes('--watch')) {
  let timer;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        copy();
      } catch (error) {
        console.error(`[css] ${error.message}`);
      }
    }, 120);
  };

  watch(components, { recursive: true }, schedule);
  watch(site, { recursive: true }, schedule);
  console.log('[css] watching src/components and src/site');
}
