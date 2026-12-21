// Page buttons for a long list: the first and last page, the current page and
// one page either side of it, with "gap" markers for skipped pages. Short
// lists show every page. Example for page 6 of 25: 1 … 5 6 7 … 25.
export function paginationItems(current, total, around = 1) {
  if (total <= 2 * around + 5) return Array.from({ length: total }, (_, index) => index + 1);
  let start = Math.max(2, Math.min(current - around, total - 2 * around - 2));
  let end = Math.min(total - 1, Math.max(current + around, 2 * around + 3));
  // A "…" that would hide a single page shows that page instead.
  if (start === 3) start = 2;
  if (end === total - 2) end = total - 1;
  const items = [1];
  if (start > 2) items.push("gap-start");
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < total - 1) items.push("gap-end");
  items.push(total);
  return items;
}
