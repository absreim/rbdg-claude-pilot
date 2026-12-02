// Compiled, never run: checks the published types from a consumer's side.
import {
  DataGrid,
  DEFAULT_LOCALE_TEXT,
  type DataGridProps,
  type BootstrapThemeColor,
  type GridColDef,
  type GridSlots,
  type GridSortModel,
} from 'react-bootstrap-data-grid';

interface Planet {
  id: number;
  name: string;
  moons: number;
}

const rows: Planet[] = [{ id: 1, name: 'Earth', moons: 1 }];

const columns: GridColDef<Planet>[] = [
  { field: 'name', headerName: 'Planet', flex: 1 },
  {
    field: 'moons',
    type: 'number',
    // The row type flows into callbacks.
    renderCell: (params) => <strong>{params.row.name.toUpperCase()}</strong>,
  },
];

const sortModel: GridSortModel = [{ field: 'moons', sort: 'desc' }];

const props: DataGridProps<Planet> = { rows, columns, sortModel };

export const App = () => (
  <>
    <DataGrid {...props} aria-label="Planets" density="compact" striped />
    {/* @ts-expect-error: density is a closed union */}
    <DataGrid rows={rows} columns={columns} density="huge" />
  </>
);

export const noRows: string = DEFAULT_LOCALE_TEXT.noRows;

// With exactOptionalPropertyTypes on (tsconfig.base.json), an optional prop
// only accepts `undefined` if its type says so. Apps commonly pass values that
// may be undefined, as React's own DOM props allow, so every optional property
// must. RejectsUndefined<T> names any that don't; it must be `never`.
type RejectsUndefined<T> = {
  [K in keyof T]-?: {} extends Pick<T, K> ? ({ [P in K]: undefined } extends Pick<T, K> ? never : K) : never;
}[keyof T];
type AssertNever<T extends never> = T;
export type OptionalPropsAcceptUndefined = [
  AssertNever<RejectsUndefined<DataGridProps<Planet>>>,
  AssertNever<RejectsUndefined<GridColDef<Planet>>>,
  AssertNever<RejectsUndefined<GridSlots>>,
];

// And in JSX, the way an app would write it.
declare const maybeVariant: BootstrapThemeColor | undefined;
declare const maybeClassName: string | undefined;
export const WithMaybeUndefined = () => (
  <DataGrid
    rows={rows}
    columns={[{ field: 'name', headerName: undefined, width: undefined }]}
    variant={maybeVariant}
    className={maybeClassName}
    onRowClick={undefined}
  />
);
