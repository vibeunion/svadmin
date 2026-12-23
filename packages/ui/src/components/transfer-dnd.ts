export interface TransferItem {
  key?: string | number;
  value?: string | number;
  title?: string;
  label?: string;
  description?: string;
  disabled?: boolean;
  [key: string]: unknown;
}

export interface TransferBodyContext {
  direction: 'left' | 'right';
  filteredItems: TransferItem[];
  pagedItems: TransferItem[];
  selectedKeys: (string | number)[];
  disabled: boolean;
  onItemSelect: (key: string | number, selected: boolean) => void;
  onItemSelectAll: (keys: (string | number)[], selected: boolean) => void;
}

export type TransferChangeHandler = (
  nextTargetKeys: (string | number)[],
  direction: 'left' | 'right',
  moveKeys: (string | number)[],
) => void;

export type TransferDropPosition = 'before' | 'after';

export function matchesTransferSearch(
  item: TransferItem,
  query: string,
  filterOption?: ((query: string, item: TransferItem) => boolean) | undefined,
): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;
  if (filterOption) return filterOption(trimmed, item);
  const q = trimmed.toLowerCase();
  const title = (item.title ?? item.label ?? '').toLowerCase();
  return title.includes(q) || Boolean(item.description && item.description.toLowerCase().includes(q));
}

/** 按指针在目标行中的垂直中点，解析应插入到目标之前还是之后。 */
export function resolveTransferDropPosition(
  pointerY: number,
  rowTop: number,
  rowHeight: number,
): TransferDropPosition {
  const safeHeight = rowHeight > 0 ? rowHeight : 1;
  return pointerY - rowTop > safeHeight / 2 ? 'after' : 'before';
}

/** 不可变重排目标键顺序；无效或原地移动时返回原数组。 */
export function reorderTransferTargetKeys<T extends string | number>(
  targetKeys: readonly T[],
  dragKey: T,
  overKey: T,
  position: TransferDropPosition,
): T[] {
  if (dragKey === overKey) return targetKeys as T[];
  if (!targetKeys.includes(dragKey) || !targetKeys.includes(overKey)) return targetKeys as T[];
  const withoutDrag = targetKeys.filter((key) => key !== dragKey);
  const overIndex = withoutDrag.indexOf(overKey);
  const insertIndex = position === 'before' ? overIndex : overIndex + 1;
  return [...withoutDrag.slice(0, insertIndex), dragKey, ...withoutDrag.slice(insertIndex)];
}
