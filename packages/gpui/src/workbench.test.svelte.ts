import { describe, expect, it } from 'vitest';
import { Type } from 'typebox';
import {
  defineAdminConfig,
  defineResource,
  type BaseRecord,
  type DataProvider,
  type GetListParams,
  type GetListResult,
} from '@svadmin/core';
import { createMockDataProvider } from '@svadmin/core/mock-provider';
import { createDesktopWorkbench, type DesktopWorkbench } from './headless.js';

async function flushAsync(): Promise<void> {
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 10));
}

const ordersContract = defineResource('orders', {
  record: Type.Object({
    id: Type.String(),
    customer: Type.String(),
    amount: Type.Number(),
    status: Type.String(),
  }),
});

describe('createDesktopWorkbench', () => {
  it('supports CRUD, search, sort, pagination, multi-select delete, and command palette', async () => {
    const mockProvider = createMockDataProvider();
    const config = defineAdminConfig({
      name: 'Desktop Ops',
      providers: { dataProvider: mockProvider },
      resources: [
        {
          name: 'users',
          label: 'Users',
          group: 'Directory',
          fields: [
            { key: 'id', label: 'ID', type: 'number', showInCreate: false, showInEdit: false },
            { key: 'name', label: 'Name', type: 'text', required: true },
            { key: 'email', label: 'Email', type: 'email', required: true },
            {
              key: 'role',
              label: 'Role',
              type: 'select',
              defaultValue: 'editor',
              options: [
                { label: 'Admin', value: 'admin' },
                { label: 'Editor', value: 'editor' },
                { label: 'Viewer', value: 'viewer' },
              ],
            },
            { key: 'active', label: 'Active', type: 'boolean', defaultValue: true },
          ],
        },
        ordersContract,
      ],
    });

    let wb!: DesktopWorkbench;
    const dispose = $effect.root(() => {
      wb = createDesktopWorkbench({ config, pageSize: 2 });
    });

    try {
      await flushAsync();
      expect(wb.activeResourceName).toBe('users');
      expect(wb.dataState).toBe('ready');
      expect(wb.rows).toHaveLength(2);
      expect(wb.total).toBe(4);
      expect(wb.totalPages).toBe(2);

      // Pagination
      await wb.setPage(2);
      expect(wb.page).toBe(2);
      expect(wb.rows).toHaveLength(2);

      // Search & Sort
      await wb.setSearchQuery('Alice');
      expect(wb.total).toBe(1);
      expect(wb.rows[0]?.['name']).toBe('Alice Chen');

      await wb.setSearchQuery('');
      await wb.toggleSort('name');
      expect(wb.sort).toEqual({ field: 'name', order: 'asc' });
      expect(wb.rows[0]?.['name']).toBe('Alice Chen');

      await wb.toggleSort('name');
      expect(wb.sort).toEqual({ field: 'name', order: 'desc' });
      expect(wb.rows[0]?.['name']).toBe('David Miller');

      // Create with validation failure then valid submission
      wb.openCreate();
      expect(wb.viewMode).toBe('create');
      expect(await wb.submitForm()).toBe(false);
      expect(wb.formErrors['name']).toBe('Name is required');
      expect(wb.formErrors['email']).toBe('Email is required');

      wb.setFieldValue('name', 'Elena Park');
      wb.setFieldValue('email', 'elena@example.com');
      wb.setFieldValue('role', 'admin');
      expect(wb.isDirty).toBe(true);
      expect(await wb.submitForm()).toBe(true);
      expect(wb.viewMode).toBe('list');
      expect(wb.total).toBe(5);

      // Edit existing record
      const targetRecord = wb.rows.find((row) => row['name'] === 'Elena Park');
      expect(targetRecord).toBeDefined();
      wb.openEdit(targetRecord as BaseRecord);
      expect(wb.viewMode).toBe('edit');
      wb.setFieldValue('name', 'Elena Park-Kim');
      expect(await wb.submitForm()).toBe(true);

      await wb.setSearchQuery('Elena Park-Kim');
      expect(wb.total).toBe(1);

      // Multi-select & batch delete
      await wb.setSearchQuery('');
      wb.toggleSelectAll();
      expect(wb.selectedIds.length).toBe(wb.rows.length);
      const countBefore = wb.total;
      const removedCount = wb.selectedIds.length;
      expect(await wb.deleteSelected()).toBe(true);
      expect(wb.total).toBe(countBefore - removedCount);

      // Switch to bare ResourceContract resource (columns derived automatically)
      await wb.selectResource('orders');
      expect(wb.activeResourceName).toBe('orders');
      expect(wb.listFields.map((field) => field.key)).toEqual(['id', 'customer', 'amount', 'status']);
      expect(wb.rows.length).toBeGreaterThan(0);

      // Command palette filtering, safe negative wrap-around & execution
      wb.commandPalette.open();
      wb.commandPalette.moveHighlight(-99);
      expect(wb.commandPalette.highlightedIndex).toBeGreaterThanOrEqual(0);
      expect(wb.commandPalette.highlightedIndex).toBeLessThan(wb.commandPalette.filteredCommands.length);
      wb.commandPalette.setQuery('dark');
      expect(wb.commandPalette.filteredCommands).toHaveLength(1);
      expect(await wb.commandPalette.executeHighlighted()).toBe(true);
      expect(wb.commandPalette.isOpen).toBe(false);
      expect(wb.themeMode).toBe('dark');

      // Cancelling a dirty create form resets isDirty
      await wb.selectResource('users');
      wb.openCreate();
      wb.setFieldValue('name', 'Temp');
      expect(wb.isDirty).toBe(true);
      wb.backToList();
      expect(wb.isDirty).toBe(false);
    } finally {
      dispose();
    }
  });

  it('discards stale list responses when switching resources rapidly', async () => {
    const resolvers = new Map<string, (result: GetListResult<BaseRecord>) => void>();
    const deferredProvider: DataProvider = {
      getApiUrl: () => 'mock://deferred',
      getList: <TData extends BaseRecord = BaseRecord>(params: GetListParams) =>
        new Promise<GetListResult<TData>>((resolve) => {
          resolvers.set(params.resource, resolve as (result: GetListResult<BaseRecord>) => void);
        }),
      getOne: async () => ({ data: {} as never }),
      create: async () => ({ data: {} as never }),
      update: async () => ({ data: {} as never }),
      deleteOne: async () => ({ data: {} as never }),
    };

    let wb!: DesktopWorkbench;
    const dispose = $effect.root(() => {
      wb = createDesktopWorkbench({
        dataProvider: deferredProvider,
        resources: [
          { name: 'slow', label: 'Slow', fields: [{ key: 'id', label: 'ID', type: 'text' }] },
          { name: 'fast', label: 'Fast', fields: [{ key: 'id', label: 'ID', type: 'text' }] },
        ],
      });
    });

    try {
      const switchPromise = wb.selectResource('fast');
      resolvers.get('fast')?.({ data: [{ id: 'fast-1' }], total: 1 });
      await switchPromise;
      expect(wb.rows[0]?.['id']).toBe('fast-1');

      // Stale response arrives later and must be ignored.
      resolvers.get('slow')?.({ data: [{ id: 'stale-slow' }], total: 1 });
      await flushAsync();
      expect(wb.activeResourceName).toBe('fast');
      expect(wb.rows[0]?.['id']).toBe('fast-1');
    } finally {
      dispose();
    }
  });
});
