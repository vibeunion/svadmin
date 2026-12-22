import { untrack, type Snippet } from 'svelte';
import {
  createTable,
  tableFeatures,
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowExpandingFeature,
  rowSelectionFeature,
  rowSortingFeature,
  type Column,
  type ColumnPinningState,
  type ExpandedState,
  type Row,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/svelte-table';
import type { TableFeatures } from '@tanstack/table-core';
import { createAtom, useSelector } from '@tanstack/svelte-store';
import {
  column_getIsPinned,
  column_pin,
  column_toggleSorting,
  table_getAllLeafColumns,
  table_getHeaderGroups,
  table_getRowModel,
} from '@tanstack/table-core/static-functions';
import type { FieldDefinition, Sort } from '@svadmin/core';
import type { AutoTableColumnGroup } from './auto-table-enhancements.js';
import { buildGroupedColumnDefs, computeNextMultiSort, fromTanStackPinning } from './auto-table-enhancements.js';
import { applyColumnOrder, buildAutoTableColumns, computeSwappedColumnOrder, resolveRowId } from './auto-table-helpers.js';
import type { SavedListViewColumnPinning } from './saved-list-views.js';
import { tableRowKey, type TableRecord } from './table-contract.js';

interface TanStackTableOptions {
  primaryKey: () => string;
  initialSorters: () => Sort[];
  defaultExpandedRowKeys: () => (string | number)[] | undefined;
  onExpandAll?: () => ((expanded: boolean, records: TableRecord[]) => void) | undefined;
  expandedRowKeys: () => (string | number)[] | undefined;
  onExpandedRowsChange: () => ((keys: (string | number)[]) => void) | undefined;
  pageRecordsData: () => TableRecord[];
  visibleFields: () => readonly FieldDefinition[];
  selectionColumnVisible: () => boolean;
  expandedRowRender: () => Snippet<[{ record: Record<string, unknown> }]> | undefined;
  resizableColumns: () => boolean;
  actionsLabel: () => string;
  columnGroups: () => AutoTableColumnGroup[] | undefined;
  multiSort: () => boolean;
  columnVisibility: () => Record<string, boolean>;
  columnOrder: () => string[];
  tanStackPinning: () => ColumnPinningState;
  columnSizing: () => Record<string, number>;
  rowSelection: () => RowSelectionState;
  getRowSelectable: () => ((record: Record<string, unknown>) => boolean) | undefined;
  externalSorters: () => Sort[] | undefined;
  listSorters: () => Sort[];
  setListSorters: (next: Sort[]) => void;
  setColumnOrder: (next: Array<{ id: string }>) => void;
  setColumnSizing: (next: Record<string, number>) => void;
  updateColumnPinning: (next: SavedListViewColumnPinning) => void;
  setRowSelection: (next: RowSelectionState) => void;
  markSavedViewDirty: () => void;
}

export function createAutoTableModel(options: TanStackTableOptions) {
  const sortingAtom = createAtom(
    untrack<SortingState>(() => options.initialSorters().map((s) => ({ id: s.field, desc: s.order === 'desc' }))),
  );
  const expandedAtom = createAtom<ExpandedState>(
    Object.fromEntries((untrack(options.defaultExpandedRowKeys) ?? []).map((id) => [tableRowKey(id), true])),
  );
  const features = tableFeatures({
    columnOrderingFeature, columnPinningFeature, columnResizingFeature, columnSizingFeature,
    columnVisibilityFeature, rowExpandingFeature, rowSelectionFeature, rowSortingFeature,
  });
  const tableSorting = useSelector(sortingAtom);
  const tableExpanded = useSelector(expandedAtom);

  const columns = $derived(buildAutoTableColumns({
    selectionColumnVisible: options.selectionColumnVisible(),
    hasExpandedRowRender: !!options.expandedRowRender(),
    visibleFields: options.visibleFields(),
    resizableColumns: options.resizableColumns(),
    actionsLabel: options.actionsLabel(),
  }));
  const orderedColumns = $derived(applyColumnOrder(columns, options.columnOrder()));
  const groupedColumns = $derived(buildGroupedColumnDefs(orderedColumns, options.columnGroups()));

  const tbl = createTable<TableFeatures, TableRecord>({
    features,
    get data() { return options.pageRecordsData(); },
    get columns() { return groupedColumns; },
    manualSorting: true,
    columnResizeMode: 'onChange',
    getRowId: (row: TableRecord) => tableRowKey(resolveRowId(row, options.primaryKey())),
    state: {
      get sorting() { return tableSorting.current; },
      get columnVisibility() { return options.columnVisibility(); },
      get columnPinning() { return options.tanStackPinning(); },
      get columnSizing() { return options.columnSizing(); },
      get rowSelection() { return options.rowSelection(); },
    },
    onSortingChange: (updater) => sortingAtom.set(typeof updater === 'function' ? updater(tableSorting.current) : updater),
    onColumnPinningChange: (updater) => {
      options.updateColumnPinning(fromTanStackPinning(typeof updater === 'function' ? updater(options.tanStackPinning()) : updater));
    },
    onColumnSizingChange: (updater) => {
      options.setColumnSizing(typeof updater === 'function' ? updater(options.columnSizing()) : updater);
    },
    onRowSelectionChange: (updater) => {
      options.setRowSelection(typeof updater === 'function' ? updater(options.rowSelection()) : updater);
    },
    atoms: { expanded: expandedAtom },
    autoResetExpanded: false,
    get enableColumnResizing() { return options.resizableColumns(); },
    get enableRowSelection() {
      const selectable = options.getRowSelectable();
      return options.selectionColumnVisible()
        ? (row: Row<TableFeatures, TableRecord>) => !selectable || selectable(row.original)
        : false;
    },
    get enableExpanding() { return !!options.expandedRowRender(); },
    getRowCanExpand: () => !!options.expandedRowRender(),
  });

  function isColumnVisible(columnId: string): boolean {
    return options.columnVisibility()[columnId] !== false;
  }

  const tableView = $derived.by(() => {
    void tableSorting.current;
    void options.columnVisibility();
    void groupedColumns;
    void options.tanStackPinning();
    void options.columnSizing();
    void options.rowSelection();
    void tableExpanded.current;
    void options.columnOrder();
    return { headerGroups: table_getHeaderGroups(tbl), rows: table_getRowModel(tbl).rows };
  });

  const visibleLeafColumnIds = $derived(
    table_getAllLeafColumns(tbl).filter((column) => isColumnVisible(column.id)).map((column) => column.id),
  );
  const firstDataColumnId = $derived(visibleLeafColumnIds.find((cid) => !cid.startsWith('_')));
  const stickyEdgeIds = $derived.by(() => {
    void options.tanStackPinning();
    void options.columnVisibility();
    void options.columnOrder();
    const visibleLeaves = table_getAllLeafColumns(tbl).filter((col) => isColumnVisible(col.id));
    const leftPinned = visibleLeaves.filter((col) => column_getIsPinned(col) === 'start');
    const rightPinned = visibleLeaves.filter((col) => column_getIsPinned(col) === 'end');
    return { left: leftPinned[leftPinned.length - 1]?.id, right: rightPinned[0]?.id };
  });

  /** 受控时以外部 ID 为准；空数组同样表示受控且全部收起。 */
  const controlledExpandedKeys = $derived.by(() => {
    const keys = options.expandedRowKeys();
    return keys ? new Set(keys.map((id) => tableRowKey(id))) : undefined;
  });

  function rowIsExpanded(rowId: string): boolean {
    if (controlledExpandedKeys) return controlledExpandedKeys.has(rowId);
    const expanded = tableExpanded.current;
    return expanded === true || expanded[rowId] === true;
  }

  function expandedRecordIds(): (string | number)[] {
    const ext = options.expandedRowKeys();
    if (ext !== undefined) return [...ext];
    const current = tableExpanded.current;
    const rows = table_getRowModel(tbl).flatRows;
    const pk = options.primaryKey();
    if (current === true) return rows.map((row) => resolveRowId(row.original, pk));
    return rows.filter((row) => current[row.id]).map((row) => resolveRowId(row.original, pk));
  }

  function toggleRowExpanded(rowId: string): void {
    const row = table_getRowModel(tbl).flatRows.find((candidate) => candidate.id === rowId);
    const recordId = row ? resolveRowId(row.original, options.primaryKey()) : undefined;
    if (recordId === undefined || recordId === '') return;
    const nextIds = rowIsExpanded(rowId)
      ? expandedRecordIds().filter((id) => tableRowKey(id) !== rowId)
      : [...expandedRecordIds(), recordId];
    if (options.expandedRowKeys() === undefined) {
      expandedAtom.set(Object.fromEntries(nextIds.map((id) => [tableRowKey(id), true])));
    }
    options.onExpandedRowsChange()?.(nextIds);
  }

  function areAllRowsExpanded(): boolean {
    const rows = table_getRowModel(tbl).flatRows;
    return rows.length > 0 && rows.every((r) => rowIsExpanded(r.id));
  }

  function toggleAllRowsExpanded(): void {
    const rows = table_getRowModel(tbl).flatRows;
    if (rows.length === 0) return;
    const pk = options.primaryKey();
    const pageRowIds = new Set(rows.map((r) => r.id));
    const nextExpand = !areAllRowsExpanded();
    const existing = expandedRecordIds();
    const nextIds = nextExpand
      ? [...existing, ...rows.filter((r) => !rowIsExpanded(r.id)).map((r) => resolveRowId(r.original, pk))]
      : existing.filter((id) => !pageRowIds.has(tableRowKey(id)));
    if (options.expandedRowKeys() === undefined) {
      expandedAtom.set(Object.fromEntries(nextIds.map((id) => [tableRowKey(id), true])));
    }
    options.onExpandAll?.()?.(nextExpand, nextExpand ? rows.map((r) => r.original) : []);
    options.onExpandedRowsChange()?.(nextIds);
  }

  function toggleColumnSort(column: Column<TableFeatures, TableRecord, unknown>, event?: MouseEvent): void {
    options.markSavedViewDirty();
    if (!options.multiSort() && !event?.shiftKey) {
      column_toggleSorting(column);
      return;
    }
    sortingAtom.set(computeNextMultiSort(tableSorting.current, column.id));
  }

  function togglePinColumn(column: Column<TableFeatures, TableRecord, unknown>, targetSide: 'start' | 'end'): void {
    const current = column_getIsPinned(column);
    column_pin(column, current === targetSide ? false : targetSide);
  }

  function moveColumnOrder(columnId: string, delta: -1 | 1): void {
    const nextOrder = computeSwappedColumnOrder(table_getAllLeafColumns(tbl).map((column) => column.id), columnId, delta);
    if (nextOrder) options.setColumnOrder(nextOrder);
  }

  $effect(() => {
    const nextSorters: Sort[] = tableSorting.current.map((sorter) => ({
      field: sorter.id,
      order: sorter.desc ? 'desc' as const : 'asc' as const,
    }));
    if (JSON.stringify(nextSorters) !== JSON.stringify(options.listSorters())) {
      options.setListSorters(nextSorters);
    }
  });

  $effect(() => {
    const ext = options.externalSorters();
    if (!ext) return;
    if (JSON.stringify(ext) !== JSON.stringify(options.listSorters())) options.setListSorters(ext);
    const nextSorting = ext.map((s) => ({ id: s.field, desc: s.order === 'desc' }));
    if (JSON.stringify(nextSorting) !== JSON.stringify(tableSorting.current)) sortingAtom.set(nextSorting);
  });

  return {
    tbl,
    sortingAtom,
    expandedAtom,
    get tableSorting() { return tableSorting; },
    get columns() { return columns; },
    get tableView() { return tableView; },
    get visibleLeafColumnIds() { return visibleLeafColumnIds; },
    get firstDataColumnId() { return firstDataColumnId; },
    get stickyEdgeIds() { return stickyEdgeIds; },
    isColumnVisible,
    rowIsExpanded,
    areAllRowsExpanded,
    toggleRowExpanded,
    toggleAllRowsExpanded,
    toggleColumnSort,
    togglePinColumn,
    moveColumnOrder,
  };
}
