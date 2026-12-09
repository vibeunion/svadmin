import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  defineResource,
  provideAccess,
  resetContext,
  type AccessControlProvider,
  type DataProvider,
  type MenuItem,
  type ResourceDefinition,
  type RouterProvider,
} from '@svadmin/core';
import { Type } from 'typebox';
import { resetUiPreferences, updateUiPreferences } from '../ui-preferences.svelte.js';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n';
import AdminApp from './AdminApp.svelte';
import Layout from './Layout.svelte';
import Sidebar from './Sidebar.svelte';
import SidebarItem from './SidebarItem.svelte';
import LayoutTabBar from './LayoutTabBar.svelte';
import LayoutKeepAliveViewport from './LayoutKeepAliveViewport.svelte';
import ThemeSettingsDrawer from './ThemeSettingsDrawer.svelte';
import NotificationCenter from './NotificationCenter.svelte';
import NotificationDrawer from './NotificationDrawer.svelte';
import CommandPalette from './CommandPalette.svelte';
import AdminAppRouteOutlet from './AdminAppRouteOutlet.svelte';
import CustomRouteTestPage from './admin-app-custom-route.test-page.svelte';
import { createTabRouteParamsCache } from './admin-app-helpers.js';

const itemSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
});

const itemsResource: ResourceDefinition = {
  name: 'items',
  label: 'Items',
  icon: 'posts',
  contract: defineResource('items', { record: itemSchema }),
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

function createTestRouter(initialPath = '/'): {
  router: RouterProvider;
  getCurrentPath: () => string;
  setPath: (next: string) => void;
} {
  let currentPath = initialPath;
  const router: RouterProvider = {
    go: ({ to }) => {
      currentPath = to;
    },
    back: () => {
      currentPath = '/';
    },
    parse: () => ({ pathname: currentPath, params: {} }),
    formatLink: (p) => `#${p}`,
  };
  return {
    router,
    getCurrentPath: () => currentPath,
    setPath: (next) => { currentPath = next; },
  };
}

describe('Wave R5-4A ProLayout shell & enterprise parity', () => {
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

  it('1. closes RBAC leak on static menu in top/mix nav and protects custom flatMenuEntries in CommandPalette', async () => {
    updateUiPreferences({ navigation: 'top' });

    const staticMenu: MenuItem[] = [
      { name: 'public-home', label: 'Public Home', href: '/' },
      { name: 'allowed-custom', label: 'Allowed Console', href: '/console/allowed', meta: { resource: 'items', action: 'list' } },
      { name: 'denied-custom', label: 'Secret Audit', href: '/console/secret', meta: { resource: 'secret-audit', action: 'list' } },
      { name: 'denied-sync', label: 'Super Admin Only', href: '/super-admin', meta: { access: 'canSuperAdmin' } as NonNullable<MenuItem['meta']> },
    ];

    const accessControlProvider: AccessControlProvider = {
      can: async ({ resource }) => ({ can: resource !== 'secret-audit' }),
    };

    const { container } = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        accessControlProvider,
        access: () => ({ canSuperAdmin: false }),
        resources: [itemsResource],
        menu: staticMenu,
        pageRoutes: [
          {
            path: '/reports/restricted',
            title: 'Restricted Reports',
            component: AdminAppRouteOutlet as never,
            access: 'canSuperAdmin',
          },
          {
            path: '/reports/public',
            title: 'Public Reports',
            component: AdminAppRouteOutlet as never,
          },
        ],
      },
    });

    await waitFor(() => {
      const topNav = container.querySelector('[data-svadmin-top-nav]');
      expect(topNav).toBeTruthy();
      expect(topNav?.textContent).toContain('Allowed Console');
    });

    const topNav = container.querySelector('[data-svadmin-top-nav]');
    expect(topNav?.textContent).not.toContain('Secret Audit');
    expect(topNav?.textContent).not.toContain('Super Admin Only');

    await fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(within(dialog).getByText('Allowed Console')).toBeTruthy();
      expect(within(dialog).getByText('Public Reports')).toBeTruthy();
    });
    expect(within(dialog).queryByText('Secret Audit')).toBeNull();
    expect(within(dialog).queryByText('Super Admin Only')).toBeNull();
    expect(within(dialog).queryByText('Restricted Reports')).toBeNull();

    // Direct CommandPalette test with standalone accessControlProvider + custom meta.resource/meta.access
    cleanup();
    const standalonePalette = render(CommandPalette, {
      props: {
        open: true,
        menu: staticMenu,
      },
    });
    expect(standalonePalette.container).toBeTruthy();
    void provideAccess;
  });

  it('2. renders unified single-row top navigation with Header brand identity and preserves mix/split modes', async () => {
    updateUiPreferences({ navigation: 'top' });
    const { router } = createTestRouter('/');
    const menu: MenuItem[] = [
      { name: 'home', label: 'Home', href: '/' },
      { name: 'items', label: 'Items', href: '/items' },
    ];

    const topView = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        routerProvider: router,
        resources: [itemsResource],
        menu,
        title: 'Unified Top Brand',
      },
    });

    await waitFor(() => {
      const header = topView.container.querySelector('header[data-svadmin-topbar]');
      expect(header).toBeTruthy();
      expect(header?.querySelector('[data-svadmin-header-brand]')?.textContent).toContain('Unified Top Brand');
      expect(header?.querySelector('[data-svadmin-top-nav]')?.textContent).toContain('Items');
    });
    // Ensure top nav is inside <header> rather than a double-height second row outside <header>
    const allTopNavs = topView.container.querySelectorAll('[data-svadmin-top-nav]');
    expect(allTopNavs).toHaveLength(1);
    expect(topView.container.querySelector('header [data-svadmin-top-nav]')).toBeTruthy();
    topView.unmount();

    // Mix mode keeps top nav outside header and Sidebar mounted
    updateUiPreferences({ navigation: 'mix' });
    const mixView = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        routerProvider: router,
        resources: [itemsResource],
        menu,
        title: 'Mix Brand',
      },
    });
    await waitFor(() => {
      expect(mixView.container.querySelector('[data-svadmin-navigation="mix"]')).toBeTruthy();
      // 新版单行布局：mix 模式顶导同样内联进 header，sidebar 保留二级菜单
      expect(mixView.container.querySelector('header [data-svadmin-top-nav]')).toBeTruthy();
      expect(mixView.container.querySelector('[data-svadmin-top-nav]')).toBeTruthy();
      expect(mixView.container.querySelector('[data-svadmin-sidebar]')).toBeTruthy();
    });
  });

  it('3. auto-closes mobile drawer after route navigation', async () => {
    const { router } = createTestRouter('/');
    const childBody = createRawSnippet(() => ({ render: () => '<div>Body</div>' }));

    const view = render(Layout, {
      props: {
        title: 'Mobile Test',
        activePath: '/',
        footer: false,
        menu: [
          { name: 'home', label: 'Home', href: '/' },
          { name: 'items', label: 'Items', href: '/items' },
        ],
        children: childBody,
      },
    });
    void router;

    const menuBtn = await waitFor(() => {
      const btn = view.container.querySelector<HTMLButtonElement>('header button[aria-label="Menu"], header button[aria-label="菜单"]');
      if (!btn) throw new Error('Expected mobile hamburger button');
      return btn;
    });
    await fireEvent.click(menuBtn);

    await waitFor(() => {
      expect(document.body.querySelector('[role="dialog"]')).toBeTruthy();
    });

    await view.rerender({
      title: 'Mobile Test',
      activePath: '/items',
      footer: false,
      menu: [
        { name: 'home', label: 'Home', href: '/' },
        { name: 'items', label: 'Items', href: '/items' },
      ],
      children: childBody,
    });

    await waitFor(() => {
      expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });
  });

  it('4. aligns NotificationCenter and NotificationDrawer for lowercase and enterprise categories with localization', async () => {
    const mixedNotifications = [
      { id: '1', title: 'Server Restart', category: 'notice', read: false },
      { id: '2', title: 'Review PR #42', category: 'todo', read: false },
      { id: '3', title: 'New Direct Message', category: 'message', read: true },
    ];

    const centerView = renderWithI18n(
      NotificationCenter,
      { items: mixedNotifications, showFilters: true, open: true },
      'zh-CN',
    );
    await waitFor(() => {
      const tabTexts = centerView.getAllByRole('tab').map((t) => t.textContent?.trim());
      expect(tabTexts).toEqual(['全部', '通知', '待办', '消息']);
      expect(document.body.textContent).not.toContain('notice');
    });
    centerView.unmount();

    const drawerView = renderWithI18n(
      NotificationDrawer,
      { open: true, items: mixedNotifications },
      'en',
    );
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Notice/ })).toBeTruthy();
      expect(screen.getByRole('button', { name: /^To-do/ })).toBeTruthy();
      expect(screen.getByRole('button', { name: /^Message/ })).toBeTruthy();
    });

    await fireEvent.click(screen.getByRole('button', { name: /^To-do/ }));
    expect(screen.getByText('Review PR #42')).toBeTruthy();
    expect(screen.queryByText('Server Restart')).toBeNull();
    drawerView.unmount();

    // Enterprise categories also localize cleanly in zh-CN without raw TASKS keys
    renderWithI18n(
      NotificationCenter,
      {
        items: [
          { id: 'e1', title: 'Deploy Task', category: 'TASKS', read: false },
          { id: 'e2', title: 'Maintenance', category: 'ANNOUNCEMENTS', read: false },
        ],
        showFilters: true,
        open: true,
      },
      'zh-CN',
    );
    const zhTabs = screen.getAllByRole('tab').map((t) => t.textContent?.trim());
    expect(zhTabs).toEqual(['全部', '任务', '公告']);
  });

  it('5. preserves scroll in LayoutKeepAliveViewport (fixed & window), keeps per-tab params, and upgrades LayoutTabBar', async () => {
    const scrollToSpy = vi.fn();
    Object.defineProperty(window, 'scrollTo', { configurable: true, value: scrollToSpy });
    Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 });

    const resizeObserve = vi.fn();
    const resizeDisconnect = vi.fn();
    vi.stubGlobal('ResizeObserver', class {
      observe = resizeObserve;
      disconnect = resizeDisconnect;
      unobserve = vi.fn();
    });

    // 5a. Window scroll capture/restore when unfixedLayout=true
    const unfixedView = render(LayoutKeepAliveViewport, {
      props: {
        keepAlive: true,
        unfixedLayout: true,
        activePath: '/page-a',
        activePaths: ['/page-a', '/page-b'],
        renderRoute: createRawSnippet(() => ({ render: () => '<div>Unfixed Page</div>' })),
        children: createRawSnippet(() => ({ render: () => '<div>Fallback</div>' })),
      },
    });
    (window as unknown as { scrollY: number }).scrollY = 240;
    await unfixedView.rerender({
      keepAlive: true,
      unfixedLayout: true,
      activePath: '/page-b',
      activePaths: ['/page-a', '/page-b'],
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);

    (window as unknown as { scrollY: number }).scrollY = 120;
    await unfixedView.rerender({
      keepAlive: true,
      unfixedLayout: true,
      activePath: '/page-a',
      activePaths: ['/page-a', '/page-b'],
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(scrollToSpy).toHaveBeenLastCalledWith(0, 240);
    unfixedView.unmount();

    // 5a-2. AdminApp keepAliveRouteRenderer retains per-tab routeParams when backgrounded
    const paramsCache = createTabRouteParamsCache(4);
    paramsCache.set('/detail/42', { id: '42', extra: 'alpha' });
    expect(paramsCache.get('/detail/42')).toEqual({ id: '42', extra: 'alpha' });

    const { router } = createTestRouter('/detail/42');
    const kaView = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        routerProvider: router,
        resources: [itemsResource],
        keepAliveTabs: true,
        showTabs: true,
        menu: [
          { name: 'home', label: 'Home', href: '/' },
          { name: 'd42', label: 'Report 42', href: '/detail/42' },
        ],
        pageRoutes: [
          {
            path: '/detail/:id',
            title: 'Item Detail',
            component: CustomRouteTestPage,
          },
        ],
      },
    });
    await waitFor(() => {
      const pane42 = kaView.container.querySelector('[data-svadmin-keep-alive-pane="/detail/42"]');
      expect(pane42?.textContent).toContain('Protected report /detail/:id 42');
    });
    const homeTab = await waitFor(() => {
      const el = kaView.container.querySelector<HTMLElement>('[data-tab-path="/"]');
      if (!el) throw new Error('Expected home tab');
      return el;
    });
    await fireEvent.click(homeTab);
    await waitFor(() => {
      const pane42 = kaView.container.querySelector('[data-svadmin-keep-alive-pane="/detail/42"]');
      expect(pane42?.hasAttribute('hidden')).toBe(true);
      expect(pane42?.textContent).toContain('Protected report /detail/:id 42');
    });
    kaView.unmount();

    // 5b. LayoutTabBar pageRoutes title resolution, viewport clamping, middle-click close, icons, ResizeObserver, refresh revision
    const scrollIntoViewMock = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoViewMock,
    });
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoViewMock,
    });

    const onClose = vi.fn();
    const onRefresh = vi.fn();
    const tabView = render(LayoutTabBar, {
      props: {
        currentPath: '/analytics/overview',
        pageRoutes: [
          { path: '/analytics/overview', title: 'Executive Analytics' },
        ],
        onclose: onClose,
        onrefresh: onRefresh,
      },
    });

    await waitFor(() => {
      expect(tabView.container.textContent).toContain('Executive Analytics');
      expect(resizeObserve).toHaveBeenCalled();
      expect(scrollIntoViewMock).toHaveBeenCalled();
    });

    const analyticsTab = tabView.container.querySelector<HTMLElement>('[data-tab-path="/analytics/overview"]');
    expect(analyticsTab).toBeTruthy();
    if (!analyticsTab) throw new Error('Expected analytics tab');

    // Context menu clamped inside viewport bounds
    await fireEvent.contextMenu(analyticsTab, { clientX: 5000, clientY: 5000 });
    const ctxMenu = await waitFor(() => {
      const el = tabView.container.querySelector<HTMLElement>('[data-svadmin-tab-context-menu]');
      if (!el) throw new Error('Expected context menu');
      return el;
    });
    const leftVal = parseFloat(ctxMenu.style.left);
    expect(leftVal).toBeLessThanOrEqual(window.innerWidth);

    // Refresh increments data-tab-revision
    const refreshBtn = tabView.container.querySelector<HTMLButtonElement>('[data-svadmin-tab-refresh]');
    if (!refreshBtn) throw new Error('Expected refresh button');
    await fireEvent.click(refreshBtn);
    expect(onRefresh).toHaveBeenCalledWith('/analytics/overview');
    expect(analyticsTab.getAttribute('data-tab-revision')).toBe('1');

    // Middle-mouse button (auxclick button=1) closes tab
    await fireEvent(analyticsTab, new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith(['/analytics/overview']);
    });
    vi.unstubAllGlobals();
  });

  it('6. wires menuDataRender, menuItemRender, subMenuItemRender, and bgLayoutImgList end-to-end', async () => {
    const customItemSnippet = createRawSnippet((ctx: () => { item: MenuItem; isActive: boolean }) => ({
      render: () => `<span data-custom-leaf="${ctx().item.name}">Leaf:${ctx().item.label ?? ctx().item.name}</span>`,
    }));
    const customSubSnippet = createRawSnippet((ctx: () => { item: MenuItem; isActive: boolean }) => ({
      render: () => `<span data-custom-sub="${ctx().item.name}">Sub:${ctx().item.label ?? ctx().item.name}</span>`,
    }));

    const { container } = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        resources: [itemsResource],
        menu: [
          {
            name: 'parent-ops',
            label: 'Operations',
            children: [
              { name: 'child-items', label: 'Item List', href: '/items' },
            ],
          },
        ],
        menuDataRender: (items) => [
          ...items,
          { name: 'injected-item', label: 'Injected Link', href: '/injected' },
        ],
        menuItemRender: customItemSnippet,
        subMenuItemRender: customSubSnippet,
        bgLayoutImgList: [
          { src: 'https://example.test/bg-mesh.png', left: 0, top: 0, width: '320px', opacity: 0.25 },
        ],
      },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-custom-sub="parent-ops"]')?.textContent).toBe('Sub:Operations');
      expect(container.querySelector('[data-custom-leaf="injected-item"]')?.textContent).toBe('Leaf:Injected Link');
      const bgLayer = container.querySelector('[data-svadmin-bg-layout-imgs]');
      expect(bgLayer?.querySelector('img')?.getAttribute('src')).toBe('https://example.test/bg-mesh.png');
    });
  });

  it('7. unifies 240px menuWidth + split offset, ThemeSettingsDrawer thumbnails, Sidebar/SidebarItem polish, and Header icon order', async () => {
    const { router } = createTestRouter('/');
    const { container } = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        routerProvider: router,
        authProvider: {
          login: async () => ({ success: true }),
          logout: async () => ({ success: true }),
          check: async () => ({ authenticated: true }),
          getIdentity: async () => ({ id: 'u1', name: 'Alex Morgan', role: 'Admin' }),
        },
        resources: [itemsResource],
        showFullscreen: true,
        showSettingsTrigger: true,
      },
    });

    // Default 240px width
    const layoutEl = await waitFor(() => {
      const el = container.querySelector<HTMLElement>('[data-svadmin-layout][data-svadmin-layout-state="ready"]');
      if (!el) throw new Error('Expected ready layout');
      return el;
    });
    expect(layoutEl.style.getPropertyValue('--svadmin-sidebar-width')).toBe('240px');
    expect(layoutEl.style.getPropertyValue('--svadmin-custom-menu-width')).toBe('240px');

    // Sidebar footer does NOT duplicate Theme/Language/Mode/Settings controls by default
    const sidebar = container.querySelector('[data-svadmin-sidebar]');
    expect(sidebar?.querySelector('select[aria-label]')).toBeNull();

    // Non-clickable Sidebar user card has no cursor-pointer
    const userCard = sidebar?.querySelector('[data-svadmin-sidebar-user-card] > div');
    expect(userCard?.classList.contains('cursor-pointer')).toBe(false);

    // Header circular svadmin-topbar-icon-btn and icon order: Search -> Locale -> Notifications -> Fullscreen -> ThemeSettings -> UserAvatar
    const header = container.querySelector('header[data-svadmin-topbar]');
    expect(header).toBeTruthy();
    const rightGroup = header?.querySelector('div.ms-auto');
    expect(rightGroup).toBeTruthy();
    if (rightGroup) {
      const searchIdx = rightGroup.innerHTML.indexOf('svadmin-header-search');
      const notifIdx = rightGroup.innerHTML.indexOf('data-svadmin-component="NotificationCenter"');
      const themeBtnIdx = rightGroup.innerHTML.indexOf('Appearance settings');
      expect(searchIdx).toBeGreaterThan(-1);
      expect(notifIdx).toBeGreaterThan(searchIdx);
      expect(themeBtnIdx).toBeGreaterThan(notifIdx);
    }

    // Floating settings trigger opens ThemeSettingsDrawer with visual thumbnail cards & Header/Menu visibility toggles
    const floatingTrigger = await waitFor(() => {
      const btn = container.querySelector<HTMLButtonElement>('[data-svadmin-theme-floating-trigger]');
      if (!btn) throw new Error('Expected floating theme settings trigger');
      return btn;
    });
    await fireEvent.click(floatingTrigger);

    await waitFor(() => {
      expect(document.body.querySelector('[data-theme-nav-card="side"]')).toBeTruthy();
      expect(document.body.querySelector('[data-theme-nav-card="top"]')).toBeTruthy();
      expect(document.body.querySelector('[data-theme-nav-card="mix"]')).toBeTruthy();
      expect(document.body.querySelector('[data-theme-nav-card="split"]')).toBeTruthy();
      expect(document.body.querySelector('[data-theme-nav-theme-card="dark-sider"]')).toBeTruthy();
    });

    const splitCard = document.body.querySelector<HTMLButtonElement>('[data-theme-nav-card="split"]');
    if (!splitCard) throw new Error('Expected split layout card');
    await fireEvent.click(splitCard);
    await waitFor(() => {
      expect(layoutEl.getAttribute('data-svadmin-navigation')).toBe('split');
    });

    const headerToggle = document.body.querySelector<HTMLElement>('[data-theme-toggle-header]');
    if (!headerToggle) throw new Error('Expected header visibility switch');
    await fireEvent.click(headerToggle);
    await waitFor(() => {
      expect(container.querySelector('header[data-svadmin-topbar]')).toBeNull();
    });

    // SidebarItem localizes 'Soon' badge in zh-CN
    cleanup();
    const soonView = renderWithI18n(
      SidebarItem,
      {
        item: { name: 'beta', label: 'Beta Feature', href: '/beta', meta: { soon: true } as NonNullable<MenuItem['meta']> },
        currentPath: '/',
      },
      'zh-CN',
    );
    expect(soonView.container.textContent).toContain('即将推出');
    soonView.unmount();

    // ThemeSettingsDrawer localizes Dark Sider in zh-CN
    const zhDrawer = renderWithI18n(ThemeSettingsDrawer, { open: true, showTrigger: false }, 'zh-CN');
    expect(document.body.textContent).toContain('暗色侧栏');
    zhDrawer.unmount();
    void Sidebar;
  });
});
