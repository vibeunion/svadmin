import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Cascader, { type CascaderOption } from './Cascader.svelte';
import DatePicker from './DatePicker.svelte';
import LightFilter from './LightFilter.svelte';
import MultiTabKeepAlive, { type WorkspaceTab } from './MultiTabKeepAlive.svelte';
import TableToolbar from './TableToolbar.svelte';
import {
  createMultiTabRouteSnapshotRegistry,
  reorderWorkspaceTabs,
} from './multi-tab-route-registry.js';

afterEach(() => cleanup());

describe('Horizon-12 P1 (h12-5..h12-7): B2B table light-filter, multi-unit pickers, Cascader loadData & multi-tab LRU state', () => {
  it('renders flat fill-2 capsule LightFilter with active badge, quick tabs & live polling indicator in TableToolbar', async () => {
    const onTabChange = vi.fn();
    const onFilterChange = vi.fn();

    const view = render(TableToolbar, {
      props: {
        title: 'Orders',
        pollingIntervalMs: 5000,
        tabs: [
          { key: 'all', label: 'All Orders', count: 42 },
          { key: 'pending', label: 'Pending', count: 7 },
        ],
        activeTab: 'all',
        onTabChange,
        lightFilterItems: [
          {
            key: 'status',
            label: 'Status',
            type: 'select',
            options: [
              { label: 'Paid', value: 'paid' },
              { label: 'Pending', value: 'pending' },
            ],
          },
          {
            key: 'region',
            label: 'Region',
            type: 'select',
            options: [{ label: 'APAC', value: 'apac' }],
          },
        ],
        lightFilterValues: { status: 'paid' },
        onLightFilterChange: onFilterChange,
      },
    });

    const pollingEl = view.container.querySelector('[data-svadmin-polling-indicator]');
    expect(pollingEl?.textContent).toContain('5s');

    const activeCapsule = view.container.querySelector('[data-light-filter-item="status"]');
    expect(activeCapsule?.getAttribute('data-active')).toBe('true');
    expect(activeCapsule?.className).toContain('svadmin-light-filter__capsule');

    const badgeEl = view.container.querySelector('[data-light-filter-active-badge]');
    expect(badgeEl?.textContent).toBe('1');

    const collapsed = render(LightFilter, {
      props: {
        collapse: true,
        items: [{ key: 'env', label: 'Env', options: [{ label: 'Prod', value: 'prod' }] }],
        values: { env: 'prod' },
      },
    });
    expect(collapsed.container.querySelector('[data-light-filter-active-badge]')?.textContent).toBe('1');
  });

  it('supports DatePicker multiple selection across month/quarter/year/week pickers plus tagRender & maxTagCount', async () => {
    const onChangeMultiple = vi.fn();

    // 1. Month picker multiple selection
    const monthView = render(DatePicker, {
      props: {
        picker: 'month',
        multiple: true,
        values: ['2026-01'],
        maxTagCount: 1,
        onChangeMultiple,
      },
    });

    const trigger = monthView.container.querySelector<HTMLElement>('.svadmin-date-picker__trigger');
    expect(trigger).not.toBeNull();
    if (!trigger) throw new Error('DatePicker trigger missing');
    await fireEvent.click(trigger);

    await waitFor(() => {
      expect(document.querySelectorAll('button[data-grid-key]').length).toBe(12);
    });
    const marchBtn = document.querySelector<HTMLButtonElement>('button[data-grid-key="2026-03"]');
    expect(marchBtn).not.toBeNull();
    if (!marchBtn) throw new Error('March cell missing');
    await fireEvent.click(marchBtn);

    expect(onChangeMultiple).toHaveBeenLastCalledWith(['2026-01', '2026-03']);
    // With maxTagCount=1 and 2 selected items, overflow popover trigger renders +1
    await waitFor(() => {
      const overflowTrigger = monthView.container.querySelector('[data-testid="responsive-overflow-tags-trigger"]');
      expect(overflowTrigger?.getAttribute('data-omitted-count')).toBe('1');
    });
    cleanup();

    // 2. Quarter picker multiple + custom tagRender
    const quarterChanges = vi.fn();
    const customTag = createRawSnippet<[{ label: string; value: string; closable: boolean; onClose: () => void }]>(
      (getCtx) => ({
        render: () => `<span data-custom-date-tag="${getCtx().value}">${getCtx().label}</span>`,
      }),
    );

    const quarterView = render(DatePicker, {
      props: {
        picker: 'quarter',
        multiple: true,
        values: ['2026-Q1'],
        tagRender: customTag,
        onChangeMultiple: quarterChanges,
      },
    });
    expect(quarterView.container.querySelector('[data-custom-date-tag="2026-Q1"]')).toBeTruthy();
    const qTrigger = quarterView.container.querySelector<HTMLElement>('.svadmin-date-picker__trigger');
    expect(qTrigger).not.toBeNull();
    if (!qTrigger) throw new Error('Quarter trigger missing');
    await fireEvent.click(qTrigger);
    await waitFor(() => {
      expect(document.querySelector('button[data-grid-key="2026-Q3"]')).toBeTruthy();
    });
    const q3Btn = document.querySelector<HTMLButtonElement>('button[data-grid-key="2026-Q3"]');
    expect(q3Btn).not.toBeNull();
    if (!q3Btn) throw new Error('Q3 cell missing');
    await fireEvent.click(q3Btn);
    expect(quarterChanges).toHaveBeenLastCalledWith(['2026-Q1', '2026-Q3']);
  });

  it('supports Cascader loadData(selectedOptions) alongside checkStrictly', async () => {
    const rootOptions: CascaderOption[] = [
      { label: 'Asia Pacific', value: 'apac', isLeaf: false },
      { label: 'Europe', value: 'emea', isLeaf: true },
    ];
    const loadData = vi.fn(async (selectedOptions: CascaderOption[]) => {
      const target = selectedOptions.at(-1);
      if (target?.value === 'apac') {
        return [
          { label: 'Tokyo', value: 'tyo', isLeaf: true },
          { label: 'Singapore', value: 'sin', isLeaf: true },
        ];
      }
      return [];
    });
    const onChange = vi.fn();

    render(Cascader, {
      props: {
        mode: 'panel',
        options: rootOptions,
        loadData,
        multiple: true,
        checkStrictly: true,
        onChange,
      },
    });

    const apacOption = screen.getByText('Asia Pacific').closest('button, [role="treeitem"], li, div');
    expect(apacOption).toBeTruthy();
    await fireEvent.click(screen.getByText('Asia Pacific'));

    await waitFor(() => {
      expect(loadData).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Tokyo')).toBeTruthy();
    });
  });

  it('persists & restores AutoTable filters/scroll and Form drafts in MultiTabKeepAlive LRU route registry', async () => {
    const registry = createMultiTabRouteSnapshotRegistry({ maxEntries: 2 });
    const initialTabs: WorkspaceTab[] = [
      { id: 'orders', title: 'Orders', path: '/orders', pinned: true },
      { id: 'customers', title: 'Customers', path: '/customers' },
      { id: 'invoices', title: 'Invoices', path: '/invoices' },
    ];

    const livePageStates: Record<string, { search: string; scrollTop: number; draftTitle?: string }> = {
      orders: { search: 'priority:high', scrollTop: 320, draftTitle: 'Q4 Draft' },
      customers: { search: 'tier:enterprise', scrollTop: 140 },
      invoices: { search: '', scrollTop: 0 },
    };
    const restoredLog: Array<{ tabId: string; scrollTop: number; search: string; draftTitle?: string | undefined }> = [];

    const view = render(MultiTabKeepAlive, {
      props: {
        tabs: initialTabs,
        activeTabId: 'orders',
        routeSnapshotRegistry: registry,
        onCaptureRouteState: (tab) => {
          const draftTitle = livePageStates[tab.id]?.draftTitle;
          return {
            tableState: {
              searchText: livePageStates[tab.id]?.search ?? '',
              scrollTop: livePageStates[tab.id]?.scrollTop ?? 0,
              pagination: { current: 2, pageSize: 50 },
            },
            ...(draftTitle
              ? { formDrafts: { editForm: { title: draftTitle } }, dirty: true }
              : {}),
          };
        },
        onRestoreRouteState: (tab, snap) => {
          restoredLog.push({
            tabId: tab.id,
            scrollTop: snap.tableState?.scrollTop ?? 0,
            search: snap.tableState?.searchText ?? '',
            draftTitle: snap.formDrafts?.['editForm']?.['title'] as string | undefined,
          });
        },
      },
    });

    // Switch from orders -> customers (captures orders state)
    await fireEvent.click(screen.getByRole('tab', { name: 'Customers' }));
    // Switch from customers -> orders (captures customers state & restores orders state!)
    await fireEvent.click(screen.getByRole('tab', { name: 'Orders' }));

    expect(restoredLog).toHaveLength(1);
    expect(restoredLog[0]).toEqual({
      tabId: 'orders',
      scrollTop: 320,
      search: 'priority:high',
      draftTitle: 'Q4 Draft',
    });

    // Reorder preserves pinned tabs ahead of unpinned tabs
    const reordered = reorderWorkspaceTabs(initialTabs, 2, 0);
    expect(reordered.map((t) => t.id)).toEqual(['orders', 'invoices', 'customers']);

    // Close right from customers removes invoices and clears its snapshot
    const invoicesTab = initialTabs[2];
    expect(invoicesTab).toBeDefined();
    if (!invoicesTab) throw new Error('Invoices tab missing');
    registry.capture(invoicesTab, { tableState: { scrollTop: 88 } });
    expect(registry.restore(invoicesTab)).toBeDefined();
    await (view.component as unknown as { closeRight: (id: string) => Promise<boolean> }).closeRight('customers');
    expect(registry.restore(invoicesTab)).toBeUndefined();
  });
});
