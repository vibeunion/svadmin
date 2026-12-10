import type { Snippet } from 'svelte';
import type { CrudOperator, FieldDefinition, Filter } from '@svadmin/core';
import type { ColumnDef, ColumnPinningState, TableFeatures } from '@tanstack/svelte-table';
import type { SavedListViewColumnPinning } from './saved-list-views.js';
import { tableRowKey, type TableRecord } from './table-contract.js';
import type { ListStateSnapshot } from './list-state.svelte.js';
import type { AutoTableColumnField, AutoTableColumnsStateConfig } from './auto-table-types.js';
import { persistColumnsState, reorderColumnIdsList, resolveColumnsStateRestore } from './auto-table-columns-state.js';
import { isColumnCheckboxDisabled, isColumnPinDisabled, resolveRowId } from './auto-table-helpers.js';

export interface AutoTableToolbarTabFilter {
  field: string;
  operator?: CrudOperator | undefined;
  value: unknown;
}

export interface AutoTableToolbarTab {
  key: string;
  label: string;
  count?: number | undefined;
  filter?: AutoTableToolbarTabFilter | null | undefined;
}

export interface AutoTableColumnGroup {
  id: string;
  label: string;
  children: Array<string | AutoTableColumnGroup>;
}

export interface AutoTableCellSpanResult {
  rowSpan?: number | undefined;
  colSpan?: number | undefined;
}

export type AutoTableCellSpanContext = {
  field: FieldDefinition;
  record: Record<string, unknown>;
  rowIndex: number;
  data: Record<string, unknown>[];
};

export interface AutoTableRecordCreatorProps {
  creatorButtonText?: string | undefined;
  position?: 'top' | 'bottom' | undefined;
  newRecordType?: 'dataSource' | 'cache' | undefined;
  record?: (() => Record<string, unknown>) | undefined;
  maxLength?: number | undefined;
}

export interface AutoTableEditableActionContext {
  row: Record<string, unknown>;
  record: Record<string, unknown>;
  key: string | number;
  isNew: boolean;
  saving: boolean;
  dom: {
    save: Snippet;
    cancel: Snippet;
    delete?: Snippet | undefined;
  };
  save: () => Promise<void>;
  cancel: () => void;
  remove: () => Promise<void>;
}

export interface AutoTableEditableConfig {
  type?: 'single' | 'multiple' | undefined;
  editableMode?: 'row' | 'cell' | undefined;
  editableKeys?: Array<string | number> | undefined;
  onSave?: ((key: string | number, row: Record<string, unknown>, originRow: Record<string, unknown>) => Promise<unknown> | unknown) | undefined;
  onDelete?: ((key: string | number, row: Record<string, unknown>) => Promise<unknown> | unknown) | undefined;
  onCancel?: ((key: string | number, row: Record<string, unknown>) => void) | undefined;
  onChange?: ((editableKeys: Array<string | number>) => void) | undefined;
  onValuesChange?: ((record: Record<string, unknown>, dataSource: Record<string, unknown>[]) => void) | undefined;
  validateRow?: ((key: string | number, row: Record<string, unknown>) => Record<string, string> | string | undefined | Promise<Record<string, string> | string | undefined>) | undefined;
  recordCreatorProps?: AutoTableRecordCreatorProps | false | undefined;
  onlyAddOneLineAlertMessage?: string | undefined;
  onlyOneLineEditorAlertMessage?: string | undefined;
  actionRender?: Snippet<[AutoTableEditableActionContext]> | undefined;
}

export interface AutoTableScrollToTarget {
  /** 目标行在当前可见列表中的索引（0-based） */
  index?: number | undefined;
  /** 目标行主键（与 `primaryKey` 匹配） */
  key?: string | number | undefined;
  /** 非虚拟滚动模式下的垂直对齐方式 */
  align?: 'start' | 'center' | 'end' | 'nearest' | undefined;
}

