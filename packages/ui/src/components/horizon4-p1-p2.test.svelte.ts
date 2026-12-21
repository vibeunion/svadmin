import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SEMANTIC_ANATOMY_SLOT_CATALOG,
  applyTreeCheckedStrategy,
  buildZeroFoucThemeScript,
  collectPaginatedTableExport,
  createDragSafeBackdropGuard,
  expandTreeCheckedKeys,
  formatMiddleEllipsis,
  formatTableExportRows,
  serializeTableExportCsv,
  serializeTableExportTsv,
} from '../index.js';
import Cascader from './Cascader.svelte';
import EmptyState from './EmptyState.svelte';
import PageHeader from './PageHeader.svelte';
import Result from './Result.svelte';
import Statistic from './Statistic.svelte';
import TypographyText from './TypographyText.svelte';
import VirtualTable from './VirtualTable.svelte';
import ProFormList from './pro-form/ProFormList.svelte';
import { Checkbox } from './ui/checkbox/index.js';
import PopupPortal from './ui/popup-portal.svelte';
import { Progress } from './ui/progress/index.js';
import * as Sheet from './ui/sheet/index.js';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('Horizon-4 P1 & P2 — 86/86 Semantic Slots, Dark Subtree Portals, Zero-FOUC, Table Export, VirtualTree, Guards & Middle Ellipsis', () => {
  it('registers all 86 semantic component slot contracts and wires classNames/styles across newly completed components', () => {
    expect(Object.keys(SEMANTIC_ANATOMY_SLOT_CATALOG).length).toBeGreaterThanOrEqual(86);

    const chk = render(Checkbox, {
      props: {
        checked: true,
        classNames: { root: 'custom-chk-root', indicator: 'custom-chk-ind' },
        styles: { root: 'outline-offset: 3px' },
      },
    });
    expect(chk.container.querySelector('.custom-chk-root')).toBeTruthy();
    expect(chk.container.querySelector('.custom-chk-ind')).toBeTruthy();

    const prog = render(Progress, {
      props: {
        value: 75,
        classNames: { root: 'custom-prog-root', indicator: 'custom-prog-bar' },
      },
    });
    expect(prog.container.querySelector('.custom-prog-root')).toBeTruthy();
    expect(prog.container.querySelector('.custom-prog-bar')).toBeTruthy();

    const stat = render(Statistic, {
      props: {
        title: 'Net Revenue',
        value: 98400,
        classNames: { root: 'stat-slot-root', title: 'stat-slot-title', value: 'stat-slot-val' },
      },
    });
    expect(stat.container.querySelector('.stat-slot-root')).toBeTruthy();
    expect(stat.container.querySelector('.stat-slot-title')?.textContent).toContain('Net Revenue');
    expect(stat.container.querySelector('.stat-slot-val')).toBeTruthy();

    const empty = render(EmptyState, {
      props: {
        title: 'Nothing queued',
        description: 'All tasks finished.',
        classNames: { root: 'empty-slot-root', title: 'empty-slot-title', description: 'empty-slot-desc' },
      },
    });
    expect(empty.container.querySelector('.empty-slot-root')).toBeTruthy();
    expect(empty.container.querySelector('.empty-slot-title')).toBeTruthy();

    const res = render(Result, {
      props: {
        status: 'success',
        title: 'Deployment Complete',
        classNames: { root: 'result-slot-root', title: 'result-slot-title' },
      },
    });
    expect(res.container.querySelector('.result-slot-root')).toBeTruthy();

    const header = render(PageHeader, {
      props: {
        title: 'Cluster Governance',
        subtitle: 'Region SG-1',
        classNames: { root: 'ph-slot-root', title: 'ph-slot-title', subtitle: 'ph-slot-sub' },
      },
    });
    expect(header.container.querySelector('.ph-slot-root')).toBeTruthy();
    expect(header.container.querySelector('.ph-slot-title')?.textContent).toContain('Cluster Governance');
  });

  it('inherits local .dark subtree theme tokens onto portaled floating containers via PopupPortal', async () => {
    const darkHost = document.createElement('div');
    darkHost.className = 'dark';
    darkHost.setAttribute('data-theme', 'midnight');
    darkHost.setAttribute('data-svadmin-density', 'compact');
    const anchorBtn = document.createElement('button');
    darkHost.appendChild(anchorBtn);
    document.body.appendChild(darkHost);

    try {
      render(PopupPortal, {
        props: {
          kind: 'popover',
          anchor: anchorBtn,
        },
      });

      const portalEl = document.body.querySelector('.svadmin-popup-scope');
      expect(portalEl).toBeTruthy();
      expect(portalEl?.classList.contains('dark')).toBe(true);
      expect(portalEl?.getAttribute('data-color-scheme')).toBe('dark');
      expect(portalEl?.getAttribute('data-theme')).toBe('midnight');
      expect(portalEl?.getAttribute('data-svadmin-density')).toBe('compact');
    } finally {
      darkHost.remove();
    }
  });

  it('generates XSS-safe synchronous Zero-FOUC <head> hydration script', () => {
    const script = buildZeroFoucThemeScript({
      defaultTheme: 'corporate</script><img onerror=1>',
      defaultDensity: 'compact',
      defaultColorScheme: 'dark',
    });
    expect(script).not.toContain('</script>');
    expect(script).not.toContain('onerror');
    expect(script).toContain('prefers-color-scheme: dark');
  });

  it('exports WYSIWYG formatted table rows with valueEnum, columnsState order, summary row, UTF-8 BOM CSV, and paginated collector', async () => {
    const rows = [
      { id: '1', name: '=cmd|calc', status: 'paid', rate: 12.5, amount: 120 },
      { id: '2', name: 'Order B', status: 'pending', rate: 7.5, amount: 80 },
    ];
    const fields = [
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Order Name' },
      {
        key: 'status',
        label: 'Payment Status',
        valueEnum: { paid: { text: 'Paid in Full' }, pending: 'Awaiting Settlement' },
      },
      { key: 'rate', label: 'Fee Rate', valueType: 'percent' },
      { key: 'amount', label: 'Amount', valueType: 'currency' },
    ];

    const exported = formatTableExportRows({
      rows,
      fields,
      columnsState: {
        id: { show: false },
        status: { order: 1 },
        name: { order: 2 },
        rate: { order: 3 },
        amount: { order: 4 },
      },
      summaryColumns: [{ key: 'amount', type: 'sum', precision: 2, prefix: '$' }],
      summaryLabel: 'Grand Total',
    });

    expect(exported).toHaveLength(3);
    expect(Object.keys(exported[0] ?? {})).toEqual(['Payment Status', 'Order Name', 'Fee Rate', 'Amount']);
    expect(exported[0]).toEqual({
      'Payment Status': 'Paid in Full',
      'Order Name': "'=cmd|calc",
      'Fee Rate': '12.5%',
      Amount: '120.00',
    });
    expect(exported[2]).toEqual({
      'Payment Status': 'Grand Total',
      'Order Name': '',
      'Fee Rate': '',
      Amount: '$200',
    });

    const csv = serializeTableExportCsv(exported);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Paid in Full');

    const tsv = serializeTableExportTsv(exported);
    expect(tsv).toContain('Payment Status\tOrder Name\tFee Rate\tAmount');

    const pages = await collectPaginatedTableExport(
      async ({ current, pageSize }) => ({
        data: Array.from({ length: current < 3 ? pageSize : 1 }, (_, i) => ({
          id: `${current}-${i}`,
        })),
        total: 5,
      }),
      { pageSize: 2, maxRows: 10 },
    );
    expect(pages).toHaveLength(5);
  });

  it('supports VirtualTable childrenKey tree expansion + columnWidthsStorageKey persistence and ProFormList actionGuard', async () => {
    window.localStorage.setItem('vt:widths:test', JSON.stringify({ name: 260 }));

    const vt = render(VirtualTable, {
      props: {
        columns: [
          { key: 'name', label: 'Department', width: '140px', resizable: true },
          { key: 'headcount', label: 'Headcount', width: '100px' },
        ],
        childrenKey: 'teams',
        columnWidthsStorageKey: 'vt:widths:test',
        items: [
          {
            id: 'eng',
            name: 'Platform Engineering',
            headcount: 42,
            teams: [{ id: 'core', name: 'Core Runtime', headcount: 18 }],
          },
        ],
      },
    });

    await waitFor(() => {
      const colHeader = vt.container.querySelector('[data-virtual-col="name"]') as HTMLElement | null;
      expect(colHeader?.getAttribute('style')).toContain('width: 260px');
    });

    expect(vt.container.textContent).toContain('Platform Engineering');
    expect(vt.container.textContent).not.toContain('Core Runtime');

    const expandBtn = vt.container.querySelector('[data-virtual-tree-toggle="eng"]') as HTMLButtonElement;
    await fireEvent.click(expandBtn);
    expect(vt.container.textContent).toContain('Core Runtime');

    // ProFormList actionGuard blocks add when count >= 2 and blocks removing index 0
    let listActions:
      | {
          add: (item?: { code: string }) => void | Promise<void>;
          remove: (idx: number) => void | Promise<void>;
        }
      | undefined;
    let currentItems = [{ code: 'LOCKED' }];

    render(ProFormList, {
      props: {
        items: currentItems,
        defaultItem: { code: 'NEW' },
        onchange: (next) => {
          currentItems = next as Array<{ code: string }>;
        },
        actionRef: (ref) => {
          listActions = ref as typeof listActions;
        },
        actionGuard: {
          beforeAddRow: (_def, _idx, count) => count < 2,
          beforeRemoveRow: (index) => index !== 0,
        },
      },
    });

    await listActions?.remove(0);
    expect(currentItems).toHaveLength(1); // Guarded!

    await listActions?.add({ code: 'SECOND' });
    expect(currentItems).toHaveLength(2);

    await listActions?.add({ code: 'THIRD_BLOCKED' });
    expect(currentItems).toHaveLength(2); // Guarded at count === 2!
  });

  it('unifies checkedStrategy (all | parent | child), preserves suffixCount middle ellipsis, and stops copy propagation', async () => {
    const tree = [
      {
        key: 'apac',
        label: 'APAC',
        children: [
          { key: 'sg', label: 'Singapore' },
          { key: 'jp', label: 'Japan' },
        ],
      },
    ];

    expect(applyTreeCheckedStrategy(tree, ['sg', 'jp'], 'all')).toEqual(['apac', 'sg', 'jp']);
    expect(applyTreeCheckedStrategy(tree, ['sg', 'jp'], 'parent')).toEqual(['apac']);
    expect(applyTreeCheckedStrategy(tree, ['apac'], 'child')).toEqual(['sg', 'jp']);
    expect(expandTreeCheckedKeys(tree, ['apac'])).toEqual(expect.arrayContaining(['apac', 'sg', 'jp']));

    const cascader = render(Cascader, {
      props: {
        multiple: true,
        checkedStrategy: 'parent',
        options: [
          {
            value: 'apac',
            label: 'APAC',
            children: [
              { value: 'sg', label: 'Singapore' },
              { value: 'jp', label: 'Japan' },
            ],
          },
        ],
        value: [
          ['apac', 'sg'],
          ['apac', 'jp'],
        ],
      },
    });
    expect(cascader.container.textContent).toContain('APAC');

    // Deterministic Unicode-safe middle ellipsis
    const mid = formatMiddleEllipsis('2026-Q4-consolidated-financial-statement-signed.pdf', 24, 10);
    expect(mid.truncated).toBe(true);
    expect(mid.tail).toBe('signed.pdf');
    expect(mid.display.endsWith('signed.pdf')).toBe(true);
    expect(Array.from(mid.display).length).toBeLessThanOrEqual(24);

    // Copy button inside clickable row stops event propagation
    const onRowClick = vi.fn();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });

    const hostRow = document.createElement('div');
    hostRow.addEventListener('click', onRowClick);
    document.body.appendChild(hostRow);

    try {
      const typo = render(TypographyText, {
        target: hostRow,
        props: {
          text: 'invoice-archive-2026-12-21-verified.xlsx',
          copyable: true,
          ellipsis: { suffixCount: 13 },
        },
      });
      expect(typo.container.querySelector('[data-middle-ellipsis-tail]')?.textContent).toBe('verified.xlsx');

      const copyBtn = typo.container.querySelector('[data-svadmin-copy-button]') as HTMLButtonElement;
      await fireEvent.click(copyBtn);
      expect(onRowClick).not.toHaveBeenCalled();
    } finally {
      hostRow.remove();
    }
  });

  it('prevents text-selection drag-out and mobile touch-through accidental backdrop dismissal on Sheet & Dialog guard', async () => {
    let now = 1000;
    const guard = createDragSafeBackdropGuard({ touchCooldownMs: 200, now: () => now });
    const backdrop = document.createElement('div');

    // 1. Inside content pointerdown -> drag out to backdrop click -> BLOCKED
    guard.markOpened(false);
    guard.onContentPointerDown();
    expect(guard.shouldAllowDismiss({ target: backdrop, currentTarget: backdrop })).toBe(false);

    // 2. Genuine backdrop pointerdown + pointerup + click -> ALLOWED
    guard.onBackdropPointerDown({ target: backdrop, currentTarget: backdrop, button: 0 });
    guard.onBackdropPointerUp({ target: backdrop, currentTarget: backdrop });
    expect(guard.shouldAllowDismiss({ target: backdrop, currentTarget: backdrop })).toBe(true);

    // 3. Touch-triggered open -> ghost click 40ms later without backdrop pointerdown -> BLOCKED
    guard.recordPreOpenTouch();
    now += 10;
    guard.markOpened();
    now += 40;
    expect(guard.shouldAllowDismiss({ target: backdrop, currentTarget: backdrop, pointerType: 'touch' })).toBe(false);

    // 4. Component integration: Sheet stays open when dragging from panel onto overlay, closes on clean overlay click
    let openState = true;
    const onClose = vi.fn(() => {
      openState = false;
    });
    render(Sheet.Root, {
      props: {
        open: openState,
        onClose,
      },
    });

    const panel = document.body.querySelector('[data-slot="sheet"]') as HTMLElement;
    const overlay = panel?.previousElementSibling as HTMLElement;
    expect(panel).toBeTruthy();
    expect(overlay).toBeTruthy();

    await fireEvent.pointerDown(panel);
    await fireEvent.click(overlay);
    expect(onClose).not.toHaveBeenCalled();

    await fireEvent.pointerDown(overlay);
    await fireEvent.pointerUp(overlay);
    await fireEvent.click(overlay);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
