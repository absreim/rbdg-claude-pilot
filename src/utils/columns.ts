import type { CSSProperties } from 'react';
import type { GridAlignment, GridColDef, GridLocaleText, GridValidRowModel } from '../types.js';

export const DEFAULT_COLUMN_WIDTH = 150;
export const DEFAULT_MIN_WIDTH = 50;
export const CHECKBOX_COLUMN_WIDTH = 48;

export function getCellValue<R extends GridValidRowModel>(row: R, col: GridColDef<R, any>): unknown {
  return col.valueGetter ? col.valueGetter(row) : row[col.field];
}

export function getColumnAlign(col: GridColDef<any, any>): GridAlignment {
  return col.align ?? (col.type === 'number' ? 'end' : 'start');
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

const numberFormat = new Intl.NumberFormat();
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function formatCellValue<R extends GridValidRowModel>(
  value: unknown,
  row: R,
  col: GridColDef<R, any>,
  locale: GridLocaleText,
): string {
  if (col.valueFormatter) return col.valueFormatter(value, row);
  if (value == null) return '';
  switch (col.type) {
    case 'number':
      return typeof value === 'number' ? numberFormat.format(value) : String(value);
    case 'date':
    case 'dateTime': {
      const d = toDate(value);
      if (!d) return String(value);
      return (col.type === 'date' ? dateFormat : dateTimeFormat).format(d);
    }
    case 'boolean':
      return value ? locale.booleanTrue : locale.booleanFalse;
    default:
      return String(value);
  }
}

/** Flexbox sizing for a cell. Header and body cells share it, so columns line up without a table. */
export function getColumnFlexStyle(col: GridColDef<any, any>): CSSProperties {
  const width = col.width ?? DEFAULT_COLUMN_WIDTH;
  const minWidth = col.minWidth ?? DEFAULT_MIN_WIDTH;
  return {
    flex: `${col.flex ?? 0} 0 ${Math.max(width, minWidth)}px`,
    minWidth,
    maxWidth: col.maxWidth,
  };
}
