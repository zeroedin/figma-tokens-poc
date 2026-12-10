// Verifies every --felt-* custom property referenced by authored CSS or TS
// exists in the generated token files.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const tokens = join(root, 'static/tokens');
const sources = [join(root, 'src')];

const collectFiles = (directory, extensions, files = []) => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) collectFiles(path, extensions, files);
    else if (extensions.some((extension) => entry.name.endsWith(extension))) files.push(path);
  }
  return files;
};

const collectFlat = (directory, extensions, files = []) => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isFile() && extensions.some((extension) => entry.name.endsWith(extension))) {
      files.push(join(directory, entry.name));
    }
  }
  return files;
};

const tokenFiles = collectFiles(tokens, ['.css']);
const defined = new Set();
for (const file of tokenFiles) {
  for (const match of readFileSync(file, 'utf8').matchAll(/--(felt-[a-z0-9-]+)\s*:/g)) {
    defined.add(match[1]);
  }
}

const sourceFiles = [
  ...collectFiles(join(root, 'src'), ['.css', '.ts']),
  ...collectFlat(join(root, 'static/css'), ['.css']),
  ...collectFiles(join(root, 'static/js/site'), ['.ts']),
];

// Component theming entry points: a private alias that reads a public hook as
// its outer fallback (`--_card-padding: var(--felt-card-padding, …)`) declares
// that hook. Those names are the component API, not design tokens, so they are
// not required in static/tokens.
const publicProperties = new Set();
for (const file of sourceFiles) {
  for (const match of readFileSync(file, 'utf8').matchAll(
    /--_[a-z0-9-]+\s*:\s*var\(\s*--(felt-[a-z0-9-]+)/g,
  )) {
    publicProperties.add(match[1]);
  }
}

const missing = [];

for (const file of sourceFiles) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/var\(\s*--(felt-[a-z0-9-]+)/g)) {
    // --felt-density-* is an optional override plane: a component may ask for
    // it and fall back to the base token when the current density does not
    // change that value.
    if (match[1].startsWith('felt-density-')) continue;
    if (publicProperties.has(match[1])) continue;
    if (!defined.has(match[1])) {
      missing.push(`${relative(root, file)}: --${match[1]}`);
    }
  }
}

const duplicates = [...new Set(missing)];

if (duplicates.length) {
  console.error('Unknown token references:\n');
  for (const entry of duplicates) console.error(`  ${entry}`);
  process.exit(1);
}

console.log(`[tokens] ${sourceFiles.length} source files reference ${defined.size} known tokens`);
