export interface AutoTableColumnLayoutState {
  readonly widths: Record<string, number>;
  readonly order: readonly string[];
}

export const DEFAULT_COLUMN_MIN_WIDTH = 64;
export const DEFAULT_COLUMN_MAX_WIDTH = 960;
export const COLUMN_LAYOUT_STORAGE_PREFIX = 'svadmin:autotable:col-layout:';

let activeDraggedColumnId: string | undefined;

function toFiniteNumber(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

export function clampColumnWidth(
  width: number,
  minWidth = DEFAULT_COLUMN_MIN_WIDTH,
  maxWidth = DEFAULT_COLUMN_MAX_WIDTH,
): number {
  const min = Math.max(1, toFiniteNumber(minWidth, DEFAULT_COLUMN_MIN_WIDTH));
  const max = Math.max(min, toFiniteNumber(maxWidth, DEFAULT_COLUMN_MAX_WIDTH));
  const raw = toFiniteNumber(width, min);
  return Math.round(Math.min(max, Math.max(min, raw)));
}

function escapeSelectorValue(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/["\\]/g, '\\$&');
}

function estimateTextWidth(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.length * 8 + 32;
}

function measureCellWidth(element: Element): number {
  const textWidth = estimateTextWidth(element.textContent ?? '');
  const scrollWidth = 'scrollWidth' in element && typeof element.scrollWidth === 'number' ? element.scrollWidth : 0;
  const rectWidth = typeof element.getBoundingClientRect === 'function'
    ? element.getBoundingClientRect().width
    : 0;
  const measured = Math.max(scrollWidth > 0 ? scrollWidth + 24 : 0, rectWidth > 0 ? rectWidth + 16 : 0);
  return Math.max(measured, textWidth);
}

export function estimateAutoFitColumnWidth(
  tableEl: HTMLElement | null,
  columnId: string,
  minWidth = DEFAULT_COLUMN_MIN_WIDTH,
  maxWidth = DEFAULT_COLUMN_MAX_WIDTH,
): number {
  const escaped = escapeSelectorValue(columnId);
  const selectors = [
    `th[data-svadmin-field="${escaped}"]`,
    `th[data-column-id="${escaped}"]`,
    `[data-column-id="${escaped}"]`,
    `td[data-svadmin-field="${escaped}"]`,
    `td[data-column-id="${escaped}"]`,
  ];
  if (!tableEl) {
    return clampColumnWidth(estimateTextWidth(columnId), minWidth, maxWidth);
  }
  const cells = new Set<Element>();
  for (const selector of selectors) {
    const matches = tableEl.querySelectorAll(selector);
    for (const node of matches) {
      if (node.closest('[hidden], [aria-hidden="true"]')) continue;
      cells.add(node);
    }
  }
  let widest = 0;
  for (const cell of cells) {
    widest = Math.max(widest, measureCellWidth(cell));
  }
  if (widest === 0) {
    const tableText = tableEl.textContent ?? '';
    const headerFallback = tableText.includes(columnId) ? estimateTextWidth(columnId) : estimateTextWidth(columnId);
    widest = headerFallback;
  }
  return clampColumnWidth(widest, minWidth, maxWidth);
}

export function reorderColumnIds(
  currentOrder: readonly string[],
  fromColumnId: string,
  toColumnId: string,
): string[] {
  const next = [...currentOrder];
  if (fromColumnId === toColumnId) return next;
  const fromIndex = next.indexOf(fromColumnId);
  const toIndex = next.indexOf(toColumnId);
  if (fromIndex < 0 || toIndex < 0) return next;
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) return next;
  next.splice(toIndex, 0, moved);
  return next;
}

export function resolveColumnLayoutStorageKey(
  columnLayoutStorageKey: string | undefined,
  savedViewsStorageKey?: string | undefined,
): string | undefined {
  const explicit = typeof columnLayoutStorageKey === 'string' ? columnLayoutStorageKey.trim() : '';
  if (explicit) return explicit;
  const fallback = typeof savedViewsStorageKey === 'string' ? savedViewsStorageKey.trim() : '';
  return fallback || undefined;
}

export function loadPersistedColumnLayout(
  storageKey: string | undefined,
): AutoTableColumnLayoutState {
  const empty: AutoTableColumnLayoutState = { widths: {}, order: [] };
  if (!storageKey || typeof window === 'undefined') return empty;
  try {
    const store = window.localStorage;
    const raw = store.getItem(`${COLUMN_LAYOUT_STORAGE_PREFIX}${storageKey}`);
    if (!raw) return empty;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return empty;
    const record = parsed as Record<string, unknown>;
    const widths: Record<string, number> = {};
    const rawWidths = record['widths'];
    if (rawWidths && typeof rawWidths === 'object' && !Array.isArray(rawWidths)) {
      for (const [columnId, value] of Object.entries(rawWidths as Record<string, unknown>)) {
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
          widths[columnId] = clampColumnWidth(value, 1, DEFAULT_COLUMN_MAX_WIDTH);
        }
      }
    }
    const rawOrder = record['order'];
    const order = Array.isArray(rawOrder)
      ? rawOrder.filter((item): item is string => typeof item === 'string' && item.length > 0)
      : [];
    return { widths, order };
  } catch {
    return empty;
  }
}

