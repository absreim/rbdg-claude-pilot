import { describe, expect, it } from 'vitest';
import { getPageItems } from '../src/utils/pagination';
import { nextSortModel, sortRows } from '../src/utils/sort';
import type { GridColDef } from '../src/types';

describe('sortRows', () => {
  const cols: GridColDef[] = [
    { field: 'name' },
    { field: 'age', type: 'number' },
    { field: 'joined', type: 'date' },
  ];
  const rows = [
    { id: 1, name: 'item10', age: 30, joined: new Date('2020-01-02') },
    { id: 2, name: 'item2', age: null, joined: new Date('2019-05-05') },
    { id: 3, name: 'Item1', age: 30, joined: null },
    { id: 4, name: 'item3', age: 25, joined: new Date('2021-01-01') },
  ];
  const ids = (r: readonly { [k: string]: unknown }[]) => r.map((x) => x.id);

  it('uses natural, case-insensitive string order', () => {
    expect(ids(sortRows(rows, cols, [{ field: 'name', sort: 'asc' }]))).toEqual([3, 2, 4, 1]);
  });
  it('keeps nulls last in both directions', () => {
    expect(ids(sortRows(rows, cols, [{ field: 'age', sort: 'asc' }]))).toEqual([4, 1, 3, 2]);
    expect(ids(sortRows(rows, cols, [{ field: 'age', sort: 'desc' }]))).toEqual([1, 3, 4, 2]);
    expect(ids(sortRows(rows, cols, [{ field: 'joined', sort: 'desc' }]))).toEqual([4, 1, 2, 3]);
  });
  it('applies secondary keys and is stable', () => {
    expect(
      ids(sortRows(rows, cols, [{ field: 'age', sort: 'desc' }, { field: 'name', sort: 'asc' }])),
    ).toEqual([3, 1, 4, 2]);
  });
  it('ignores unsortable columns and returns the same array when nothing applies', () => {
    const c: GridColDef[] = [{ field: 'name', sortable: false }];
    expect(sortRows(rows, c, [{ field: 'name', sort: 'asc' }])).toBe(rows);
  });
  it('uses valueGetter and sortComparator', () => {
    const c: GridColDef<(typeof rows)[number], number>[] = [
      { field: 'len', valueGetter: (r) => r.name.length, sortComparator: (a, b) => b - a },
    ];
    expect(ids(sortRows(rows, c, [{ field: 'len', sort: 'asc' }]))).toEqual([1, 2, 3, 4]);
  });
});

describe('nextSortModel', () => {
  it('cycles asc → desc → none', () => {
    let m = nextSortModel([], 'a', false);
    expect(m).toEqual([{ field: 'a', sort: 'asc' }]);
    m = nextSortModel(m, 'a', false);
    expect(m).toEqual([{ field: 'a', sort: 'desc' }]);
    expect(nextSortModel(m, 'a', false)).toEqual([]);
  });
  it('replaces on plain click and appends on multi', () => {
    const m = [{ field: 'a', sort: 'desc' as const }];
    expect(nextSortModel(m, 'b', false)).toEqual([{ field: 'b', sort: 'asc' }]);
    expect(nextSortModel(m, 'b', true)).toEqual([...m, { field: 'b', sort: 'asc' }]);
  });
});

describe('getPageItems', () => {
  it('lists every page when there are few', () => {
    expect(getPageItems(0, 5)).toEqual([0, 1, 2, 3, 4]);
  });
  it('adds ellipses and keeps a constant length', () => {
    expect(getPageItems(0, 20)).toEqual([0, 1, 2, 3, 4, 'ellipsis-end', 19]);
    expect(getPageItems(10, 20)).toEqual([0, 'ellipsis-start', 9, 10, 11, 'ellipsis-end', 19]);
    expect(getPageItems(19, 20)).toEqual([0, 'ellipsis-start', 15, 16, 17, 18, 19]);
  });
});
