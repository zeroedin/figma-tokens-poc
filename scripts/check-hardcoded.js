// Fails when component or site CSS contains a design value that is not a token.
// Structural values (display, position, flex/grid keywords, 0, 100%, 1fr, …)
// are allowed; colours and raw lengths are not.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import postcss from 'postcss';

const root = resolve(import.meta.dirname, '..');
const sources = [
  { directory: join(root, 'src/components'), recursive: true },
  { directory: join(root, 'static/css'), recursive: false },
];

// Properties whose values must be token-derived.
const designProperties = new RegExp(
  '^(color|background|background-color|background-image|' +
    'border(-(top|right|bottom|left))?(-(color|width|radius|style))?|' +
    'border-radius|' +
    'padding|padding-(block|inline)(-(start|end))?|margin|margin-(block|inline)(-(start|end))?|' +
    'gap|row-gap|column-gap|' +
    'font|font-family|font-size|font-weight|font-style|line-height|letter-spacing|' +
    'box-shadow|text-shadow|outline|outline-(color|width|offset)|' +
    'fill|stroke|stroke-width|' +
    'text-decoration(-color|-thickness)?)$',
);

const allowedValue = /^(0|auto|none|normal|inherit|initial|unset|revert|currentcolor|transparent|'[^']*'|"[^"]*")$/i;
const structuralKeywords = /\b(var\(|calc\(|min\(|max\(|clamp\(|light-dark\(|color-mix\(|cubic-bezier\()/;
const colourLiteral = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\blab\(/i;
const lengthLiteral = /(?<![\w-])-?\d*\.?\d+(px|rem|em|pt|ch|ex|vh|vw|vmin|vmax)\b/i;

const files = [];
const collect = (directory, recursive) => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (recursive) collect(path, true);
    } else if (entry.name.endsWith('.css')) {
      files.push(path);
    }
  }
};
for (const source of sources) collect(source.directory, source.recursive);

const problems = [];

for (const file of files) {
  const css = postcss.parse(readFileSync(file, 'utf8'), { from: file });

  css.walkDecls((declaration) => {
    const property = declaration.prop.toLowerCase();
    const value = declaration.value.trim();

    if (colourLiteral.test(value)) {
      problems.push(`${relative(root, file)}:${declaration.source.start.line} color literal in "${property}: ${value}"`);
      return;
    }

    if (!designProperties.test(property)) return;
    if (allowedValue.test(value) || structuralKeywords.test(value)) return;

    if (lengthLiteral.test(value)) {
      problems.push(`${relative(root, file)}:${declaration.source.start.line} raw length in "${property}: ${value}"`);
      return;
    }

    if (/^-?[0-9.]+$/.test(value)) {
      problems.push(`${relative(root, file)}:${declaration.source.start.line} raw number in "${property}: ${value}"`);
    }
  });
}

if (problems.length) {
  console.error('Non-token design values found:\n');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(`\n${problems.length} problem(s). Use var(--felt-…).`);
  process.exit(1);
}

console.log(`[check] ${files.length} CSS files clean`);
