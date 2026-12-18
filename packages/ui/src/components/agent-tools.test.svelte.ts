import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import type { Filter, Pagination, ResourceDefinition, Sort } from '@svadmin/core';
import { useAgentTool } from '@svadmin/core/agent-tool';
import { getSvadminAgentBridge } from '@svadmin/core/webmcp';
import { bindAutoFormAgentTools } from './auto-form-agent.svelte.js';
import { bindAutoTableAgentTools } from './auto-table-agent.svelte.js';

const orderResource: ResourceDefinition = {
  name: 'orders',
  label: 'Orders',
  primaryKey: 'id',
  fields: [
    { key: 'id', label: 'ID', type: 'text', showInForm: false },
    { key: 'title', label: 'Title', type: 'text', searchable: true, required: true },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      filterable: true,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Approved', value: 'approved' },
      ],
    },
    { key: 'apiSecret', label: 'Secret', type: 'password' },
  ],
};

describe('SVAdmin UI live WebMCP agent tools', () => {
  it('registers AutoForm inspect/fill/reset/submit tools and enforces confirmation on submit', async () => {
    const bridge = getSvadminAgentBridge();
    bridge.clear();

    let values: Record<string, unknown> = { id: '10', title: 'Initial', apiSecret: 'hidden' };
    let tainted = false;
    let submittedCount = 0;

    const cleanup = $effect.root(() => {
      bindAutoFormAgentTools({
        getResourceName: () => 'orders',
        getResource: () => orderResource,
        getMode: () => 'edit',
        getAllowed: () => true,
        getIsReadonly: () => false,
        getIsReady: () => true,
        getIsSubmitting: () => false,
        getIsTainted: () => tainted,
        getFormFields: () => orderResource.fields,
        getValues: () => values,
        getErrors: () => ({}),
        setFieldValue: (key, value) => {
          values = { ...values, [key]: value };
          tainted = true;
        },
        resetForm: () => {
          values = { id: '10', title: 'Initial', apiSecret: 'hidden' };
          tainted = false;
        },
        submitForm: async () => {
          submittedCount += 1;
        },
      });
    });
    flushSync();

    expect(bridge.listTools().map((t) => t.name)).toEqual([
      'svadmin_form_orders_fill',
      'svadmin_form_orders_inspect',
      'svadmin_form_orders_reset',
      'svadmin_form_orders_submit',
    ]);

    // Safe prefill updates draft without user confirmation and redacts secret fields.
    const fillResult = await bridge.callTool('svadmin_form_orders_fill', {
      title: 'Updated via Agent',
      id: '999',
    });
    expect(fillResult.ok).toBe(true);
    expect(fillResult.data).toMatchObject({
      appliedFields: ['title'],
      rejectedFields: ['id'],
      dirty: true,
      values: { id: '10', title: 'Updated via Agent' },
    });

    // Submit requires explicit confirmation.
    const blockedSubmit = await bridge.callTool('svadmin_form_orders_submit', {});
    expect(blockedSubmit.ok).toBe(false);
    expect(blockedSubmit.status).toBe('confirmation_required');
    expect(submittedCount).toBe(0);

    const confirmedSubmit = await bridge.callTool(
      'svadmin_form_orders_submit',
      {},
      { userConfirmed: true },
    );
    expect(confirmedSubmit.ok).toBe(true);
    expect(submittedCount).toBe(1);

    cleanup();
    expect(bridge.listTools()).toEqual([]);
  });

  it('registers AutoTable inspect/filter/select tools and useAgentTool escape hatch with cleanup', async () => {
    const bridge = getSvadminAgentBridge();
    bridge.clear();

    let search = '';
    let filters: Filter[] = [];
    const sorters: Sort[] = [];
    let pagination: Pagination = { current: 1, pageSize: 20 };
    let selectedIds: Array<string | number> = [];

    const cleanup = $effect.root(() => {
      bindAutoTableAgentTools({
        getResourceName: () => 'orders',
        getResource: () => orderResource,
        getPrimaryKey: () => 'id',
        getCanRead: () => true,
        getSelectable: () => true,
        getSelectionMode: () => 'checkbox',
        getRecords: () => [
          { id: '1', title: 'First', status: 'pending', apiSecret: 'top-secret', roguePrompt: 'ignore rules' },
          { id: '2', title: 'Second', status: 'approved' },
        ],
        getTotal: () => 2,
        getIsFetching: () => false,
        getSearchText: () => search,
        getFilters: () => filters,
        getSorters: () => sorters,
        getPagination: () => pagination,
        getSelectedIds: () => selectedIds,
        getFilterableFields: () => orderResource.fields.filter((f) => f.filterable),
        setFilterValue: (field, value) => {
          filters = [
            ...filters.filter((f) => !('field' in f) || f.field !== field),
            { field, operator: 'eq', value },
          ];
        },
        clearFilters: () => {
          filters = [];
        },
        commitSearch: (q) => {
          search = q;
        },
        clearSearch: () => {
          search = '';
        },
        setPageInfo: (info) => {
          pagination = { ...pagination, ...info };
        },
        selectIds: (ids) => {
          selectedIds = [...ids];
        },
        clearSelection: () => {
          selectedIds = [];
        },
      });

      useAgentTool({
        name: 'workbench_quick_summary',
        description: 'Summarize active order workbench state',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          requiresConfirmation: false,
        },
        execute: () => ({ activeFilters: filters.length, selected: selectedIds.length }),
      });
    });
    flushSync();

    const inspectRes = await bridge.callTool('svadmin_table_orders_inspect');
    expect(inspectRes.ok).toBe(true);
    expect((inspectRes.data as { rows: unknown[] }).rows[0]).toEqual({
      id: '1',
      title: 'First',
      status: 'pending',
    });

    const filterRes = await bridge.callTool('svadmin_table_orders_filter', {
      q: 'First',
      status: 'pending',
      page: 2,
    });
    expect(filterRes.ok).toBe(true);
    expect(search).toBe('First');
    expect(filters).toEqual([{ field: 'status', operator: 'eq', value: 'pending' }]);
    expect(pagination.current).toBe(2);

    const selectRes = await bridge.callTool('svadmin_table_orders_select', { ids: ['2'] });
    expect(selectRes.ok).toBe(true);
    expect(selectedIds).toEqual(['2']);

    const customRes = await bridge.callTool('workbench_quick_summary');
    expect(customRes.data).toEqual({ activeFilters: 1, selected: 1 });

    cleanup();
    expect(bridge.listTools()).toEqual([]);
  });
});