export interface AutoTableActionRef {
  reload: () => Promise<void>;
  reloadAndRest: () => Promise<void>;
  reset: () => void;
  clearSelection: () => void;
  clearSelected: () => void;
  getSelectedIds: () => Array<string | number>;
  setPageInfo: (pageInfo: Partial<{ current: number; pageSize: number }>) => void;
  startEditable: (key: string | number, record?: Record<string, unknown>) => void;
  cancelEditable: (key: string | number) => void;
  saveEditable: (key: string | number) => Promise<void>;
  setColumnPinning: (pinning: SavedListViewColumnPinning) => void;
  resetColumnSizing: () => void;
  scrollTo: (target: AutoTableScrollToTarget) => boolean;
}

export interface ComputedCellSpan {
  rowSpan: number;
  colSpan: number;
  covered: boolean;
}

export function toTanStackPinning(pinning: SavedListViewColumnPinning | undefined): ColumnPinningState {
  if (!pinning) return { start: [], end: [] };
  return {
    start: [...pinning.left],
    end: [...pinning.right],
  };
}

export function fromTanStackPinning(state: ColumnPinningState | undefined): SavedListViewColumnPinning {
  return {
    left: [...(state?.start ?? [])],
    right: [...(state?.end ?? [])],
  };
}

export function isInteractiveRowTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('button, a, input, select, textarea, [role="checkbox"], [role="menuitem"], [data-slot="checkbox"]'),
  );
}

export function computeNextMultiSort(
  current: ReadonlyArray<{ id: string; desc: boolean }>,
  columnId: string,
): Array<{ id: string; desc: boolean }> {
  const idx = current.findIndex((s) => s.id === columnId);
  const existing = idx >= 0 ? current[idx] : undefined;
  if (existing === undefined) return [...current, { id: columnId, desc: false }];
  if (!existing.desc) return current.map((s, i) => (i === idx ? { id: s.id, desc: true } : s));
  return current.filter((_, i) => i !== idx);
}

export function getHeaderFilterMatch(
  filters: readonly Filter[] | undefined,
  fieldKey: string,
): { value: unknown; operator: CrudOperator } | undefined {
  if (!filters?.length) return undefined;
  const match = filters.find(
    (f): f is Extract<Filter, { field: string }> => 'field' in f && f.field === fieldKey,
  );
  return match ? { value: match.value, operator: match.operator } : undefined;
}

export function withHeaderFilter(
  snapshot: ListStateSnapshot,
  fieldKey: string,
  operator: CrudOperator,
  value: unknown,
): ListStateSnapshot {
  return {
    ...snapshot,
    filters: [
      ...(snapshot.filters ?? []).filter((f) => !('field' in f && f.field === fieldKey)),
      { field: fieldKey, operator, value },
    ],
    pagination: { ...snapshot.pagination, current: 1 },
  };
}

export function withoutHeaderFilter(
  snapshot: ListStateSnapshot,
  fieldKey: string,
): ListStateSnapshot {
  return {
    ...snapshot,
    filters: (snapshot.filters ?? []).filter((f) => !('field' in f && f.field === fieldKey)),
    pagination: { ...snapshot.pagination, current: 1 },
  };
}

/** 根据声明式分组树把扁平叶子列嵌套为 TanStack Table 分组列定义。 */
export function buildGroupedColumnDefs(
  leafColumns: ColumnDef<TableFeatures, TableRecord, unknown>[],
  columnGroups: readonly AutoTableColumnGroup[] | undefined,
): ColumnDef<TableFeatures, TableRecord, unknown>[] {
  if (!columnGroups?.length) return leafColumns;

  const byId = new Map<string, ColumnDef<TableFeatures, TableRecord, unknown>>();
  for (const col of leafColumns) {
    if (col.id) byId.set(col.id, col);
  }
  const claimed = new Set<string>();

  function convertGroup(group: AutoTableColumnGroup): ColumnDef<TableFeatures, TableRecord, unknown> | null {
    const nested: ColumnDef<TableFeatures, TableRecord, unknown>[] = [];
    for (const child of group.children) {
      if (typeof child === 'string') {
        const leaf = byId.get(child);
        if (leaf && !claimed.has(child)) {
          claimed.add(child);
          nested.push(leaf);
        }
      } else {
        const sub = convertGroup(child);
        if (sub) nested.push(sub);
      }
    }
    if (!nested.length) return null;
    return {
      id: group.id,
      header: () => group.label,
      columns: nested,
    };
  }

  const grouped: ColumnDef<TableFeatures, TableRecord, unknown>[] = [];
  // 先保留前置系统列（选择、展开）
  for (const col of leafColumns) {
    if (col.id === '_select' || col.id === '_expand') {
      claimed.add(col.id);
      grouped.push(col);
    }
  }
  for (const group of columnGroups) {
    const built = convertGroup(group);
    if (built) grouped.push(built);
  }
  for (const col of leafColumns) {
    if (!col.id || !claimed.has(col.id)) grouped.push(col);
  }
  return grouped;
}

