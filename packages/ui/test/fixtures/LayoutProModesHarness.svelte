<script lang="ts">
  import { defineResource, type DataProvider, type MenuItem, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { definedOptions } from '@svadmin/core/options';
  import { Type } from 'typebox';
  import AdminApp from '../../src/components/AdminApp.svelte';

  interface Props {
    menu?: MenuItem[];
    pathname?: string;
    showTabs?: boolean;
    keepAliveTabs?: boolean;
    watermark?: string | boolean;
    searchableSidebar?: boolean;
  }

  let {
    menu,
    pathname = $bindable('/'),
    showTabs,
    keepAliveTabs,
    watermark,
    searchableSidebar = false,
  }: Props = $props();

  const resources: ResourceDefinition[] = [
    {
      name: 'users',
      label: 'Users',
      group: 'Identity',
      contract: defineResource('users', { record: Type.Object({ id: Type.String(), name: Type.String() }) }),
      fields: [{ key: 'name', label: 'Name', type: 'text' }],
    },
    {
      name: 'orders',
      label: 'Orders',
      contract: defineResource('orders', { record: Type.Object({ id: Type.String(), code: Type.String() }) }),
      fields: [{ key: 'code', label: 'Code', type: 'text' }],
    },
  ];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async () => ({ data: [], total: 0 }),
    getOne: async ({ id }) => ({ data: { id } as never }),
    create: async ({ variables }) => ({ data: { id: '1', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: ({ to }) => { pathname = to; },
    back: () => { pathname = '/'; },
    parse: () => ({ pathname, params: {} }),
  };

  const authProvider = {
    login: async () => ({ success: true }),
    logout: async () => ({ success: true }),
    check: async () => ({ authenticated: true }),
    getIdentity: async () => ({ id: '1', name: 'Admin User' }),
    onError: async () => ({}),
  };
</script>

{#snippet dashboard()}
  <div data-testid="layout-body">Workspace Body ({pathname})</div>
{/snippet}

<AdminApp
  {dataProvider}
  {authProvider}
  {resources}
  {routerProvider}
  locale="en"
  title="SVAdmin Pro"
  {...definedOptions({ menu, showTabs, keepAliveTabs, watermark, searchableSidebar })}
  {dashboard}
/>
