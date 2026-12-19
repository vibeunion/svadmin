/**
 * 无头一维/二维（行 + 列）虚拟滚动窗口、动态行高前缀和二分检索与网格键盘选区漫游原语。
 *
 * 用于支撑 10,000+ 行 × 50~200+ 列超宽中后台数据表、动态高度行虚拟化及方向键单元格焦点漫游与区域 TSV 复制。
 */

export interface VirtualRangeInput {
  readonly count: number;
  readonly scrollOffset: number;
  readonly viewportSize: number;
  readonly defaultItemSize: number;
  readonly overscan?: number;
  /** 可选动态行高函数；未提供时走 O(1) 等高计算，提供时走 O(log N) 前缀和二分检索。 */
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

function clampSize(raw: number, fallback: number, min = 16, max = 2000): number {
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  return Math.min(max, Math.max(min, Math.floor(raw)));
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

  const baseSize = clampSize(input.defaultItemSize, 40);
  const viewport = clampSize(input.viewportSize, 360, 16, 8000);
  const overscan = Math.max(0, Math.min(100, Math.trunc(input.overscan ?? 4)));

  if (!input.getItemSize) {
    const totalSize = count * baseSize;
    const scroll = Math.min(Math.max(0, Number.isFinite(input.scrollOffset) ? input.scrollOffset : 0), Math.max(0, totalSize - viewport));
    const startIndex = Math.max(0, Math.floor(scroll / baseSize) - overscan);
    const endIndex = Math.min(count, Math.ceil((scroll + viewport) / baseSize) + overscan);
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

  const offsets = new Float64Array(count + 1);
  for (let i = 0; i < count; i += 1) {
    const sz = clampSize(input.getItemSize(i), baseSize);
    offsets[i + 1] = (offsets[i] ?? 0) + sz;
  }
  const totalSize = offsets[count] ?? 0;
  const scroll = Math.min(Math.max(0, Number.isFinite(input.scrollOffset) ? input.scrollOffset : 0), Math.max(0, totalSize - viewport));
  const targetEnd = scroll + viewport;

  // 二分查找首个 end > scroll 的索引
  let lo = 0;
  let hi = count - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((offsets[mid + 1] ?? 0) <= scroll) lo = mid + 1;
    else hi = mid;
  }
  const startIndex = Math.max(0, lo - overscan);

  let endLo = lo;
  let endHi = count;
  while (endLo < endHi) {
    const mid = (endLo + endHi) >>> 1;
    if ((offsets[mid] ?? 0) < targetEnd) endLo = mid + 1;
    else endHi = mid;
  }
  const endIndex = Math.min(count, endLo + overscan);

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

  const pinnedLeft: TCol[] = [];
  const center: TCol[] = [];
  const pinnedRight: TCol[] = [];

  let leftPinnedWidth = Math.max(0, leadingFixedOffsetPx);
  let rightPinnedWidth = 0;

  for (const col of columns) {
    const w = clampSize(getColumnWidthPx(col), 140, 32, 2400);
    if (col.fixed === 'left') {
      pinnedLeft.push(col);
      leftPinnedWidth += w;
    } else if (col.fixed === 'right') {
      pinnedRight.push(col);
      rightPinnedWidth += w;
    } else {
      center.push(col);
    }
  }

  const centerRange = computeVirtualRange({
    count: center.length,
    scrollOffset: Math.max(0, scrollLeft),
    viewportSize: Math.max(120, viewportWidth - leftPinnedWidth - rightPinnedWidth),
    defaultItemSize: 140,
    overscan,
    getItemSize: (idx) => {
      const c = center[idx];
      return c ? clampSize(getColumnWidthPx(c), 140, 32, 2400) : 140;
    },
  });

  if (!enabled || center.length <= 12) {
    return {
      pinnedLeft,
      visibleCenter: center,
      pinnedRight,
      renderColumns: [...pinnedLeft, ...center, ...pinnedRight],
      leftSpacerPx: 0,
      rightSpacerPx: 0,
      totalWidthPx: leftPinnedWidth + centerRange.totalSize + rightPinnedWidth,
    };
  }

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
