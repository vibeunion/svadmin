import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  defineResource,
  resetContext,
  type AppListItem,
  type AuthProvider,
  type DataProvider,
  type MenuItem,
  type ResourceDefinition,
} from '@svadmin/core';
import { Type } from 'typebox';
import { resetUiPreferences, updateUiPreferences } from '../ui-preferences.svelte.js';
import { initRouter } from '../router-state.svelte.js';
import AdminApp from './AdminApp.svelte';
import Layout from './Layout.svelte';
import Sidebar from './Sidebar.svelte';
import Breadcrumbs from './Breadcrumbs.svelte';
import CommandPalette from './CommandPalette.svelte';
import NotificationCenter from './NotificationCenter.svelte';
import NotificationDrawer from './NotificationDrawer.svelte';
import RegisterResultPage from './RegisterResultPage.svelte';
import TagSelect from './TagSelect.svelte';
import WorkplaceTemplate from './templates/WorkplaceTemplate.svelte';
import MonitorTemplate from './templates/MonitorTemplate.svelte';
import AnalysisTemplate from './templates/AnalysisTemplate.svelte';
import SearchTableTemplate from './templates/SearchTableTemplate.svelte';
import CardListTemplate from './templates/CardListTemplate.svelte';
import BasicListTemplate from './templates/BasicListTemplate.svelte';
import SearchListTemplate from './templates/SearchListTemplate.svelte';
import BasicFormTemplate from './templates/BasicFormTemplate.svelte';
import StepFormTemplate from './templates/StepFormTemplate.svelte';
import BasicDetailTemplate from './templates/BasicDetailTemplate.svelte';
import AdvancedDetailTemplate from './templates/AdvancedDetailTemplate.svelte';
import ResultTemplate from './templates/ResultTemplate.svelte';
import ExceptionTemplate from './templates/ExceptionTemplate.svelte';
import UserInfoTemplate from './templates/UserInfoTemplate.svelte';
import AccountCenterTemplate from './templates/AccountCenterTemplate.svelte';
import {
  findMenuTrailByPrefix,
  resolveActiveParentKeys,
  resolveSidebarItemPath,
  transformSidebarMenuItems,
} from './admin-route-helpers.js';

const itemsResource: ResourceDefinition = {
  name: 'items',
  label: 'Items',
  contract: defineResource('items', {
    record: Type.Object({ id: Type.String(), name: Type.String() }),
  }),
  fields: [
    { key: 'id', label: 'ID', type: 'text' },
    { key: 'name', label: 'Name', type: 'text' },
  ],
};

const mockDataProvider: DataProvider = {
  getApiUrl: () => '/api',
  getList: async () => ({ data: [{ id: '1', name: 'Widget' }] as never, total: 1 }),
  getOne: async ({ id }) => ({ data: { id: String(id), name: 'Widget' } as never }),
  getMany: async ({ ids }) => ({ data: ids.map((id) => ({ id: String(id), name: 'Widget' })) as never }),
  create: async ({ variables }) => ({ data: { id: '2', ...(variables as Record<string, unknown>) } as never }),
  update: async ({ id, variables }) => ({ data: { id: String(id), ...(variables as Record<string, unknown>) } as never }),
  deleteOne: async ({ id }) => ({ data: { id: String(id), name: 'Widget' } as never }),
  deleteMany: async () => ({ data: [] }),
  custom: async () => ({ data: {} }),
};

