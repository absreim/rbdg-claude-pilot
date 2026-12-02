import type { GridLocaleText } from './types.js';

export const DEFAULT_LOCALE_TEXT: GridLocaleText = {
  noRows: 'No rows',
  loading: 'Loading…',
  selectAllRows: 'Select all rows',
  selectRow: 'Select row',
  rowsPerPage: 'Rows per page:',
  paginationDisplayedRows: ({ from, to, count }) => `${from}–${to} of ${count}`,
  paginationLabel: 'Pagination',
  firstPage: 'First page',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  lastPage: 'Last page',
  goToPage: (page) => `Go to page ${page}`,
  rowsSelected: (count) => (count === 1 ? '1 row selected' : `${count.toLocaleString()} rows selected`),
  booleanTrue: 'Yes',
  booleanFalse: 'No',
};
