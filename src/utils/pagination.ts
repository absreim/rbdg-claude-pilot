export type PageItem = number | 'ellipsis-start' | 'ellipsis-end';

/**
 * Page buttons to show, zero-based, with ellipses. Always shows first, last,
 * current and its neighbours; total length stays constant (≤ 7) so buttons don't jump.
 */
export function getPageItems(page: number, pageCount: number, siblings = 1): PageItem[] {
  const totalSlots = siblings * 2 + 5;
  if (pageCount <= totalSlots) return Array.from({ length: pageCount }, (_, i) => i);

  const last = pageCount - 1;
  const left = Math.max(page - siblings, 1);
  const right = Math.min(page + siblings, last - 1);
  const showLeftEllipsis = left > 2;
  const showRightEllipsis = right < last - 2;

  if (!showLeftEllipsis) {
    const count = totalSlots - 2;
    return [...Array.from({ length: count }, (_, i) => i), 'ellipsis-end', last];
  }
  if (!showRightEllipsis) {
    const count = totalSlots - 2;
    return [0, 'ellipsis-start', ...Array.from({ length: count }, (_, i) => pageCount - count + i)];
  }
  const middle = Array.from({ length: right - left + 1 }, (_, i) => left + i);
  return [0, 'ellipsis-start', ...middle, 'ellipsis-end', last];
}
