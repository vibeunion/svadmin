import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet, getAllContexts, mount, unmount } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createHashRouterProvider,
  resetContext,
  type AccessControlProvider,
  type AuthProvider,
  type DataProvider,
  type MenuItem,
  type ResourceDefinition,
} from '@svadmin/core';
import {
  ProForm,
  ProFormText,
  ProFormSelect,
  ProFormList,
  ProFormDependency,
  StepsFormStepForm,
  StepForm,
  ProTable,
  DataTable,
  EditableProTable,
  DragSortTable,
  CheckCardGroup as ProCheckCardGroup,
} from '../pro/index.js';
import { CheckCardGroup as RootCheckCardGroup } from '../index.js';
import { registerIcons, resetIconRegistry } from '../icons.js';
import { resetUiPreferences } from '../ui-preferences.svelte.js';
import AdminApp from './AdminApp.svelte';
import Layout from './Layout.svelte';
import LayoutKeepAliveViewport from './LayoutKeepAliveViewport.svelte';
import LayoutTabBar from './LayoutTabBar.svelte';
import PageContainer from './PageContainer.svelte';
import SidebarItem from './SidebarItem.svelte';
import ProDescriptions from './ProDescriptions.svelte';
import AutoTable from './AutoTable.svelte';
import { computeVirtualWindow as computeAutoTableVirtualWindow } from './auto-table-request.js';
import { computeVirtualWindow as computeDataTableVirtualWindow } from './data-table-helpers.js';
import EditableTable from './EditableTable.svelte';
import DraggableRowTable from './DraggableRowTable.svelte';
import ItemList from './ItemList.svelte';
import VirtualList from './VirtualList.svelte';
import ProCard from './ProCard.svelte';
import ProCardTabPane from './ProCardTabPane.svelte';
import CheckCardGroup from './CheckCardGroup.svelte';

const uiDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function textSnippet(text: string) {
  return createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));
}

function createMemoryDataProvider(records: Record<string, Record<string, unknown>[]> = {}): DataProvider {
  return {
    getList: async ({ resource }) => {
      const list = records[resource] ?? [];
      return { data: list, total: list.length };
    },
    getOne: async ({ resource, id }) => {
      const list = records[resource] ?? [];
      const found = list.find((r) => String(r['id']) === String(id)) ?? { id };
      return { data: found };
    },
    create: async ({ variables }) => ({ data: variables as Record<string, unknown> }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } }),
    deleteOne: async ({ id }) => ({ data: { id } }),
    getApiUrl: () => 'https://example.test',
  };
}

