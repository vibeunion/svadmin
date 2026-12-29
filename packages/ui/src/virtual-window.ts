/**
 * 无头一维/二维（行 + 列）虚拟滚动窗口、动态行高前缀和二分检索与网格键盘选区漫游原语。
 *
 * 基于 `@tanstack/virtual-core`（`memo` / `defaultRangeExtractor`）与 `WeakMap` 前缀和索引缓存，
 * 消除滚动帧上的 O(N) `Float64Array` 重复分配及 [16, 2000] px 硬截断。
 */
import { defaultRangeExtractor, memo } from '@tanstack/virtual-core';

export interface VirtualRangeInput {
  readonly count: number;
  readonly scrollOffset: number;
  readonly viewportSize: number;
  readonly defaultItemSize: number;
  readonly overscan?: number;
  /** 可选动态行高函数；未提供时走 O(1) 等高计算，提供时走缓存前缀和 + O(log N) 二分检索。 */
  readonly getItemSize?: ((index: number) => number) | undefined;
}

export interface VirtualRangeItem {
  readonly index: number;
  readonly start: number;
  readonly size: number;
  readonly end: number;
}

export interface VirtualRangeResult {
  readonly totalSize: number;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly beforeSpacer: number;
  readonly afterSpacer: number;
  readonly items: readonly VirtualRangeItem[];
}

/** 仅过滤非正数或 NaN/Infinity，不再施加 [16, 2000] 硬上限/下限截断。 */
function sanitizePositiveSize(raw: number, fallback: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  return raw;
}

type PrefixResolver = (count: number, baseSize: number) => Float64Array;

const itemSizePrefixCache = new WeakMap<(index: number) => number, PrefixResolver>();

function resolvePrefixOffsets(
  getItemSize: (index: number) => number,
  count: number,
  baseSize: number,
): Float64Array {
  let getMemoized = itemSizePrefixCache.get(getItemSize);
  if (!getMemoized) {
    let latestCount = count;
    let latestBase = baseSize;
    const memoFn = memo(
      () => [latestCount, latestBase] as [number, number],
      (c: number, base: number) => {
        const offsets = new Float64Array(c + 1);
        for (let i = 0; i < c; i += 1) {
          offsets[i + 1] = (offsets[i] ?? 0) + sanitizePositiveSize(getItemSize(i), base);
        }
        return offsets;
      },
      { key: false },
    );
    getMemoized = (c: number, base: number) => {
      latestCount = c;
      latestBase = base;
      return memoFn();
    };
    itemSizePrefixCache.set(getItemSize, getMemoized);
  }
  return getMemoized(count, baseSize);
}

function computeRangeFromOffsets(
  offsets: Float64Array,
  count: number,
  baseSize: number,
  scrollOffset: number,
  viewport: number,
  overscan: number,
): VirtualRangeResult {
  const totalSize = offsets[count] ?? 0;
  const scroll = Math.min(
    Math.max(0, Number.isFinite(scrollOffset) ? scrollOffset : 0),
    Math.max(0, totalSize - viewport),
  );
  const targetEnd = scroll + viewport;

  // 二分查找首个 end > scroll 的可见起始索引
  let lo = 0;
  let hi = count - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((offsets[mid + 1] ?? 0) <= scroll) lo = mid + 1;
    else hi = mid;
  }

  // 二分查找首个 start >= targetEnd 的可见上界索引
  let endLo = lo;
  let endHi = count;
  while (endLo < endHi) {
    const mid = (endLo + endHi) >>> 1;
    if ((offsets[mid] ?? 0) < targetEnd) endLo = mid + 1;
    else endHi = mid;
  }

  const indices = defaultRangeExtractor({
    startIndex: lo,
    endIndex: Math.max(lo, endLo - 1),
    overscan,
    count,
  });
  const startIndex = indices[0] ?? Math.max(0, lo - overscan);
  const lastInclusive = indices[indices.length - 1];
  const endIndex = lastInclusive !== undefined ? lastInclusive + 1 : Math.min(count, endLo + overscan);

  const items: VirtualRangeItem[] = [];
  for (let i = startIndex; i < endIndex; i += 1) {
    const start = offsets[i] ?? 0;
    const end = offsets[i + 1] ?? start + baseSize;
    items.push({ index: i, start, size: end - start, end });
  }
  const beforeSpacer = offsets[startIndex] ?? 0;
  const afterSpacer = Math.max(0, totalSize - (offsets[endIndex] ?? totalSize));
  return {
    totalSize,
    startIndex,
    endIndex,
    beforeSpacer,
    afterSpacer,
    items,
  };
}

