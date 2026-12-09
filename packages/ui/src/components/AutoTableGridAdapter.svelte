<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Column, Header, HeaderGroup, Row, Table, TableFeatures } from '@tanstack/table-core';
  import {
    column_getCanSort,
    column_getIsSorted,
    column_getSize,
    header_getSize,
    row_getVisibleCells,
    table_getAllLeafColumns,
    table_getIsAllRowsSelected,
  } from '@tanstack/table-core/static-functions';
  import type { BaseRecord, FieldDefinition, Sort } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import * as ContextMenu from './ui/context-menu/index.js';
  import * as TableUI from './ui/table/index.js';
  import DraggableHeader from './DraggableHeader.svelte';
  import AutoTableCellRenderer from './AutoTableCellRenderer.svelte';
  import AutoTableRowContextMenu from './AutoTableRowContextMenu.svelte';
  import type { AutoTableGridState } from './auto-table-grid.js';
  import type { AutoTableEditableController } from './auto-table-editable.svelte.js';
  import type { AutoTableEditableConfig } from './auto-table-enhancements.js';
  import { copyTableRecordForKey, resolveRowId } from './auto-table-helpers.js';
  import type { TableRecord } from './table-contract.js';

  interface Props {
    gridBody: Snippet<[AutoTableGridState]>;
    tbl: Table<TableFeatures, TableRecord>;
    headerGroups: HeaderGroup<TableFeatures, TableRecord>[];
    rows: Row<TableFeatures, TableRecord>[];
    pageRecordsData: readonly TableRecord[];
    total: number;
    visibleFields: readonly FieldDefinition[];
    writableFields: ReadonlySet<string>;
    columnOrderDeps: readonly unknown[];
    columnVisibilityDeps: Record<string, boolean>;
    resourceName: string;
    resourceLabel: string;
    primaryKey: string;
    scopeKey: string;
    currentDensity: 'compact' | 'default' | 'comfortable';
    querySorters: Sort[];
    disabled: boolean;
    acEnabled: boolean;
    canEdit: boolean;
    canShow: boolean;
    canDelete: boolean;
    deleteResourceLoading: boolean;
    deleteResourceAllowed: boolean;
    hasBatchActions: boolean;
    selectionMode: 'checkbox' | 'radio';
    editableConfig: AutoTableEditableConfig | undefined;
    editableCtrl: AutoTableEditableController;
    customColumns?: Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>>;
    defaultCellRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>;
    rowActions?: Snippet<[{ record: Record<string, unknown>; id: string | number }]>;
    defaultRowActions: Snippet<[string | number]>;
    expandedRowRender?: Snippet<[{ record: Record<string, unknown> }]>;
    summary?: Snippet<[{ data: BaseRecord[]; total: number; visibleColumnsCount: number }]>;
    isColumnVisible: (columnId: string) => boolean;
    rowIsSelected: (rowId: string) => boolean;
    rowIsExpanded: (rowId: string) => boolean;
    onSetColumnOrder: (order: Array<{ id: string }>) => void;
    onToggleAllRows: () => void;
    onToggleRowSelection: (row: Row<TableFeatures, TableRecord>) => void;
    onToggleRowExpanded: (rowId: string) => void;
    onToggleColumnSort: (column: Column<TableFeatures, TableRecord, unknown>, event?: MouseEvent) => void;
    onChangeGridSort: (next: readonly Sort[], sortableKeys: ReadonlySet<string>) => void;
    onOpenDetail: (id: string | number) => void;
    onEditRecord: (id: string | number) => void;
    onConfirmDelete: (id: string | number) => void;
  }

  let {
    gridBody,
    tbl,
    headerGroups,
    rows,
    pageRecordsData,
    total,
    visibleFields,
    writableFields,
    columnOrderDeps,
    columnVisibilityDeps,
    resourceName,
    resourceLabel,
    primaryKey,
    scopeKey,
    currentDensity,
    querySorters,
    disabled,
    acEnabled,
    canEdit,
    canShow,
    canDelete,
    deleteResourceLoading,
    deleteResourceAllowed,
    hasBatchActions,
    selectionMode,
    editableConfig,
    editableCtrl,
    customColumns,
    defaultCellRenderer,
    rowActions,
    defaultRowActions,
    expandedRowRender,
    summary,
    isColumnVisible,
    rowIsSelected,
    rowIsExpanded,
    onSetColumnOrder,
    onToggleAllRows,
    onToggleRowSelection,
    onToggleRowExpanded,
    onToggleColumnSort,
    onChangeGridSort,
    onOpenDetail,
    onEditRecord,
    onConfirmDelete,
  }: Props = $props();

  const i18n = useTranslation();

  const gridRowIndex = $derived(new Map(rows.map((row) => [resolveRowId(row.original, primaryKey), row])));
  const gridColumns = $derived.by(() => {
    void columnOrderDeps;
    void columnVisibilityDeps;
    return table_getAllLeafColumns(tbl).filter((column) => isColumnVisible(column.id)).map((column) => ({
      key: column.id,
      label: column.id === '_actions'
        ? i18n.t('common.actions')
        : column.id === '_select'
          ? i18n.t('common.selectAll')
          : column.id === '_expand'
            ? i18n.t('common.expand')
            : visibleFields.find((field) => field.key === column.id)?.label ?? column.id,
      width: Math.max(40, Math.min(4096, column_getSize(column))),
      sortable: column_getCanSort(column),
    }));
  });
  const sortableGridKeys = $derived(new Set(gridColumns.filter((c) => c.sortable).map((c) => c.key)));
