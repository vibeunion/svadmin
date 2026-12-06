export type ListPaginationItem = number | 'ellipsis';
export type ListPaginationSlot = number | 'prev-jump' | 'next-jump';

/** Stable compact page list for desktop list footers. */
export function listPaginationItems(page: number, totalPages: number, maxVisible = 7): ListPaginationItem[] {
  const total = Math.max(1, Math.trunc(totalPages));
  const current = Math.min(Math.max(1, Math.trunc(page)), total);
  if (total <= maxVisible) return Array.from({ length: total }, (_, index) => index + 1);
  const items: ListPaginationItem[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push('ellipsis');
  for (let value = start; value <= end; value += 1) items.push(value);
  if (end < total - 1) items.push('ellipsis');
  items.push(total);
  return items;
}

export function listPaginationSlots(page: number, totalPages: number, bufferSize = 1): ListPaginationSlot[] {
  const total = Math.max(1, Math.trunc(totalPages));
  const current = Math.min(Math.max(1, Math.trunc(page)), total);
  const safeBuffer = Math.max(1, Math.trunc(bufferSize));
  const maxVisible = safeBuffer * 2 + 5;
  if (total <= maxVisible) return Array.from({ length: total }, (_, index) => index + 1);
  const items: ListPaginationSlot[] = [1];
  const start = Math.max(2, current - safeBuffer);
  const end = Math.min(total - 1, current + safeBuffer);
  if (start > 2) items.push('prev-jump');
  for (let value = start; value <= end; value += 1) items.push(value);
  if (end < total - 1) items.push('next-jump');
  items.push(total);
  return items;
}
