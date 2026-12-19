import type { Row, TableFeatures } from '@tanstack/table-core';
import {
  computeVirtualColumns,
  formatGridRangeAsTsv,
  moveGridCellFocus,
  type GridCellCoord,
  type GridCellRange,
} from '../virtual-window.js';
import { copyTableRecordForKey, resolveRowId } from './auto-table-helpers.js';
import type { TableRecord } from './table-contract.js';

export interface AutoTableVirtualColInput {
  readonly key: string;
  readonly fixed?: 'left' | 'right' | undefined;
  readonly widthPx: number;
}

export interface AutoTableColumnWindowPlan {
  readonly isVirtualized: boolean;
  readonly leftSpacerPx: number;
  readonly rightSpacerPx: number;
  readonly totalWidthPx: number;
  readonly pinnedLeftKeys: ReadonlySet<string>;
  readonly visibleCenterKeys: ReadonlySet<string>;
  readonly pinnedRightKeys: ReadonlySet<string>;
}

export type AutoTableHeaderSlot<THeader> =
  | { readonly id: string; readonly kind: 'column'; readonly header: THeader }
  | { readonly id: string; readonly kind: 'spacer'; readonly side: 'left' | 'right'; readonly widthPx: number };

export type AutoTableBodyCellSlot<TCell> =
  | { readonly key: string; readonly kind: 'cell'; readonly cell: TCell }
  | { readonly key: string; readonly kind: 'spacer'; readonly side: 'left' | 'right'; readonly widthPx: number };

/**
 * 构建 AutoTable 水平列虚拟窗口计划（保留左/右固定列与内置 `_select`/`_expand`/`_actions` 控制列常驻）。
 */
export function buildAutoTableColumnWindow(options: {
  readonly columns: readonly AutoTableVirtualColInput[];
  readonly scrollLeft: number;
  readonly viewportWidth: number;
  readonly enabled: boolean;
  readonly overscan?: number | undefined;
}): AutoTableColumnWindowPlan {
  const widthMap = new Map<string, number>();
  const normalized = options.columns.map((col) => {
    widthMap.set(col.key, col.widthPx);
    const fixed =
      col.fixed
      ?? (col.key === '_select' || col.key === '_expand'
        ? 'left'
        : col.key === '_actions'
          ? 'right'
          : undefined);
    return { key: col.key, fixed };
  });

  const windowResult = computeVirtualColumns({
    columns: normalized,
    getColumnWidthPx: (col) => widthMap.get(col.key) ?? 140,
    scrollLeft: options.scrollLeft,
    viewportWidth: options.viewportWidth,
    enabled: options.enabled,
    ...(options.overscan !== undefined ? { overscan: options.overscan } : {}),
  });

  const pinnedLeftKeys = new Set(windowResult.pinnedLeft.map((c) => c.key));
  const visibleCenterKeys = new Set(windowResult.visibleCenter.map((c) => c.key));
  const pinnedRightKeys = new Set(windowResult.pinnedRight.map((c) => c.key));
  const renderedCount = pinnedLeftKeys.size + visibleCenterKeys.size + pinnedRightKeys.size;
  const isVirtualized =
    options.enabled &&
    (renderedCount < options.columns.length || windowResult.leftSpacerPx > 0 || windowResult.rightSpacerPx > 0);

  return {
    isVirtualized,
    leftSpacerPx: isVirtualized ? windowResult.leftSpacerPx : 0,
    rightSpacerPx: isVirtualized ? windowResult.rightSpacerPx : 0,
    totalWidthPx: windowResult.totalWidthPx,
    pinnedLeftKeys,
    visibleCenterKeys,
    pinnedRightKeys,
  };
}

