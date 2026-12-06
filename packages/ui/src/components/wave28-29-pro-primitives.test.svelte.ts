import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FieldDefinition } from '@svadmin/core';
import { resetToast } from '@svadmin/core';
import type { AppContextValue } from './app-context.svelte.js';
import type { AutoTableRequestFn, AutoTableSummaryColumn } from './auto-table-request.js';
import { clearModalConfirmQueue, getModalConfirmQueue, modalConfirm } from './modal-confirm.svelte.js';
import TestHost from './wave28-29-pro-primitives.test-host.svelte';

describe('Wave 28 & 29 Pro workflows and primitives', () => {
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

  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    resetToast();
    clearModalConfirmQueue();
    localStorage.clear();
  });

  it('renders Wave 28/29 primitives, interactions, and App context cleanly', async () => {
    const onsearch = vi.fn();
    const ontagChange = vi.fn();
    const oncardGridClick = vi.fn();
    let capturedApp: AppContextValue | undefined;

    const { container } = render(TestHost, {
      props: {
        mode: 'primitives',
        onsearch,
        ontagChange,
        oncardGridClick,
        onappCaptured: (app) => {
          capturedApp = app;
        },
      },
    });

    expect(container.querySelector('[data-svadmin-component="App"]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="LayoutHeader"]')?.textContent).toContain('Header Bar');
    expect(container.querySelector('[data-svadmin-component="LayoutSider"]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="LayoutContent"]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="LayoutFooter"]')?.textContent).toContain('Footer Bar');
    expect(container.querySelector('[data-svadmin-component="SliderCaptcha"]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="ProFormFieldSet"]')?.getAttribute('data-fieldset-type')).toBe('group');
    expect(container.querySelector('[data-svadmin-component="ButtonGroup"]')?.getAttribute('data-size')).toBe('sm');
    expect(container.querySelector('[data-svadmin-component="CardMeta"]')?.textContent).toContain('Meta Title');
    expect(container.querySelectorAll('[data-svadmin-component="CardGrid"]').length).toBe(2);
    expect(container.querySelector('[data-svadmin-component="DropdownButton"]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="DirectoryTree"]')?.textContent).toContain('index.ts');
    expect(container.querySelector('[data-svadmin-component="StatisticTimer"] [data-timer-value]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="RadioItem"]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="TypographyParagraph"]')?.textContent).toContain('Editable paragraph body');
    expect(container.querySelector('[data-test-breakpoints]')).toBeTruthy();

    // Test InputSearch submit
    const findBtn = Array.from(container.querySelectorAll('[data-svadmin-component="InputSearch"] button')).find(
      (btn) => btn.textContent?.includes('Find'),
    );
    expect(findBtn).toBeTruthy();
    if (findBtn) await fireEvent.click(findBtn);
    expect(onsearch).toHaveBeenCalledWith('orders');

    // Test CheckableTag toggle
    const tagHost = container.querySelector('[data-svadmin-component="CheckableTag"]');
    const tagBtn = tagHost?.querySelector('button, [role="checkbox"], [role="button"]') ?? tagHost?.firstElementChild;
    expect(tagBtn).toBeTruthy();
    if (tagBtn) await fireEvent.click(tagBtn);
    expect(ontagChange).toHaveBeenCalledWith(true);

    // Test CardGrid click
    const clickableGrid = container.querySelector('button[data-svadmin-component="CardGrid"]');
    expect(clickableGrid).toBeTruthy();
    if (clickableGrid) await fireEvent.click(clickableGrid);
    expect(oncardGridClick).toHaveBeenCalledTimes(1);

    // Test App context capture & modalConfirm queue
    const captureBtn = container.querySelector('[data-test-capture-app]');
    if (captureBtn) await fireEvent.click(captureBtn);
    expect(capturedApp).toBeTruthy();
    expect(typeof capturedApp?.modal.confirm).toBe('function');

    const pending = modalConfirm.confirm({
      title: 'Delete record?',
      content: 'This cannot be undone.',
      okText: 'ConfirmDelete',
    });
    expect(getModalConfirmQueue().length).toBe(1);
    await waitFor(() => {
      expect(document.body.textContent).toContain('Delete record?');
    });
    clearModalConfirmQueue();
    await expect(pending).resolves.toBe(false);
  });

  it('supports standalone AutoTable with request, fieldDefs, and summaryColumns', async () => {
    const fieldDefs: FieldDefinition[] = [
      { key: 'title', label: 'Order', type: 'text' },
      { key: 'amount', label: 'Amount', type: 'number' },
    ];
    const requestFn: AutoTableRequestFn = vi.fn(async () => ({
      data: [
        { id: '1', title: 'Order Alpha', amount: 120 },
        { id: '2', title: 'Order Beta', amount: 80 },
      ],
      total: 2,
    }));
    const summaryColumns: AutoTableSummaryColumn[] = [
      { key: 'title', render: () => 'Total' },
      { key: 'amount', render: (rows) => rows.reduce((sum, r) => sum + Number(r['amount'] ?? 0), 0), align: 'right' },
    ];

    const { container } = render(TestHost, {
      props: {
        mode: 'standalone-table',
        requestFn,
        fieldDefs,
        summaryColumns,
      },
    });

    await waitFor(() => {
      expect(container.textContent).toContain('Order Alpha');
      expect(container.textContent).toContain('Order Beta');
    });
    expect(requestFn).toHaveBeenCalled();
    expect(container.querySelector('[data-svadmin-summary-columns]')?.textContent).toContain('200');
  });

  it('supports expandable tree rows and virtualized viewport rendering in AutoTable', async () => {
    const fieldDefs: FieldDefinition[] = [
      { key: 'name', label: 'Node', type: 'text' },
    ];
    const treeRequest: AutoTableRequestFn = async () => ({
      data: [
        {
          id: 'root-1',
          name: 'Engineering',
          children: [{ id: 'leaf-1', name: 'Platform Team' }],
        },
      ],
      total: 1,
    });

    const treeMount = render(TestHost, {
      props: {
        mode: 'tree-table',
        requestFn: treeRequest,
        fieldDefs,
        childrenColumnName: 'children',
        defaultExpandAllRows: true,
      },
    });

    await waitFor(() => {
      expect(treeMount.container.textContent).toContain('Engineering');
      expect(treeMount.container.textContent).toContain('Platform Team');
    });

    const largeRows = Array.from({ length: 40 }, (_, index) => ({
      id: String(index + 1),
      name: `Row-${index + 1}`,
    }));
    const virtualMount = render(TestHost, {
      props: {
        mode: 'virtual-table',
        requestFn: async () => ({ data: largeRows, total: largeRows.length }),
        fieldDefs,
        virtual: true,
      },
    });

    await waitFor(() => {
      expect(virtualMount.container.textContent).toContain('Row-1');
    });
    const renderedRows = virtualMount.container.querySelectorAll('tbody tr[data-row-id]');
    expect(renderedRows.length).toBeGreaterThan(0);
    expect(renderedRows.length).toBeLessThan(40);
  });
});
