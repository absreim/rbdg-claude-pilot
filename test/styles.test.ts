// @vitest-environment node
import { resolve } from 'node:path';
import * as sass from 'sass';

const root = resolve(import.meta.dirname, '..');

function compile(source: string): string {
  return sass.compileString(source, {
    loadPaths: [resolve(root, 'node_modules'), resolve(root, 'src/styles')],
    quietDeps: true,
    silenceDeprecations: ['import'],
  }).css;
}

describe('SCSS partial', () => {
  it('builds the precompiled stylesheet from Bootstrap defaults, without Bootstrap CSS', () => {
    const css = compile('@import "styles";');
    expect(css).toContain('--bsdg-color: var(--bs-emphasis-color);');
    expect(css).toContain('--bsdg-striped-bg: rgba(var(--bs-emphasis-color-rgb), 0.05);');
    expect(css).toContain('--bsdg-hover-bg: rgba(var(--bs-emphasis-color-rgb), 0.075);');
    expect(css).toContain('--bsdg-header-font-weight: 700;');
    expect(css).toMatch(/\.bsdg-density-compact \{\s*--bsdg-cell-padding-y: 0\.25rem;/);
    expect(css).toContain('.bsdg-striped .bsdg-row-odd {');
    expect(css).not.toContain(':root');
    expect(css).not.toContain('.table');
  });

  it("applies the app's Bootstrap Sass overrides", () => {
    const css = compile(`
      @import "bootstrap/scss/functions";
      $prefix: "x-";
      $table-color: #123456;
      $table-striped-bg-factor: .2;
      $table-cell-padding-y: .4rem;
      $table-cell-padding-y-sm: .1rem;
      $table-th-font-weight: 500;
      $table-striped-order: even;
      @import "bootstrap/scss/variables";
      @import "bootstrap/scss/variables-dark";
      @import "bootstrap/scss/maps";
      @import "bootstrap/scss/mixins";
      @import "data-grid";
    `);
    expect(css).toContain('--bsdg-color: #123456;');
    expect(css).toContain('--bsdg-striped-color: #123456;');
    expect(css).toContain('--bsdg-striped-bg: rgba(var(--x-emphasis-color-rgb), 0.2);');
    expect(css).toContain('--bsdg-cell-padding-y: 0.4rem;');
    expect(css).toMatch(/\.bsdg-density-compact \{\s*--bsdg-cell-padding-y: 0\.1rem;/);
    expect(css).toContain('--bsdg-header-font-weight: 500;');
    expect(css).toContain('.bsdg-striped .bsdg-row-even {');
    expect(css).toContain('var(--x-primary-bg-subtle)');
    expect(css).not.toContain('--bs-');
  });

  it('can be imported after the full Bootstrap bundle', () => {
    const css = compile(`$table-hover-bg-factor: .3; @import "bootstrap/scss/bootstrap"; @import "data-grid";`);
    expect(css).toContain('--bsdg-hover-bg: rgba(var(--bs-emphasis-color-rgb), 0.3);');
  });

  it('fails clearly when Bootstrap is not imported first', () => {
    expect(() => compile(`@import "data-grid";`)).toThrow(/Undefined variable/);
  });
});
