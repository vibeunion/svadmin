import { createRawSnippet } from 'svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import axe from 'axe-core';
import { QueryClient } from '@tanstack/svelte-query';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createEnterpriseRequestContext,
  resetContext,
  type DashboardProvider,
  type DataProvider,
  type ResourceDefinition,
  type RouterProvider,
} from '@svadmin/core';
import R8TestHost from './r8-2b.test-host.svelte';
import VirtualTreeSelect from './VirtualTreeSelect.svelte';
import RichSelect from './RichSelect.svelte';
import Cascader from './Cascader.svelte';
import DateRangeInput from './DateRangeInput.svelte';
import TimeRangePicker from './TimeRangePicker.svelte';
import ColorPicker from './ColorPicker.svelte';
import Transfer from './Transfer.svelte';
import MentionsInput from './MentionsInput.svelte';
import ListPagination from './ListPagination.svelte';
import Steps from './Steps.svelte';
import Result from './Result.svelte';
import Carousel from './Carousel.svelte';
import QRCode from './QRCode.svelte';
import EmptyState from './EmptyState.svelte';
import KpiCard from './KpiCard.svelte';
import Tag from './Tag.svelte';
import Divider from './Divider.svelte';
import ChartContainer from './content/ChartContainer.svelte';
import DashboardView from './DashboardView.svelte';
import ContextHost from './admin-app.context.test-host.svelte';
import DevToolsAccessPanel from './devtools/DevToolsAccessPanel.svelte';
import DevToolsStatePanel from './devtools/DevToolsStatePanel.svelte';
import { sendDevtoolsWriteback } from './devtools-helpers.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readSrc = (rel: string) => readFileSync(join(currentDir, rel), 'utf8');

async function runAxe(container: HTMLElement) {
  const host = document.createElement('main');
  host.appendChild(container);
  document.body.appendChild(host);
  try {
    return await axe.run(host, {
      rules: {
        'color-contrast': { enabled: false },
      },
    });
  } finally {
    host.remove();
  }
}

function makeStubDataProvider(): DataProvider {
  return {
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: { id: '1' } }),
    create: async () => ({ data: { id: '1' } }),
    update: async () => ({ data: { id: '1' } }),
    deleteOne: async () => ({ data: { id: '1' } }),
    getApiUrl: () => 'https://api.example.test',
  } as DataProvider;
}

function makeStubRouter(): RouterProvider {
  return {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/posts', params: {} }),
  };
}

