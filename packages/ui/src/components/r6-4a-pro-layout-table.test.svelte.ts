import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../../test/read-resolved-css.js';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetContext } from '@svadmin/core';
import {
  AutoTable,
  DragSortTable,
  DraggableRowTable,
  EditableProTable,
  EditableTable,
  ProTable,
  Progress,
} from '../index.js';
import {
  AutoTable as ProAutoTable,
  DragSortTable as ProDragSortTable,
  DraggableRowTable as ProDraggableRowTable,
  EditableProTable as ProEditableProTable,
  EditableTable as ProEditableTable,
  ProTable as ProProTable,
  Progress as ProProgress,
} from '../pro/index.js';
import { createUiPreferencesScope, resetUiPreferences, uiPreferences } from '../ui-preferences.svelte.js';
import Layout from './Layout.svelte';
import LayoutTabBar from './LayoutTabBar.svelte';
import ThemeSettingsDrawer from './ThemeSettingsDrawer.svelte';
import NotificationDrawer from './NotificationDrawer.svelte';
import PageContainer from './PageContainer.svelte';
import AutoTableFilterBar from './AutoTableFilterBar.svelte';
import AutoTableColumnHead from './AutoTableColumnHead.svelte';
import ProDescriptions from './ProDescriptions.svelte';
import ItemList from './ItemList.svelte';
import ProCard from './ProCard.svelte';
import ProCardTabPane from './ProCardTabPane.svelte';

const uiDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('R6-4A ProLayout, ProTable, EditableTable, DragSortTable, ProDescriptions, ItemList & ProCard', () => {
  let animateSpy: ReturnType<typeof vi.spyOn> | undefined;

  beforeAll(() => {
    animateSpy = vi.spyOn(Element.prototype, 'animate').mockImplementation(
      () =>
        ({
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
        }) as unknown as Animation,
    );
  });

  afterAll(() => {
    animateSpy?.mockRestore();
  });

  beforeEach(() => {
    resetUiPreferences();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    resetContext();
    resetUiPreferences();
  });

  it('1. exports ProTable, EditableProTable, DragSortTable, and Progress from both root and pro barrels', () => {
    expect(ProTable).toBe(AutoTable);
    expect(EditableProTable).toBe(EditableTable);
    expect(DragSortTable).toBe(DraggableRowTable);
    expect(Progress).toBeDefined();

    expect(ProProTable).toBe(ProAutoTable);
    expect(ProEditableProTable).toBe(ProEditableTable);
    expect(ProDragSortTable).toBe(ProDraggableRowTable);
    expect(ProProgress).toBe(Progress);
  });

  it('2. fixes dark-sider & dark nav theme specificity and isolates SSR UiPreferences scopes', () => {
    const legacyCss = `${readFileSync(resolve(uiDir, 'styles/base.css'), 'utf8')}\n${readResolvedCssFile(resolve(uiDir, 'styles/anatomy.css'))}`;
    const compactLegacyCss = legacyCss.replace(/\s+/gu, '');
    expect(compactLegacyCss).toContain(
      ':is([data-svadmin-navigation-theme="dark-sider"], .layout-clean-flat[data-theme="default"][data-svadmin-navigation-theme="dark-sider"], .layout-clean-flat[data-theme="default"] [data-svadmin-navigation-theme="dark-sider"]) :is([data-svadmin-sidebar], [data-svadmin-split-rail])'.replace(/\s+/gu, ''),
    );
    expect(compactLegacyCss).toContain(
      ":is([data-svadmin-navigation-theme='dark'], :is(.dark, .svadmin-theme-dark, [data-color-scheme=\"dark\"])[data-svadmin-navigation-theme='system'], :is(.dark, .svadmin-theme-dark, [data-color-scheme=\"dark\"]) [data-svadmin-navigation-theme='system']) :is([data-svadmin-sidebar], [data-svadmin-topbar], [data-svadmin-split-rail], .svadmin-top-navigation)".replace(/\s+/gu, ''),
    );
    const recipeSrc = readFileSync(resolve(uiDir, 'recipes.ts'), 'utf8');
    expect(recipeSrc).toContain('svadmin-alert relative grid w-full grid-cols-1 items-center gap-y-0.5 rounded-[2px] border border-transparent');
    expect(recipeSrc).toMatch(/svadmin-button[^"\n]*inline-flex shrink-0/u);

    for (const file of [
      'components/Layout.svelte',
      'components/Sidebar.svelte',
      'components/ThemeSettingsDrawer.svelte',
    ]) {
      const src = readFileSync(resolve(uiDir, file), 'utf8');
      expect(src).toContain('getUiPreferencesScope() ?? uiPreferences');
    }

    const scopeA = createUiPreferencesScope({ navigation: 'mix', menuWidth: 284, fixedHeader: false });
    const scopeB = createUiPreferencesScope({ navigation: 'top', menuWidth: 212, fixedHeader: true });
    expect(scopeA.navigation).toBe('mix');
    expect(scopeA.menuWidth).toBe(284);
    expect(scopeB.navigation).toBe('top');
    expect(scopeB.fixedHeader).toBe(true);
    expect(uiPreferences.navigation).toBe('side');
  });

  it('3. supports ProLayout controlled props (fixedHeader, fixSiderbar, siderWidth, showSearch, showThemeToggle, headerRender, onCollapse) and shell polish', async () => {
    const onCollapse = vi.fn();
    const childBody = createRawSnippet(() => ({ render: () => '<div>Main Body</div>' }));
    const view = render(Layout, {
      props: {
        title: 'Controlled Shell',
        fixedHeader: false,
        fixSiderbar: false,
        siderWidth: 288,
        showSearch: false,
        showThemeToggle: false,
        onCollapse,
        footer: false,
        menu: [{ name: 'home', label: 'Home', href: '/' }],
        children: childBody,
      },
    });

    const layoutEl = view.container.querySelector<HTMLElement>('[data-svadmin-layout]');
    expect(layoutEl?.getAttribute('data-svadmin-fixed-header')).toBe('false');
    expect(layoutEl?.getAttribute('data-svadmin-fix-siderbar')).toBe('false');
    expect(layoutEl?.style.getPropertyValue('--svadmin-custom-menu-width')).toBe('288px');

    const topbar = view.container.querySelector<HTMLElement>('header[data-svadmin-topbar]');
    expect(topbar).toBeTruthy();
    expect(topbar?.className).not.toContain('sticky');
    expect(topbar?.className).not.toContain('top-0');
    expect(topbar?.querySelector('.svadmin-header-search')).toBeNull();

    const toggleBtn = view.container.querySelector<HTMLButtonElement>(
      'button[aria-label="Toggle sidebar"], button[aria-label="切换侧边栏"]',
    );
    if (toggleBtn) {
      await fireEvent.click(toggleBtn);
      expect(onCollapse).toHaveBeenCalledWith(true);
    }

    // Custom headerRender replaces default Header
    await view.rerender({
      title: 'Custom Header Shell',
      headerRender: createRawSnippet(() => ({ render: () => '<header data-custom-pro-header>Custom Header</header>' })),
      footer: false,
      menu: [{ name: 'home', label: 'Home', href: '/' }],
      children: childBody,
    });
    expect(view.container.querySelector('[data-custom-pro-header]')).toBeTruthy();
    expect(view.container.querySelector('header[data-svadmin-topbar]')).toBeNull();
    view.unmount();

    // LayoutTabBar pill surface + NotificationDrawer unread-only & inline actions + ThemeSettingsDrawer accordion + PageContainer ghost
    const tabBarView = render(LayoutTabBar, {
      props: { currentPath: '/items', menu: [{ name: 'items', label: 'Items', href: '/items' }] },
    });
    const tabEl = tabBarView.container.querySelector<HTMLElement>('[data-tab-path="/items"]');
    expect(tabEl?.className).toContain('rounded-full');
    tabBarView.unmount();

    const onAction = vi.fn();
    render(NotificationDrawer, {
      props: {
        open: true,
        items: [
          {
            id: 'n1',
            title: 'Unread Task',
            category: 'TASKS',
            read: false,
            actions: [{ id: 'approve', label: 'Approve', variant: 'primary' }],
          },
          { id: 'n2', title: 'Read Task', category: 'TASKS', read: true, href: '/tasks/2' },
        ],
        onAction,
      },
    });
    const unreadToggle = screen.getByRole('button', { name: /Unread only|仅看未读/i });
    await fireEvent.click(unreadToggle);
    expect(screen.queryByText('Read Task')).toBeNull();
    expect(screen.getByText('Unread Task')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onAction).toHaveBeenCalledWith('approve', expect.objectContaining({ id: 'n1' }));
    cleanup();

    render(ThemeSettingsDrawer, { props: { open: true, showTrigger: false } });
    const accordionToggle = document.body.querySelector<HTMLElement>('[data-theme-sidebar-accordion]');
    expect(accordionToggle).toBeTruthy();
    if (accordionToggle) await fireEvent.click(accordionToggle);
    expect(uiPreferences.sidebarAccordion).toBe(true);
    cleanup();

    const ghostPage = render(PageContainer, {
      props: {
        title: 'Ghost Canvas',
        ghost: true,
        children: createRawSnippet(() => ({ render: () => '<div>Canvas Body</div>' })),
      },
    });
    expect(ghostPage.container.querySelector('[data-svadmin-page-canvas]')?.getAttribute('data-ghost')).toBe('true');
    expect(ghostPage.container.querySelector('[data-svadmin-page-canvas]')?.className).not.toContain('border-border');
  });

  it('4. upgrades AutoTableFilterBar horizontal layout & rich controls, Popover filter types, and ColumnHead tooltip', async () => {
    const onSubmitValues = vi.fn();
    const filterBarView = render(AutoTableFilterBar, {
      props: {
        fields: [
          { key: 'status', label: 'Status', type: 'select', options: [{ label: 'Open', value: 'open' }] },
          { key: 'active', label: 'Active', type: 'boolean' },
          { key: 'createdAt', label: 'Created Date', type: 'date' },
          { key: 'window', label: 'Window', type: 'daterange' },
        ],
        values: {},
        searchConfig: { layout: 'horizontal' },
        onValueChange: vi.fn(),
        onSubmitValues,
        onSearch: vi.fn(),
        onReset: vi.fn(),
      },
    });

    const firstItem = filterBarView.container.querySelector('.svadmin-auto-table__filter-item');
    expect(firstItem?.className).toContain('flex-row');
    expect(firstItem?.className).toContain('items-center');
    expect(filterBarView.container.querySelectorAll('[data-svadmin-component="RichSelect"]').length).toBe(2);
    expect(filterBarView.container.querySelector('.svadmin-date-picker__trigger')).toBeTruthy();
    expect(filterBarView.container.querySelector('.svadmin-date-range-trigger')).toBeTruthy();
    filterBarView.unmount();

    // AutoTable filterMode="popover" supports date, daterange, number, multiselect, digitRange, renderFormItem, fieldProps
    const tableView = render(AutoTable, {
      props: {
        resourceName: 'audit_logs',
        syncWithLocation: false,
        filterMode: 'popover',
        fieldDefs: [
          {
            key: 'score',
            label: 'Score',
            type: 'number',
            filterable: true,
            fieldProps: { placeholder: 'Enter score' },
          },
          {
            key: 'tags',
            label: 'Tags',
            type: 'multiselect',
            filterable: true,
            options: [{ label: 'Urgent', value: 'urgent' }],
          },
          { key: 'dueDate', label: 'Due Date', type: 'date', filterable: true },
          { key: 'period', label: 'Period', type: 'daterange', filterable: true },
          { key: 'range', label: 'Amount Range', type: 'digitRange', filterable: true },
          {
            key: 'custom',
            label: 'Custom Filter',
            type: 'text',
            filterable: true,
            renderFormItem: createRawSnippet(() => ({
              render: () => '<input data-custom-popover-input aria-label="Custom Filter" />',
            })),
          },
        ],
        dataSource: [
          { id: '1', score: 90, tags: ['urgent'], dueDate: '2026-01-01', period: '', range: '', custom: '' },
        ],
      },
    });

    await waitFor(() => expect(tableView.container.textContent).toContain('90'));
    const filterBtn = Array.from(tableView.container.querySelectorAll('button')).find(
      (b) => b.textContent?.includes('Filter') || b.textContent?.includes('筛选'),
    );
    if (!filterBtn) throw new Error('Expected Filter button');
    await fireEvent.click(filterBtn);

    await waitFor(() => {
      expect(document.body.querySelector('input#filter-score[placeholder="Enter score"]')).toBeTruthy();
      expect(document.body.querySelector('[id="filter-tags"][role="combobox"]')).toBeTruthy();
      expect(document.body.querySelector('.svadmin-date-picker__trigger')).toBeTruthy();
      expect(document.body.querySelector('.svadmin-date-range-trigger')).toBeTruthy();
      expect(document.body.querySelector('[data-custom-popover-input]')).toBeTruthy();
    });
    tableView.unmount();

    // ColumnHead tooltip trigger button with Info icon
    const headView = render(AutoTableColumnHead, {
      props: {
        columnId: 'revenue',
        field: { key: 'revenue', label: 'Revenue', type: 'currency', tooltip: 'Gross revenue in USD' },
        canSort: false,
        sortDirection: false,
        onToggleSort: vi.fn(),
      },
    });
    const tipTrigger = headView.container.querySelector('button[data-column-tooltip="revenue"]');
    expect(tipTrigger).toBeTruthy();
    expect(tipTrigger?.textContent?.trim()).not.toBe('?');
  });

  it('5. upgrades EditableTable editors, maxLength, single-line alerts, actionRender, dragSortKey & DraggableRowTable tree guard', async () => {
    const etView = render(EditableTable, {
      props: {
        editableMode: 'single',
        maxLength: 2,
        dragSortKey: 'name',
        onlyOneLineEditorAlertMessage: 'Finish current line first',
        onlyAddOneLineAlertMessage: 'Cannot add while editing',
        columns: [
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'role', label: 'Role', type: 'select', options: [{ label: 'Admin', value: 'admin' }] },
          { key: 'active', label: 'Active', type: 'boolean' },
          { key: 'date', label: 'Date', type: 'date' },
          { key: 'color', label: 'Color', type: 'color' },
        ],
        data: [
          { id: '1', name: 'Alice', role: 'admin', active: true, date: '2026-01-10', color: '#165DFF' },
          { id: '2', name: 'Bob', role: 'admin', active: false, date: '2026-01-11', color: '#00B42A' },
        ],
      },
    });

    expect(etView.container.querySelector('[data-editable-drag-handle="1"][data-drag-sort-key="name"]')).toBeTruthy();
    expect(
      etView.container.querySelector<HTMLButtonElement>('[data-editable-max-length-reached="true"]')?.disabled,
    ).toBe(true);

    const editBtns = etView.container.querySelectorAll<HTMLButtonElement>(
      'button[aria-label="Edit"], button[aria-label="编辑"]',
    );
    expect(editBtns[0]).toBeTruthy();
    if (editBtns[0]) await fireEvent.click(editBtns[0]);
    await waitFor(() => {
      expect(etView.container.querySelector('[data-svadmin-component="RichSelect"]')).toBeTruthy();
      expect(etView.container.querySelector('[role="checkbox"]')).toBeTruthy();
      expect(etView.container.querySelector('.svadmin-date-picker__trigger')).toBeTruthy();
      expect(etView.container.querySelector('[data-svadmin-component="ColorPicker"]')).toBeTruthy();
    });

    expect(editBtns[1]).toBeTruthy();
    if (editBtns[1]) await fireEvent.click(editBtns[1]);
    expect(etView.container.querySelector('[data-editable-alert]')?.textContent).toContain('Finish current line first');
    etView.unmount();

    const onRowReorder = vi.fn();
    const onReorder = vi.fn();
    const onBlockedReorder = vi.fn();
    const dtView = render(DraggableRowTable, {
      props: {
        columns: [{ key: 'name', label: 'Name' }],
        items: [
          { id: 'p1', name: 'Parent A', parentId: null, depth: 0 },
          { id: 'c1', name: 'Child A1', parentId: 'p1', depth: 1 },
          { id: 'c2', name: 'Child A2', parentId: 'p1', depth: 1 },
        ],
        onReorder,
        onRowReorder,
        onBlockedReorder,
      },
    });

    const c1Handle = dtView.container.querySelector<HTMLElement>('[data-drag-handle="c1"]');
    const p1Row = dtView.container.querySelector<HTMLElement>('tr[data-row-id="p1"]');
    const c2Row = dtView.container.querySelector<HTMLElement>('tr[data-row-id="c2"]');
    if (!c1Handle || !p1Row || !c2Row) throw new Error('Expected handles and rows');

    await fireEvent.dragStart(c1Handle);
    await fireEvent.dragOver(p1Row);
    expect(p1Row.getAttribute('data-drop-blocked')).toBe('true');
    await fireEvent.drop(p1Row);
    expect(onBlockedReorder).toHaveBeenCalledWith(1, 0, 'cross-parent');
    expect(onRowReorder).not.toHaveBeenCalled();

    await fireEvent.dragStart(c1Handle);
    await fireEvent.dragOver(c2Row);
    await fireEvent.drop(c2Row);
    expect(onRowReorder).toHaveBeenCalledWith(1, 2, expect.any(Array));
    expect(onReorder).toHaveBeenCalledTimes(1);
  });

  it('6. upgrades ProDescriptions (>4 cols, span="filled", RichSelect/Input), ItemList (single/multiple + metas edit), and ProCard/TabPane', async () => {
    const descView = render(ProDescriptions, {
      props: {
        columns: 6,
        editable: true,
        items: [
          { key: 'a', label: 'A', value: '1' },
          { key: 'b', label: 'B', value: '2' },
          { key: 'c', label: 'C', value: '3', span: 'filled' },
          { key: 'tier', label: 'Tier', type: 'select', value: 'pro', options: [{ label: 'Pro', value: 'pro' }] },
        ],
      },
    });
    const gridEl = descView.container.querySelector<HTMLElement>('[data-columns="6"]');
    expect(gridEl).toBeTruthy();
    const itemEls = descView.container.querySelectorAll<HTMLElement>('.svadmin-descriptions-item');
    expect(itemEls[2]?.getAttribute('data-span')).toBe('4');

    const editTierBtn = descView.getByRole('button', { name: /Edit Tier/i });
    await fireEvent.click(editTierBtn);
    expect(descView.container.querySelector('[data-svadmin-component="RichSelect"]')).toBeTruthy();
    descView.unmount();

    // ItemList single-row editable + custom metas edit
    const onListSave = vi.fn();
    const onListEditChange = vi.fn();
    const listView = render(ItemList, {
      props: {
        items: [
          { id: 'i1', title: 'Item 1', content: 'Body 1', extra: 'Meta 1' },
          { id: 'i2', title: 'Item 2', content: 'Body 2', extra: 'Meta 2' },
        ],
        metas: {
          content: { dataIndex: 'content' },
          extra: { dataIndex: 'extra' },
        },
        editable: {
          type: 'single',
          onChange: onListEditChange,
          onSave: onListSave,
        },
      },
    });
    await fireEvent.click(listView.container.querySelector('[data-prolist-edit="i1"]') as HTMLElement);
    expect(listView.container.querySelector('[data-prolist-edit-row="i1"]')).toBeTruthy();
    await fireEvent.click(listView.container.querySelector('[data-prolist-edit="i2"]') as HTMLElement);
    expect(listView.container.querySelector('[data-prolist-edit-row="i1"]')).toBeNull();
    expect(listView.container.querySelector('[data-prolist-edit-row="i2"]')).toBeTruthy();
    expect(onListEditChange).toHaveBeenLastCalledWith(['i2'], expect.any(Array));
    listView.unmount();

    // ProCard keyboard checkable + closable tabs + ProCardTabPane destroyInactiveTabPane={false}
    const onCheckedChange = vi.fn();
    const onTabClose = vi.fn();
    const cardView = render(ProCard, {
      props: {
        title: 'Selectable Card',
        checked: false,
        oncheckedchange: onCheckedChange,
        tabs: {
          items: [
            { key: 't1', label: 'Tab 1', closable: true, onClose: onTabClose },
            { key: 't2', label: 'Tab 2' },
          ],
        },
      },
    });
    const cardRoot = cardView.container.querySelector<HTMLElement>('[data-svadmin-component="ProCard"]');
    expect(cardRoot?.getAttribute('role')).toBe('button');
    expect(cardRoot?.getAttribute('tabindex')).toBe('0');
    if (cardRoot) {
      await fireEvent.keyDown(cardRoot, { key: 'Enter' });
      expect(onCheckedChange).toHaveBeenCalledWith(true);
    }
    const tabCloseBtn = cardView.container.querySelector<HTMLButtonElement>('[data-procard-tab-close="t1"]');
    if (tabCloseBtn) await fireEvent.click(tabCloseBtn);
    expect(onTabClose).toHaveBeenCalledWith('t1');
    cardView.unmount();

    const paneView = render(ProCardTabPane, {
      props: {
        key: 'inactive',
        tab: 'Inactive',
        active: false,
        destroyInactiveTabPane: false,
        children: createRawSnippet(() => ({ render: () => '<span data-kept-alive>Still Mounted</span>' })),
      },
    });
    const paneEl = paneView.container.querySelector('[data-svadmin-component="ProCardTabPane"]');
    expect(paneEl?.hasAttribute('hidden')).toBe(true);
    expect(paneEl?.querySelector('[data-kept-alive]')).toBeTruthy();
  });
});
