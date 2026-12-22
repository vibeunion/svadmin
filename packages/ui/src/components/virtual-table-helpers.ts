import type { VirtualTableSortState } from './VirtualTable.svelte';

export interface VirtualTreeFlatEntry {
  readonly item: Record<string, unknown>;
  readonly key: string;
  readonly rawId: string | number;
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly expanded: boolean;
}

export type VirtualTableSummaryProp =
  | Readonly<Record<string, string | number>>
  | ((items: readonly Record<string, unknown>[]) => Readonly<Record<string, string | number>>);

function isObjectRecordArray(value: unknown): value is readonly Record<string, unknown>[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((entry) => entry !== null && typeof entry === 'object' && !Array.isArray(entry))
  );
}

function isValidRowId(id: unknown): id is string | number {
  return typeof id === 'string' || (typeof id === 'number' && Number.isFinite(id));
}

export function collectExpandableVirtualRowKeys(
  items: readonly Record<string, unknown>[],
  rowKey: string,
  childrenColumnName: string,
  maxDepth = 12,
): (string | number)[] {
  if (!childrenColumnName) return [];
  const collected: (string | number)[] = [];
  const seen = new Set<string | number>();

  function walk(nodes: readonly Record<string, unknown>[], depth: number, pathPrefix: string): void {
    if (depth >= maxDepth) return;
    nodes.forEach((node, idx) => {
      const rawChildren = node[childrenColumnName];
      if (!isObjectRecordArray(rawChildren)) return;
      const rawIdCandidate = node[rowKey];
      const rawId: string | number = isValidRowId(rawIdCandidate)
        ? rawIdCandidate
        : `${pathPrefix}${idx}`;
      if (!seen.has(rawId)) {
        seen.add(rawId);
        collected.push(rawId);
      }
      walk(rawChildren, depth + 1, `${pathPrefix}${idx}.`);
    });
  }

  walk(items, 0, 'tree:');
  return collected;
}

export interface FlattenVirtualTreeRowsOptions {
  readonly items: readonly Record<string, unknown>[];
  readonly rowKey: string;
  readonly childrenColumnName: string | undefined;
  readonly expandedKeySet: ReadonlySet<string | number>;
  readonly sort: VirtualTableSortState | undefined;
  readonly sortableKeys: ReadonlySet<string>;
  readonly maxDepth?: number;
}

export interface FlattenVirtualTreeRowsResult {
  readonly entries: readonly VirtualTreeFlatEntry[];
  readonly hasInvalidKeys: boolean;
}

function sortSiblingNodes(
  nodes: readonly Record<string, unknown>[],
  activeSort: VirtualTableSortState | undefined,
  sortableKeys: ReadonlySet<string>,
): readonly Record<string, unknown>[] {
  if (!activeSort || !sortableKeys.has(activeSort.key)) return nodes;
  return [...nodes].sort((a, b) => {
    const av = a[activeSort.key];
    const bv = b[activeSort.key];
    if (av === bv) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    const cmp =
      typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv));
    return activeSort.direction === 'desc' ? -cmp : cmp;
  });
}

/**
 * 将平铺或树形分层数据按当前展开状态与列排序规则展开为一维虚拟滚动窗口条目，
 * 同时校验行键合法性与唯一性。
 */
export function flattenVirtualTreeRows(
  options: FlattenVirtualTreeRowsOptions,
): FlattenVirtualTreeRowsResult {
  const {
    items,
    rowKey,
    childrenColumnName,
    expandedKeySet,
    sort,
    sortableKeys,
    maxDepth = 12,
  } = options;

  const seenKeys = new Set<string>();
  let hasInvalidKeys = false;

  // 先校验顶层行键，保持与平铺 VirtualTable 完全一致的重复/非法键告警语义
  for (const [index, item] of items.entries()) {
    const id = item[rowKey];
    if (id != null && !isValidRowId(id)) {
      hasInvalidKeys = true;
      break;
    }
    const topKey = id == null ? `index:${index}` : `${typeof id}:${id}`;
    if (seenKeys.has(topKey)) {
      hasInvalidKeys = true;
      break;
    }
    seenKeys.add(topKey);
  }

  if (hasInvalidKeys) {
    return { entries: [], hasInvalidKeys: true };
  }

  const emittedKeys = new Set<string>();
  const entries: VirtualTreeFlatEntry[] = [];

  function visit(
    nodes: readonly Record<string, unknown>[],
    depth: number,
    pathPrefix: string,
  ): void {
    const ordered = sortSiblingNodes(nodes, sort, sortableKeys);
    ordered.forEach((node, idx) => {
      const id = node[rowKey];
      if (depth > 0 && id != null && !isValidRowId(id)) {
        hasInvalidKeys = true;
        return;
      }
      const rawId: string | number = isValidRowId(id)
        ? id
        : depth === 0
          ? items.indexOf(node)
          : `${pathPrefix}${idx}`;
      const baseKey = id == null ? `index:${pathPrefix}${idx}` : `${typeof id}:${id}`;
      const uniqueKey = emittedKeys.has(baseKey) ? `${baseKey}@${pathPrefix}${idx}` : baseKey;
      emittedKeys.add(uniqueKey);

      const rawChildren =
        childrenColumnName && depth < maxDepth ? node[childrenColumnName] : undefined;
      const hasChildren = isObjectRecordArray(rawChildren);
      const expanded = hasChildren && expandedKeySet.has(rawId);

      entries.push({
        item: node,
        key: uniqueKey,
        rawId,
        depth,
        hasChildren,
        expanded,
      });

      if (expanded && isObjectRecordArray(rawChildren)) {
        visit(rawChildren, depth + 1, `${pathPrefix}${idx}.`);
      }
    });
  }

  visit(items, 0, '');
  if (hasInvalidKeys) {
    return { entries: [], hasInvalidKeys: true };
  }
  return { entries, hasInvalidKeys: false };
}

/**
 * 解析吸底汇总行映射，支持静态字典或基于当前全量数据的动态聚合回调。
 */
export function resolveVirtualSummaryCells(
  summary: VirtualTableSummaryProp | undefined,
  items: readonly Record<string, unknown>[],
): Readonly<Record<string, string | number>> | null {
  if (!summary) return null;
  const resolved = typeof summary === 'function' ? summary(items) : summary;
  if (!resolved || typeof resolved !== 'object') return null;
  return resolved;
}

export function bindVirtualColumnResize(
  event: PointerEvent | MouseEvent,
  options: {
    readonly startWidth: number;
    readonly minWidth: number;
    readonly onWidth: (width: number) => void;
    readonly onEnd: () => void;
  },
): void {
  event.preventDefault();
  event.stopPropagation();
  if (typeof window === 'undefined') return;
  const startX = event.clientX;
  const minW = Math.max(48, options.minWidth);
  const onMove = (moveEvent: PointerEvent | MouseEvent) => {
    options.onWidth(Math.min(1200, Math.max(minW, Math.round(options.startWidth + (moveEvent.clientX - startX)))));
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    options.onEnd();
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

export function readVirtualColumnWidthsFromStorage(storageKey: string | undefined): Record<string, number> | null {
  if (!storageKey || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const hydrated: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 24 && v <= 2400) {
        hydrated[k] = Math.round(v);
      }
    }
    return hydrated;
  } catch {
    return null;
  }
}

export function persistVirtualColumnWidthsToStorage(
  storageKey: string | undefined,
  widths: Readonly<Record<string, number>>,
): void {
  if (!storageKey || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(widths));
  } catch {
    // Ignore storage quota or private mode errors.
  }
}