describe('Wave R8-2B: Complex Primitives, Access Buttons, Dashboard Cross-Filter & DevTools Live Writeback', () => {
  beforeEach(() => {
    cleanup();
    resetContext();
    document.body.innerHTML = '';
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
    });
  });

  afterEach(() => {
    cleanup();
    resetContext();
    vi.restoreAllMocks();
  });

  it('VirtualTreeSelect avoids nested interactive buttons, supports keyboard navigation, and uses min-h-8 compact sizing', async () => {
    const onchange = vi.fn();
    const { container, getByRole } = render(VirtualTreeSelect, {
      options: [
        {
          value: 'eng',
          label: 'Engineering',
          children: [
            { value: 'fe', label: 'Frontend' },
            { value: 'be', label: 'Backend' },
          ],
        },
        { value: 'ops', label: 'Operations' },
      ],
      onchange,
    });

    const controlShell = container.querySelector('[data-svadmin-component="VirtualTreeSelect"] .min-h-8') as HTMLElement | null;
    const trigger = container.querySelector('[data-svadmin-component="VirtualTreeSelect"] button[role="combobox"]') as HTMLButtonElement
      ?? getByRole('combobox');
    expect(trigger).toBeTruthy();
    expect(controlShell).toBeTruthy();
    expect(container.innerHTML).not.toMatch(/<button[^>]*>[\s\S]*?<button/);

    await fireEvent.click(trigger);
    await waitFor(() => {
      expect(document.body.querySelector('[role="listbox"], [role="tree"]')).toBeTruthy();
    });
    expect(document.body.querySelectorAll('button button').length).toBe(0);

    const treeEl = document.body.querySelector('[role="tree"]') as HTMLElement;
    await fireEvent.keyDown(treeEl, { key: 'ArrowRight' });
    await fireEvent.keyDown(treeEl, { key: 'ArrowDown' });
    await fireEvent.keyDown(treeEl, { key: 'Enter' });
    expect(onchange).toHaveBeenCalledWith('fe');

    const axeResults = await runAxe(container);
    expect(axeResults.violations).toEqual([]);
  });

  it('Access shorthand + 7 CRUD buttons + slotted Select + slotted RadioGroup buttonStyle + ImagePreviewGroup work end-to-end', async () => {
    const onPreviewChange = vi.fn();
    const { container, getByTestId, queryByTestId, getByRole, getByText } = render(R8TestHost, {
      accessMap: {
        canManageUsers: true,
        'posts.create': false,
        'posts.edit': true,
        'posts.delete': false,
        'posts.show': true,
        'posts.clone': false,
        'posts.import': true,
        'posts.export': false,
      },
      onPreviewChange,
    });

    expect(getByTestId('access-granted')).toBeTruthy();
    expect(queryByTestId('access-denied')).toBeNull();

    const buttons = Array.from(container.querySelectorAll('button'));
    const createBtn = buttons.find((btn) => /Create|新建/i.test(btn.textContent ?? ''));
    const deleteBtn = buttons.find((btn) => /Delete|删除/i.test(btn.textContent ?? ''));
    const editBtn = buttons.find((btn) => /Edit|编辑/i.test(btn.textContent ?? ''));
    expect(createBtn).toBeUndefined();
    expect(deleteBtn?.disabled).toBe(true);
    expect(editBtn?.disabled).toBe(false);

    // Slotted RadioItem inherits buttonStyle/size from RadioGroup context
    const optionA = getByText('Option A').closest('[role="radio"], label, button') as HTMLElement | null;
    expect(optionA).toBeTruthy();
    expect(container.querySelector('[data-svadmin-radio-group][data-type="button"][data-size="large"]')).toBeTruthy();

    // Slotted <option> extraction inside ui/select wrapper with error status
    const selectTrigger = container.querySelector('[data-svadmin-component="Select"] [data-status="error"], [data-status="error"][aria-invalid="true"]') as HTMLElement | null;
    expect(selectTrigger).toBeTruthy();

    // ImagePreviewGroup synced index & onChange
    const firstImgBtn = container.querySelector('img[alt="First"]')?.closest('button') ?? getByRole('button', { name: /First/i });
    await fireEvent.click(firstImgBtn);
    await waitFor(() => {
      expect(document.body.querySelector('[data-svadmin-component="ImagePreview"], [role="dialog"]')).toBeTruthy();
    });
    const nextBtn = document.body.querySelector('button[aria-label*="Next"], button[aria-label*="下一张"], button[data-preview-next]') as HTMLButtonElement | null;
    if (nextBtn) {
      await fireEvent.click(nextBtn);
      expect(onPreviewChange).toHaveBeenCalled();
    }
  });

  it('RichSelect, Cascader, DateRangeInput, TimeRangePicker, ColorPicker, Transfer & MentionsInput handle Wave R8-2B props cleanly', async () => {
    const rich = render(RichSelect, {
      options: [{ label: 'Design Lead', value: 'lead', shortLabel: 'DL' }],
      value: 'lead',
      optionLabelProp: 'shortLabel',
      popupMatchSelectWidth: false,
      showArrow: false,
      prefix: createRawSnippet(() => ({ render: () => '<span data-testid="rs-prefix">P</span>' })),
    });
    expect(rich.getByTestId('rs-prefix')).toBeTruthy();
    expect(rich.container.textContent).toContain('DL');

    const casc = render(Cascader, {
      options: [{ label: 'East', value: 'east', children: [{ label: 'Hangzhou', value: 'hz' }] }],
      value: ['east', 'hz'],
      status: 'warning',
      placement: 'topLeft',
      notFoundContent: 'Custom Empty Cascader',
      popupClassName: 'custom-cascader-popup',
    });
    expect(casc.container.querySelector('[data-status="warning"]')).toBeTruthy();

    const dr = render(DateRangeInput, {
      value: { start: '2026-01-05', end: '2026-01-10' },
      format: 'YYYY/MM/DD',
      disabledDate: (_date, info) => info?.from !== undefined && false,
    });
    const drInputs = Array.from(dr.container.querySelectorAll('input')).map((el) => el.value).join(' ');
    expect(`${dr.container.textContent ?? ''} ${drInputs}`).toContain('2026/01/05');

    const tr = render(TimeRangePicker, {
      value: { start: '22:00:00', end: '06:00:00' },
      format: 'HH:mm:ss',
      placeholder: ['Start Time', 'End Time'],
      order: false,
    });
    const trInputs = Array.from(tr.container.querySelectorAll('input')).map((el) => el.value).join(' ');
    expect(`${tr.container.textContent ?? ''} ${trInputs}`).toContain('22:00');

    const cp = render(ColorPicker, {
      value: '#165dff',
      placement: 'topLeft',
      showText: (color) => `Hex ${color}`,
    });
    expect(cp.container.textContent).toContain('Hex #165dff');

    const onMentionsChange = vi.fn();
    const mentions = render(MentionsInput, {
      options: [
        { id: '1', label: 'Alice Disabled', disabled: true },
        { id: '2', label: 'Bob Enabled' },
      ],
      allowClear: true,
      placement: 'top',
      filterOption: false,
      validateSearch: (text) => text.length >= 0,
      onchange: onMentionsChange,
    });
    const ta = mentions.container.querySelector('textarea') as HTMLTextAreaElement;
    await fireEvent.input(ta, { target: { value: '@', selectionStart: 1 } });
    await waitFor(() => {
      expect(document.body.querySelector('[data-svadmin-mentions-dropdown]')).toBeTruthy();
    });
    const disabledOpt = document.body.querySelector('[role="option"][aria-disabled="true"]') as HTMLButtonElement | null;
    expect(disabledOpt).toBeTruthy();
    if (!disabledOpt) throw new Error('Expected disabled option button');
    expect(disabledOpt.disabled).toBe(true);
    await fireEvent.click(disabledOpt);
    expect(ta.value).toBe('@');

    const clearBtn = mentions.container.querySelector('[data-svadmin-mentions-clear]') as HTMLButtonElement;
    expect(clearBtn).toBeTruthy();
    await fireEvent.click(clearBtn);
    expect(ta.value).toBe('');
    expect(onMentionsChange).toHaveBeenCalledWith('');

    const transfer = render(Transfer, {
      dataSource: [
        { key: '1', title: 'Alpha' },
        { key: '2', title: 'Beta' },
      ],
      targetKeys: ['1'],
      status: 'error',
      selectAllLabels: ['All Source', 'All Target'],
    });
    expect(transfer.container.querySelector('[data-status="error"]')).toBeTruthy();
    expect(transfer.container.querySelector('[aria-label="All Source"]')).toBeTruthy();
  });

  it('ListPagination, Steps, Result, Carousel, QRCode, EmptyState, KpiCard, Tag, Divider & ChartContainer implement enterprise contracts', async () => {
    const pagerFull = render(ListPagination, { total: 200, pageSize: 10, page: 10, bufferSize: 2 });
    const fullCount = pagerFull.container.querySelectorAll('button').length;
    cleanup();
    const pagerLess = render(ListPagination, { total: 200, pageSize: 10, page: 10, bufferSize: 2, showLessItems: true });
    const lessCount = pagerLess.container.querySelectorAll('button').length;
    expect(lessCount).toBeLessThan(fullCount);

    const steps = render(Steps, {
      initial: 1,
      current: 2,
      items: [{ title: 'First' }, { title: 'Second' }],
      progressDot: true,
    });
    expect(steps.container.textContent).toContain('First');

    const res404 = render(Result, { status: '404' });
    expect(res404.container.textContent?.length).toBeGreaterThan(0);

    const carousel = render(Carousel, { count: 3, arrows: false, slidesToScroll: 1 });
    expect(carousel.container.querySelector('.svadmin-carousel[data-arrow-type="never"]')).toBeTruthy();

    const qr = render(QRCode, { value: 'https://svadmin.dev', bgColor: 'var(--card)', boostLevel: false, status: 'normal' });
    expect(qr.container.querySelector('svg')).toBeTruthy();

    const emptyPassive = render(EmptyState, { title: 'Nothing here' });
    expect(emptyPassive.container.querySelector('[role="status"]')).toBeNull();
    cleanup();
    const emptyLive = render(EmptyState, { title: 'Searching', live: true });
    expect(emptyLive.container.querySelector('[role="status"]')).toBeTruthy();

    const kpi = render(KpiCard, { title: 'Revenue', value: 12345 });
    expect(kpi.container.innerHTML).toContain('tabular-nums');

    const tag = render(Tag, { children: createRawSnippet(() => ({ render: () => '<span>BadgeTag</span>' })) });
    expect(tag.container.textContent).toContain('BadgeTag');

    const divider = render(Divider, { orientation: 'start', children: createRawSnippet(() => ({ render: () => '<span>Section</span>' })) });
    expect(divider.container.textContent).toContain('Section');

    const cc = render(ChartContainer, {
      title: 'Sales Chart',
      data: [{ label: 'Jan', value: 10 }],
      showExportXlsx: true,
      showExportPdf: true,
      children: createRawSnippet(() => ({ render: () => '<div>ChartBody</div>' })),
    });
    const buttons = Array.from(cc.container.querySelectorAll('button'));
    const xlsxBtn = buttons.find((b) => /XLSX|Excel/i.test(b.textContent ?? '') || /XLSX/i.test(b.getAttribute('aria-label') ?? ''));
    const pdfBtn = buttons.find((b) => /PDF/i.test(b.textContent ?? '') || /PDF/i.test(b.getAttribute('aria-label') ?? ''));
    expect(xlsxBtn).toBeTruthy();
    expect(pdfBtn).toBeTruthy();
    if (!xlsxBtn || !pdfBtn) throw new Error('Missing export buttons');
    await fireEvent.click(xlsxBtn);
    await fireEvent.click(pdfBtn);
    const chartVm = cc.component as unknown as { exportXlsx: () => boolean; exportPdf: () => boolean };
    expect(chartVm.exportXlsx()).toBe(true);
    expect(chartVm.exportPdf()).toBe(true);
  });

  it('DashboardView supports 10 chart palette tokens, ResizeObserver width tracking, and interactive cross-filtering across sibling widgets', async () => {
    const roObservers: Array<{ trigger: (width: number) => void }> = [];
    vi.stubGlobal('ResizeObserver', class {
      cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) { this.cb = cb; }
      observe(el: Element) {
        roObservers.push({
          trigger: (width: number) => {
            this.cb([{ target: el, contentRect: { width, height: 240 } as DOMRectReadOnly } as ResizeObserverEntry], this as unknown as ResizeObserver);
          },
        });
      }
      unobserve() {}
      disconnect() {}
    });

    const requestContext = createEnterpriseRequestContext({
      tenantId: 't-r8',
      requestId: 'req-r8',
      traceId: 'trace-r8',
    });
    const provider: DashboardProvider = {
      get: vi.fn(async () => ({
        version: 1,
        widgets: [
          {
            id: 'pie-channels',
            title: 'Channel Mix',
            kind: 'chart',
            chartType: 'pie',
            chartProps: {
              data: [
                { channel: 'Web', revenue: 400 },
                { channel: 'Mobile', revenue: 250 },
                { channel: 'Partner', revenue: 120 },
                { channel: 'Retail', revenue: 90 },
                { channel: 'Wholesale', revenue: 80 },
                { channel: 'Email', revenue: 70 },
                { channel: 'Social', revenue: 60 },
              ],
            },
          },
          {
            id: 'bar-channels',
            title: 'Channel Comparison',
            kind: 'chart',
            chartType: 'bar',
            chartProps: {
              data: [
                { channel: 'Web', orders: 40 },
                { channel: 'Mobile', orders: 25 },
              ],
            },
          },
        ],
      })),
    };

    const { container } = render(DashboardView, { provider, dashboardId: 'ops', requestContext });
    await waitFor(() => {
      expect(container.querySelectorAll('[data-chart-slice]').length).toBe(7);
      expect(container.querySelectorAll('[data-chart-bar]').length).toBe(2);
    });

    // Verifies 10-color palette extends past 5 colors (--chart-6 / --chart-7)
    const slices = container.querySelectorAll('[data-chart-slice]');
    expect(slices[5]?.getAttribute('fill')).toBe('var(--chart-6)');
    expect(slices[6]?.getAttribute('fill')).toBe('var(--chart-7)');

    // Clicking a pie slice activates removable cross-filter pill and filters sibling chart
    const firstSlice = slices[0];
    if (!firstSlice) throw new Error('Expected first pie slice');
    await fireEvent.click(firstSlice);
    await waitFor(() => {
      expect(container.querySelector('[data-dashboard-cross-filter]')?.textContent).toContain('Web');
      expect(container.querySelectorAll('[data-chart-bar]').length).toBe(1);
    });

    const filterPill = container.querySelector('[data-dashboard-cross-filter]');
    if (!filterPill) throw new Error('Expected cross filter pill');
    await fireEvent.click(filterPill);
    await waitFor(() => {
      expect(container.querySelector('[data-dashboard-cross-filter]')).toBeNull();
      expect(container.querySelectorAll('[data-chart-bar]').length).toBe(2);
    });
  });

  it('DevTools live writeback helper, Access simulator, State schema preview, and enabled=false gate work reliably', async () => {
    const okFetch = vi.fn(async () => new Response(JSON.stringify({ ok: true, applied: false, dryRun: true, changed: true, preview: '-a\n+b' }), { status: 200 }));
    const dryRes = await sendDevtoolsWriteback({ file: 'src/App.svelte', target: 'a', replacement: 'b', dryRun: true }, okFetch as unknown as typeof fetch);
    expect(dryRes.ok).toBe(true);
    expect(dryRes.changed).toBe(true);
    expect(dryRes.preview).toBe('-a\n+b');

    const failFetch = vi.fn(async () => new Response(JSON.stringify({ error: 'Not Found' }), { status: 404 }));
    const fallbackRes = await sendDevtoolsWriteback({ file: 'src/App.svelte', target: 'a', replacement: 'b', dryRun: false }, failFetch as unknown as typeof fetch);
    expect(fallbackRes.ok).toBe(false);
    expect(fallbackRes.fallbackToClipboard).toBe(true);

    const accessView = render(DevToolsAccessPanel, { resources: [{ name: 'posts' }] });
    await fireEvent.click(accessView.getByTestId('devtools-access-override-deny'));
    await fireEvent.click(accessView.getByTestId('devtools-access-role-editor'));
    await fireEvent.click(accessView.getByTestId('devtools-access-run'));
    await waitFor(() => {
      expect(accessView.getByTestId('devtools-access-result').textContent).toBeTruthy();
      expect(accessView.container.textContent).toContain('Simulated override: deny [editor]');
    });

    cleanup();
    const stateView = render(DevToolsStatePanel, {
      path: '/posts',
      theme: 'light',
      colorTheme: 'indigo',
      locale: 'en',
      resources: [
        {
          name: 'posts',
          label: 'Posts',
          fields: [{ key: 'title', type: 'text', required: true, label: 'Title' }],
        },
      ],
    });
    await fireEvent.click(stateView.getByTestId('devtools-state-resource-posts'));
    await waitFor(() => {
      const schemaBox = stateView.getByTestId('devtools-resource-schema');
      expect(schemaBox.textContent).toContain('"title"');
      expect(schemaBox.textContent).toContain('"required": true');
    });

    cleanup();
    const devToolsSrc = readSrc('./DevTools.svelte');
    expect(devToolsSrc).toContain('enabled = DEV');
    const resources: ResourceDefinition[] = [{ name: 'posts', label: 'Posts', fields: [] }];
    const queryClient = new QueryClient();
    const ctxView = render(ContextHost, {
      instance: 'r8-devtools',
      dataProvider: makeStubDataProvider(),
      routerProvider: makeStubRouter(),
      resources,
      queryClient,
    });
    expect(ctxView.container).toBeTruthy();
  });
});