export function computeVirtualRange(input: VirtualRangeInput): VirtualRangeResult {
  const count = Math.max(0, Math.trunc(input.count));
  if (count === 0) {
    return {
      totalSize: 0,
      startIndex: 0,
      endIndex: 0,
      beforeSpacer: 0,
      afterSpacer: 0,
      items: [],
    };
  }

  const baseSize = sanitizePositiveSize(input.defaultItemSize, 40);
  const viewport = sanitizePositiveSize(input.viewportSize, 360);
  const overscan = Math.max(0, Math.min(100, Math.trunc(input.overscan ?? 4)));

  if (!input.getItemSize) {
    const totalSize = count * baseSize;
    const scroll = Math.min(
      Math.max(0, Number.isFinite(input.scrollOffset) ? input.scrollOffset : 0),
      Math.max(0, totalSize - viewport),
    );
    const visibleStart = Math.min(count - 1, Math.max(0, Math.floor(scroll / baseSize)));
    const visibleEnd = Math.min(
      count - 1,
      Math.max(visibleStart, Math.ceil((scroll + viewport) / baseSize) - 1),
    );
    const indices = defaultRangeExtractor({
      startIndex: visibleStart,
      endIndex: visibleEnd,
      overscan,
      count,
    });
    const startIndex = indices[0] ?? 0;
    const lastInclusive = indices[indices.length - 1];
    const endIndex = lastInclusive !== undefined ? lastInclusive + 1 : 0;

    const items: VirtualRangeItem[] = [];
    for (let i = startIndex; i < endIndex; i += 1) {
      const start = i * baseSize;
      items.push({ index: i, start, size: baseSize, end: start + baseSize });
    }
    const firstStart = startIndex * baseSize;
    const lastEnd = endIndex * baseSize;
    return {
      totalSize,
      startIndex,
      endIndex,
      beforeSpacer: firstStart,
      afterSpacer: Math.max(0, totalSize - lastEnd),
      items,
    };
  }

  const offsets = resolvePrefixOffsets(input.getItemSize, count, baseSize);
  return computeRangeFromOffsets(offsets, count, baseSize, input.scrollOffset, viewport, overscan);
}

export interface VirtualizableColumnLike {
  readonly key: string;
  readonly fixed?: 'left' | 'right' | undefined;
}

export interface VirtualColumnWindow<TCol extends VirtualizableColumnLike> {
  readonly pinnedLeft: readonly TCol[];
  readonly visibleCenter: readonly TCol[];
  readonly pinnedRight: readonly TCol[];
  readonly renderColumns: readonly TCol[];
  readonly leftSpacerPx: number;
  readonly rightSpacerPx: number;
  readonly totalWidthPx: number;
}

interface CachedColumnPartition {
  readonly pinnedLeft: VirtualizableColumnLike[];
  readonly center: VirtualizableColumnLike[];
  readonly pinnedRight: VirtualizableColumnLike[];
  readonly leftPinnedBaseWidth: number;
  readonly rightPinnedWidth: number;
  readonly centerOffsets: Float64Array;
}

const columnLayoutCache = new WeakMap<
  readonly VirtualizableColumnLike[],
  WeakMap<object, CachedColumnPartition>
>();

export function computeVirtualColumns<TCol extends VirtualizableColumnLike>(options: {
  readonly columns: readonly TCol[];
  readonly getColumnWidthPx: (col: TCol) => number;
  readonly scrollLeft: number;
  readonly viewportWidth: number;
  readonly enabled?: boolean;
  readonly overscan?: number;
  readonly leadingFixedOffsetPx?: number;
}): VirtualColumnWindow<TCol> {
  const {
    columns,
    getColumnWidthPx,
    scrollLeft,
    viewportWidth,
    enabled = true,
    overscan = 2,
    leadingFixedOffsetPx = 0,
  } = options;

  let byWidthFn = columnLayoutCache.get(columns);
  if (!byWidthFn) {
    byWidthFn = new WeakMap();
    columnLayoutCache.set(columns, byWidthFn);
  }

  let partition = byWidthFn.get(getColumnWidthPx);
  if (!partition) {
    const pinnedLeftInit: VirtualizableColumnLike[] = [];
    const centerInit: VirtualizableColumnLike[] = [];
    const pinnedRightInit: VirtualizableColumnLike[] = [];
    let leftBase = 0;
    let rightW = 0;

    for (const col of columns) {
      const w = sanitizePositiveSize(getColumnWidthPx(col), 140);
      if (col.fixed === 'left') {
        pinnedLeftInit.push(col);
        leftBase += w;
      } else if (col.fixed === 'right') {
        pinnedRightInit.push(col);
        rightW += w;
      } else {
        centerInit.push(col);
      }
    }

    const centerOffsets = new Float64Array(centerInit.length + 1);
    for (let i = 0; i < centerInit.length; i += 1) {
      const col = centerInit[i] as TCol | undefined;
      const w = col ? sanitizePositiveSize(getColumnWidthPx(col), 140) : 140;
      centerOffsets[i + 1] = (centerOffsets[i] ?? 0) + w;
    }

    partition = {
      pinnedLeft: pinnedLeftInit,
      center: centerInit,
      pinnedRight: pinnedRightInit,
      leftPinnedBaseWidth: leftBase,
      rightPinnedWidth: rightW,
      centerOffsets,
    };
    byWidthFn.set(getColumnWidthPx, partition);
  }

  const pinnedLeft = partition.pinnedLeft as TCol[];
  const center = partition.center as TCol[];
  const pinnedRight = partition.pinnedRight as TCol[];
  const leftPinnedWidth = Math.max(0, leadingFixedOffsetPx) + partition.leftPinnedBaseWidth;
  const rightPinnedWidth = partition.rightPinnedWidth;
  const centerTotalWidth = partition.centerOffsets[center.length] ?? 0;

  if (!enabled || center.length <= 12) {
    return {
      pinnedLeft,
      visibleCenter: center,
      pinnedRight,
      renderColumns: [...pinnedLeft, ...center, ...pinnedRight],
      leftSpacerPx: 0,
      rightSpacerPx: 0,
      totalWidthPx: leftPinnedWidth + centerTotalWidth + rightPinnedWidth,
    };
  }

  const centerRange = computeRangeFromOffsets(
    partition.centerOffsets,
    center.length,
    140,
    Math.max(0, scrollLeft),
    Math.max(1, sanitizePositiveSize(viewportWidth, 360) - leftPinnedWidth - rightPinnedWidth),
    Math.max(0, Math.min(100, Math.trunc(overscan))),
  );

  const visibleCenter = center.slice(centerRange.startIndex, centerRange.endIndex);
  return {
    pinnedLeft,
    visibleCenter,
    pinnedRight,
    renderColumns: [...pinnedLeft, ...visibleCenter, ...pinnedRight],
    leftSpacerPx: centerRange.beforeSpacer,
    rightSpacerPx: centerRange.afterSpacer,
    totalWidthPx: leftPinnedWidth + centerRange.totalSize + rightPinnedWidth,
  };
}

