<script lang="ts">
  import { defineResource } from '@svadmin/core';
  import { definedOptions } from '@svadmin/core/options';
  import type { DataProvider, ResourceDefinition, RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from '../../src/components/AdminApp.svelte';
  import AutoTable from '../../src/components/AutoTable.svelte';
  import type {
    AutoTableActionRef,
    AutoTableCellSpanContext,
    AutoTableCellSpanResult,
    AutoTableColumnGroup,
  } from '../../src/components/auto-table-enhancements.js';
  import type { SavedListViewColumnPinning } from '../../src/components/saved-list-views.js';
  import type { BatchSelection } from '../../src/components/table-contract.js';

  interface Props {
    rows?: Record<string, unknown>[];
    onGetList?: (params: Parameters<DataProvider['getList']>[0]) => void;
    columnPinning?: SavedListViewColumnPinning | undefined;
    defaultColumnPinning?: SavedListViewColumnPinning | undefined;
    onColumnPinningChange?: ((pinning: SavedListViewColumnPinning) => void) | undefined;
    resizableColumns?: boolean | undefined;
    columnGroups?: AutoTableColumnGroup[] | undefined;
    cellSpan?: ((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined) | undefined;
    selectionMode?: 'checkbox' | 'radio' | undefined;
    getRowSelectable?: ((record: Record<string, unknown>) => boolean) | undefined;
    rowDisabledReason?: ((record: Record<string, unknown>) => string | undefined) | undefined;
    onSelectionChange?: ((selectedIds: Array<string | number>, selection: BatchSelection) => void) | undefined;
    filterMode?: 'popover' | 'bar' | 'light' | undefined;
    pollingInterval?: number | undefined;
    pollingInBackground?: boolean | undefined;
    draggableRows?: boolean | undefined;
    onRowReorder?: ((fromIndex: number, toIndex: number, rows: Record<string, unknown>[]) => void | Promise<void>) | undefined;
    actionRef?: ((actions: AutoTableActionRef) => void) | undefined;
  }

  let {
    rows = [
      { id: '1', name: 'Alice', department: 'Engineering', role: 'admin', status: 'active' },
      { id: '2', name: 'Bob', department: 'Engineering', role: 'viewer', status: 'disabled' },
      { id: '3', name: 'Cara', department: 'Design', role: 'editor', status: 'active' },
    ],
    onGetList,
    columnPinning,
    defaultColumnPinning,
    onColumnPinningChange,
    resizableColumns = false,
    columnGroups,
    cellSpan,
    selectionMode = 'checkbox',
    getRowSelectable,
    rowDisabledReason,
    onSelectionChange,
    filterMode = 'popover',
    pollingInterval,
    pollingInBackground = false,
    draggableRows = false,
    onRowReorder,
    actionRef,
  }: Props = $props();

  const userRecordSchema = Type.Object({
    id: Type.String(),
    name: Type.String(),
    department: Type.String(),
    role: Type.String(),
    status: Type.String(),
  });

  const resources: ResourceDefinition[] = [{
    name: 'users',
    label: 'Users',
    contract: defineResource('users', { record: userRecordSchema }),
    fields: [
      { key: 'name', label: 'Name', type: 'text', sortable: true, searchable: true, filterable: true, width: '160px' },
      { key: 'department', label: 'Department', type: 'text', filterable: true, width: '160px' },
      { key: 'role', label: 'Role', type: 'select', filterable: true, width: '140px', options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
        { label: 'Viewer', value: 'viewer' },
      ] },
      { key: 'status', label: 'Status', type: 'text', width: '140px' },
    ],
  }];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async (params) => {
      onGetList?.(params);
      const filters = params.filters ?? [];
      const filtered = rows.filter((row) => filters.every((filter) => {
        if (!('field' in filter) || filter.value == null || filter.value === '') return true;
        return String(row[filter.field] ?? '').toLowerCase().includes(String(filter.value).toLowerCase());
      }));
      return { data: filtered as never, total: filtered.length };
    },
    getOne: async ({ id }) => ({ data: (rows.find((r) => String(r['id']) === String(id)) ?? rows[0]) as never }),
    create: async ({ variables }) => ({ data: { id: 'new', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };
</script>

{#snippet dashboard()}
  <AutoTable
    resourceName="users"
    syncWithLocation={false}
    {...definedOptions({
      columnPinning,
      defaultColumnPinning,
      onColumnPinningChange,
      resizableColumns,
      columnGroups,
      cellSpan,
      selectionMode,
      getRowSelectable,
      rowDisabledReason,
      onSelectionChange,
      filterMode,
      pollingInterval,
      pollingInBackground,
      draggableRows,
      onRowReorder,
      actionRef,
    })}
  />
{/snippet}

<AdminApp
  {dataProvider}
  {resources}
  {routerProvider}
  locale="en"
  {dashboard}
/>
