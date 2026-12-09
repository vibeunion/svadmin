<script lang="ts">
  import { untrack } from 'svelte';
  import { QueryClient, setQueryClientContext } from '@tanstack/svelte-query';
  import {
    createHashRouterProvider,
    type AuthProvider,
    type DataProvider,
    type MenuItem,
    type ResourceDefinition,
  } from '@svadmin/core';
  import AdminApp, { type AdminPageRoute } from './AdminApp.svelte';
  import Layout from './Layout.svelte';
  import Sidebar from './Sidebar.svelte';
  import RouteAccessGuard from './RouteAccessGuard.svelte';
  import NotificationCenter from './NotificationCenter.svelte';
  import NotificationDrawer from './NotificationDrawer.svelte';
  import { provideNotificationInbox } from './notification-inbox.svelte.js';
  import { provideAccess } from '@svadmin/core';
  import { provideAdminContext } from '@svadmin/core';
  import { provideRouterState } from '../router-state.svelte.js';
  import AdminAppTestPage from './admin-app-custom-route.test-page.svelte';

  let {
    mode = 'layout-pro',
    canAdmin = false,
    authProvider,
    menu = [],
    pageRoutes = [],
    layoutProps = {},
  }: {
    mode?: 'layout-pro' | 'sidebar-guest' | 'admin-keepalive' | 'notifications-sync' | 'route-guard';
    canAdmin?: boolean;
    authProvider?: AuthProvider;
    menu?: MenuItem[];
    pageRoutes?: readonly AdminPageRoute[];
    layoutProps?: Record<string, unknown>;
  } = $props();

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
  const resources: ResourceDefinition[] = [
    { name: 'orders', label: 'Orders', fields: [] },
  ];

  const initialMode = untrack(() => mode);
  if (initialMode === 'sidebar-guest') {
    provideRouterState(router);
    provideAdminContext({
      dataProvider,
      resources,
      routerProvider: router,
    });
    provideAccess({ canAdmin: untrack(() => canAdmin) });
  } else if (initialMode === 'notifications-sync') {
    provideNotificationInbox([
      {
        id: 'u1',
        title: 'Unified Task',
        description: 'Needs sign-off',
        type: 'warning',
        category: 'TASKS',
        read: false,
        createdAt: '5m ago',
        actionLabel: 'Inspect',
        href: '/orders',
      },
    ]);
  } else if (initialMode === 'route-guard') {
    setQueryClientContext(new QueryClient({ defaultOptions: { queries: { retry: false } } }));
    provideAdminContext({
      dataProvider,
      resources,
      routerProvider: router,
    });
    provideAccess({ canAdmin: untrack(() => canAdmin) });
  } else if (initialMode !== 'admin-keepalive') {
    provideRouterState(router);
    provideAdminContext({
      dataProvider,
      resources,
      routerProvider: router,
    });
  }
</script>

{#if mode === 'sidebar-guest'}
  <div class="relative">
    <Sidebar
      collapsed={false}
      identity={null}
      title="GuestApp"
      {menu}
      onToggle={() => {
        const event = new CustomEvent('svadmin:guest-toggle');
        window.dispatchEvent(event);
      }}
      onLogout={() => {}}
    />
  </div>
{:else if mode === 'notifications-sync'}
  <NotificationCenter showFilters={true} showDrawerButton={true} />
  <NotificationDrawer />
{:else if mode === 'route-guard'}
  <RouteAccessGuard access="canAdmin">
    <div data-testid="guarded-content">Secret Admin Panel</div>
  </RouteAccessGuard>
{:else if mode === 'admin-keepalive'}
  {#snippet dash()}
    <div data-testid="keepalive-dash">
      <input data-testid="keepalive-input" aria-label="KeepAlive draft" />
    </div>
  {/snippet}
  <AdminApp
    {dataProvider}
    {...(authProvider ? { authProvider } : {})}
    routerProvider={router}
    {resources}
    {menu}
    {pageRoutes}
    dashboard={dash}
    showTabs={true}
    keepAliveTabs={true}
    access={{ canAdmin }}
  />
{:else}
  <Layout title="ProShell" {menu} {...layoutProps}>
    {#snippet menuExtraRender({ collapsed })}
      <div data-testid="menu-extra">Extra:{collapsed ? 'collapsed' : 'open'}</div>
    {/snippet}
    {#snippet collapsedButtonRender({ collapsed, toggle })}
      <button type="button" data-testid="custom-collapse-btn" onclick={toggle}>
        Collapse:{collapsed ? 'yes' : 'no'}
      </button>
    {/snippet}
    {#snippet headerTitleRender({ title })}
      <span data-testid="header-title-custom">Brand:{title}</span>
    {/snippet}
    {#snippet headerContentRender()}
      <div data-testid="header-content-custom">CenterSlot</div>
    {/snippet}
    {#snippet pageTitleRender({ title, path })}
      <div data-testid="page-title-custom">{title}@{path}</div>
    {/snippet}
    <AdminAppTestPage route="/orders" params={{}} />
  </Layout>
{/if}