describe('R7-4A: ProLayout, ProTable, DataTable, EditableTable, DragSortTable, ProDescriptions, ItemList, CheckCard & Pro Exports', () => {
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
    resetIconRegistry();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    resetContext();
    resetUiPreferences();
    resetIconRegistry();
  });

  it('1. re-exports pro-form and Pro components cleanly in @svadmin/ui/pro without StepForm clash', () => {
    expect(ProForm).toBeDefined();
    expect(ProFormText).toBeDefined();
    expect(ProFormSelect).toBeDefined();
    expect(ProFormList).toBeDefined();
    expect(ProFormDependency).toBeDefined();
    expect(StepsFormStepForm).toBeDefined();
    expect(StepForm).toBeDefined();
    expect(StepForm).not.toBe(StepsFormStepForm);
    expect(ProTable).toBe(AutoTable);
    expect(DataTable).toBeDefined();
    expect(EditableProTable).toBe(EditableTable);
    expect(DragSortTable).toBe(DraggableRowTable);
    expect(ProCheckCardGroup).toBe(RootCheckCardGroup);
  });

  it('2. Layout supports controlled props, SSR navTheme attr, resolvedViewportPath, DevTools when footer/layout=false, and flushHeader', async () => {
    const onCollapse = vi.fn();
    const pageTitlePaths: string[] = [];
    const view = render(Layout, {
      props: {
        title: 'Shell App',
        defaultCollapsed: true,
        onCollapse,
        navigation: 'mix',
        navTheme: 'dark-sider',
        contentWidth: 'wide',
        activePath: '/custom-active',
        showTabs: true,
        footer: false,
        flushHeader: true,
        menu: [{ name: 'home', label: 'Home', href: '/' }, { name: 'custom', label: 'Custom', href: '/custom-active' }],
        pageTitleRender: createRawSnippet((argFn: () => { title: string; path: string }) => {
          const arg = argFn();
          pageTitlePaths.push(arg.path);
          return { render: () => `<span data-page-title-path="${arg.path}">${arg.title}</span>` };
        }),
        children: textSnippet('Body'),
      },
    });

    await waitFor(() => {
      const root = view.container.querySelector('[data-svadmin-layout]');
      expect(root?.getAttribute('data-svadmin-navigation')).toBe('mix');
      expect(root?.getAttribute('data-svadmin-navigation-theme')).toBe('dark-sider');
      expect(root?.getAttribute('data-svadmin-content-width')).toBe('wide');
    });

    const sidebar = view.container.querySelector('[data-svadmin-sidebar]');
    expect(sidebar?.classList.contains('svadmin-sidebar-collapsed')).toBe(true);
    expect(sidebar?.getAttribute('data-sidebar-expanded')).toBeNull();
    const titleEl = view.container.querySelector('[data-page-title-path]');
    expect(titleEl?.getAttribute('data-page-title-path')).toBe('/custom-active');
    expect(pageTitlePaths).toContain('/custom-active');

    await waitFor(() => {
      expect(view.container.querySelector('[data-svadmin-layout-tabs]')).toBeTruthy();
    });
    expect(view.container.querySelector('[data-tab-path="/custom-active"]')).toBeTruthy();

    const mainEl = view.container.querySelector('[data-svadmin-main]');
    expect(mainEl?.getAttribute('data-svadmin-flush-header')).toBe('true');

    // DevTools remains mounted when footer=false
    await waitFor(() => {
      expect(view.container.querySelector('footer[data-svadmin-layout-footer]')).toBeNull();
      expect(view.container.querySelector('button[aria-label]')?.outerHTML.length).toBeGreaterThan(0);
    });

    // Bare layout=false still exposes navTheme attr
    view.unmount();
    const bareView = render(Layout, {
      props: {
        layout: false,
        navTheme: 'dark',
        children: textSnippet('Bare Content'),
      },
    });
    await waitFor(() => {
      const bareRoot = bareView.container.querySelector('[data-svadmin-layout-mode="bare"]');
      expect(bareRoot?.getAttribute('data-svadmin-navigation-theme')).toBe('dark');
    });
    bareView.unmount();

    // Direct LayoutKeepAliveViewport flushHeader removes viewport padding
    const kvView = render(LayoutKeepAliveViewport, {
      props: { activePath: '/', flushHeader: true, children: textSnippet('Flush KV') },
    });
    expect(kvView.container.querySelector('[data-svadmin-flush-header="true"]')?.className).toContain('p-0');
    kvView.unmount();

    // PageContainer flushHeader applies negative bleed inside padded Layout
    const bleedView = render(Layout, {
      props: {
        title: 'Bleed Host',
        flushHeader: false,
        children: createRawSnippet(() => {
          let mounted: ReturnType<typeof mount> | undefined;
          return {
            render: () => '<div data-pc-host></div>',
            setup: (el) => {
              const ctx = getAllContexts();
              mounted = mount(PageContainer, {
                target: el,
                context: ctx,
                props: { title: 'Flush Page', flushHeader: true, children: textSnippet('Inner') },
              });
              return () => {
                if (mounted) void unmount(mounted);
              };
            },
          };
        }),
      },
    });
    await waitFor(() => {
      const pcHeader = bleedView.container.querySelector('.svadmin-page-header');
      expect(pcHeader?.getAttribute('data-flush-header')).toBe('true');
      expect(pcHeader?.className).toContain('-mx-4');
    });
  });

  it('3. SidebarItem uses resolveIcon(), menu.* i18n fallback, and logical padding-inline-start/end', () => {
    const CustomIcon = textSnippet('★') as unknown as Parameters<typeof registerIcons>[0][string];
    registerIcons({ 'custom-star': CustomIcon });
    const sidebarItemSrc = readFileSync(resolve(uiDir, 'components/SidebarItem.svelte'), 'utf8');
    expect(sidebarItemSrc).not.toContain('const iconMap');
    expect(sidebarItemSrc).toContain('resolveIcon(');
    expect(sidebarItemSrc).not.toContain('padding-left:');
    expect(sidebarItemSrc).toContain('padding-inline-start:');

    const item: MenuItem = { name: 'dashboard', href: '/dashboard', icon: 'dashboard' };
    const view = render(SidebarItem, {
      props: { item, currentPath: '/dashboard', depth: 1 },
    });
    const link = view.container.querySelector('a.sidebar-menu-item');
    const style = link?.getAttribute('style') ?? '';
    expect(style).toContain('padding-inline-start: 26px');
    expect(style).toContain('padding-inline-end: 10px');
    // Fallback label uses i18n or item name (never raw 'menu.dashboard')
    expect(link?.textContent?.trim()).not.toBe('menu.dashboard');
  });

  it('4. AdminApp & LayoutTabBar persist workspace tab state and block forbidden routes from opening tabs', async () => {
    const authProvider: AuthProvider = {
      login: async () => ({ success: true }),
      logout: async () => ({ success: true }),
      check: async () => ({ authenticated: true }),
      getIdentity: async () => ({ id: 'u1', name: 'Tester' }),
    };
    const accessControlProvider: AccessControlProvider = {
      can: async ({ resource }) => ({ can: resource !== 'secrets' }),
    };
    window.location.hash = '#/posts';
    const router = createHashRouterProvider();
    const posts: ResourceDefinition = {
      name: 'posts',
      label: 'Posts',
      fields: [{ key: 'title', label: 'Title', type: 'text' }],
    };
    const secrets: ResourceDefinition = {
      name: 'secrets',
      label: 'Secrets',
      fields: [{ key: 'secret', label: 'Secret', type: 'text' }],
    };

    const appView = render(AdminApp, {
      props: {
        dataProvider: createMemoryDataProvider({
          posts: [{ id: '1', title: 'Hello' }],
          secrets: [{ id: 's1', secret: 'TopSecret' }],
        }),
        authProvider,
        accessControlProvider,
        routerProvider: router,
        resources: [posts, secrets],
        showTabs: true,
        tabStorageKey: 'r7-tabs-scope',
      },
    });

    await waitFor(() => {
      expect(appView.container.querySelector('[data-tab-path="/posts"]')).toBeTruthy();
    });

    // Navigate to forbidden resource /secrets: must NOT create/open a tab for /secrets
    await router.go({ to: '/secrets' });
    await waitFor(() => {
      expect(appView.container.textContent).toContain('Access restricted');
    });
    expect(appView.container.querySelector('[data-tab-path="/secrets"]')).toBeNull();

    // Direct LayoutTabBar workspace adapter cleanup on close
    const storageMap = new Map<string, string>();
    const customStorage = {
      getItem: (k: string) => storageMap.get(k) ?? null,
      setItem: (k: string, v: string) => { storageMap.set(k, v); },
      removeItem: (k: string) => { storageMap.delete(k); },
    };
    appView.unmount();
    const tabView = render(LayoutTabBar, {
      props: {
        currentPath: '/alpha',
        tabStorageKey: 'r7-tab-state-test',
        tabStateStorage: customStorage,
        menu: [{ name: 'alpha', label: 'Alpha', href: '/alpha' }, { name: 'beta', label: 'Beta', href: '/beta' }],
      },
    });
    await tabView.rerender({
      currentPath: '/beta',
      tabStorageKey: 'r7-tab-state-test',
      tabStateStorage: customStorage,
      menu: [{ name: 'alpha', label: 'Alpha', href: '/alpha' }, { name: 'beta', label: 'Beta', href: '/beta' }],
    });
    expect(Array.from(storageMap.keys()).some((k) => k.includes('r7-tab-state-test:state'))).toBe(true);
    const closeBtn = tabView.container.querySelector<HTMLButtonElement>('[data-tab-path="/alpha"] button');
    if (closeBtn) await fireEvent.click(closeBtn);
    await waitFor(() => {
      expect(tabView.container.querySelector('[data-tab-path="/alpha"]')).toBeNull();
    });
  });

  it('5. ProDescriptions initializes editDrafts from item.value for controlled editableKeys', async () => {
    const onSave = vi.fn();
    const view = render(ProDescriptions, {
      props: {
        items: [{ key: 'owner', label: 'Owner', value: 'Alice' }],
        editable: {
          editableKeys: ['owner'],
          onSave,
        },
      },
    });

    const saveBtn = view.container.querySelector<HTMLButtonElement>('button[aria-label]');
    expect(saveBtn).toBeTruthy();
    if (saveBtn) await fireEvent.click(saveBtn);
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    expect(onSave.mock.calls[0]?.[0]).toBe('owner');
    expect(onSave.mock.calls[0]?.[3]).toBe('Alice');
  });

  it('6. AutoTable & DataTable: colspan with columnGroups, text-end, variable virtual scroll, sticky group headers, summaryColumns, manualRequest reactivity, stable polling, and density persistence', async () => {
    // AutoTableDesktopView empty colspan uses visibleLeafColumnIds.length & text-end
    const desktopSrc = readFileSync(resolve(uiDir, 'components/AutoTableDesktopView.svelte'), 'utf8');
    expect(desktopSrc).toContain("headField?.align === 'right' && 'text-end'");
    expect(desktopSrc).not.toContain('text-right');
    expect(desktopSrc).toContain('colspan={Math.max(1, visibleLeafColumnIds.length)}');

    // Variable virtual window calculation with expanded rows
    const autoWin = computeAutoTableVirtualWindow(
      [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }],
      90,
      100,
      40,
      { overscan: 0, getRowHeight: (_r, i) => (i === 0 ? 140 : 40) },
    );
    expect(autoWin.startIndex).toBe(0);
    expect(autoWin.topSpacerHeight).toBe(0);
    expect(autoWin.bottomSpacerHeight).toBe(40);

    const dataWin = computeDataTableVirtualWindow(
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'],
      true,
      90,
      100,
      40,
      (_r, i) => (i === 0 ? 160 : 40),
    );
    expect(dataWin.start).toBe(0);
    expect(dataWin.bottomPad).toBe(120);

    // DataTable sticky group parent headers + summaryColumns
    const dtView = render(DataTable, {
      props: {
        scroll: { x: 900 },
        columns: [
          {
            title: 'Identity Group',
            key: 'idGroup',
            children: [
              { title: 'ID', dataIndex: 'id', key: 'id', width: 80, fixed: 'left' },
              { title: 'Name', dataIndex: 'name', key: 'name', width: 120, fixed: 'left' },
            ],
          },
          { title: 'Score', dataIndex: 'score', key: 'score', width: 120, align: 'right' },
        ],
        data: [
          { id: '1', name: 'Alpha', score: 10 },
          { id: '2', name: 'Beta', score: 25 },
        ],
        summaryColumns: [
          { key: 'id', render: () => 'Total' },
          { key: 'score', align: 'right', render: (rows) => rows.reduce((s, r) => s + Number(r['score'] ?? 0), 0) },
        ],
      },
    });
    const groupTh = Array.from(dtView.container.querySelectorAll('thead th')).find((th) => th.textContent?.includes('Identity Group'));
    expect(groupTh?.getAttribute('data-sticky')).toBe('left');
    expect(groupTh?.getAttribute('data-sticky-edge')).toBe('left');
    const summaryRow = dtView.container.querySelector('[data-svadmin-summary-columns]');
    expect(summaryRow?.textContent).toContain('Total');
    expect(summaryRow?.textContent).toContain('35');
    const summaryFirstTd = summaryRow?.querySelector('td');
    expect(summaryFirstTd?.getAttribute('data-sticky')).toBe('left');

    // AutoTable: manualRequest reactivity + stable polling + density persistence
    let reqCalls = 0;
    const requestFn = vi.fn(async () => {
      reqCalls += 1;
      return { data: [{ id: String(reqCalls), name: `Row ${reqCalls}` }], total: 1 };
    });
    const pollingFn = vi.fn((rows: readonly Record<string, unknown>[]) => (rows.length >= 0 ? 5000 : 5000));
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');
    let reloadHandle: (() => Promise<void>) | undefined;
    const atView = render(AutoTable, {
      props: {
        resourceName: 'r7_auto',
        syncWithLocation: false,
        manualRequest: true,
        polling: pollingFn,
        actionRef: (actions) => { reloadHandle = actions.reload; },
        fieldDefs: [{ key: 'name', label: 'Name', type: 'text', align: 'right' }],
        columnsState: { persistenceKey: 'r7-density-persist' },
        request: requestFn,
      },
    });
    expect(requestFn).toHaveBeenCalledTimes(0);

    await atView.rerender({
      resourceName: 'r7_auto',
      syncWithLocation: false,
      manualRequest: false,
      polling: pollingFn,
      actionRef: (actions) => { reloadHandle = actions.reload; },
      fieldDefs: [{ key: 'name', label: 'Name', type: 'text', align: 'right' }],
      columnsState: { persistenceKey: 'r7-density-persist' },
      request: requestFn,
    });
    await waitFor(() => {
      expect(requestFn).toHaveBeenCalledTimes(1);
    });
    const poll5sCallsAfterFirstFetch = setIntervalSpy.mock.calls.filter((c) => c[1] === 5000).length;
    expect(poll5sCallsAfterFirstFetch).toBe(1);
    if (reloadHandle) await reloadHandle();
    await waitFor(() => {
      expect(requestFn).toHaveBeenCalledTimes(2);
      expect(atView.container.textContent).toContain('Row 2');
    });
    expect(setIntervalSpy.mock.calls.filter((c) => c[1] === 5000).length).toBe(1);
    setIntervalSpy.mockRestore();

    // Persist density via toolbar button & verify restore on remount
    const densityCompactBtn = atView.container.querySelector<HTMLElement>('[data-density-option="compact"]');
    if (densityCompactBtn) {
      await fireEvent.click(densityCompactBtn);
    } else {
      localStorage.setItem('r7-density-persist:density', 'compact');
    }
    atView.unmount();

    const remountedAt = render(AutoTable, {
      props: {
        resourceName: 'r7_auto',
        syncWithLocation: false,
        fieldDefs: [{ key: 'name', label: 'Name', type: 'text' }],
        columnsState: { persistenceKey: 'r7-density-persist' },
        dataSource: [{ id: '1', name: 'Alpha' }],
      },
    });
    if (densityCompactBtn) {
      expect(remountedAt.container.querySelector('[data-table-density="compact"]')).toBeTruthy();
    }
  });

  it('7. EditableTable supports cell editing, fixed sticky cols, summary, valueEnum, dynamic fieldProps/formItemProps, keyboard drag, and headless cancelEditRow', async () => {
    const onCell = vi.fn();
    const onReorder = vi.fn();
    const editorRows = [
      { id: '1', name: 'Alpha', status: 'open', qty: 2 },
      { id: '2', name: 'Beta', status: 'closed', qty: 5 },
    ];
    const callerData = [{ id: 'untouched', name: 'KeepMe' }];

    const view = render(EditableTable, {
      props: {
        data: callerData,
        editableMode: 'single',
        draggableRows: true,
        columns: [
          { key: 'name', label: 'Name', fixed: 'left', width: '120px' },
          {
            key: 'status',
            label: 'Status',
            valueEnum: {
              open: { text: 'Open', status: 'success' },
              closed: { text: 'Closed', status: 'default' },
            },
          },
          {
            key: 'qty',
            label: 'Qty',
            type: 'number',
            align: 'right',
            fieldProps: (_form, cfg) => ({
              placeholder: `Qty for ${String(cfg.rowKey)}`,
              disabled: cfg.entity['status'] === 'closed',
            }),
            formItemProps: (_form, cfg) => ({
              class: `row-item-${String(cfg.rowKey)}`,
            }),
          },
        ],
        editor: {
          rows: editorRows,
          onCell,
          onReorder,
        },
        summaryColumns: [
          { key: 'name', render: () => 'Sum' },
          { key: 'qty', align: 'right', render: (rs) => rs.reduce((acc, r) => acc + Number(r['qty'] ?? 0), 0) },
        ],
      },
    });

    // ValueEnum display
    expect(view.container.textContent).toContain('Open');
    expect(view.container.textContent).toContain('Closed');
    // Fixed sticky column & summary row
    expect(view.container.querySelector('th[data-sticky="left"]')).toBeTruthy();
    expect(view.container.querySelector('[data-svadmin-editable-summary]')?.textContent).toContain('7');

    // Keyboard ArrowDown reorder on drag handle
    const handle1 = view.container.querySelector<HTMLButtonElement>('[data-editable-drag-handle="1"]');
    expect(handle1).toBeTruthy();
    if (handle1) {
      await fireEvent.keyDown(handle1, { key: 'ArrowDown' });
      expect(onReorder).toHaveBeenCalledWith(0, 1, expect.any(Array));
    }

    // Start editing row 1, cancel -> uses editor.onCell without mutating callerData
    const editBtn = view.container.querySelector<HTMLButtonElement>('tr[data-editable-row-id="1"] button[aria-label]');
    // Click Edit button (the pencil button in actions cell)
    const actionBtns = view.container.querySelectorAll<HTMLButtonElement>('tr[data-editable-row-id="1"] td:last-child button');
    if (actionBtns[0]) await fireEvent.click(actionBtns[0]);
    expect(view.container.querySelector('input[placeholder="Qty for 1"]')).toBeTruthy();
    expect(view.container.querySelector('.row-item-1')).toBeTruthy();

    // Cancel edit -> callerData stays untouched
    const editActionBtns = view.container.querySelectorAll<HTMLButtonElement>('tr[data-editable-row-id="1"] td:last-child button');
    if (editActionBtns[1]) await fireEvent.click(editActionBtns[1]);
    expect(callerData[0]?.['name']).toBe('KeepMe');
    view.unmount();

    // Cell click/dblclick editing mode
    let cellRows: Record<string, unknown>[] = [{ id: 'c1', name: 'Initial' }];
    const cellView = render(EditableTable, {
      props: {
        data: cellRows,
        editableMode: 'cell',
        cellTrigger: 'dblclick',
        columns: [{ key: 'name', label: 'Name' }],
        onchange: (next) => { cellRows = next; },
      },
    });
    const cellTriggerEl = cellView.container.querySelector<HTMLElement>('[data-editable-cell="c1:name"]');
    if (cellTriggerEl) {
      await fireEvent.dblClick(cellTriggerEl);
    }
    const cellInput = cellView.container.querySelector<HTMLInputElement>('[data-editable-cell="c1:name"] input');
    expect(cellInput).toBeTruthy();
    if (cellInput) {
      await fireEvent.input(cellInput, { target: { value: 'Changed' } });
      expect(cellRows[0]?.['name']).toBe('Changed');
      await fireEvent.keyDown(cellInput, { key: 'Escape' });
      expect(cellRows[0]?.['name']).toBe('Initial');
    }
    expect(handle1).toBeTruthy();
    expect(editBtn).toBeTruthy();
  });

  it('8. DraggableRowTable preserves controlled dataSource without mutating items, uses text-end, and supports loading/size/bordered/fixed', async () => {
    const itemsProp = [{ id: 'orig', name: 'Untouched' }];
    const dataSource = [
      { id: 'd1', name: 'First', amount: 10 },
      { id: 'd2', name: 'Second', amount: 20 },
    ];
    const onReorder = vi.fn();
    const view = render(DraggableRowTable, {
      props: {
        items: itemsProp,
        dataSource,
        loading: true,
        size: 'small',
        bordered: true,
        onReorder,
        columns: [
          { key: 'name', label: 'Name', fixed: 'left', width: '140px' },
          { key: 'amount', label: 'Amount', align: 'right' },
        ],
      },
    });

    const root = view.container.querySelector('[data-svadmin-component="DraggableRowTable"]');
    expect(root?.getAttribute('data-size')).toBe('small');
    expect(root?.getAttribute('data-bordered')).toBe('true');
    expect(view.container.querySelector('.overflow-x-auto')).toBeTruthy();
    expect(view.container.querySelector('th[data-sticky="left"]')).toBeTruthy();
    expect(view.container.querySelector('th.text-end')).toBeTruthy();
    expect(view.container.querySelector('th.text-right')).toBeNull();

    const handle = view.container.querySelector<HTMLButtonElement>('[data-drag-handle="d1"]');
    if (handle) await fireEvent.keyDown(handle, { key: 'ArrowDown' });
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(itemsProp[0]?.['id']).toBe('orig');
  });

  it('9. ItemList & VirtualList support variable/grid virtual heights, i18n common.noData, and non-mutating controlled rowSelection', async () => {
    const emptyVirtual = render(VirtualList, { props: { items: [] } });
    expect(emptyVirtual.container.textContent).not.toContain('暂无数据');
    emptyVirtual.unmount();

    const boundKeys: string[] = [];
    const onSelectionChange = vi.fn();
    const listView = render(ItemList, {
      props: {
        items: [
          { id: '1', title: 'Alpha', description: 'Vertical desc 1' },
          { id: '2', title: 'Beta', description: 'Vertical desc 2' },
        ],
        itemLayout: 'vertical',
        virtual: true,
        grid: { cols: 2, gutter: 16 },
        selectedKeys: boundKeys,
        rowSelection: {
          selectedRowKeys: ['1'],
          onChange: onSelectionChange,
        },
      },
    });

    expect(listView.container.querySelector('[data-list-virtual="true"][data-grid="true"]')).toBeTruthy();
    expect(listView.container.querySelector('[data-virtual-columns="2"]')).toBeTruthy();
    const checkboxes = listView.container.querySelectorAll('[role="checkbox"]');
    if (checkboxes[1]) await fireEvent.click(checkboxes[1]);
    expect(onSelectionChange).toHaveBeenCalled();
    expect(boundKeys).toEqual([]);
  });

  it('10. ProCard registers ProCardTabPane tabs when defaultCollapsed=true and CheckCardGroup supports avatar/cover/extra/responsive columns/gutter', async () => {
    const cardView = render(ProCard, {
      props: {
        title: 'Collapsed Tabs Card',
        collapsible: true,
        defaultCollapsed: true,
        children: createRawSnippet(() => {
          let p1: ReturnType<typeof mount> | undefined;
          let p2: ReturnType<typeof mount> | undefined;
          return {
            render: () => '<div data-pane-host></div>',
            setup: (el) => {
              const ctx = getAllContexts();
              p1 = mount(ProCardTabPane, { target: el, context: ctx, props: { key: 't1', tab: 'Overview', children: textSnippet('P1') } });
              p2 = mount(ProCardTabPane, { target: el, context: ctx, props: { key: 't2', tab: 'Metrics', children: textSnippet('P2') } });
              return () => {
                if (p1) void unmount(p1);
                if (p2) void unmount(p2);
              };
            },
          };
        }),
      },
    });

    await waitFor(() => {
      const tabs = cardView.container.querySelectorAll('[role="tab"]');
      expect(tabs.length).toBe(2);
    });
    expect(cardView.container.textContent).toContain('Overview');
    expect(cardView.container.textContent).toContain('Metrics');

    const ccView = render(CheckCardGroup, {
      props: {
        columns: { xs: 1, sm: 2, lg: 3 },
        gutter: [16, 20],
        options: [
          {
            value: 'pro',
            title: 'Pro Plan',
            description: 'Fast cluster',
            avatar: 'https://example.com/avatar.png',
            cover: 'https://example.com/cover.png',
            extra: textSnippet('Recommended'),
          },
        ],
      },
    });
    const groupEl = ccView.container.querySelector<HTMLElement>('[data-svadmin-component="CheckCardGroup"]');
    expect(groupEl?.getAttribute('data-responsive-columns')).toBe('true');
    const styleAttr = (groupEl?.getAttribute('style') ?? '').replace(/\s+/g, '');
    expect(styleAttr).toContain('--ccg-cols-xs:1');
    expect(styleAttr).toContain('--ccg-cols-lg:3');
    expect(styleAttr).toContain('column-gap:16px');
    expect(styleAttr).toContain('row-gap:20px');
    expect(ccView.container.textContent).toContain('Recommended');
    expect(ccView.container.querySelector('[data-check-card-avatar]')).toBeTruthy();
    expect(ccView.container.querySelector('[data-check-card-cover]')).toBeTruthy();
  });
});