/**
 * 预计算单元格合并矩阵，保证被覆盖单元格标记 `covered: true` 且不输出 `rowspan="0"`/`colspan="0"`。
 */
export function computeCellSpanMatrix(
  records: readonly Record<string, unknown>[],
  columnIds: readonly string[],
  fieldsByKey: ReadonlyMap<string, FieldDefinition>,
  cellSpan: ((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined) | undefined,
): Map<string, ComputedCellSpan> {
  const matrix = new Map<string, ComputedCellSpan>();
  if (!cellSpan || records.length === 0 || columnIds.length === 0) return matrix;

  const dataList = records as Record<string, unknown>[];
  for (let rowIndex = 0; rowIndex < records.length; rowIndex += 1) {
    const record = records[rowIndex];
    if (!record) continue;
    for (let colIndex = 0; colIndex < columnIds.length; colIndex += 1) {
      const colId = columnIds[colIndex];
      if (!colId) continue;
      const cellKey = `${rowIndex}:${colId}`;
      if (matrix.get(cellKey)?.covered) continue;

      const field = fieldsByKey.get(colId);
      if (!field) continue;
      const rawSpan = cellSpan({ field, record, rowIndex, data: dataList });
      if (!rawSpan) continue;

      const rowSpan = rawSpan.rowSpan === undefined ? 1 : Math.max(0, Math.floor(rawSpan.rowSpan));
      const colSpan = rawSpan.colSpan === undefined ? 1 : Math.max(0, Math.floor(rawSpan.colSpan));
      if (rowSpan === 0 || colSpan === 0) {
        matrix.set(cellKey, { rowSpan: 0, colSpan: 0, covered: true });
        continue;
      }
      if (rowSpan === 1 && colSpan === 1) continue;

      const maxRow = Math.min(records.length, rowIndex + rowSpan);
      const maxCol = Math.min(columnIds.length, colIndex + colSpan);
      matrix.set(cellKey, { rowSpan: maxRow - rowIndex, colSpan: maxCol - colIndex, covered: false });
      for (let r = rowIndex; r < maxRow; r += 1) {
        for (let c = colIndex; c < maxCol; c += 1) {
          if (r === rowIndex && c === colIndex) continue;
          const targetColId = columnIds[c];
          if (targetColId) matrix.set(`${r}:${targetColId}`, { rowSpan: 0, colSpan: 0, covered: true });
        }
      }
    }
  }
  return matrix;
}

export function computeResetColumnsState(
  columnsState: AutoTableColumnsStateConfig | undefined,
  visibleKeys: readonly string[],
  fields: readonly AutoTableColumnField[] = [],
  currentVisibility: Readonly<Record<string, boolean>> = {},
): {
  visibility: Record<string, boolean>;
  order: string[];
  pinning: SavedListViewColumnPinning;
  sizing: Record<string, number>;
} {
  const defaultVis: Record<string, boolean> = Object.fromEntries(
    visibleKeys.map((k) => [
      k,
      isColumnCheckboxDisabled(columnsState, fields, k) ? (currentVisibility[k] ?? true) : true,
    ]),
  );
  if (columnsState?.defaultValue) {
    const resolved = resolveColumnsStateRestore(columnsState.defaultValue, visibleKeys);
    if (resolved) {
      return {
        visibility: { ...defaultVis, ...resolved.visibility },
        order: resolved.order ?? [...visibleKeys],
        pinning: resolved.pinning ?? { left: [], right: [] },
        sizing: resolved.sizing ?? {},
      };
    }
  }
  return {
    visibility: defaultVis,
    order: [...visibleKeys],
    pinning: { left: [], right: [] },
    sizing: {},
  };
}

export function computeTabFilters(
  currentFilters: readonly Filter[],
  toolbarTabs: readonly AutoTableToolbarTab[] | undefined,
  tab: AutoTableToolbarTab,
): Filter[] {
  const managedFields = new Set(
    (toolbarTabs ?? []).map((item) => item.filter?.field).filter((name): name is string => Boolean(name)),
  );
  const remaining = currentFilters.filter((filter) => !('field' in filter && managedFields.has(filter.field)));
  return tab.filter
    ? [...remaining, { field: tab.filter.field, operator: tab.filter.operator ?? ('eq' as const), value: tab.filter.value }]
    : remaining;
}

export function computeReorderedRows(
  rows: readonly Record<string, unknown>[],
  fromIndex: number,
  toIndex: number,
  primaryKey = 'id',
): { order: string[]; next: Record<string, unknown>[] } | null {
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= rows.length || toIndex >= rows.length || fromIndex === toIndex) return null;
  const next = [...rows];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return null;
  next.splice(toIndex, 0, moved);
  return { order: next.map((r) => tableRowKey(resolveRowId(r, primaryKey))), next };
}

