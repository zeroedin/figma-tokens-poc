// Builds the felt-design-tokens dependency that is installed from GitHub.
// The package ships source only (dist/ is ignored upstream), so its build runs
// in place under node_modules; the generated CSS is copied to static/ by
// sync-tokens.js.
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const pkg = join(root, 'node_modules/felt-design-tokens');
const requiredNode = '24.9.0';

const log = (message) => console.log(`[tokens] ${message}`);

if (!existsSync(pkg)) {
  console.error('[tokens] felt-design-tokens is not installed. Run `npm install`.');
  process.exit(1);
}

const spec = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  .dependencies['felt-design-tokens'];
const ref = spec?.includes('#') ? spec.split('#').pop() : 'main';

// The token repo pins Node 24 via .nvmrc; prefer that binary when available.
const nvmBin = join(process.env.HOME ?? '', `.nvm/versions/node/v${requiredNode}/bin`);
const env = { ...process.env };
if (existsSync(join(nvmBin, 'npm'))) {
  env.PATH = `${nvmBin}:${env.PATH}`;
} else if (!process.versions.node.startsWith('24.')) {
  log(`warning: Node ${process.versions.node} in use; this repo expects v${requiredNode}`);
}

const run = (args) => {
  const result = spawnSync('npm', args, { cwd: pkg, env, stdio: 'inherit', shell: false });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

// npm does not install a git dependency's devDependencies, and the package has
// no lockfile; install in place so wireit/tsc are available for the build.
if (!existsSync(join(pkg, 'node_modules/.bin/wireit'))) {
  log('installing token dependencies');
  run(['install']);
}

log('building tokens');
run(['run', 'build']);

const expected = [
  'dist/css/global.css',
  'dist/css/modes/glass.css',
  'dist/css/modes/high-contrast.css',
  'dist/css/density/compact.css',
  'dist/css/density/spacious.css',
];

for (const file of expected) {
  if (!existsSync(join(pkg, file))) {
    console.error(`[tokens] missing expected output: ${file}`);
    process.exit(1);
  }
}

log(`ready at ${ref}`);
