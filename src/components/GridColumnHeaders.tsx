import type { MouseEvent } from 'react';
import type { GridColDef, GridLocaleText, GridSortModel, GridValidRowModel } from '../types.js';
import { cx } from '../utils/classNames.js';
import { CHECKBOX_COLUMN_WIDTH, getColumnAlign, getColumnFlexStyle } from '../utils/columns.js';
import { Checkbox } from './Checkbox.js';
import { SortIcon } from './icons.js';

interface GridColumnHeadersProps<R extends GridValidRowModel> {
  columns: readonly GridColDef<R, any>[];
  sortModel: GridSortModel;
  checkboxSelection: boolean;
  allSelected: boolean;
  someSelected: boolean;
  selectAllDisabled: boolean;
  tabStopCol: number;
  locale: GridLocaleText;
  onSortClick: (field: string, multi: boolean) => void;
  onSelectAll: () => void;
}

export function GridColumnHeaders<R extends GridValidRowModel>({
  columns,
  sortModel,
  checkboxSelection,
  allSelected,
  someSelected,
  selectAllDisabled,
  tabStopCol,
  locale,
  onSortClick,
  onSelectAll,
}: GridColumnHeadersProps<R>) {
  const colOffset = checkboxSelection ? 1 : 0;
  const showPriority = sortModel.length > 1;
  return (
    <div role="rowgroup" className="bsdg-header">
      <div role="row" aria-rowindex={1} className="bsdg-header-row">
        {checkboxSelection && (
          <div
            role="columnheader"
            aria-colindex={1}
            className="bsdg-header-cell bsdg-cell-checkbox bsdg-align-center"
            style={{ flex: `0 0 ${CHECKBOX_COLUMN_WIDTH}px` }}
            data-bsdg-cell="0:0"
            tabIndex={tabStopCol === 0 ? 0 : -1}
          >
            <Checkbox
              checked={allSelected}
              indeterminate={!allSelected && someSelected}
              disabled={selectAllDisabled}
              label={locale.selectAllRows}
              onChange={onSelectAll}
            />
          </div>
        )}
        {columns.map((col, i) => {
          const colIndex = i + colOffset;
          const sortable = col.sortable !== false;
          const sortIndex = sortModel.findIndex((s) => s.field === col.field);
          const sortItem = sortIndex >= 0 ? sortModel[sortIndex] : undefined;
          const direction = sortItem?.sort ?? null;
          const align = col.headerAlign ?? getColumnAlign(col);
          const label = col.headerName ?? col.field;
          return (
            <div
              key={col.field}
              role="columnheader"
              aria-colindex={colIndex + 1}
              aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : sortable ? 'none' : undefined}
              title={col.description}
              className={cx(
                'bsdg-header-cell',
                `bsdg-align-${align}`,
                sortable && 'bsdg-sortable',
                direction && 'bsdg-sorted',
                col.headerClassName,
              )}
              style={getColumnFlexStyle(col)}
              data-field={col.field}
              data-bsdg-cell={`0:${colIndex}`}
              tabIndex={tabStopCol === colIndex ? 0 : -1}
              onClick={sortable ? (e: MouseEvent) => onSortClick(col.field, e.shiftKey) : undefined}
            >
              <span className="bsdg-header-title">
                {col.renderHeader ? col.renderHeader({ field: col.field, colDef: col, sortDirection: direction }) : label}
              </span>
              {sortable && (
                <span className="bsdg-sort-indicator">
                  <SortIcon direction={direction} />
                  {showPriority && sortItem && <span className="bsdg-sort-priority">{sortIndex + 1}</span>}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