export function buildVirtualHeaderSlots<THeader extends { readonly column: { readonly id: string } }>(
  headers: readonly THeader[],
  plan: AutoTableColumnWindowPlan,
): AutoTableHeaderSlot<THeader>[] {
  if (!plan.isVirtualized) {
    return headers.map((header) => ({ id: header.column.id, kind: 'column', header }));
  }
  const left: AutoTableHeaderSlot<THeader>[] = [];
  const center: AutoTableHeaderSlot<THeader>[] = [];
  const right: AutoTableHeaderSlot<THeader>[] = [];

  for (const header of headers) {
    const id = header.column.id;
    if (plan.pinnedLeftKeys.has(id)) {
      left.push({ id, kind: 'column', header });
    } else if (plan.visibleCenterKeys.has(id)) {
      center.push({ id, kind: 'column', header });
    } else if (plan.pinnedRightKeys.has(id)) {
      right.push({ id, kind: 'column', header });
    }
  }

  const out: AutoTableHeaderSlot<THeader>[] = [...left];
  if (plan.leftSpacerPx > 0) {
    out.push({
      id: '__virtual_col_spacer_left__',
      kind: 'spacer',
      side: 'left',
      widthPx: plan.leftSpacerPx,
    });
  }
  out.push(...center);
  if (plan.rightSpacerPx > 0) {
    out.push({
      id: '__virtual_col_spacer_right__',
      kind: 'spacer',
      side: 'right',
      widthPx: plan.rightSpacerPx,
    });
  }
  out.push(...right);
  return out;
}

export type AutoTableGroupHeaderSlot<THeader> =
  | { readonly id: string; readonly kind: 'column'; readonly header: THeader; readonly colSpan: number }
  | { readonly id: string; readonly kind: 'spacer'; readonly side: 'left' | 'right'; readonly widthPx: number };

/**
 * 为多级合并表头（`columnGroups` / 多行 `headerGroups`）构建水平列虚拟化槽位，
 * 动态裁剪父级分组表头的 `colSpan` 并在固定列与可见中心窗口之间插入等宽占位列，保持 `<table>` 列栅格严格对齐。
 */
export function buildVirtualGroupHeaderSlots<
  THeader extends {
    readonly id: string;
    readonly colSpan: number;
    readonly isPlaceholder: boolean;
    readonly subHeaders: readonly unknown[];
    readonly column: { readonly id: string; readonly getLeafColumns: () => ReadonlyArray<{ readonly id: string }> };
  },
>(
  headers: readonly THeader[],
  plan: AutoTableColumnWindowPlan,
  isColumnVisible: (id: string) => boolean,
): AutoTableGroupHeaderSlot<THeader>[] {
  if (!plan.isVirtualized) {
    return headers
      .filter((h) => {
        if (h.isPlaceholder) return false;
        return h.subHeaders.length > 0
          ? h.column.getLeafColumns().some((leaf) => isColumnVisible(leaf.id))
          : isColumnVisible(h.column.id);
      })
      .map((header) => ({ id: header.id, kind: 'column', header, colSpan: header.colSpan }));
  }

  const left: AutoTableGroupHeaderSlot<THeader>[] = [];
  const center: AutoTableGroupHeaderSlot<THeader>[] = [];
  const right: AutoTableGroupHeaderSlot<THeader>[] = [];

  for (const header of headers) {
    if (header.isPlaceholder) continue;
    const leaves = header.subHeaders.length > 0
      ? header.column.getLeafColumns().map((l) => l.id).filter(isColumnVisible)
      : (isColumnVisible(header.column.id) ? [header.column.id] : []);
    if (leaves.length === 0) continue;

    const leftSpan = leaves.filter((id) => plan.pinnedLeftKeys.has(id)).length;
    const centerSpan = leaves.filter((id) => plan.visibleCenterKeys.has(id)).length;
    const rightSpan = leaves.filter((id) => plan.pinnedRightKeys.has(id)).length;

    if (leftSpan > 0) left.push({ id: `${header.id}:left`, kind: 'column', header, colSpan: leftSpan });
    if (centerSpan > 0) center.push({ id: header.id, kind: 'column', header, colSpan: centerSpan });
    if (rightSpan > 0) right.push({ id: `${header.id}:right`, kind: 'column', header, colSpan: rightSpan });
  }

  const out: AutoTableGroupHeaderSlot<THeader>[] = [...left];
  if (plan.leftSpacerPx > 0) {
    out.push({ id: '__virtual_col_spacer_left__', kind: 'spacer', side: 'left', widthPx: plan.leftSpacerPx });
  }
  out.push(...center);
  if (plan.rightSpacerPx > 0) {
    out.push({ id: '__virtual_col_spacer_right__', kind: 'spacer', side: 'right', widthPx: plan.rightSpacerPx });
  }
  out.push(...right);
  return out;
}