export function savePersistedColumnLayout(
  storageKey: string | undefined,
  state: AutoTableColumnLayoutState,
): void {
  if (!storageKey || typeof window === 'undefined') return;
  try {
    const existing = loadPersistedColumnLayout(storageKey);
    const widths: Record<string, number> = { ...existing.widths };
    for (const [columnId, width] of Object.entries(state.widths)) {
      if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
        widths[columnId] = clampColumnWidth(width, 1, DEFAULT_COLUMN_MAX_WIDTH);
      }
    }
    const order = state.order.length > 0 ? [...state.order] : [...existing.order];
    window.localStorage.setItem(
      `${COLUMN_LAYOUT_STORAGE_PREFIX}${storageKey}`,
      JSON.stringify({ widths, order }),
    );
  } catch {
    // 本地存储不可用时仅保留内存状态。
  }
}

export function resolveColumnResizeUpdate(
  columnId: string,
  requestedWidth: number,
  currentWidths: Readonly<Record<string, number>>,
  limits?: { minWidth?: number | undefined; maxWidth?: number | undefined },
): { width: number; widths: Record<string, number> } {
  const width = clampColumnWidth(requestedWidth, limits?.minWidth, limits?.maxWidth);
  return { width, widths: { ...currentWidths, [columnId]: width } };
}

export function resolveColumnReorderUpdate(
  currentOrder: readonly string[],
  fromColumnId: string,
  toColumnId: string,
): { order: string[]; columns: Array<{ id: string }> } | null {
  if (fromColumnId === toColumnId) return null;
  if (!currentOrder.includes(fromColumnId) || !currentOrder.includes(toColumnId)) return null;
  const order = reorderColumnIds(currentOrder, fromColumnId, toColumnId);
  return { order, columns: order.map((id) => ({ id })) };
}

export function applyPersistedColumnLayout(
  storageKey: string | undefined,
  currentSizing: Readonly<Record<string, number>>,
  knownColumnIds: readonly string[],
  applySizing: (next: Record<string, number>) => void,
  applyOrder: (next: Array<{ id: string }>) => void,
): void {
  if (!storageKey) return;
  const loaded = loadPersistedColumnLayout(storageKey);
  const known = new Set(knownColumnIds);
  const widthEntries = Object.entries(loaded.widths).filter(([id]) => known.size === 0 || known.has(id));
  if (widthEntries.length > 0) {
    applySizing({ ...currentSizing, ...Object.fromEntries(widthEntries) });
  }
  const validOrder = loaded.order.filter((id) => known.size === 0 || known.has(id));
  if (validOrder.length > 0) {
    applyOrder(validOrder.map((id) => ({ id })));
  }
}

export function beginColumnDrag(columnId: string): void {
  activeDraggedColumnId = columnId;
}

export function readDraggedColumnId(fallback?: string | null): string | undefined {
  if (activeDraggedColumnId) return activeDraggedColumnId;
  if (typeof fallback === 'string' && fallback.length > 0) return fallback;
  return undefined;
}

export function clearColumnDrag(): void {
  activeDraggedColumnId = undefined;
}
