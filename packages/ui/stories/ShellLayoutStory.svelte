<script lang="ts">
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import {
    provideAdminContext,
    type DataProvider,
    type MenuItem,
    type ResourceDefinition,
  } from '@svadmin/core';
  import Layout from '../src/components/Layout.svelte';
  import MetricStrip from '../src/components/MetricStrip.svelte';
  import PageContainer from '../src/components/PageContainer.svelte';
  import { uiPreferences } from '../src/ui-preferences.svelte.js';

  let {
    navigation = 'side',
    showTabs = true,
  }: {
    navigation?: 'side' | 'top' | 'mix';
    showTabs?: boolean;
  } = $props();

  $effect.pre(() => {
    uiPreferences.navigation = navigation;
    uiPreferences.showTabs = showTabs;
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const resources: ResourceDefinition[] = [
    { name: 'orders', label: 'Orders', fields: [{ key: 'id', label: 'ID', type: 'number' }] },
    { name: 'customers', label: 'Customers', fields: [{ key: 'name', label: 'Name', type: 'text' }] },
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

  const menu: MenuItem[] = [
    { name: 'overview', label: 'Overview', icon: 'dashboard', href: '/' },
    {
      name: 'commerce',
      label: 'Commerce',
      icon: 'list',
      children: [
        { name: 'orders', label: 'Orders', href: '/orders' },
        { name: 'customers', label: 'Customers', href: '/customers' },
      ],
    },
  ];
</script>

<QueryClientProvider client={queryClient}>
  <div class="h-[520px] overflow-hidden rounded-lg border border-border" data-story="shell-layout">
    <Layout
      title="Northstar Admin"
      {menu}
      activePath="/orders"
      routeMode="path"
      {showTabs}
      footer={true}
    >
      <PageContainer title="Orders Console" subTitle="Enterprise shell with side, top, and mix navigation">
        <MetricStrip
          items={[
            { label: 'Active Orders', value: '1,482', trend: '+9.2%', tone: 'positive' },
            { label: 'SLA Uptime', value: '99.97%', tone: 'default' },
            { label: 'Pending Approvals', value: '7', tone: 'warning' },
          ]}
        />
      </PageContainer>
    </Layout>
  </div>
</QueryClientProvider>