export function mergeReorderedVirtualColumns(
  fullIds: readonly string[],
  reorderedSlots: ReadonlyArray<{ readonly id: string }>,
): Array<{ id: string }> {
  const nextVisibleIds = reorderedSlots
    .map((slot) => slot.id)
    .filter((id) => !id.startsWith('__virtual_col_spacer_'));
  if (nextVisibleIds.length === fullIds.length) {
    return nextVisibleIds.map((id) => ({ id }));
  }
  const visibleSet = new Set(nextVisibleIds);
  let cursor = 0;
  return fullIds.map((origId) => {
    if (!visibleSet.has(origId)) return { id: origId };
    const replacement = nextVisibleIds[cursor] ?? origId;
    cursor += 1;
    return { id: replacement };
  });
}

export function buildVirtualBodyCellSlots<TCell extends { readonly column: { readonly id: string } }>(
  cells: readonly TCell[],
  plan: AutoTableColumnWindowPlan,
): AutoTableBodyCellSlot<TCell>[] {
  if (!plan.isVirtualized) {
    return cells.map((cell) => ({ key: cell.column.id, kind: 'cell', cell }));
  }
  const left: AutoTableBodyCellSlot<TCell>[] = [];
  const center: AutoTableBodyCellSlot<TCell>[] = [];
  const right: AutoTableBodyCellSlot<TCell>[] = [];

  for (const cell of cells) {
    const id = cell.column.id;
    if (plan.pinnedLeftKeys.has(id)) {
      left.push({ key: id, kind: 'cell', cell });
    } else if (plan.visibleCenterKeys.has(id)) {
      center.push({ key: id, kind: 'cell', cell });
    } else if (plan.pinnedRightKeys.has(id)) {
      right.push({ key: id, kind: 'cell', cell });
    }
  }

  const out: AutoTableBodyCellSlot<TCell>[] = [...left];
  if (plan.leftSpacerPx > 0) {
    out.push({
      key: '__virtual_col_spacer_left__',
      kind: 'spacer',
      side: 'left',
      widthPx: plan.leftSpacerPx,
    });
  }
  out.push(...center);
  if (plan.rightSpacerPx > 0) {
    out.push({
      key: '__virtual_col_spacer_right__',
      kind: 'spacer',
      side: 'right',
      widthPx: plan.rightSpacerPx,
    });
  }
  out.push(...right);
  return out;
}

/**
 * 处理电子表格式单元格键盘焦点漫游、`Shift` 矩形选区扩展与 `Ctrl/Cmd+C` TSV 剪贴板复制。
 */
export function handleAutoTableGridKeydown(options: {
  readonly event: KeyboardEvent;
  readonly enabled: boolean;
  readonly focusedCell: GridCellCoord | null;
  readonly anchorCell: GridCellCoord | null;
  readonly rows: readonly Row<TableFeatures, TableRecord>[];
  readonly primaryKey: string;
  readonly dataColumnIds: readonly string[];
  readonly onCellCopy?: ((tsv: string, range: GridCellRange) => void) | undefined;
}): {
  readonly handled: boolean;
  readonly focusedCell: GridCellCoord | null;
  readonly anchorCell: GridCellCoord | null;
} {
  const { event, enabled, focusedCell, anchorCell, rows, primaryKey, dataColumnIds, onCellCopy } = options;
  if (!enabled || rows.length === 0 || dataColumnIds.length === 0) {
    return { handled: false, focusedCell, anchorCell };
  }

  const targetEl = event.target instanceof HTMLElement ? event.target : null;
  if (
    targetEl &&
    (targetEl.tagName === 'INPUT' ||
      targetEl.tagName === 'TEXTAREA' ||
      targetEl.tagName === 'SELECT' ||
      targetEl.isContentEditable)
  ) {
    return { handled: false, focusedCell, anchorCell };
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c' && focusedCell) {
    const activeRange: GridCellRange = {
      anchor: anchorCell ?? focusedCell,
      focus: focusedCell,
    };
    const records = rows.map((r) => copyTableRecordForKey(r.original, primaryKey));
    const tsv = formatGridRangeAsTsv(records, dataColumnIds, activeRange);
    event.preventDefault();
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(tsv).catch(() => {});
    }
    onCellCopy?.(tsv, activeRange);
    return { handled: true, focusedCell, anchorCell: activeRange.anchor };
  }

  const origin = focusedCell ?? { rowIndex: 0, colIndex: 0 };
  const nextFocus = moveGridCellFocus(origin, event.key, rows.length, dataColumnIds.length);
  if (!nextFocus) {
    return { handled: false, focusedCell, anchorCell };
  }

  event.preventDefault();
  const nextAnchor = event.shiftKey ? (anchorCell ?? origin) : nextFocus;
  return {
    handled: true,
    focusedCell: nextFocus,
    anchorCell: nextAnchor,
  };
}