export interface AutoTableColumnActionsDeps {
  config: () => AutoTableColumnsStateConfig | undefined;
  fields: () => readonly AutoTableColumnField[];
  order: () => readonly string[];
  visibility: () => Readonly<Record<string, boolean>>;
  pinning: () => SavedListViewColumnPinning;
  sizing: () => Readonly<Record<string, number>>;
  setVisibility: (id: string, visible: boolean) => void;
  setVisibilityBatch?: (next: Record<string, boolean>) => void;
  setOrder: (next: Array<{ id: string }>) => void;
  applyPinning: (next: SavedListViewColumnPinning) => void;
  setPinning: (next: SavedListViewColumnPinning) => void;
  setSizing: (next: Record<string, number>) => void;
}

export function createAutoTableColumnActions(deps: AutoTableColumnActionsDeps): {
  reorder: (fromId: string, toId: string) => void;
  unpin: (column: { id: string }) => void;
  reset: () => void;
} {
  return {
    reorder(fromId, toId) {
      const nextOrder = reorderColumnIdsList(deps.order(), deps.fields(), fromId, toId);
      if (!nextOrder) return;
      deps.setOrder(nextOrder);
      persistColumnsState(deps.config(), deps.visibility(), nextOrder.map((item) => item.id), deps.pinning(), deps.sizing());
    },
    unpin(column) {
      if (isColumnPinDisabled(deps.config(), deps.fields(), column.id)) return;
      const pinning = deps.pinning();
      deps.applyPinning({
        left: pinning.left.filter((id) => id !== column.id),
        right: pinning.right.filter((id) => id !== column.id),
      });
    },
    reset() {
      const next = computeResetColumnsState(
        deps.config(),
        deps.fields().map((field) => field.key),
        deps.fields(),
        deps.visibility(),
      );
      if (deps.setVisibilityBatch) {
        deps.setVisibilityBatch(next.visibility);
      } else {
        for (const [key, visible] of Object.entries(next.visibility)) deps.setVisibility(key, visible);
      }
      deps.setOrder(next.order.map((id) => ({ id })));
      deps.setPinning(next.pinning);
      deps.setSizing(next.sizing);
      persistColumnsState(deps.config(), next.visibility, next.order, next.pinning, next.sizing);
    },
  };
}
