import type { ComponentType, CSSProperties, MouseEvent, ReactNode } from 'react';

/** Any plain object can be a row. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type GridValidRowModel = { [key: string]: any };

export type GridRowId = string | number;

/** The eight theme colors Bootstrap 5.3 generates `-bg-subtle` / `-text-emphasis` tokens for. */
export type BootstrapThemeColor =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'light'
  | 'dark';

export type GridColumnType = 'string' | 'number' | 'date' | 'dateTime' | 'boolean';

/** Logical alignment, matching Bootstrap's `text-start` / `text-center` / `text-end`, so it flips in RTL. */
export type GridAlignment = 'start' | 'center' | 'end';

export type GridDensity = 'compact' | 'standard' | 'comfortable';

export type GridSortDirection = 'asc' | 'desc';

export interface GridSortItem {
  field: string;
  sort: GridSortDirection;
}

export type GridSortModel = readonly GridSortItem[];

export interface GridPaginationModel {
  /** Zero-based page index. */
  page: number;
  pageSize: number;
}

export type GridRowSelectionModel = readonly GridRowId[];

export type GridFeatureMode = 'client' | 'server';

export interface GridCellParams<R extends GridValidRowModel = GridValidRowModel, V = unknown> {
  id: GridRowId;
  row: R;
  field: string;
  colDef: GridColDef<R, V>;
  /** Raw value, from `valueGetter` or `row[field]`. */
  value: V;
  /** Display string, from `valueFormatter` or the column type's default formatter. */
  formattedValue: string;
  /** Index of the row within the sorted, unpaginated row list. */
  rowIndex: number;
  isSelected: boolean;
}

export interface GridColumnHeaderParams<R extends GridValidRowModel = GridValidRowModel, V = unknown> {
  field: string;
  colDef: GridColDef<R, V>;
  sortDirection: GridSortDirection | null;
}

export interface GridColDef<R extends GridValidRowModel = GridValidRowModel, V = unknown> {
  /** Property of the row this column reads, and the column's unique key. */
  field: string;
  /** Header label. Defaults to `field`. */
  headerName?: string;
  /** Shown as the header's tooltip (`title`). */
  description?: string;
  /** Drives default alignment, formatting and sort comparison. Defaults to `'string'`. */
  type?: GridColumnType;
  /** Base width in px. Defaults to 150. With `flex`, this is the flex-basis. */
  width?: number;
  /** Defaults to 50. */
  minWidth?: number;
  maxWidth?: number;
  /** Flex-grow factor: share of the remaining horizontal space this column takes. */
  flex?: number;
  /** Cell alignment. Numbers default to `'end'`, everything else to `'start'`. */
  align?: GridAlignment;
  /** Header alignment. Defaults to `align`. */
  headerAlign?: GridAlignment;
  /** Defaults to `true`. */
  sortable?: boolean;
  valueGetter?: (row: R) => V;
  valueFormatter?: (value: V, row: R) => string;
  renderCell?: (params: GridCellParams<R, V>) => ReactNode;
  renderHeader?: (params: GridColumnHeaderParams<R, V>) => ReactNode;
  /** Compare two non-null values. `null`/`undefined` are always ordered last. */
  sortComparator?: (a: V, b: V, rowA: R, rowB: R) => number;
  cellClassName?: string | ((params: GridCellParams<R, V>) => string | undefined);
  headerClassName?: string;
}

export interface GridLocaleText {
  noRows: string;
  loading: string;
  selectAllRows: string;
  selectRow: string;
  rowsPerPage: string;
  /** e.g. "1–25 of 100" */
  paginationDisplayedRows: (args: { from: number; to: number; count: number }) => string;
  paginationLabel: string;
  firstPage: string;
  previousPage: string;
  nextPage: string;
  lastPage: string;
  goToPage: (page: number) => string;
  rowsSelected: (count: number) => string;
  booleanTrue: string;
  booleanFalse: string;
}

export interface GridSlots {
  noRowsOverlay?: ComponentType;
  loadingOverlay?: ComponentType;
}

export interface GridRowParams<R extends GridValidRowModel = GridValidRowModel> {
  id: GridRowId;
  row: R;
  rowIndex: number;
  isSelected: boolean;
}

export interface DataGridProps<R extends GridValidRowModel = GridValidRowModel> {
  rows: readonly R[];
  columns: readonly GridColDef<R, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  /** Defaults to `row => row.id`. */
  getRowId?: (row: R) => GridRowId;

  /** Shows a Bootstrap spinner over the body. */
  loading?: boolean;
  /** Cell padding scale. `compact` matches `.table-sm`, `standard` matches `.table`. */
  density?: GridDensity;
  /** Zebra rows, like `.table-striped`. */
  striped?: boolean;
  /** Row hover highlight, like `.table-hover`. Defaults to `true`. */
  hover?: boolean;
  /** Borders on every cell, like `.table-bordered`. */
  bordered?: boolean;
  /** Tints the header with a Bootstrap theme color's subtle tokens. */
  variant?: BootstrapThemeColor;

  // Sorting
  sortModel?: GridSortModel;
  defaultSortModel?: GridSortModel;
  onSortModelChange?: (model: GridSortModel) => void;
  /** `'server'`: rows are already sorted; the grid only reports model changes. */
  sortingMode?: GridFeatureMode;
  /** When `true`, Shift+click no longer adds secondary sort columns. */
  disableMultipleColumnsSorting?: boolean;

  // Pagination
  /** Defaults to `true`. When `false`, every row renders. */
  pagination?: boolean;
  paginationModel?: GridPaginationModel;
  defaultPaginationModel?: GridPaginationModel;
  onPaginationModelChange?: (model: GridPaginationModel) => void;
  /** Defaults to `[10, 25, 50, 100]`. */
  pageSizeOptions?: readonly number[];
  /** `'server'`: `rows` is the current page; supply `rowCount`. */
  paginationMode?: GridFeatureMode;
  /** Total row count, required for server-side pagination. */
  rowCount?: number;

  // Selection
  /** Adds a checkbox column and enables multi-row selection. */
  checkboxSelection?: boolean;
  rowSelectionModel?: GridRowSelectionModel;
  defaultRowSelectionModel?: GridRowSelectionModel;
  onRowSelectionModelChange?: (model: GridRowSelectionModel) => void;
  /** When `true`, clicking a row does not select it (checkboxes still do). */
  disableRowSelectionOnClick?: boolean;
  isRowSelectable?: (params: { id: GridRowId; row: R }) => boolean;

  // Events
  onRowClick?: (params: GridRowParams<R>, event: MouseEvent<HTMLElement>) => void;
  onCellClick?: (params: GridCellParams<R>, event: MouseEvent<HTMLElement>) => void;

  getRowClassName?: (params: GridRowParams<R>) => string | undefined;
  hideFooter?: boolean;
  localeText?: Partial<GridLocaleText>;
  slots?: GridSlots;

  id?: string;
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}