/**
 * AutoTable 命令式 `scrollTo` 定位辅助函数（抽离自 AutoTable.svelte 以保持主组件行数精简）。
 */
export function scrollAutoTableToTarget(options: {
  readonly target: {
    readonly index?: number | undefined;
    readonly key?: string | number | undefined;
    readonly align?: 'start' | 'center' | 'end' | 'nearest' | undefined;
  };
  readonly displayTableRows: readonly Row<TableFeatures, TableRecord>[];
  readonly primaryKey: string;
  readonly virtual: boolean;
  readonly virtualRowHeight: number;
  readonly virtualMeasuredHeights: Readonly<Record<string, number>>;
  readonly desktopTableEl: HTMLElement | undefined;
  readonly tableRegion: HTMLElement | undefined;
  readonly setVirtualScrollTop: (offsetTop: number) => void;
}): boolean {
  const {
    target,
    displayTableRows,
    primaryKey,
    virtual,
    virtualRowHeight,
    virtualMeasuredHeights,
    desktopTableEl,
    tableRegion,
    setVirtualScrollTop,
  } = options;

  let resolvedIndex = -1;
  if (target.key !== undefined) {
    const needle = String(target.key);
    resolvedIndex = displayTableRows.findIndex(
      (row) => String(resolveRowId(row.original, primaryKey)) === needle,
    );
  } else if (
    typeof target.index === 'number' &&
    Number.isInteger(target.index) &&
    target.index >= 0 &&
    target.index < displayTableRows.length
  ) {
    resolvedIndex = target.index;
  }
  if (resolvedIndex < 0) return false;

  const targetRow = displayTableRows[resolvedIndex];
  const targetKey = targetRow ? String(resolveRowId(targetRow.original, primaryKey)) : undefined;
  const scrollContainer =
    desktopTableEl?.querySelector<HTMLElement>('.svadmin-table-container') ??
    desktopTableEl ??
    tableRegion;

  if (virtual) {
    let offsetTop = 0;
    for (let i = 0; i < resolvedIndex; i += 1) {
      const r = displayTableRows[i];
      const rk = r ? String(resolveRowId(r.original, primaryKey)) : '';
      offsetTop += virtualMeasuredHeights[`${rk}:0`] ?? virtualMeasuredHeights[rk] ?? virtualRowHeight;
    }
    setVirtualScrollTop(offsetTop);
    if (scrollContainer) scrollContainer.scrollTop = offsetTop;
    return true;
  }

  const root = desktopTableEl ?? tableRegion;
  if (root) {
    const rowEl = targetKey
      ? root.querySelector<HTMLElement>(`tbody tr[data-row-id="${CSS.escape(targetKey)}"]`)
      : root.querySelectorAll<HTMLElement>('tbody tr')[resolvedIndex];
    if (rowEl && typeof rowEl.scrollIntoView === 'function') {
      rowEl.scrollIntoView({ block: target.align ?? 'nearest' });
    }
  }
  return true;
}
