// Checks the CSS Vite emitted: both stylesheets made it in, and the app's
// Sass variable override reached the grid's tokens.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('./dist/assets/', import.meta.url);
const css = readdirSync(dir)
  .filter((f) => f.endsWith('.css'))
  .map((f) => readFileSync(new URL(f, dir), 'utf8'))
  .join('\n');

assert.ok(css.includes('.bsdg'), 'no .bsdg rules in the built CSS');
assert.ok(css.includes('--bsdg-striped-bg'), 'no --bsdg-* tokens in the built CSS');
assert.ok(/--bsdg-striped-bg:[^;}]*\.123\)/.test(css), '$table-striped-bg-factor override did not reach --bsdg-striped-bg');
assert.ok(css.includes('.pkg-importer-check .bsdg'), 'pkg: importer did not load the SCSS partial');

console.log('vite css: OK');
