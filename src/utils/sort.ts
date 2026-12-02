import type { GridColDef, GridSortModel, GridValidRowModel } from '../types.js';
import { getCellValue } from './columns.js';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function toTime(v: unknown): number {
  if (v instanceof Date) return v.getTime();
  return new Date(v as string | number).getTime();
}

export function defaultComparator(type: GridColDef['type']): (a: unknown, b: unknown) => number {
  switch (type) {
    case 'number':
      return (a, b) => Number(a) - Number(b);
    case 'date':
    case 'dateTime':
      return (a, b) => toTime(a) - toTime(b);
    case 'boolean':
      return (a, b) => Number(Boolean(a)) - Number(Boolean(b));
    default:
      return (a, b) => collator.compare(String(a), String(b));
  }
}

/**
 * Stable multi-column sort. Values are read once per row (decorate–sort–undecorate)
 * so `valueGetter`s are not called O(n log n) times. Nulls sort last in both directions.
 */
export function sortRows<R extends GridValidRowModel>(
  rows: readonly R[],
  columns: readonly GridColDef<R, any>[],
  sortModel: GridSortModel,
): readonly R[] {
  const sorters = sortModel.flatMap((item) => {
    const col = columns.find((c) => c.field === item.field);
    if (!col || col.sortable === false) return [];
    const cmp = (col.sortComparator ?? defaultComparator(col.type)) as (
      a: unknown,
      b: unknown,
      ra: R,
      rb: R,
    ) => number;
    return [{ col, cmp, dir: item.sort === 'desc' ? -1 : 1 }];
  });
  if (sorters.length === 0) return rows;

  const decorated = rows.map((row) => ({ row, values: sorters.map((s) => getCellValue(row, s.col)) }));
  decorated.sort((a, b) => {
    for (let i = 0; i < sorters.length; i++) {
      const s = sorters[i]!;
      const va = a.values[i];
      const vb = b.values[i];
      const aNull = va == null || va === '';
      const bNull = vb == null || vb === '';
      if (aNull || bNull) {
        if (aNull && bNull) continue;
        return aNull ? 1 : -1;
      }
      const r = s.cmp(va, vb, a.row, b.row);
      if (r !== 0) return r * s.dir;
    }
    return 0;
  });
  return decorated.map((d) => d.row);
}

/** Header click: asc → desc → unsorted. Shift adds/cycles a secondary key instead of replacing. */
export function nextSortModel(model: GridSortModel, field: string, multi: boolean): GridSortModel {
  const existing = model.find((m) => m.field === field);
  const nextDir = !existing ? 'asc' : existing.sort === 'asc' ? 'desc' : null;
  if (!multi) return nextDir ? [{ field, sort: nextDir }] : [];
  if (!existing) return [...model, { field, sort: 'asc' }];
  return nextDir
    ? model.map((m) => (m.field === field ? { field, sort: nextDir } : m))
    : model.filter((m) => m.field !== field);
}
