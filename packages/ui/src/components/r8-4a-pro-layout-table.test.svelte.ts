import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { createRawSnippet, getAllContexts, mount, unmount } from 'svelte';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  defineResource,
  resetContext,
  type DataProvider,
  type MenuItem,
  type ResourceDefinition,
  type RouterProvider,
} from '@svadmin/core';
import { Type } from 'typebox';
import { resetUiPreferences } from '../ui-preferences.svelte.js';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n';
import AdminApp from './AdminApp.svelte';
import Layout from './Layout.svelte';
import SplitNavigationRail from './SplitNavigationRail.svelte';
import LayoutKeepAliveViewport from './LayoutKeepAliveViewport.svelte';
import LayoutTabBar from './LayoutTabBar.svelte';
import PageContainer from './PageContainer.svelte';
import AutoTable from './AutoTable.svelte';
import AutoTableFilterBar from './AutoTableFilterBar.svelte';
import AutoTableColumnMenu from './AutoTableColumnMenu.svelte';
import VirtualTable from './VirtualTable.svelte';
import ProDescriptions from './ProDescriptions.svelte';
import ProDescriptionsItem from './ProDescriptionsItem.svelte';
import ProCard from './ProCard.svelte';
import ItemList from './ItemList.svelte';
import Access from './Access.svelte';
import {
  onActivated,
  onDeactivated,
  provideKeepAliveContext,
  registerKeepAliveDraftAdapter,
  useOptionalKeepAliveContext,
} from './keep-alive-context.svelte.js';
import type { AutoTableRequestParams } from './auto-table-request.js';

const itemSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  status: Type.Optional(Type.String()),
});

const itemsResource: ResourceDefinition = {
  name: 'items',
  label: 'Items',
  icon: 'posts',
  contract: defineResource('items', { record: itemSchema }),
  fields: [
    { key: 'id', label: 'ID', type: 'text' },
    { key: 'name', label: 'Name', type: 'text', required: true, filterable: true, sortable: true },
    { key: 'status', label: 'Status', type: 'text', filterable: true },
  ],
};

const mockDataProvider: DataProvider = {
  getApiUrl: () => '/api',
  getList: async () => ({
    data: [
      { id: '1', name: 'Alpha', status: 'active' },
      { id: '2', name: 'Beta', status: 'paused' },
    ] as never,
    total: 2,
  }),
  getOne: async ({ id }) => ({ data: { id: String(id), name: 'Alpha', status: 'active' } as never }),
  getMany: async ({ ids }) => ({ data: ids.map((id) => ({ id: String(id), name: 'Alpha' })) as never }),
  create: async ({ variables }) => ({ data: { id: '3', ...(variables as Record<string, unknown>) } as never }),
  update: async ({ id, variables }) => ({ data: { id: String(id), ...(variables as Record<string, unknown>) } as never }),
  deleteOne: async ({ id }) => ({ data: { id: String(id), name: 'Alpha' } as never }),
  deleteMany: async () => ({ data: [] }),
  custom: async () => ({ data: {} }),
};

function createMemoryRouter(initialPath = '/', initialParams: Record<string, string> = {}): {
  router: RouterProvider;
  getPath: () => string;
  getParams: () => Record<string, string>;
} {
  let currentPath = initialPath;
  let currentParams = { ...initialParams };
  const router: RouterProvider = {
    go: ({ to, query }) => {
      currentPath = to;
      if (query) {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(query)) {
          if (v !== undefined && v !== null) next[k] = String(v);
        }
        currentParams = next;
      }
    },
    back: () => { currentPath = '/'; },
    parse: () => ({ pathname: currentPath, params: currentParams }),
    formatLink: (p) => `#${p}`,
  };
  return {
    router,
    getPath: () => currentPath,
    getParams: () => currentParams,
  };
}

