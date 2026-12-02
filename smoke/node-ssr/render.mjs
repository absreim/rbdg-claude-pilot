// Plain Node, no bundler: the strictest test of the package's ESM output.
// Checks that every export resolves, the bundle has no undeclared imports,
// and the grid server-renders.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { DataGrid, DEFAULT_LOCALE_TEXT } from 'react-bootstrap-data-grid';

const pkg = 'react-bootstrap-data-grid';

// Every subpath in "exports" resolves to a file that was actually packed.
for (const sub of ['', '/styles.css', '/scss/data-grid', '/package.json']) {
  const file = fileURLToPath(import.meta.resolve(pkg + sub));
  assert.ok(existsSync(file), `${pkg}${sub} resolves to missing ${file}`);
}

// RSC frameworks need the directive to be the first statement.
const js = readFileSync(fileURLToPath(import.meta.resolve(pkg)), 'utf8');
assert.match(js, /^['"]use client['"];/, 'dist/index.js must start with "use client"');

// The bundle only imports its peer dependencies.
const bareImports = [...js.matchAll(/^import\s.*?from\s+['"]([^'"]+)['"]/gms)].map((m) => m[1]);
for (const spec of bareImports) {
  assert.match(spec, /^(react|react-dom)(\/|$)/, `unexpected import "${spec}" in dist/index.js`);
}

assert.equal(typeof DataGrid, 'function');
assert.equal(typeof DEFAULT_LOCALE_TEXT, 'object');

const rows = [
  { id: 1, name: 'Mercury', moons: 0 },
  { id: 2, name: 'Earth', moons: 1 },
];
const columns = [
  { field: 'name', headerName: 'Planet', flex: 1 },
  { field: 'moons', headerName: 'Moons', type: 'number' },
];
const html = renderToString(h(DataGrid, { 'aria-label': 'Planets', rows, columns, checkboxSelection: true }));

assert.match(html, /role="grid"/);
assert.match(html, /aria-label="Planets"/);
for (const text of ['Planet', 'Moons', 'Mercury', 'Earth']) assert.ok(html.includes(text), `SSR output lacks "${text}"`);
assert.ok(!html.includes('<table'), 'grid must not render a <table>');

console.log('node-ssr: OK');
