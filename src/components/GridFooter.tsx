import { useId } from 'react';
import type { GridLocaleText } from '../types.js';
import { cx } from '../utils/classNames.js';
import { getPageItems } from '../utils/pagination.js';

interface GridFooterProps {
  locale: GridLocaleText;
  selectedCount: number;
  pagination: boolean;
  page: number;
  pageSize: number;
  pageCount: number;
  rowCount: number;
  pageSizeOptions: readonly number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function GridFooter({
  locale,
  selectedCount,
  pagination,
  page,
  pageSize,
  pageCount,
  rowCount,
  pageSizeOptions,
  onPageChange,
  onPageSizeChange,
}: GridFooterProps) {
  const selectId = useId();
  const from = rowCount === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(rowCount, (page + 1) * pageSize);
  const isFirst = page <= 0;
  const isLast = page >= pageCount - 1;

  const pageButton = (target: number, label: string, content: React.ReactNode, disabled: boolean) => (
    <li className={cx('page-item', disabled && 'disabled')}>
      <button type="button" className="page-link" aria-label={label} disabled={disabled} onClick={() => onPageChange(target)}>
        {content}
      </button>
    </li>
  );

  return (
    <div className="bsdg-footer">
      <div className="bsdg-footer-selection" aria-live="polite">
        {selectedCount > 0 ? locale.rowsSelected(selectedCount) : null}
      </div>
      {pagination && (
        <div className="bsdg-footer-pagination">
          {pageSizeOptions.length > 1 && (
            <div className="bsdg-page-size">
              <label htmlFor={selectId} className="bsdg-page-size-label">
                {locale.rowsPerPage}
              </label>
              <select
                id={selectId}
                className="form-select form-select-sm bsdg-page-size-select"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="bsdg-displayed-rows">{locale.paginationDisplayedRows({ from, to, count: rowCount })}</div>
          <nav aria-label={locale.paginationLabel}>
            <ul className="pagination pagination-sm bsdg-pagination">
              {pageButton(0, locale.firstPage, <span aria-hidden="true">&laquo;</span>, isFirst)}
              {pageButton(page - 1, locale.previousPage, <span aria-hidden="true">&lsaquo;</span>, isFirst)}
              {getPageItems(page, pageCount).map((item) =>
                typeof item === 'number' ? (
                  <li key={item} className={cx('page-item', item === page && 'active')}>
                    <button
                      type="button"
                      className="page-link"
                      aria-label={locale.goToPage(item + 1)}
                      aria-current={item === page ? 'page' : undefined}
                      onClick={() => onPageChange(item)}
                    >
                      {item + 1}
                    </button>
                  </li>
                ) : (
                  <li key={item} className="page-item disabled" aria-hidden="true">
                    <span className="page-link">&hellip;</span>
                  </li>
                ),
              )}
              {pageButton(page + 1, locale.nextPage, <span aria-hidden="true">&rsaquo;</span>, isLast)}
              {pageButton(pageCount - 1, locale.lastPage, <span aria-hidden="true">&raquo;</span>, isLast)}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