</script>

{#snippet renderGridCell({ id, field }: { id: string | number; field: string })}
  {@const row = gridRowIndex.get(id)}
  {#if row}
    {@const record = copyTableRecordForKey(row.original, primaryKey)}
    {@const cell = row_getVisibleCells(row).find((item) => item.column.id === field)}
    {#if cell}
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          {#snippet child({ props })}
            <div {...props}>
              <AutoTableCellRenderer
                {cell}
                {row}
                {id}
                {record}
                {resourceName}
                {primaryKey}
                {visibleFields}
                {writableFields}
                {canEdit}
                {selectionMode}
                hasBatchSelectionHandler={hasBatchActions}
                rowSelected={rowIsSelected(row.id)}
                rowCanSelect={true}
                disabledTip={undefined}
                wrapSelectionWithSpan={false}
                rowExpanded={rowIsExpanded(row.id)}
                {editableConfig}
                {editableCtrl}
                {customColumns}
                {defaultCellRenderer}
                {rowActions}
                {defaultRowActions}
                onToggleSelect={onToggleRowSelection}
                onToggleExpand={onToggleRowExpanded}
              />
            </div>
          {/snippet}
        </ContextMenu.Trigger>
        <AutoTableRowContextMenu
          {resourceName}
          {id}
          {canEdit}
          {canShow}
          {canDelete}
          onEdit={onEditRecord}
          onShow={onOpenDetail}
          onDelete={onConfirmDelete}
        />
      </ContextMenu.Root>
    {/if}
  {/if}
{/snippet}

{#snippet renderGridControls()}
  <TableUI.Root density={currentDensity}>
    <TableUI.Header>
      {#each headerGroups as headerGroup, _i (_i)}
        {@const visibleHeaders = headerGroup.headers.filter((header: Header<TableFeatures, TableRecord, unknown>) => isColumnVisible(header.column.id))}
        <DraggableHeader
          columns={visibleHeaders.map((header) => ({ id: header.column.id, header }))}
          onReorder={onSetColumnOrder}
        >
          {#snippet header(col, _index, dragProps)}
            {@const header = col.header}
            <TableUI.Head
              {...dragProps}
              data-svadmin-field={header.id}
              class={cn('border-b border-border bg-muted/25 font-medium tracking-normal text-muted-foreground hover:bg-muted/40', dragProps.class)}
              style={header_getSize(header) != null && header_getSize(header) !== 150 ? `width:${header_getSize(header)}px` : undefined}
            >
              {#if header.id === '_select'}
                {#if hasBatchActions}
                  <Checkbox
                    aria-label={i18n.t('common.selectAll')}
                    checked={table_getIsAllRowsSelected(tbl)}
                    onCheckedChange={onToggleAllRows}
                  />
                {:else if !acEnabled || deleteResourceLoading || deleteResourceAllowed}
                  <Checkbox
                    aria-label={i18n.t('common.selectAll')}
                    checked={table_getIsAllRowsSelected(tbl)}
                    onCheckedChange={onToggleAllRows}
                  />
                {/if}
              {:else if header.id === '_expand'}
                <!-- empty -->
              {:else if header.id === '_actions'}
                <span class="text-end block">{i18n.t('common.actions')}</span>
              {:else if column_getCanSort(header.column)}
                <Button
                  variant="ghost"
                  size="sm"
                  class="flex items-center gap-1 hover:text-foreground -ms-2 h-auto py-1 px-2 uppercase tracking-wide text-[0.7rem] font-semibold"
                  onclick={() => onToggleColumnSort(header.column)}
                >
                  {visibleFields.find((f) => f.key === header.id)?.label ?? header.id}
                  <span class="text-xs opacity-50">
                    {#if column_getIsSorted(header.column) === 'asc'}↑
                    {:else if column_getIsSorted(header.column) === 'desc'}↓
                    {:else}⇅
                    {/if}
                  </span>
                </Button>
              {:else}
                {visibleFields.find((f) => f.key === header.id)?.label ?? header.id}
              {/if}
            </TableUI.Head>
          {/snippet}
        </DraggableHeader>
      {/each}
    </TableUI.Header>
  </TableUI.Root>
{/snippet}

{#snippet renderGridAfter()}
  <TableUI.Root density={currentDensity}>
    <TableUI.Body>
      {#each rows as row (row.id)}
        {#if expandedRowRender && rowIsExpanded(row.id)}
          <TableUI.Row><TableUI.Cell colspan={Math.max(1, gridColumns.length)}>
            {@render expandedRowRender({ record: copyTableRecordForKey(row.original, primaryKey) })}
          </TableUI.Cell></TableUI.Row>
        {/if}
      {/each}
    </TableUI.Body>
    {#if summary}<TableUI.Footer>
      {@render summary({ data: pageRecordsData.map((r) => copyTableRecordForKey(r, primaryKey)), total, visibleColumnsCount: gridColumns.length })}
    </TableUI.Footer>{/if}
  </TableUI.Root>
{/snippet}

{@render gridBody({
  records: pageRecordsData.map((r) => copyTableRecordForKey(r, primaryKey)),
  columns: gridColumns,
  primaryKey,
  sorters: querySorters,
  density: currentDensity,
  locale: i18n.locale,
  label: resourceLabel,
  scopeKey,
  disabled,
  onSortChange: (next) => onChangeGridSort(next, sortableGridKeys),
  cell: renderGridCell,
  controls: renderGridControls,
  after: renderGridAfter,
})}