export interface GridCellCoord {
  readonly rowIndex: number;
  readonly colIndex: number;
}

export interface GridCellRange {
  readonly anchor: GridCellCoord;
  readonly focus: GridCellCoord;
}

export function normalizeGridCellRange(range: GridCellRange): {
  readonly minRow: number;
  readonly maxRow: number;
  readonly minCol: number;
  readonly maxCol: number;
} {
  return {
    minRow: Math.min(range.anchor.rowIndex, range.focus.rowIndex),
    maxRow: Math.max(range.anchor.rowIndex, range.focus.rowIndex),
    minCol: Math.min(range.anchor.colIndex, range.focus.colIndex),
    maxCol: Math.max(range.anchor.colIndex, range.focus.colIndex),
  };
}

export function isCellInGridRange(range: GridCellRange | null, rowIndex: number, colIndex: number): boolean {
  if (!range) return false;
  const bounds = normalizeGridCellRange(range);
  return (
    rowIndex >= bounds.minRow &&
    rowIndex <= bounds.maxRow &&
    colIndex >= bounds.minCol &&
    colIndex <= bounds.maxCol
  );
}

export function moveGridCellFocus(
  current: GridCellCoord,
  key: string,
  rowCount: number,
  colCount: number,
  pageRows = 10,
): GridCellCoord | null {
  if (rowCount <= 0 || colCount <= 0) return null;
  let nextRow = current.rowIndex;
  let nextCol = current.colIndex;

  switch (key) {
    case 'ArrowDown':
      nextRow += 1;
      break;
    case 'ArrowUp':
      nextRow -= 1;
      break;
    case 'ArrowRight':
      nextCol += 1;
      break;
    case 'ArrowLeft':
      nextCol -= 1;
      break;
    case 'PageDown':
      nextRow += Math.max(1, pageRows);
      break;
    case 'PageUp':
      nextRow -= Math.max(1, pageRows);
      break;
    case 'Home':
      nextCol = 0;
      break;
    case 'End':
      nextCol = colCount - 1;
      break;
    default:
      return null;
  }

  return {
    rowIndex: Math.max(0, Math.min(rowCount - 1, nextRow)),
    colIndex: Math.max(0, Math.min(colCount - 1, nextCol)),
  };
}

export function formatGridRangeAsTsv(
  rows: readonly Record<string, unknown>[],
  columnKeys: readonly string[],
  range: GridCellRange,
): string {
  const bounds = normalizeGridCellRange(range);
  const lines: string[] = [];
  for (let r = bounds.minRow; r <= bounds.maxRow && r < rows.length; r += 1) {
    const row = rows[r];
    if (!row) continue;
    const cells: string[] = [];
    for (let c = bounds.minCol; c <= bounds.maxCol && c < columnKeys.length; c += 1) {
      const colKey = columnKeys[c];
      const raw = colKey ? row[colKey] : undefined;
      const str = raw === null || raw === undefined
        ? ''
        : typeof raw === 'object'
          ? JSON.stringify(raw)
          : String(raw);
      cells.push(str.replace(/[\t\r\n]+/gu, ' '));
    }
    lines.push(cells.join('\t'));
  }
  return lines.join('\n');
}
