// Copies shared and host component CSS into static/css/components for Alloy to
// serve verbatim. The Lit elements import the served files as CSS module
// scripts; plain-only files are copied for document pages but never imported
// into a shadow root. Site CSS and scripts live directly under static/.
import { cpSync, mkdirSync, readdirSync, rmSync, watch } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const components = join(root, 'src/components');
const componentCss = join(components, 'css');
const lit = join(components, 'lit');
const target = join(root, 'static/css/components');

const copy = () => {
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });

  for (const entry of readdirSync(componentCss)) {
    if (!entry.endsWith('.css')) continue;
    cpSync(join(componentCss, entry), join(target, entry));
  }

  for (const component of readdirSync(lit, { withFileTypes: true })) {
    if (!component.isDirectory()) continue;
    for (const entry of readdirSync(join(lit, component.name))) {
      if (!entry.endsWith('.host.css')) continue;
      cpSync(join(lit, component.name, entry), join(target, entry));
    }
  }

  console.log(`[css] copied ${readdirSync(target).length} component files`);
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
  console.log('[css] watching src/components');
}
