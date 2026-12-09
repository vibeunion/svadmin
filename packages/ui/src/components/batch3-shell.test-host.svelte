<script lang="ts">
  import AdminApp from './AdminApp.svelte';
  import Access from './Access.svelte';
  import PageContainer from './PageContainer.svelte';
  import FooterToolbar from './FooterToolbar.svelte';
  import { createHashRouterProvider, useAccess, useDict, useModel, type DataProvider } from '@svadmin/core';

  interface Props {
    initialDone?: boolean;
  }
  let { initialDone = $bindable(false) }: Props = $props();

  const router = createHashRouterProvider();
  const dataProvider: DataProvider = {
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: { id: 1 } }),
    getMany: async () => ({ data: [] }),
    create: async ({ variables }) => ({ data: variables as Record<string, unknown> }),
    update: async ({ variables }) => ({ data: variables as Record<string, unknown> }),
    deleteOne: async () => ({ data: { id: 1 } }),
    getApiUrl: () => '/api',
  };

  const notifications = [
    { id: '1', title: 'Task A', category: 'TASKS', read: false },
    { id: '2', title: 'Task B', category: 'TASKS', read: true },
    { id: '3', title: 'Alert 1', category: 'SECURITY_ALERTS', read: false },
  ];
</script>

{#snippet dashboardView()}
  {@const acc = useAccess()}
  {@const summaryDict = useDict('summary')}
  {@const cfg = useModel<{ title: string }>('appConfig')}
  <PageContainer
    title="Batch3 Pro Page"
    tabs={[
      { key: 'overview', label: 'Overview', badge: 3 },
      { key: 'logs', label: 'Logs' },
    ]}
    affixProps={{ offsetTop: 12 }}
    waterMarkProps={{ content: 'SVADMIN-B3' }}
    tabProps={{ size: 'sm' }}
  >
    <Access accessible={Boolean(acc['canExport'])}>
      {#snippet fallback()}
        <span data-testid="access-denied">Denied</span>
      {/snippet}
      <span data-testid="access-granted">Allowed:{cfg.title}:{summaryDict.items[0]?.label ?? ''}</span>
    </Access>
    <FooterToolbar>
      {#snippet renderContent({ errors })}
        <span data-testid="footer-custom">CustomFooter:{errors.length}</span>
      {/snippet}
    </FooterToolbar>
  </PageContainer>
{/snippet}

{#snippet loadingFallback()}
  <div data-testid="initial-fallback">Booting initial state...</div>
{/snippet}

<AdminApp
  {dataProvider}
  routerProvider={router}
  resources={[{ name: 'orders', label: 'Orders', fields: [] }]}
  dashboard={dashboardView}
  {notifications}
  showTabs={true}
  tabStorageKey="svadmin-b3-shell-tabs"
  pageTransitionPreset="scale"
  getInitialState={async () => {
    initialDone = true;
    return { canExport: true };
  }}
  initialStateLoadingFallback={loadingFallback}
  access={(state) => ({ canExport: Boolean(state?.['canExport']) })}
  models={{ appConfig: { title: 'Studio' } }}
  getDict={async () => [{ label: 'Ready', value: 'ready' }]}
/>
