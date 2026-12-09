<script lang="ts">
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import {
    provideAccess,
    provideAdminContext,
    provideInitialState,
    provideModels,
    type DataProvider,
    type ResourceDefinition,
  } from '@svadmin/core';
  import DevTools from '../src/components/DevTools.svelte';
  import DevToolsStatePanel from '../src/components/devtools/DevToolsStatePanel.svelte';
  import { Badge } from '../src/components/ui/badge/index.js';

  let { kind = 'dock' }: { kind?: 'dock' | 'state-panel' } = $props();

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const resources: ResourceDefinition[] = [
    {
      name: 'orders',
      label: 'Orders',
      primaryKey: 'id',
      fields: [
        { key: 'id', label: 'ID', type: 'number', required: true },
        { key: 'customer', label: 'Customer', type: 'text', required: true },
      ],
    },
    {
      name: 'users',
      label: 'Users',
      primaryKey: 'id',
      canDelete: false,
      fields: [{ key: 'email', label: 'Email', type: 'email', required: true }],
    },
  ];

  const dataProvider: DataProvider = {
    getApiUrl: () => '/api',
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: { id: 1 } }),
    create: async ({ variables }) => ({ data: { id: 1, ...variables } }),
    update: async ({ id, variables }) => ({ data: { id, ...variables } }),
    deleteOne: async ({ id }) => ({ data: { id } }),
  };

  provideAdminContext({
    dataProvider,
    resources,
    routerProvider: {
      go: () => {},
      back: () => {},
      parse: () => ({ pathname: '/orders', params: {} }),
    },
  });

  const initialStateCtrl = provideInitialState(
    () => ({
      currentUser: { id: 'u-1', name: 'Ada Lovelace', role: 'admin' },
      tenantId: 'tenant-northstar',
      apiToken: 'redacted-secret-token',
    }),
    {
      currentUser: { id: 'u-1', name: 'Ada Lovelace', role: 'admin' },
      tenantId: 'tenant-northstar',
      apiToken: 'redacted-secret-token',
    },
  );

  const accessHolder = provideAccess(() => ({
    canViewOrders: true,
    canDeleteUsers: false,
    canExportAudit: (ctx?: Record<string, unknown>) => ctx?.['role'] === 'admin',
  }));

  provideModels({
    workspace: () => ({
      activeRegion: 'us-west-2',
      secretKey: 'hidden-secret',
    }),
  });
</script>

<QueryClientProvider client={queryClient}>
  {#if kind === 'state-panel'}
    <div class="max-w-3xl rounded-lg border border-border bg-card p-4 space-y-3" data-story="devtools-state-panel">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold">DevTools State & SSE Inspector</h3>
        <Badge variant="outline">@svadmin/devtools</Badge>
      </div>
      <DevToolsStatePanel
        path="/orders"
        theme="light"
        colorTheme="indigo"
        locale="en"
        {resources}
        accessMap={accessHolder.current}
        {initialStateCtrl}
      />
    </div>
  {:else}
    <div class="rounded-lg border border-border bg-card p-4 space-y-3" data-story="devtools-dock">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-sm font-semibold">SVAdmin DevTools Dock</h3>
          <p class="text-xs text-muted-foreground">
            Click the docked DevTools trigger below to inspect state, providers, cache, access, tokens, and self-healing diagnostics.
          </p>
        </div>
        <Badge variant="secondary">Dev Mode</Badge>
      </div>
      <div class="flex items-center justify-end border-t border-border pt-3">
        <DevTools docked />
      </div>
    </div>
  {/if}
</QueryClientProvider>
