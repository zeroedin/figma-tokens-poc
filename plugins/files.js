// Node plugin: expose authored files to Liquid without copying their contents
// into generated data files. Values are read at render time, so the page always
// shows the file on disk.
export const runtime = 'node';

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as prettier from 'prettier';

const root = process.cwd();

const read = (path) => {
  const full = resolve(root, path);
  if (!full.startsWith(root)) {
    throw new Error(`[files] refusing to read outside the project: ${path}`);
  }
  return readFileSync(full, 'utf8');
};

export default function filesPlugin(alloy) {
  // {{ "src/components/button/button.css" | fileContents }}
  alloy.filter('fileContents', (path) => {
    if (!path) return '';
    try {
      return read(path);
    } catch (error) {
      console.error(`[files] ${error.message}`);
      return '';
    }
  });

  // {{ html_code | prettyHtml }} -> readable, consistently indented markup
  alloy.filter('prettyHtml', async (html) => {
    if (!html) return '';
    try {
      const formatted = await prettier.format(html, {
        parser: 'html',
        printWidth: 180,
        htmlWhitespaceSensitivity: 'ignore',
      });
      return formatted.trimEnd();
    } catch (error) {
      console.error(`[files] could not format HTML: ${error.message}`);
      return html;
    }
  });

  // {{ jsx_code | prettyJsx }} -> readable JSX without the HTML parser's
  // tag-name lowercasing (`<Button>` and `<MenuItem>` must keep their case).
  alloy.filter('prettyJsx', async (jsx) => {
    if (!jsx) return '';
    try {
      const formatted = await prettier.format(jsx, {
        parser: 'babel',
        printWidth: 80,
        singleQuote: false,
      });
      return formatted.trimEnd().replace(/;$/, '');
    } catch (error) {
      console.error(`[files] could not format JSX: ${error.message}`);
      return jsx;
    }
  });

  // {{ "ui" | iconSvg: "close" }} -> { viewBox, content }
  alloy.filter('iconSvg', (set, name) => {
    if (!set || !name) return { viewBox: '0 0 0 0', content: '' };
    const source = read(`node_modules/@rhds/icons/${set}/${name}.svg`);
    const match = source.match(/<svg[^>]*\bviewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/);
    if (!match) {
      throw new Error(`[files] could not parse icon ${set}/${name}`);
    }
    return { viewBox: match[1], content: match[2].trim() };
  });
}