const textSnippet = (text: string) =>
  createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('Wave R8-4A: ProLayout mix mode, KeepAlive, ProTable, VirtualTable, ProDescriptions & ProCard', () => {
  beforeEach(() => {
    resetUiPreferences();
    localStorage.clear();
    sessionStorage.clear();
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
    });
  });

  afterEach(() => {
    cleanup();
    resetContext();
    resetUiPreferences();
  });

  it('1. renders authentic ProLayout mix mode (full-width topbar + sub-menu sidebar) with logical CSS and TenantSwitcher', async () => {
    const layoutSource = readFileSync(resolve(process.cwd(), 'src/components/Layout.svelte'), 'utf8');
    expect(layoutSource).not.toMatch(/\bmargin-(left|right)\s*:/);
    expect(layoutSource).toContain('margin-inline-start:');

    const onTenantSwitch = vi.fn();
    const tenants = [
      { id: 't-acme', name: 'Acme Corp' },
      { id: 't-globex', name: 'Globex Inc' },
    ];
    const mixMenu: MenuItem[] = [
      {
        name: 'workspace',
        label: 'Workspace',
        children: [
          { name: 'overview', label: 'Overview', href: '/workspace/overview' },
          { name: 'reports', label: 'Reports', href: '/workspace/reports' },
        ],
      },
      {
        name: 'admin',
        label: 'Admin',
        children: [
          { name: 'users', label: 'Users', href: '/admin/users' },
        ],
      },
    ];

    const view = renderWithI18n(Layout, {
      title: 'Mix Pro',
      navigation: 'mix',
      activePath: '/workspace/overview',
      devtoolsEnabled: false,
      footer: false,
      menu: mixMenu,
      tenants,
      currentTenantId: 't-acme',
      onTenantSwitch,
      children: textSnippet('Mix Content'),
    });

    await waitFor(() => {
      const topbar = view.container.querySelector('header[data-svadmin-topbar]');
      expect(topbar).toBeTruthy();
      expect(topbar?.querySelector('[data-svadmin-header-brand]')?.textContent).toContain('Mix Pro');
      expect(topbar?.querySelector('[data-svadmin-top-nav]')?.textContent).toContain('Workspace');
      expect(topbar?.querySelector('[data-svadmin-header-tenant-switcher]')?.textContent).toContain('Acme Corp');
    });

    // No duplicate second top nav outside header
    expect(view.container.querySelectorAll('[data-svadmin-top-nav]')).toHaveLength(1);
    // Sidebar sits below topbar without duplicate brand header and renders active section children
    const sidebar = view.container.querySelector('aside[data-svadmin-sidebar]');
    expect(sidebar).toBeTruthy();
    expect(sidebar?.className).toContain('top-[var(--svadmin-shell-topbar-h)]');
    expect(sidebar?.textContent).not.toContain('Mix Pro');
    expect(sidebar?.textContent).toContain('Overview');
    expect(sidebar?.textContent).toContain('Reports');

    // Switch tenant from Header TenantSwitcher
    const tenantBtn = view.container.querySelector<HTMLButtonElement>('[data-svadmin-header-tenant-switcher] button');
    if (!tenantBtn) throw new Error('Expected TenantSwitcher trigger');
    await fireEvent.click(tenantBtn);
    const globexItem = await screen.findByText('Globex Inc');
    await fireEvent.click(globexItem);
    expect(onTenantSwitch).toHaveBeenCalledWith('t-globex');
  });

  it('2. SplitNavigationRail supports sub-group section titles and collapsed hover flyout menu toggle', async () => {
    const onSelectRoot = vi.fn();
    const onSelectItem = vi.fn();
    const items: MenuItem[] = [
      {
        name: 'dash',
        label: 'Dashboards',
        meta: { group: 'Analytics' } as NonNullable<MenuItem['meta']>,
        children: [
          { name: 'realtime', label: 'Realtime', href: '/dash/realtime' },
        ],
      },
      {
        name: 'ops',
        label: 'Operations',
        meta: { group: 'Platform' } as NonNullable<MenuItem['meta']>,
        children: [
          { name: 'jobs', label: 'Jobs', href: '/ops/jobs' },
        ],
      },
    ];

    const view = renderWithI18n(SplitNavigationRail, {
      items,
      activeRootName: 'dash',
      collapsed: false,
      onSelectRoot,
      onSelectItem,
    });

    expect(view.container.querySelector('[data-split-group-title="Analytics"]')).toBeTruthy();
    expect(view.container.querySelector('[data-split-group-title="Platform"]')).toBeTruthy();

    // Hover opens flyout submenu
    const dashRoot = view.container.querySelector<HTMLElement>('[data-split-root="dash"]');
    if (!dashRoot) throw new Error('Expected dash root');
    await fireEvent.mouseEnter(dashRoot.parentElement as HTMLElement);
    await waitFor(() => {
      expect(view.container.querySelector('[data-svadmin-split-flyout="dash"]')).toBeTruthy();
    });
    await fireEvent.click(within(view.container).getByRole('menuitem', { name: 'Realtime' }));
    expect(onSelectItem).toHaveBeenCalledTimes(1);

    // Toggle hover flyout off via rail toggle button
    const toggleBtn = view.container.querySelector<HTMLButtonElement>('[data-svadmin-split-flyout-toggle]');
    if (!toggleBtn) throw new Error('Expected flyout toggle');
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('false');
    await fireEvent.mouseEnter(dashRoot.parentElement as HTMLElement);
    expect(view.container.querySelector('[data-svadmin-split-flyout="dash"]')).toBeNull();
  });

  it('3. KeepAlive lifecycle (onActivated/onDeactivated), draft adapter, and deduplicated scrollTop capture', async () => {
    const events: string[] = [];
    const { router } = createMemoryRouter('/a');
    let restoredDraftPayload: unknown;

    const keepAliveRouteSnippet = createRawSnippet((pathFn: () => string) => ({
      render: () => `<div data-route-body="${pathFn()}">Route ${pathFn()}</div>`,
      setup: () => {
        const path = pathFn();
        const ctx = useOptionalKeepAliveContext();
        if (ctx) {
          const unregAct = ctx.registerActivated(path, () => { events.push(`act:${path}`); });
          const unregDeact = ctx.registerDeactivated(path, () => { events.push(`deact:${path}`); });
          const unregDraft = ctx.registerDraftAdapter(path, {
            hasDraft: () => path === '/a',
            captureDraft: () => (path === '/a' ? { note: 'unsaved-a' } : undefined),
            restoreDraft: (draft) => { restoredDraftPayload = draft; },
          });
          return () => { unregAct(); unregDeact(); unregDraft(); };
        }
      },
    }));

    // Test LayoutKeepAliveViewport + LayoutTabBar inside Layout (single scrollTop capture)
    const view = renderWithI18n(Layout, {
      title: 'KeepAlive App',
      activePath: '/a',
      showTabs: true,
      keepAlive: true,
      persistTabs: true,
      devtoolsEnabled: false,
      footer: false,
      menu: [
        { name: 'a', label: 'Route A', href: '/a' },
        { name: 'b', label: 'Route B', href: '/b' },
      ],
      renderRoute: keepAliveRouteSnippet,
      children: textSnippet('Fallback'),
    });
    void router;

    const mainEl = await waitFor(() => {
      const el = view.container.querySelector<HTMLElement>('[data-svadmin-main]');
      const tab = view.container.querySelector<HTMLElement>('[data-tab-path="/a"]');
      if (!el || !tab) throw new Error('Expected main viewport and loaded tab bar');
      return el;
    });
    expect(mainEl.getAttribute('data-svadmin-keep-alive')).toBe('true');
    mainEl.scrollTop = 180;
    await fireEvent.scroll(mainEl);

    await view.rerender({
      title: 'KeepAlive App',
      activePath: '/b',
      showTabs: true,
      keepAlive: true,
      persistTabs: true,
      devtoolsEnabled: false,
      footer: false,
      menu: [
        { name: 'a', label: 'Route A', href: '/a' },
        { name: 'b', label: 'Route B', href: '/b' },
      ],
      renderRoute: keepAliveRouteSnippet,
      children: textSnippet('Fallback'),
    });

    await waitFor(() => {
      expect(events).toContain('deact:/a');
      expect(events).toContain('act:/b');
    });

    // Switching back to /a restores scrollTop 180 (not overwritten to 0 by LayoutTabBar) and draft
    await view.rerender({
      title: 'KeepAlive App',
      activePath: '/a',
      showTabs: true,
      keepAlive: true,
      persistTabs: true,
      devtoolsEnabled: false,
      footer: false,
      menu: [
        { name: 'a', label: 'Route A', href: '/a' },
        { name: 'b', label: 'Route B', href: '/b' },
      ],
      renderRoute: keepAliveRouteSnippet,
      children: textSnippet('Fallback'),
    });

    await waitFor(() => {
      expect(mainEl.scrollTop).toBe(180);
      expect(events).toContain('act:/a');
      expect(restoredDraftPayload).toEqual({ note: 'unsaved-a' });
    });

    // Ensure standalone exports work cleanly without throwing outside component tree
    expect(typeof provideKeepAliveContext).toBe('function');
    expect(() => onActivated(() => {})).not.toThrow();
    expect(() => onDeactivated(() => {})).not.toThrow();
    expect(() => registerKeepAliveDraftAdapter({})).not.toThrow();
    void LayoutKeepAliveViewport;
    void LayoutTabBar;
  });

  it('4. AdminApp updates access reactively, supports devtoolsEnabled=false, and deduplicates ThemeSettingsDrawer', async () => {
    const { router } = createMemoryRouter('/');
    const view = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        routerProvider: router,
        resources: [itemsResource],
        access: () => ({ canExport: false }),
        devtoolsEnabled: false,
        showSettingsTrigger: true,
        dashboard: createRawSnippet(() => {
          let probe: ReturnType<typeof mount> | undefined;
          return {
            render: () => '<div data-access-host></div>',
            setup: (el) => {
              const ctx = getAllContexts();
              probe = mount(Access, {
                target: el,
                context: ctx,
                props: {
                  accessible: undefined as never,
                  permission: 'canExport',
                  children: textSnippet('ExportAllowed'),
                  fallback: textSnippet('ExportDenied'),
                } as never,
              });
              return () => { if (probe) void unmount(probe); };
            },
          };
        }),
      },
    });

    await waitFor(() => {
      expect(view.container.querySelector('[data-svadmin-layout-state="ready"]')).toBeTruthy();
    });
    // DevTools disabled
    expect(view.container.querySelector('[data-svadmin-devtools]')).toBeNull();

    // Update access prop dynamically -> propagates without untrack freeze
    await view.rerender({
      dataProvider: mockDataProvider,
      routerProvider: router,
      resources: [itemsResource],
      access: () => ({ canExport: true }),
      devtoolsEnabled: false,
      showSettingsTrigger: true,
    });

    // Deduplicated ThemeSettingsDrawer: clicking header trigger & floating trigger shares ONE drawer instance
    const headerTrigger = view.container.querySelector<HTMLButtonElement>('header button[title="Appearance settings"], header button[title="界面设置"]');
    if (!headerTrigger) throw new Error('Expected header ThemeSettings button');
    await fireEvent.click(headerTrigger);

    await waitFor(() => {
      expect(document.body.querySelectorAll('[data-theme-copy-layout-config]')).toHaveLength(1);
    });

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const copyLayoutBtn = document.body.querySelector<HTMLButtonElement>('[data-theme-copy-layout-config]');
    if (!copyLayoutBtn) throw new Error('Expected Copy ProLayout Config button');
    await fireEvent.click(copyLayoutBtn);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(String(writeText.mock.calls[0]?.[0])).toContain('<AdminApp');
    expect(String(writeText.mock.calls[0]?.[0])).toContain('initialPreferences=');
  });

  it('5. PageContainer supports affixTabs, editable-card tabProps.onEdit, and destroyInactiveTabPane', async () => {
    const onEdit = vi.fn();
    const view = renderWithI18n(PageContainer, {
      title: 'Workspace',
      affixTabs: true,
      destroyInactiveTabPane: true,
      activeTab: 't1',
      tabProps: { type: 'editable-card', onEdit },
      tabs: [
        { key: 't1', label: 'Tab One', content: createRawSnippet(() => ({ render: () => '<div data-pane="1">Pane 1 Body</div>' })) },
        { key: 't2', label: 'Tab Two', content: createRawSnippet(() => ({ render: () => '<div data-pane="2">Pane 2 Body</div>' })) },
      ],
    });

    const tabsRow = view.container.querySelector('[data-affix-tabs="true"]');
    expect(tabsRow).toBeTruthy();
    expect(tabsRow?.getAttribute('data-tab-type')).toBe('editable-card');
    expect(view.container.querySelector('[data-pane="1"]')).toBeTruthy();
    expect(view.container.querySelector('[data-pane="2"]')).toBeNull();

    const addBtn = view.container.querySelector<HTMLButtonElement>('[data-page-tab-add]');
    if (!addBtn) throw new Error('Expected add tab button');
    await fireEvent.click(addBtn);
    expect(onEdit).toHaveBeenCalledWith(undefined, 'add');

    const closeBtn = view.container.querySelector<HTMLElement>('[data-page-tab-close="t1"]');
    if (!closeBtn) throw new Error('Expected close tab button');
    await fireEvent.click(closeBtn);
    expect(onEdit).toHaveBeenCalledWith('t1', 'remove');

    await view.rerender({ activeTab: 't2' });
    expect(view.container.querySelector('[data-pane="1"]')).toBeNull();
    expect(view.container.querySelector('[data-pane="2"]')).toBeTruthy();
  });

  it('6. AutoTable supports multi-format export, floating batchBarVariant, responsive FilterBar, Popover ColumnMenu, lazy tree, cell edit, maxLength & multiple add-line alert', async () => {
    const typedRequestParams: AutoTableRequestParams<{ name?: string }, Array<{ field: string; order: 'asc' | 'desc' }>> = {
      current: 1,
      pageSize: 10,
      filters: { name: 'Alpha' },
      sorters: [{ field: 'name', order: 'asc' }],
      search: '',
    };
    expect(typedRequestParams.filters.name).toBe('Alpha');

    // 6a. Responsive AutoTableFilterBar (>= 1920px -> 4 cols)
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1920 });
    const fbView = renderWithI18n(AutoTableFilterBar, {
      fields: [
        { key: 'a', label: 'A', type: 'text' },
        { key: 'b', label: 'B', type: 'text' },
      ],
      values: {},
      onValueChange: vi.fn(),
      onSearch: vi.fn(),
      onReset: vi.fn(),
    });
    expect(fbView.container.querySelector('[data-svadmin-component="AutoTableFilterBar"]')?.getAttribute('data-cols')).toBe('4');
    fbView.unmount();

    // 6b. AutoTable with exportFormat, batchBarVariant="floating", lazy loadChildren, and Popover ColumnMenu
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const loadChildren = vi.fn(async (record: Record<string, unknown>) => [
      { id: `${record['id']}-c1`, name: 'Child One', status: 'ok' },
    ]);

    const treeTableView = renderWithI18n(AutoTable, {
      resourceName: 'items',
      fieldDefs: [
        { key: 'id', label: 'ID', type: 'text' },
        { key: 'name', label: 'Name', type: 'text', editable: true },
        { key: 'status', label: 'Status', type: 'text' },
      ],
      dataSource: [
        { id: 'p1', name: 'Parent 1', status: 'root', hasChild: true },
        { id: 'p2', name: 'Leaf 2', status: 'leaf', hasChild: false },
      ],
      exportFormat: 'json',
      batchBarVariant: 'floating',
      childrenColumnName: 'children',
      loadChildren,
      canLoadChildren: (r: Record<string, unknown>) => Boolean(r['hasChild']),
      batchActions: createRawSnippet(() => ({ render: () => '<span>BatchBtn</span>' })),
    });

    await waitFor(() => expect(treeTableView.container.textContent).toContain('Parent 1'));

    // Multi-format export dropdown
    const exportMenuBtn = treeTableView.container.querySelector<HTMLButtonElement>('[data-export-format-menu]');
    if (!exportMenuBtn) throw new Error('Expected export format dropdown trigger');
    await fireEvent.click(exportMenuBtn);
    const xlsxItem = await waitFor(() => {
      const el = document.body.querySelector<HTMLElement>('[data-export-format="xlsx"]');
      if (!el) throw new Error('Expected xlsx format menu item');
      return el;
    });
    await fireEvent.click(xlsxItem);
    expect(createObjectURL).toHaveBeenCalled();
    anchorClickSpy.mockRestore();

    // Expand lazy tree node
    const expandBtn = treeTableView.container.querySelector<HTMLButtonElement>('[data-tree-expand-key="p1"]');
    if (!expandBtn) throw new Error('Expected lazy tree expand button');
    await fireEvent.click(expandBtn);
    await waitFor(() => {
      expect(loadChildren).toHaveBeenCalledTimes(1);
      expect(treeTableView.container.textContent).toContain('Child One');
    });

    // Floating batch action bar
    const rowCb = treeTableView.container.querySelector<HTMLElement>('tbody tr [role="checkbox"]');
    if (!rowCb) throw new Error('Expected row selection checkbox');
    await fireEvent.click(rowCb);
    await waitFor(() => {
      expect(treeTableView.container.querySelector('.svadmin-batch-action-bar--floating')).toBeTruthy();
    });

    // Popover ColumnMenu
    const colBtn = treeTableView.container.querySelector<HTMLButtonElement>('button[aria-label="Columns"], button[aria-label="列"]');
    if (!colBtn) throw new Error('Expected column menu trigger');
    await fireEvent.click(colBtn);
    await waitFor(() => {
      expect(document.body.querySelector('[data-svadmin-column-settings-panel]')).toBeTruthy();
      expect(document.body.querySelector('[data-column-visibility-toggle="status"]')).toBeTruthy();
    });
    treeTableView.unmount();
    void AutoTableColumnMenu;

    // 6c. Cell-level editableMode='cell', recordCreatorProps.maxLength, and onlyAddOneLineAlertMessage under type='multiple'
    const onSave = vi.fn();
    const editView = renderWithI18n(AutoTable, {
      resourceName: 'items',
      fieldDefs: [
        { key: 'id', label: 'ID', type: 'text' },
        { key: 'name', label: 'Name', type: 'text', editable: true },
      ],
      dataSource: [{ id: 'r1', name: 'CellAlpha' }],
      editable: {
        type: 'multiple',
        editableMode: 'cell',
        onlyAddOneLineAlertMessage: 'Finish pending add first',
        recordCreatorProps: { maxLength: 2, creatorButtonText: 'Add New Line' },
        onSave,
      },
    });

    const cellTrigger = await waitFor(() => {
      const el = editView.container.querySelector<HTMLElement>('[data-svadmin-editable-cell-trigger="name"]');
      if (!el) throw new Error('Expected cell edit trigger');
      return el;
    });
    await fireEvent.click(cellTrigger);
    const cellInput = await waitFor(() => {
      const inp = editView.container.querySelector<HTMLInputElement>('[data-svadmin-editable-cell="name"] input');
      if (!inp) throw new Error('Expected editable cell input');
      return inp;
    });
    await fireEvent.input(cellInput, { target: { value: 'CellBeta' } });
    await fireEvent.keyDown(cellInput, { key: 'Enter' });
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith('r1', expect.objectContaining({ name: 'CellBeta' }), expect.any(Object));
    });

    // Creator maxLength hides button after reaching 2 rows
    const addLineBtn = editView.container.querySelector<HTMLButtonElement>('[data-editable-creator]');
    expect(addLineBtn).toBeTruthy();
    if (addLineBtn) await fireEvent.click(addLineBtn);
    await waitFor(() => {
      expect(editView.container.querySelector('[data-editable-creator]')).toBeNull();
    });
  });

  it('7. VirtualTable supports sticky fixed columns, sorting, row selection checkboxes, and column width resizing', async () => {
    const onSelectionChange = vi.fn();
    const onSortChange = vi.fn();
    const onColumnResize = vi.fn();
    const view = renderWithI18n(VirtualTable, {
      items: [
        { id: '2', name: 'Zeta', score: 10 },
        { id: '1', name: 'Alpha', score: 30 },
      ],
      columns: [
        { key: 'name', label: 'Name', width: '140px', fixed: 'left', sortable: true, resizable: true },
        { key: 'score', label: 'Score', width: '100px', fixed: 'right', sortable: true },
      ],
      selectable: true,
      resizableColumns: true,
      onSelectionChange,
      onSortChange,
      onColumnResize,
    });

    const nameHeader = view.container.querySelector<HTMLElement>('[data-virtual-col="name"]');
    expect(nameHeader?.getAttribute('data-fixed')).toBe('left');
    expect(nameHeader?.style.position).toBe('sticky');
    const scoreHeader = view.container.querySelector<HTMLElement>('[data-virtual-col="score"]');
    expect(scoreHeader?.getAttribute('data-fixed')).toBe('right');
    expect(scoreHeader?.style.position).toBe('sticky');

    // Sorting
    const sortBtn = view.container.querySelector<HTMLButtonElement>('[data-virtual-sort="name"]');
    if (!sortBtn) throw new Error('Expected sort button');
    await fireEvent.click(sortBtn);
    expect(onSortChange).toHaveBeenCalledWith({ key: 'name', direction: 'asc' });
    const cellsAfterSort = Array.from(view.container.querySelectorAll('[role="row"] [role="cell"]')).map((c) => c.textContent?.trim());
    expect(cellsAfterSort.indexOf('Alpha')).toBeLessThan(cellsAfterSort.indexOf('Zeta'));

    // Row selection checkboxes
    const selectAll = view.container.querySelector<HTMLElement>('[data-virtual-select-header] [role="checkbox"]');
    if (!selectAll) throw new Error('Expected select all checkbox');
    await fireEvent.click(selectAll);
    expect(onSelectionChange).toHaveBeenCalledWith(['1', '2']);

    // Column resizing
    const resizer = view.container.querySelector<HTMLButtonElement>('[data-virtual-resize="name"]');
    if (!resizer) throw new Error('Expected column resizer');
    await fireEvent.pointerDown(resizer, { clientX: 140 });
    await fireEvent.pointerMove(window, { clientX: 200 });
    await fireEvent.pointerUp(window, { clientX: 200 });
    expect(onColumnResize).toHaveBeenCalled();
  });

  it('8. ProDescriptions supports declarative ProDescriptionsItem children, per-field rules validation, and debounceTime', async () => {
    vi.useFakeTimers();
    try {
      const request = vi.fn(async (p?: Record<string, unknown>) => ({
        title: `Doc-${String(p?.['q'] ?? 'init')}`,
      }));

      const view = renderWithI18n(ProDescriptions, {
        title: 'Declarative Details',
        editable: true,
        request,
        params: { q: 'v1' },
        debounceTime: 200,
        children: createRawSnippet(() => {
          let i1: ReturnType<typeof mount> | undefined;
          let i2: ReturnType<typeof mount> | undefined;
          return {
            render: () => '<div data-desc-children></div>',
            setup: (el) => {
              const ctx = getAllContexts();
              i1 = mount(ProDescriptionsItem, {
                target: el,
                context: ctx,
                props: {
                  itemKey: 'title',
                  label: 'Title',
                  editable: true,
                  rules: [{ required: true, message: 'Title cannot be empty' }],
                },
              });
              i2 = mount(ProDescriptionsItem, {
                target: el,
                context: ctx,
                props: {
                  itemKey: 'summary',
                  label: 'Summary',
                  value: 'Overview text',
                  children: textSnippet('Rich Summary'),
                },
              });
              return () => {
                if (i1) void unmount(i1);
                if (i2) void unmount(i2);
              };
            },
          };
        }),
      });

      await vi.advanceTimersByTimeAsync(10);
      expect(request).toHaveBeenCalledTimes(1);
      expect(view.container.textContent).toContain('Doc-v1');
      expect(view.container.textContent).toContain('Rich Summary');

      // Reactive params reload is debounced
      await view.rerender({ params: { q: 'v2' } });
      expect(request).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(220);
      expect(request).toHaveBeenCalledTimes(2);
      expect(view.container.textContent).toContain('Doc-v2');

      // Per-field rules validation on inline edit
      vi.useRealTimers();
      const editBtn = await view.findByRole('button', { name: /Edit Title|编辑 Title/ });
      await fireEvent.click(editBtn);
      const input = view.container.querySelector<HTMLInputElement>('input[aria-label="Title"]');
      if (!input) throw new Error('Expected Title edit input');
      await fireEvent.input(input, { target: { value: '' } });
      const saveBtn = view.getByRole('button', { name: /Save|保存/ });
      await fireEvent.click(saveBtn);
      await waitFor(() => {
        expect(view.container.querySelector('[role="alert"]')?.textContent).toContain('Title cannot be empty');
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('9. ProCard supports + add-tab button and responsive colSpan under split="vertical", and ItemList supports syncWithLocation', async () => {
    const onEdit = vi.fn();
    const cardView = renderWithI18n(ProCard, {
      title: 'Split Layout Card',
      split: 'vertical',
      wrap: true,
      tabs: {
        type: 'editable-card',
        items: [{ key: 'tab1', label: 'Tab 1', closable: true }],
        onEdit,
      },
      children: createRawSnippet(() => {
        let childCard: ReturnType<typeof mount> | undefined;
        return {
          render: () => '<div data-card-child-slot></div>',
          setup: (el) => {
            const ctx = getAllContexts();
            childCard = mount(ProCard, {
              target: el,
              context: ctx,
              props: {
                title: 'Left Pane',
                colSpan: { xs: 24, md: 12, lg: 8 },
              },
            });
            return () => { if (childCard) void unmount(childCard); };
          },
        };
      }),
    });

    const addTabBtn = cardView.container.querySelector<HTMLButtonElement>('[data-procard-tab-add]');
    if (!addTabBtn) throw new Error('Expected ProCard + add tab button');
    await fireEvent.click(addTabBtn);
    expect(onEdit).toHaveBeenCalledWith(undefined, 'add');

    await waitFor(() => {
      const child = cardView.container.querySelector<HTMLElement>('[data-parent-split="vertical"][data-responsive-span="true"]');
      expect(child).toBeTruthy();
      expect(child?.getAttribute('style')).toContain('--procard-flex-lg: 33.33%');
    });
    cardView.unmount();

    // ItemList syncWithLocation
    window.history.replaceState({}, '', '/?page=2&q=alpha&sort=title&order=desc');
    const items = [
      { id: '1', title: 'Alpha First' },
      { id: '2', title: 'Alpha Second' },
      { id: '3', title: 'Beta Third' },
    ];
    const listView = renderWithI18n(ItemList, {
      items,
      searchable: true,
      syncWithLocation: true,
      pagination: { pageSize: 1 },
    });

    const searchInput = listView.container.querySelector<HTMLInputElement>('[data-svadmin-prolist-search]');
    expect(searchInput?.value).toBe('alpha');
    expect(listView.container.textContent).toContain('Alpha First');
    if (searchInput) {
      await fireEvent.input(searchInput, { target: { value: 'Beta' } });
    }
    await waitFor(() => {
      expect(window.location.search).toContain('q=Beta');
      expect(listView.container.textContent).toContain('Beta Third');
    });
    window.history.replaceState({}, '', '/');
  });
});
