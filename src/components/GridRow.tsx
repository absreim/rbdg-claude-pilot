import { memo, type MouseEvent } from 'react';
import type { GridCellParams, GridColDef, GridLocaleText, GridRowId, GridValidRowModel } from '../types.js';
import { cx } from '../utils/classNames.js';
import { CHECKBOX_COLUMN_WIDTH, formatCellValue, getCellValue, getColumnAlign, getColumnFlexStyle } from '../utils/columns.js';
import { Checkbox } from './Checkbox.js';
import { BooleanIcon } from './icons.js';

export interface GridRowProps<R extends GridValidRowModel> {
  row: R;
  id: GridRowId;
  /** Index within the sorted, unpaginated rows. */
  rowIndex: number;
  /** 1-based row position in the grid's focus model (0 is the header row). */
  visualRow: number;
  /** `aria-rowindex`: 1-based over the whole data set, header included. */
  ariaRowIndex: number;
  columns: readonly GridColDef<R, any>[];
  checkboxSelection: boolean;
  isSelected: boolean;
  isSelectable: boolean;
  /** Column index that currently holds the grid's single tab stop in this row, or -1. */
  tabStopCol: number;
  locale: GridLocaleText;
  className?: string | undefined;
  odd: boolean;
  onRowClick: (event: MouseEvent<HTMLElement>, row: R, id: GridRowId, rowIndex: number) => void;
  onCheckboxChange: (id: GridRowId, rowIndex: number, shiftKey: boolean) => void;
  onCellClick?: ((params: GridCellParams<R>, event: MouseEvent<HTMLElement>) => void) | undefined;
}

function GridRowInner<R extends GridValidRowModel>({
  row,
  id,
  rowIndex,
  visualRow,
  ariaRowIndex,
  columns,
  checkboxSelection,
  isSelected,
  isSelectable,
  tabStopCol,
  locale,
  className,
  odd,
  onRowClick,
  onCheckboxChange,
  onCellClick,
}: GridRowProps<R>) {
  const colOffset = checkboxSelection ? 1 : 0;
  return (
    <div
      role="row"
      aria-rowindex={ariaRowIndex}
      aria-selected={isSelectable || isSelected ? isSelected : undefined}
      data-id={id}
      className={cx('bsdg-row', odd ? 'bsdg-row-odd' : 'bsdg-row-even', isSelected && 'bsdg-row-selected', className)}
      onClick={(e) => onRowClick(e, row, id, rowIndex)}
    >
      {checkboxSelection && (
        <div
          role="gridcell"
          aria-colindex={1}
          className="bsdg-cell bsdg-cell-checkbox bsdg-align-center"
          style={{ flex: `0 0 ${CHECKBOX_COLUMN_WIDTH}px` }}
          data-bsdg-cell={`${visualRow}:0`}
          tabIndex={tabStopCol === 0 ? 0 : -1}
        >
          <Checkbox
            checked={isSelected}
            disabled={!isSelectable}
            label={locale.selectRow}
            onChange={(e) => onCheckboxChange(id, rowIndex, (e.nativeEvent as MouseEvent['nativeEvent']).shiftKey ?? false)}
          />
        </div>
      )}
      {columns.map((col, i) => {
        const colIndex = i + colOffset;
        const value = getCellValue(row, col);
        const formattedValue = formatCellValue(value, row, col, locale);
        const params: GridCellParams<R, any> = {
          id,
          row,
          field: col.field,
          colDef: col,
          value,
          formattedValue,
          rowIndex,
          isSelected,
        };
        const extraClass = typeof col.cellClassName === 'function' ? col.cellClassName(params) : col.cellClassName;
        let content: React.ReactNode;
        if (col.renderCell) content = col.renderCell(params);
        else if (col.type === 'boolean' && value != null && !col.valueFormatter)
          content = (
            <span className="bsdg-cell-content" title={formattedValue}>
              <BooleanIcon value={Boolean(value)} />
              <span className="visually-hidden">{formattedValue}</span>
            </span>
          );
        else
          content = (
            <span className="bsdg-cell-content" title={formattedValue || undefined}>
              {formattedValue}
            </span>
          );
        return (
          <div
            key={col.field}
            role="gridcell"
            aria-colindex={colIndex + 1}
            className={cx('bsdg-cell', `bsdg-align-${getColumnAlign(col)}`, extraClass)}
            style={getColumnFlexStyle(col)}
            data-field={col.field}
            data-bsdg-cell={`${visualRow}:${colIndex}`}
            tabIndex={tabStopCol === colIndex ? 0 : -1}
            onClick={onCellClick ? (e) => onCellClick(params, e) : undefined}
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}

export const GridRow = memo(GridRowInner) as typeof GridRowInner;
