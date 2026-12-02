import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { GridColumnHeaders } from './components/GridColumnHeaders.js';
import { GridFooter } from './components/GridFooter.js';
import { GridRow } from './components/GridRow.js';
import { useControlledState } from './hooks/useControlledState.js';
import { DEFAULT_LOCALE_TEXT } from './localeText.js';
import type {
  DataGridProps,
  GridPaginationModel,
  GridRowId,
  GridRowSelectionModel,
  GridSortModel,
  GridValidRowModel,
} from './types.js';
import { cx } from './utils/classNames.js';
import { CHECKBOX_COLUMN_WIDTH, DEFAULT_COLUMN_WIDTH, DEFAULT_MIN_WIDTH } from './utils/columns.js';
import { nextSortModel, sortRows } from './utils/sort.js';

const EMPTY_SORT: GridSortModel = [];
const EMPTY_SELECTION: GridRowSelectionModel = [];
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

const defaultGetRowId = (row: GridValidRowModel): GridRowId => row.id as GridRowId;

/** Cells are addressed as (visualRow, col): row 0 is the header, rows 1..n the current page. */
interface CellPos {
  row: number;
  col: number;
}

export function DataGrid<R extends GridValidRowModel>(props: DataGridProps<R>) {
  const {
    rows,
    columns,
    getRowId = defaultGetRowId,
    loading = false,
    density = 'standard',
    striped = false,
    hover = true,
    bordered = false,
    variant,
    sortingMode = 'client',
    disableMultipleColumnsSorting = false,
    pagination = true,
    pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
    paginationMode = 'client',
    rowCount: rowCountProp,
    checkboxSelection = false,
    disableRowSelectionOnClick = false,
    isRowSelectable,
    onRowClick,
    onCellClick,
    getRowClassName,
    hideFooter = false,
    localeText,
    slots,
    id,
    className,
    style,
  } = props;

  const locale = useMemo(() => ({ ...DEFAULT_LOCALE_TEXT, ...localeText }), [localeText]);

  // ---- State -------------------------------------------------------------
  const [sortModel, setSortModel] = useControlledState(
    props.sortModel,
    props.defaultSortModel ?? EMPTY_SORT,
    props.onSortModelChange,
  );
  const [paginationModel, setPaginationModel] = useControlledState<GridPaginationModel>(
    props.paginationModel,
    props.defaultPaginationModel ?? {
      page: 0,
      pageSize: pageSizeOptions.includes(25) ? 25 : (pageSizeOptions[0] ?? 25),
    },
    props.onPaginationModelChange,
  );
  const [selectionModel, setSelectionModel] = useControlledState(
    props.rowSelectionModel,
    props.defaultRowSelectionModel ?? EMPTY_SELECTION,
    props.onRowSelectionModelChange,
  );

  // ---- Derived rows ------------------------------------------------------
  const sortedRows = useMemo(
    () => (sortingMode === 'server' ? rows : sortRows(rows, columns, sortModel)),
    [rows, columns, sortModel, sortingMode],
  );

  const totalRowCount = paginationMode === 'server' ? (rowCountProp ?? rows.length) : sortedRows.length;
  const pageSize = Math.max(1, paginationModel.pageSize);
  const pageCount = pagination ? Math.max(1, Math.ceil(totalRowCount / pageSize)) : 1;
  // Clamp rather than trust the model: rows can shrink out from under the current page.
  const page = pagination ? Math.min(Math.max(0, paginationModel.page), pageCount - 1) : 0;
  const pageOffset = pagination ? page * pageSize : 0;
  const pageRows = useMemo(
    () =>
      !pagination || paginationMode === 'server'
        ? sortedRows
        : sortedRows.slice(pageOffset, pageOffset + pageSize),
    [pagination, paginationMode, sortedRows, pageOffset, pageSize],
  );
  // Index of pageRows[0] within sortedRows (server pages are already sliced).
  const sortedIndexOffset = paginationMode === 'server' ? 0 : pageOffset;

  // ---- Selection ---------------------------------------------------------
  const selectedIds = useMemo(() => new Set<GridRowId>(selectionModel), [selectionModel]);
  const canSelect = useCallback(
    (row: R) => (isRowSelectable ? isRowSelectable({ id: getRowId(row), row }) : true),
    [isRowSelectable, getRowId],
  );
  // "Select all" covers every row the grid knows about: all rows client-side, the current page server-side.
  const selectAllScope = paginationMode === 'server' ? pageRows : sortedRows;
  const selectableIdsInScope = useMemo(
    () => selectAllScope.filter(canSelect).map(getRowId),
    [selectAllScope, canSelect, getRowId],
  );
  const selectedInScope = selectableIdsInScope.reduce<number>((n, rid) => n + (selectedIds.has(rid) ? 1 : 0), 0);
  const allSelected = selectableIdsInScope.length > 0 && selectedInScope === selectableIdsInScope.length;

  // Latest values for stable callbacks (keeps memoised rows from re-rendering on every grid render).
  const latest = useRef({ sortedRows, selectionModel, selectedIds, canSelect, getRowId, checkboxSelection });
  latest.current = { sortedRows, selectionModel, selectedIds, canSelect, getRowId, checkboxSelection };
  const anchorIndex = useRef<number | null>(null);

  const selectRange = useCallback(
    (from: number, to: number, base: Iterable<GridRowId>) => {
      const { sortedRows: all, canSelect: can, getRowId: gid } = latest.current;
      const next = new Set(base);
      for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
        const r = all[i];
        if (r && can(r)) next.add(gid(r));
      }
      return [...next];
    },
    [],
  );

  const toggleRow = useCallback(
    (rid: GridRowId, rowIndex: number, shiftKey: boolean) => {
      const { selectedIds: sel, checkboxSelection: multi } = latest.current;
      if (multi && shiftKey && anchorIndex.current != null) {
        setSelectionModel(selectRange(anchorIndex.current, rowIndex, sel));
      } else if (sel.has(rid)) {
        setSelectionModel(multi ? [...sel].filter((x) => x !== rid) : []);
      } else {
        setSelectionModel(multi ? [...sel, rid] : [rid]);
      }
      anchorIndex.current = rowIndex;
    },
    [selectRange, setSelectionModel],
  );

  const handleRowClick = useCallback(
    (event: MouseEvent<HTMLElement>, row: R, rid: GridRowId, rowIndex: number) => {
      const { selectedIds: sel, checkboxSelection: multi, canSelect: can } = latest.current;
      onRowClick?.({ id: rid, row, rowIndex, isSelected: sel.has(rid) }, event);
      if (disableRowSelectionOnClick || !can(row)) return;
      if (event.ctrlKey || event.metaKey) toggleRow(rid, rowIndex, false);
      else if (multi && event.shiftKey && anchorIndex.current != null) {
        setSelectionModel(selectRange(anchorIndex.current, rowIndex, []));
      } else {
        setSelectionModel([rid]);
        anchorIndex.current = rowIndex;
      }
    },
    [onRowClick, disableRowSelectionOnClick, toggleRow, selectRange, setSelectionModel],
  );

  const handleSelectAll = useCallback(() => {
    const inScope = new Set(selectableIdsInScope);
    const kept = selectionModel.filter((x) => !inScope.has(x));
    setSelectionModel(allSelected ? kept : [...kept, ...selectableIdsInScope]);
  }, [selectableIdsInScope, selectionModel, allSelected, setSelectionModel]);

  // ---- Sorting & pagination handlers --------------------------------------
  const handleSortClick = useCallback(
    (field: string, multi: boolean) => {
      setSortModel(nextSortModel(sortModel, field, multi && !disableMultipleColumnsSorting));
    },
    [sortModel, disableMultipleColumnsSorting, setSortModel],
  );
  const handlePageChange = useCallback(
    (nextPage: number) => setPaginationModel({ page: nextPage, pageSize }),
    [pageSize, setPaginationModel],
  );
  const handlePageSizeChange = useCallback(
    // Keep the first visible row on screen when the page size changes.
    (nextSize: number) => setPaginationModel({ page: Math.floor(pageOffset / nextSize), pageSize: nextSize }),
    [pageOffset, setPaginationModel],
  );

  // ---- Keyboard navigation (roving tabindex) ------------------------------
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const colCount = columns.length + (checkboxSelection ? 1 : 0);
  const [tabStop, setTabStop] = useState<CellPos>({ row: 0, col: 0 });
  const effectiveTabStop: CellPos = {
    row: Math.min(tabStop.row, pageRows.length),
    col: Math.min(tabStop.col, Math.max(0, colCount - 1)),
  };

  const focusCell = (pos: CellPos) => {
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-bsdg-cell="${pos.row}:${pos.col}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-bsdg-cell]');
    if (!cell) return;
    const [r, c] = cell.dataset.bsdgCell!.split(':').map(Number) as [number, number];
    if (r !== tabStop.row || c !== tabStop.col) setTabStop({ row: r, col: c });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>('[data-bsdg-cell]');
    if (!cell || !rootRef.current?.contains(cell)) return;
    // Leave keys alone inside editable content rendered by renderCell.
    if (target !== cell && target.matches('input:not([type=checkbox]), textarea, select, [contenteditable=""], [contenteditable=true]'))
      return;

    const [row, col] = cell.dataset.bsdgCell!.split(':').map(Number) as [number, number];
    const lastRow = pageRows.length;
    const lastCol = colCount - 1;
    const rtl = getComputedStyle(rootRef.current).direction === 'rtl';
    const rowHeight = cell.getBoundingClientRect().height || 40;
    const pageStep = Math.max(1, Math.floor((scrollerRef.current?.clientHeight ?? 400) / rowHeight) - 1);
    const ctrl = event.ctrlKey || event.metaKey;
    let next: CellPos | null = null;

    switch (event.key) {
      case 'ArrowDown':
        next = { row: Math.min(row + 1, lastRow), col };
        break;
      case 'ArrowUp':
        next = { row: Math.max(row - 1, 0), col };
        break;
      case 'ArrowRight':
        next = { row, col: rtl ? Math.max(col - 1, 0) : Math.min(col + 1, lastCol) };
        break;
      case 'ArrowLeft':
        next = { row, col: rtl ? Math.min(col + 1, lastCol) : Math.max(col - 1, 0) };
        break;
      case 'Home':
        next = ctrl ? { row: Math.min(1, lastRow), col: 0 } : { row, col: 0 };
        break;
      case 'End':
        next = ctrl ? { row: lastRow, col: lastCol } : { row, col: lastCol };
        break;
      case 'PageDown':
        next = { row: Math.min(row + pageStep, lastRow), col };
        break;
      case 'PageUp':
        next = { row: Math.max(row - pageStep, row === 0 ? 0 : 1), col };
        break;
      case 'Enter':
      case ' ': {
        const isCheckboxCol = checkboxSelection && col === 0;
        if (row === 0) {
          if (isCheckboxCol) handleSelectAll();
          else {
            const colDef = columns[col - (checkboxSelection ? 1 : 0)];
            if (colDef && colDef.sortable !== false) handleSortClick(colDef.field, event.shiftKey);
            else return;
          }
        } else if (event.key === ' ' || isCheckboxCol) {
          const r = pageRows[row - 1];
          if (!r || !canSelect(r)) return;
          toggleRow(getRowId(r), sortedIndexOffset + row - 1, event.shiftKey);
        } else return;
        event.preventDefault();
        return;
      }
      default:
        return;
    }
    event.preventDefault();
    focusCell(next);
  };

  // ---- Render ------------------------------------------------------------
  const minRowWidth =
    columns.reduce((sum, c) => sum + Math.max(c.width ?? DEFAULT_COLUMN_WIDTH, c.minWidth ?? DEFAULT_MIN_WIDTH), 0) +
    (checkboxSelection ? CHECKBOX_COLUMN_WIDTH : 0);

  const NoRows = slots?.noRowsOverlay;
  const Loading = slots?.loadingOverlay;
  const isEmpty = pageRows.length === 0;
  const footerVisible = !hideFooter && (pagination || checkboxSelection);

  return (
    <div
      ref={rootRef}
      id={id}
      role="grid"
      aria-label={props['aria-label']}
      aria-labelledby={props['aria-labelledby']}
      aria-rowcount={totalRowCount + 1}
      aria-colcount={colCount}
      aria-multiselectable={checkboxSelection || undefined}
      aria-busy={loading || undefined}
      className={cx(
        'bsdg',
        `bsdg-density-${density}`,
        striped && 'bsdg-striped',
        hover && 'bsdg-hover',
        bordered && 'bsdg-bordered',
        variant && `bsdg-variant-${variant}`,
        className,
      )}
      style={style}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
    >
      <div className="bsdg-main">
        <div ref={scrollerRef} className="bsdg-scroller">
          <div className="bsdg-content" style={{ minWidth: minRowWidth }}>
            <GridColumnHeaders
              columns={columns}
              sortModel={sortModel}
              checkboxSelection={checkboxSelection}
              allSelected={allSelected}
              someSelected={selectedInScope > 0}
              selectAllDisabled={selectableIdsInScope.length === 0}
              tabStopCol={effectiveTabStop.row === 0 ? effectiveTabStop.col : -1}
              locale={locale}
              onSortClick={handleSortClick}
              onSelectAll={handleSelectAll}
            />
            <div role="rowgroup" className={cx('bsdg-body', isEmpty && 'bsdg-body-empty')}>
              {pageRows.map((row, i) => {
                const rid = getRowId(row);
                const rowIndex = sortedIndexOffset + i;
                const isSelected = selectedIds.has(rid);
                return (
                  <GridRow<R>
                    key={rid}
                    row={row}
                    id={rid}
                    rowIndex={rowIndex}
                    visualRow={i + 1}
                    ariaRowIndex={pageOffset + i + 2}
                    columns={columns}
                    checkboxSelection={checkboxSelection}
                    isSelected={isSelected}
                    isSelectable={canSelect(row)}
                    tabStopCol={effectiveTabStop.row === i + 1 ? effectiveTabStop.col : -1}
                    locale={locale}
                    className={getRowClassName?.({ id: rid, row, rowIndex, isSelected })}
                    odd={i % 2 === 0}
                    onRowClick={handleRowClick}
                    onCheckboxChange={toggleRow}
                    onCellClick={onCellClick}
                  />
                );
              })}
            </div>
          </div>
        </div>
        {loading ? (
          <div className="bsdg-overlay bsdg-overlay-loading">
            {Loading ? (
              <Loading />
            ) : (
              <div className="spinner-border" role="status">
                <span className="visually-hidden">{locale.loading}</span>
              </div>
            )}
          </div>
        ) : (
          isEmpty && <div className="bsdg-overlay bsdg-overlay-no-rows">{NoRows ? <NoRows /> : locale.noRows}</div>
        )}
      </div>
      {footerVisible && (
        <GridFooter
          locale={locale}
          selectedCount={selectionModel.length}
          pagination={pagination}
          page={page}
          pageSize={pageSize}
          pageCount={pageCount}
          rowCount={totalRowCount}
          pageSizeOptions={pageSizeOptions}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}
    </div>
  );
}