describe('Worker R4-3B: ProLayout meta/appList/passthrough/KeepAlive & standard templates', () => {
  let animateSpy: ReturnType<typeof vi.spyOn> | undefined;

  beforeAll(() => {
    animateSpy = vi.spyOn(Element.prototype, 'animate').mockImplementation(() => ({
      finished: Promise.resolve({} as Animation),
      cancel: () => {},
      finish: () => {},
      play: () => {},
      pause: () => {},
      reverse: () => {},
      persist: () => {},
      commitStyles: () => {},
      updatePlaybackRate: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
      onfinish: null,
      oncancel: null,
      onremove: null,
      effect: null,
      id: '',
      pending: false,
      playState: 'finished',
      replaceState: 'active',
      startTime: 0,
      currentTime: 0,
      playbackRate: 1,
      timeline: null,
    }) as unknown as Animation);
  });

  afterAll(() => {
    animateSpy?.mockRestore();
  });

  beforeEach(() => {
    resetUiPreferences();
    localStorage.clear();
    sessionStorage.clear();
    window.location.hash = '#/';
  });

  afterEach(() => {
    cleanup();
    resetContext();
    resetUiPreferences();
  });

  it('honors hideChildrenInMenu, hideInBreadcrumb, parentKeys, and node-level flatMenu', async () => {
    const menu: MenuItem[] = [
      {
        name: 'catalog',
        label: 'Catalog',
        href: '/catalog',
        hideChildrenInMenu: true,
        children: [
          { name: 'catalog-detail', label: 'Catalog Detail', href: '/catalog/detail' },
        ],
      },
      {
        name: 'flattened',
        label: 'Flattened Group',
        flatMenu: true,
        children: [
          { name: 'flat-child', label: 'Flat Child', href: '/flat-child' },
        ],
      },
      {
        name: 'hidden-group',
        label: 'Hidden Group',
        hideInBreadcrumb: true,
        children: [
          { name: 'items-page', label: 'Items Page', href: '/items' },
        ],
      },
      {
        name: 'secret-edit',
        label: 'Secret Edit',
        href: '/other-edit',
        meta: { hidden: true },
        parentKeys: ['flat-child'],
      },
    ];

    const transformed = transformSidebarMenuItems(menu);
    expect(transformed.find((m) => m.name === 'catalog')?.children).toBeUndefined();
    expect(transformed.some((m) => m.name === 'flattened')).toBe(false);
    expect(transformed.some((m) => m.name === 'flat-child')).toBe(true);

    expect(resolveActiveParentKeys(menu, '/other-edit').has('flat-child')).toBe(true);
    const flatNode = transformed.find((m) => m.name === 'flat-child');
    expect(flatNode).toBeTruthy();
    if (flatNode) {
      expect(resolveSidebarItemPath(flatNode, '/other-edit', menu)).toBe('/flat-child');
    }
    const trail = findMenuTrailByPrefix(menu, '/items');
    expect(trail?.trail.map((n) => n.name)).toEqual(['hidden-group', 'items-page']);

    // Render Breadcrumbs on /items -> hidden-group excluded due to hideInBreadcrumb
    window.location.hash = '#/items';
    initRouter();
    const crumbsView = render(Breadcrumbs, { props: { menu } });
    expect(crumbsView.container.textContent).not.toContain('Hidden Group');
    expect(crumbsView.container.textContent).toContain('Items Page');
    crumbsView.unmount();

    // Render Sidebar with flatMenu & hideChildrenInMenu
    const sidebarView = render(Sidebar, {
      props: {
        collapsed: false,
        identity: null,
        title: 'Test',
        menu,
        onToggle: () => {},
        onLogout: () => {},
      },
    });
    await waitFor(() => {
      expect(sidebarView.container.textContent).toContain('Catalog');
      expect(sidebarView.container.textContent).not.toContain('Catalog Detail');
      expect(sidebarView.container.textContent).not.toContain('Flattened Group');
      expect(sidebarView.container.textContent).toContain('Flat Child');
    });
  });

  it('forwards all Pro layout props and reacts to runtime uiPreferences.showTabs in AdminApp', async () => {
    const appClick = vi.fn();
    const appList: AppListItem[] = [
      { title: 'Analytics Hub', desc: 'KPI & Funnel', group: 'Core', href: '/analytics', onClick: appClick },
    ];
    const headerTitle = createRawSnippet(() => ({ render: () => '<span data-testid="custom-header-title">Pro Title</span>' }));
    const headerContent = createRawSnippet(() => ({ render: () => '<span data-testid="custom-header-content">Env: Prod</span>' }));
    const menuExtra = createRawSnippet(() => ({ render: () => '<div data-testid="custom-menu-extra">Workspace A</div>' }));
    const pageTitle = createRawSnippet(() => ({ render: () => '<div data-testid="custom-page-title">Custom Page Title</div>' }));
    const customActions = createRawSnippet(() => ({ render: () => '<button data-testid="custom-actions-render">Quick</button>' }));
    const onTabRefresh = vi.fn();

    const { container } = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        resources: [itemsResource],
        title: 'Pro Shell',
        appList,
        appListTitle: 'Switch App',
        siderMenuType: 'group',
        headerTitleRender: headerTitle,
        headerContentRender: headerContent,
        menuExtraRender: menuExtra,
        pageTitleRender: pageTitle,
        actionsRender: customActions,
        waterMarkProps: { content: 'CONFIDENTIAL' },
        footer: true,
        onTabRefresh,
      },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-testid="custom-header-title"]')).toBeTruthy();
      expect(container.querySelector('[data-testid="custom-header-content"]')).toBeTruthy();
      expect(container.querySelector('[data-testid="custom-menu-extra"]')).toBeTruthy();
      expect(container.querySelector('[data-testid="custom-page-title"]')).toBeTruthy();
      expect(container.querySelector('[data-testid="custom-actions-render"]')).toBeTruthy();
      expect(container.querySelector('[data-slot="app-footer"]')).toBeTruthy();
      expect(container.querySelector('[data-svadmin-watermark-overlay="true"]')).toBeTruthy();
    });

    // Open appList popover
    const appTrigger = container.querySelector<HTMLButtonElement>('[data-svadmin-app-list-trigger]');
    expect(appTrigger).toBeTruthy();
    if (appTrigger) {
      await fireEvent.click(appTrigger);
      await waitFor(() => {
        expect(document.querySelector('[data-svadmin-app-list-popover]')).toBeTruthy();
      });
      const itemLink = document.querySelector<HTMLAnchorElement>('[data-svadmin-app-list-item="Analytics Hub"]');
      expect(itemLink).toBeTruthy();
      if (itemLink) await fireEvent.click(itemLink);
      expect(appClick).toHaveBeenCalledTimes(1);
    }

    // Runtime uiPreferences.showTabs enables keep-alive & tab bar dynamically
    expect(container.querySelector('[data-svadmin-keep-alive="true"]')).toBeNull();
    updateUiPreferences({ showTabs: true });
    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-layout-tabs]')).toBeTruthy();
      expect(container.querySelector('[data-svadmin-keep-alive="true"]')).toBeTruthy();
    });
  });

  it('caches visited routes in standalone <Layout keepAlive> without showTabs', async () => {
    const renderRoute = createRawSnippet((path: () => string) => ({
      render: () => `<div data-route-pane="${path()}">Route ${path()}</div>`,
    }));
    const childBody = createRawSnippet(() => ({ render: () => '<div>Fallback</div>' }));

    const view = render(Layout, {
      props: {
        title: 'Standalone',
        keepAlive: true,
        showTabs: false,
        activePath: '/alpha',
        renderRoute,
        children: childBody,
      },
    });

    await waitFor(() => {
      expect(view.container.querySelector('[data-svadmin-keep-alive-pane="/alpha"]')).toBeTruthy();
    });

    await view.rerender({
      title: 'Standalone',
      keepAlive: true,
      showTabs: false,
      activePath: '/beta',
      renderRoute,
      children: childBody,
    });

    await waitFor(() => {
      const alphaPane = view.container.querySelector('[data-svadmin-keep-alive-pane="/alpha"]');
      const betaPane = view.container.querySelector('[data-svadmin-keep-alive-pane="/beta"]');
      expect(alphaPane).toBeTruthy();
      expect(betaPane).toBeTruthy();
      expect(alphaPane?.hasAttribute('hidden')).toBe(true);
      expect(betaPane?.hasAttribute('hidden')).toBe(false);
    });
  });

  it('supports menu/routes & recent searches in CommandPalette and loadMore in notifications', async () => {
    const loadMore = vi.fn();
    const centerView = render(NotificationCenter, {
      props: {
        items: [{ id: '1', title: 'Alert 1', read: false }],
        hasMore: true,
        loadMore,
        open: true,
      },
    });
    const loadMoreBtn = document.querySelector<HTMLButtonElement>('[data-notification-load-more]');
    expect(loadMoreBtn).toBeTruthy();
    if (loadMoreBtn) await fireEvent.click(loadMoreBtn);
    expect(loadMore).toHaveBeenCalledTimes(1);
    centerView.unmount();

    const drawerLoadMore = vi.fn();
    const drawerView = render(NotificationDrawer, {
      props: {
        open: true,
        items: [{ id: '1', title: 'Notice 1', read: false }],
        hasMore: true,
        loadMore: drawerLoadMore,
      },
    });
    const drawerBtn = document.querySelector<HTMLButtonElement>('[data-notification-drawer-load-more]');
    expect(drawerBtn).toBeTruthy();
    if (drawerBtn) await fireEvent.click(drawerBtn);
    expect(drawerLoadMore).toHaveBeenCalledTimes(1);
    drawerView.unmount();

    // CommandPalette with menu + pageRoutes + recent search memory
    const menu: MenuItem[] = [
      { name: 'templates', label: 'Page Templates', href: '/templates' },
    ];
    const paletteView = render(CommandPalette, {
      props: {
        open: true,
        menu,
        pageRoutes: [{ path: '/reports', title: 'Executive Reports' }],
      },
    });
    await waitFor(() => {
      expect(document.body.textContent).toContain('Page Templates');
      expect(document.body.textContent).toContain('Executive Reports');
    });
    await fireEvent.click(screen.getByText('Executive Reports'));
    paletteView.unmount();

    const reopened = render(CommandPalette, {
      props: { open: true, menu },
    });
    await waitFor(() => {
      expect(document.body.textContent).toContain('Recent');
      expect(document.body.textContent).toContain('Executive Reports');
    });
    reopened.unmount();
  });

  it('renders RegisterResultPage publicly in AdminApp and handles resend/back-to-login', async () => {
    const onResend = vi.fn();
    const onBackToLogin = vi.fn();
    const resView = render(RegisterResultPage, {
      props: {
        title: 'Cloud',
        email: 'alice@example.com',
        onResend,
        onBackToLogin,
      },
    });
    expect(resView.container.textContent).toContain('alice@example.com');
    await fireEvent.click(screen.getByRole('button', { name: /Resend/i }));
    await waitFor(() => {
      expect(onResend).toHaveBeenCalledWith('alice@example.com');
      expect(screen.getByRole('status').textContent).toContain('alice@example.com');
    });
    await fireEvent.click(screen.getByRole('button', { name: /Back to sign in/i }));
    expect(onBackToLogin).toHaveBeenCalledTimes(1);
    resView.unmount();

    const unauthProvider: AuthProvider = {
      login: async () => ({ success: true }),
      logout: async () => ({ success: true }),
      check: async () => ({ authenticated: false }),
      getIdentity: async () => null,
      register: async () => ({ success: true }),
    };
    window.location.hash = '#/register-result?email=bob%40example.com';
    const appView = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        authProvider: unauthProvider,
        resources: [itemsResource],
      },
    });
    await waitFor(() => {
      expect(appView.container.querySelector('[data-svadmin-component="RegisterResultPage"]')).toBeTruthy();
      expect(appView.container.textContent).toContain('bob@example.com');
    });
  });

  it('supports TagSelect check-all, individual toggle, and expand/collapse', async () => {
    const onchange = vi.fn();
    const { container } = render(TagSelect, {
      props: {
        label: 'Category',
        defaultExpanded: true,
        options: [
          { value: 'cat1', label: 'Analytics' },
          { value: 'cat2', label: 'Security' },
        ],
        onchange,
      },
    });
    const allBtn = container.querySelector<HTMLButtonElement>('[data-svadmin-tag-select-all]');
    const toggleBtn = container.querySelector<HTMLButtonElement>('[data-svadmin-tag-select-toggle]');
    expect(allBtn).toBeTruthy();
    expect(toggleBtn).toBeTruthy();
    if (allBtn) await fireEvent.click(allBtn);
    expect(onchange).toHaveBeenCalledWith(['cat1', 'cat2']);
    if (toggleBtn) await fireEvent.click(toggleBtn);
    expect(container.querySelector('[data-svadmin-component="TagSelect"]')?.getAttribute('data-expanded')).toBe('false');
  });

  it('renders all upgraded library templates in data-driven zero-snippet mode + AccountCenterTemplate', async () => {
    render(WorkplaceTemplate, {
      props: {
        title: 'Data Workplace',
        kpis: [{ label: 'Active Tasks', value: 42 }],
        projects: [{ id: 'p1', name: 'Core Shell', status: 'active' }],
        activities: [{ id: 'a1', title: 'Deployed v2' }],
        shortcutItems: [{ label: 'New Order' }],
        announcementItems: [{ title: 'Maintenance tonight', tag: 'Notice' }],
      },
    });
    expect(screen.getByText('Core Shell')).toBeTruthy();
    cleanup();

    render(MonitorTemplate, {
      props: {
        title: 'Data Monitor',
        kpis: [{ label: 'QPS', value: 1200 }],
        alertItems: [{ title: 'Latency spike', tone: 'warning' }],
        activityItems: [{ id: 'm1', title: 'Scaled nodes' }],
        statusItems: [{ label: 'Region', value: 'us-east-1' }],
      },
    });
    expect(screen.getByText('Latency spike')).toBeTruthy();
    cleanup();

    render(AnalysisTemplate, {
      props: {
        title: 'Data Analysis',
        kpis: [{ label: 'Conversion', value: '4.8%' }],
        breakdownItems: [{ label: 'Organic', value: '62%', percent: 62 }],
        recordItems: [{ label: 'Top Channel', value: 'Search' }],
      },
    });
    expect(screen.getByText('Organic')).toBeTruthy();
    cleanup();

    render(SearchTableTemplate, {
      props: {
        title: 'Data Search Table',
        columns: [{ key: 'name', label: 'Name' }],
        rows: [{ id: '1', name: 'Row Alpha' }],
      },
    });
    expect(screen.getByText('Row Alpha')).toBeTruthy();
    cleanup();

    render(CardListTemplate, {
      props: {
        title: 'Data Card List',
        cards: [{ id: 'c1', title: 'Card One', description: 'Desc' }],
        onAddCard: () => {},
      },
    });
    expect(screen.getByText('Card One')).toBeTruthy();
    cleanup();

    render(BasicListTemplate, {
      props: {
        title: 'Data Basic List',
        listItems: [{ id: 'l1', title: 'List Row 1' }],
      },
    });
    expect(screen.getByText('List Row 1')).toBeTruthy();
    cleanup();

    render(SearchListTemplate, {
      props: {
        title: 'Data Search List',
        showModeTabs: true,
        tagOptions: [{ value: 't1', label: 'Tag One' }],
        articles: [{ id: 'ar1', title: 'Article A', tags: ['t1'] }],
        projects: [{ id: 'pr1', name: 'Project P', status: 'active', tags: ['t1'] }],
        applications: [{ id: 'ap1', name: 'App X', category: 't1', tags: ['t1'] }],
      },
    });
    expect(screen.getByText('Article A')).toBeTruthy();
    await fireEvent.click(screen.getByRole('tab', { name: 'Projects' }));
    expect(screen.getByText('Project P')).toBeTruthy();
    await fireEvent.click(screen.getByRole('tab', { name: 'Applications' }));
    expect(screen.getByText('App X')).toBeTruthy();
    cleanup();

    const onsubmit = vi.fn();
    render(BasicFormTemplate, {
      props: {
        title: 'Data Basic Form',
        fields: [{ key: 'name', label: 'Project Name', type: 'text', required: true }],
        values: { name: 'Alpha' },
        onsubmit,
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onsubmit).toHaveBeenCalledWith({ name: 'Alpha' });
    cleanup();

    render(StepFormTemplate, {
      props: {
        title: 'Data Step Form',
        steps: [{ title: 'Step 1' }, { title: 'Step 2' }],
        stepFields: [
          [{ key: 'org', label: 'Organization' }],
          [{ key: 'note', label: 'Notes' }],
        ],
      },
    });
    expect(screen.getByLabelText('Organization')).toBeTruthy();
    cleanup();

    render(BasicDetailTemplate, {
      props: {
        title: 'Data Basic Detail',
        fields: [{ label: 'Order No', value: 'ORD-100' }],
        summaryItems: [{ label: 'Total', value: '$420' }],
      },
    });
    expect(screen.getByText('ORD-100')).toBeTruthy();
    cleanup();

    render(AdvancedDetailTemplate, {
      props: {
        title: 'Data Advanced Detail',
        kpis: [{ label: 'SLA', value: '99.9%' }],
        fields: [{ label: 'Tenant', value: 'Acme' }],
      },
    });
    expect(screen.getByText('Acme')).toBeTruthy();
    cleanup();

    render(ResultTemplate, {
      props: {
        status: 'success',
        title: 'Done',
        detailItems: [{ label: 'ID', value: '99' }],
        primaryAction: { label: 'Continue', onclick: () => {} },
      },
    });
    expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy();
    cleanup();

    render(ExceptionTemplate, { props: { status: 404 } });
    expect(screen.getByRole('button', { name: 'Back home' })).toBeTruthy();
    cleanup();

    render(UserInfoTemplate, {
      props: {
        title: 'Data User Info',
        profile: { name: 'Ada Lovelace', title: 'Engineer' },
        projectItems: [{ id: 'up1', name: 'Analytical Engine', status: 'active' }],
      },
    });
    expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    cleanup();

    const onTagsChange = vi.fn();
    render(AccountCenterTemplate, {
      props: {
        profile: { name: 'Jordan Lee', role: 'Architect' },
        tags: ['Svelte'],
        articles: [{ id: 'ac1', title: 'Center Article' }],
        applications: [{ id: 'ac2', name: 'Center App' }],
        projects: [{ id: 'ac3', name: 'Center Project', status: 'active' }],
        onTagsChange,
      },
    });
    expect(screen.getByText('Center Article')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: /Add tag/i }));
    const tagInput = screen.getByLabelText('New tag');
    await fireEvent.input(tagInput, { target: { value: 'Runes' } });
    await fireEvent.blur(tagInput);
    expect(onTagsChange).toHaveBeenCalledWith(['Svelte', 'Runes']);
    await fireEvent.click(screen.getByRole('tab', { name: /Projects/i }));
    expect(screen.getByText('Center Project')).toBeTruthy();
  });
});
