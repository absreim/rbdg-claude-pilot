# react-bootstrap-data-grid

A data grid for React that looks and themes like Bootstrap 5.3, because it's built on Bootstrap's own design tokens and components.

- **ESM-only**, ships its own TypeScript types, and marks itself `"use client"`, so it works in Next.js App Router, Vite, and other modern React setups.
- **React 18.3+ / 19**, **Bootstrap ~5.3.9** (peer dependencies).
- **Flexbox layout** built from `div`s with full ARIA `grid` semantics, not `<table>`.

## Install

```bash
npm install react-bootstrap-data-grid bootstrap
```

```tsx
import 'bootstrap/dist/css/bootstrap.min.css';
import 'react-bootstrap-data-grid/styles.css';
import { DataGrid, type GridColDef } from 'react-bootstrap-data-grid';

const columns: GridColDef<User>[] = [
  { field: 'name', headerName: 'Name', flex: 1 },
  { field: 'age', headerName: 'Age', type: 'number' },
  { field: 'active', headerName: 'Active', type: 'boolean' },
];

<DataGrid aria-label="Users" rows={users} columns={columns} checkboxSelection />;
```

## Features (tier 1)

| Area | What's included |
| --- | --- |
| Columns | `width`, `minWidth`, `maxWidth`, `flex`; `type` (`string`, `number`, `date`, `dateTime`, `boolean`) sets the default alignment, formatting and sort comparator; `valueGetter`, `valueFormatter`, `renderCell`, `renderHeader`, `cellClassName`, `headerClassName`, `description` (tooltip) |
| Sorting | Click a header to cycle asc → desc → none; Shift+click to sort by several columns, with priority numbers; natural, locale-aware string order; nulls always sort last; custom `sortComparator`; controlled or uncontrolled; `sortingMode="server"` |
| Pagination | Bootstrap `.pagination` and a page-size `.form-select`; clamps when rows shrink; controlled or uncontrolled; `paginationMode="server"` with `rowCount` |
| Selection | `.form-check-input` checkboxes; select-all with an indeterminate state; Shift ranges; Ctrl/Cmd toggling; selection by row click; `isRowSelectable`; controlled or uncontrolled |
| Look | `density` (`compact` = `.table-sm`), `striped`, `hover`, `bordered`, `variant` (any theme color); light and dark mode via `data-bs-theme` |
| State | `loading` overlay with a `.spinner-border`, no-rows overlay, replaceable through `slots` |
| Accessibility | `role="grid"` with row and column indexes, `aria-sort`, `aria-selected`, `aria-multiselectable`, a single tab stop, and arrow keys / Home / End / Ctrl+Home / Ctrl+End / PageUp / PageDown / Enter / Space; RTL-aware |
| i18n | `localeText` overrides every built-in string |

## Theming

Every value is a `--bsdg-*` custom property. Table-related ones default to Bootstrap's `$table-*` Sass variables, as `.table` does: for example `--bsdg-striped-bg` comes from `$table-striped-bg`, and the cell padding from `$table-cell-padding-y`/`-x` (with the `-sm` values for `density="compact"`). The rest default to Bootstrap tokens, for example `--bsdg-header-bg: var(--bs-tertiary-bg)` or `--bsdg-selected-bg: var(--bs-primary-bg-subtle)`.

There are two stylesheets:

- **`react-bootstrap-data-grid/styles.css`** is precompiled with Bootstrap's default Sass variables. Use it next to Bootstrap's compiled CSS.
- **`react-bootstrap-data-grid/scss/data-grid`** is the SCSS source. If you compile Bootstrap from Sass, import it after Bootstrap so your variable overrides (`$table-*`, `$prefix`, `$font-weight-bold`, …) apply to the grid as well:

  ```scss
  $table-striped-bg-factor: .1;
  @import "bootstrap/scss/bootstrap";
  @import "react-bootstrap-data-grid/scss/data-grid"; // or "pkg:react-bootstrap-data-grid/scss/data-grid"
  ```

  It needs Bootstrap's functions, variables, variables-dark, maps and mixins to be imported first, and like Bootstrap 5.3 it is loaded with `@import`, not `@use`.

With either stylesheet:

- Customizing Bootstrap's CSS variables carries over to the grid.
- `data-bs-theme="dark"` works whether it sits on `<html>`, on a wrapper, or on the grid itself.
- You can override any one grid token: `.my-grid { --bsdg-header-font-weight: 600; }`.

See [`src/styles/_data-grid.scss`](src/styles/_data-grid.scss) for the full list.

## Development

```bash
npm run dev        # playground at http://localhost:5173 (Vite, renders from source)
npm test           # Vitest + Testing Library
npm run typecheck
npm run build      # dist/index.js (ESM), dist/*.d.ts, dist/styles.css, dist/scss/_data-grid.scss
npm run verify:package   # build, pack, and test the tarball in real consumer apps
```

### Verifying the published package

`npm test` exercises the source. `npm run verify:package` ([`scripts/verify-package.mjs`](scripts/verify-package.mjs)) tests what users would actually install: it runs `npm pack`, then checks the tarball from the outside.

| Step | What it catches |
| --- | --- |
| contents | `exports` targets missing from the tarball; stray files packed |
| `publint --strict` | `package.json` mistakes (`exports`, `files`, `type`, …) |
| `attw --profile esm-only` | types that don't resolve under `bundler` or `node16`/`nodenext` |
| consumer: `node-ssr` | plain Node ESM import, every `exports` subpath resolves, the `"use client"` banner, imports of anything but the peer dependencies, `renderToString` |
| consumer: `typescript` | the published `.d.ts` files under `Bundler` and `NodeNext` resolution, with `skipLibCheck` off and `exactOptionalPropertyTypes` on |
| consumer: `vite` | a Vite production build with `styles.css`, plus the SCSS partial imported by bare path and through `pkg:`, with a `$table-*` override that reaches the `--bsdg-*` tokens |
| consumer: `nextjs` | `next build` of [`examples/nextjs`](examples/nextjs), an App Router page that renders the grid from a Server Component |
| browser: `vite`, `nextjs` | each app served and opened in Chromium by Playwright: it renders, both stylesheets apply, sorting and selection work, and no console errors (hydration mismatches included) |

Each consumer (under [`smoke/`](smoke), plus `examples/nextjs`) is copied to a temp directory outside this repo before installing the tarball, so this repo's `node_modules` can't hide a missing dependency. The consumers install and build in parallel; a full run takes about 15 seconds with a warm npm cache.

```bash
npm run verify:package -- --only=vite,nextjs   # some consumers only
npm run verify:package -- --skip-build         # reuse the current dist/
npm run verify:package -- --no-browser         # skip Playwright
npm run verify:package -- --keep               # keep the temp dir (always kept on failure)
```

The browser step needs Chromium once: `npx playwright install chromium`. CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs it on Node 20.19 and 24.

To run the Next.js example by hand, pack into `examples/` (`npm pack --pack-destination examples`), then `npm install` and `npm run dev` in `examples/nextjs`.

## Not yet built

Column resizing and reordering, row virtualization (all rows on a page currently render), filtering and quick search, column visibility menu, cell editing, pinned columns, row grouping, export.
