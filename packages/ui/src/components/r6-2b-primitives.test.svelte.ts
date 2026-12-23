import { createRawSnippet, getContext } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEnterpriseRequestContext, provideModels, resetContext, type DashboardProvider } from '@svadmin/core';
import { CONFIG_CONTEXT_KEY, DEFAULT_COMPONENT_CONFIG } from './component-config.js';
import OtpInput from './OtpInput.svelte';
import MentionsInput from './MentionsInput.svelte';
import AutoComplete from './AutoComplete.svelte';
import NumericInput from './NumericInput.svelte';
import Calendar from './Calendar.svelte';
import DatePicker from './DatePicker.svelte';
import DateTimePicker from './DateTimePicker.svelte';
import DateRangeInput from './DateRangeInput.svelte';
import TimePicker from './TimePicker.svelte';
import TimeRangePicker from './TimeRangePicker.svelte';
import ListPagination from './ListPagination.svelte';
import TagsInput from './TagsInput.svelte';
import DirectoryTree from './DirectoryTree.svelte';
import TreeTransfer from './TreeTransfer.svelte';
import TableTransfer from './TableTransfer.svelte';
import DataTable from './DataTable.svelte';
import ImagePreview from './ImagePreview.svelte';
import ChartContainer from './content/ChartContainer.svelte';
import DevToolsStatePanel from './devtools/DevToolsStatePanel.svelte';
import DashboardView, { type DashboardChartWidget } from './DashboardView.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readSrc = (name: string) => readFileSync(join(currentDir, name), 'utf8');

function disabledConfigContext(overrides: Partial<typeof DEFAULT_COMPONENT_CONFIG> = {}) {
  return new Map<unknown, unknown>([
    [
      CONFIG_CONTEXT_KEY,
      {
        ...DEFAULT_COMPONENT_CONFIG,
        componentDisabled: true,
        ...overrides,
      },
    ],
  ]);
}

describe('R6-2B: Complex Primitives, ChartContainer & DevTools Panel', () => {
  beforeEach(() => {
    cleanup();
    resetContext();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    cleanup();
    resetContext();
  });

  it('OtpInput warning status uses border-warning text-warning and outlined uses bg-card', () => {
    const { container } = render(OtpInput, {
      props: { length: 4, status: 'warning', variant: 'outlined' },
    });
    const cells = container.querySelectorAll('input');
    expect(cells.length).toBe(4);
    const cls = cells[0]?.className ?? '';
    expect(cls).toContain('border-warning');
    expect(cls).toContain('text-warning');
    expect(cls).not.toContain('text-warning-foreground');
    expect(cls).toContain('bg-card');
  });

  it('MentionsInput mirrors RTL direction, portals via PopupPortal, and aligns surface/status/flat disabled', async () => {
    const portalHost = document.createElement('div');
    portalHost.setAttribute('data-custom-portal', 'true');
    document.body.appendChild(portalHost);

    const mirrorDirections: string[] = [];
    const origAppend = document.body.appendChild.bind(document.body);
    const appendSpy = vi.spyOn(document.body, 'appendChild').mockImplementation((node: Node) => {
      if (node instanceof HTMLElement && node.tagName === 'DIV' && node.style.visibility === 'hidden') {
        mirrorDirections.push(node.style.direction);
      }
      return origAppend(node);
    });

    const ctx = new Map<unknown, unknown>([
      [
        CONFIG_CONTEXT_KEY,
        {
          ...DEFAULT_COMPONENT_CONFIG,
          direction: 'rtl' as const,
          zIndex: 1350,
          getPopupContainer: () => portalHost,
        },
      ],
    ]);

    const view = render(MentionsInput, {
      context: ctx,
      props: {
        users: [{ id: 'u1', label: 'Alice' }],
        status: 'warning',
        size: 'small',
        variant: 'outlined',
      },
    });

    const root = view.container.querySelector('[data-svadmin-component="MentionsInput"]');
    const ta = view.container.querySelector('textarea') as HTMLTextAreaElement;
    expect(root?.getAttribute('data-status')).toBe('warning');
    expect(ta.className).toContain('bg-card');
    expect(ta.className).toContain('rounded-[2px]');
    expect(ta.className).toContain('border-warning');
    expect(ta.className).toContain('disabled:bg-[var(--svadmin-fill-2)]');

    ta.style.width = '240px';
    ta.value = '@A';
    ta.selectionStart = 2;
    await fireEvent.input(ta);

    await waitFor(() => {
      const dd = portalHost.querySelector('[data-svadmin-mentions-dropdown]') as HTMLElement | null;
      expect(dd).not.toBeNull();
      expect(dd?.style.zIndex).toBe('1350');
      expect(dd?.getAttribute('dir')).toBe('rtl');
    });
    expect(mirrorDirections).toContain('rtl');
    appendSpy.mockRestore();
  });

  it('supports AutoComplete underlined variant and clean/flat-disabled surfaces across primitives', () => {
    const ac = render(AutoComplete, {
      props: { options: [{ value: 'a', label: 'Alpha' }], variant: 'underlined', disabled: true },
    });
    const acRoot = ac.container.querySelector('[data-svadmin-component="AutoComplete"]');
    expect(acRoot?.getAttribute('data-variant')).toBe('underlined');
    expect(acRoot?.getAttribute('data-disabled')).toBe('true');
    expect(readSrc('AutoComplete.svelte')).toContain('data-variant={resolvedVariant}');
    expect(readSrc('AutoComplete.svelte')).toContain('var(--svadmin-fill-2');

    cleanup();
    const num = render(NumericInput, { props: { controlsMode: 'button', disabled: true } });
    const stepBtn = num.container.querySelector('[data-numeric-step="up"]') as HTMLButtonElement;
    expect(stepBtn.className).toContain('bg-[var(--svadmin-fill-2)]');
    expect(stepBtn.className).toContain('rounded-e-[2px]');
    expect(stepBtn.className).toContain('disabled:bg-[var(--svadmin-fill-2)]');

    cleanup();
    const cal = render(Calendar, { props: { headerType: 'select', disabled: true } });
    const selects = cal.container.querySelectorAll('select');
    expect(selects.length).toBe(2);
    expect(selects[0]?.disabled).toBe(true);
    expect(selects[0]?.className).toContain('bg-card');
    expect(selects[0]?.className).toContain('rounded-[2px]');

    cleanup();
    const dp = render(DatePicker, {
      props: {
        inputReadOnly: false,
        disabled: true,
        open: true,
        shortcuts: [{ label: 'Today', value: '2026-12-09' }],
        shortcutsPosition: 'right',
      },
    });
    const dpTrigger = dp.container.querySelector('.svadmin-date-picker__trigger');
    expect(dpTrigger?.getAttribute('data-disabled')).toBe('true');
    const aside = document.body.querySelector('[data-shortcuts-position="right"]');
    expect(aside?.className).toContain('border-s');
    expect(aside?.className).not.toContain('border-e');

    expect(readSrc('TreeSelect.svelte')).not.toContain('.tree-select-control[data-disabled] { opacity: 0.5; }');
    expect(readSrc('RichSelect.svelte')).toContain('bg-[var(--svadmin-fill-2)]');
    expect(readSrc('Cascader.svelte')).toContain('bg-[var(--svadmin-fill-2)]');
    expect(readSrc('DateRangeInput.svelte')).toContain(".svadmin-date-range-trigger[data-disabled='true']");
  });

  it('propagates config.componentDisabled cleanly across DatePicker, DateTimePicker, TimePicker, TimeRangePicker, DateRangeInput, NumericInput, ListPagination, TreeTransfer, and TableTransfer', () => {
    const ctx = disabledConfigContext();

    const dp = render(DatePicker, { context: ctx });
    expect((dp.container.querySelector('.svadmin-date-picker__trigger') as HTMLButtonElement).disabled).toBe(true);

    const dtp = render(DateTimePicker, { context: ctx });
    expect((dtp.container.querySelector('input[type="text"]') as HTMLInputElement).disabled).toBe(true);

    const tp = render(TimePicker, { context: ctx });
    expect((tp.container.querySelector('input[type="text"]') as HTMLInputElement).disabled).toBe(true);

    const trp = render(TimeRangePicker, { context: ctx });
    expect((trp.container.querySelector('[data-svadmin-component="TimeRangePicker"]') as HTMLButtonElement).disabled).toBe(true);

    const dri = render(DateRangeInput, { context: ctx });
    expect((dri.container.querySelector('.svadmin-date-range-trigger') as HTMLButtonElement).disabled).toBe(true);

    const num = render(NumericInput, { context: ctx });
    expect((num.container.querySelector('input') as HTMLInputElement).disabled).toBe(true);

    const pag = render(ListPagination, { context: ctx, props: { total: 50, pageSize: 10 } });
    expect(pag.container.querySelector('.svadmin-list-pagination')?.getAttribute('data-disabled')).toBe('true');

    const tt = render(TreeTransfer, {
      context: ctx,
      props: { dataSource: [{ key: '1', title: 'Item 1' }] },
    });
    expect(tt.container.querySelector('[data-svadmin-component="TreeTransfer"]')?.getAttribute('data-disabled')).toBe('true');

    const tbl = render(TableTransfer, {
      context: ctx,
      props: { dataSource: [{ key: '1', title: 'Row 1' }] },
    });
    expect(tbl.container.querySelector('[data-testid="transfer"]')?.getAttribute('aria-disabled')).toBe('true');

    // Explicit disabled={false} overrides config.componentDisabled
    const tblEnabled = render(TableTransfer, {
      context: ctx,
      props: { dataSource: [{ key: '1', title: 'Row 1' }], disabled: false },
    });
    expect(tblEnabled.container.querySelector('[data-testid="transfer"]')?.getAttribute('aria-disabled')).toBeNull();
  });

  it('adds RTL icon mirroring, DataTable logical text-end/shadow flip, and ImagePreview RTL keyboard swap', async () => {
    const dt = render(DataTable, {
      props: {
        columns: [{ title: 'Amount', dataIndex: 'amount', align: 'right' }],
        dataSource: [{ id: '1', amount: 100 }],
      },
    });
    const th = dt.container.querySelector('th');
    const td = dt.container.querySelector('td');
    expect(th?.className).toContain('text-end');
    expect(td?.className).toContain('text-end');
    expect(th?.className).not.toContain('text-right');
    expect(readSrc('DataTable.svelte')).toContain(":global([dir='rtl']) .svadmin-data-table__surface[data-scroll-start='true']");

    cleanup();
    const pag = render(ListPagination, { props: { total: 100, pageSize: 10, current: 5 } });
    const prevSvg = pag.container.querySelector('.svadmin-list-pagination__control svg');
    expect(prevSvg?.getAttribute('class')).toContain('rtl:rotate-180');
    const jumpIcons = [...pag.container.querySelectorAll('.svadmin-list-pagination__ellipsis svg')];
    expect(jumpIcons.some((icon) => icon.getAttribute('class')?.includes('rtl:rotate-180'))).toBe(true);

    expect(readSrc('DatePicker.svelte')).toContain('rtl:rotate-180');
    expect(readSrc('DateTimePicker.svelte')).toContain('rtl:rotate-180');
    expect(readSrc('DateRangePanel.svelte')).toContain('rtl:rotate-180');
    expect(readSrc('TreeTransfer.svelte')).toContain('rtl:rotate-180');
    expect(readSrc('TreeSelectDropdown.svelte')).toContain('rtl:rotate-180');

    cleanup();
    const rtlCtx = new Map<unknown, unknown>([
      [CONFIG_CONTEXT_KEY, { ...DEFAULT_COMPONENT_CONFIG, direction: 'rtl' as const }],
    ]);
    render(ImagePreview, {
      context: rtlCtx,
      props: {
        open: true,
        src: '1.png',
        images: [
          { src: '1.png', alt: 'First' },
          { src: '2.png', alt: 'Second' },
        ],
        initialIndex: 0,
      },
    });
    await waitFor(() => {
      expect(document.querySelector('.svadmin-image-preview__stage img')?.getAttribute('src')).toBe('1.png');
    });
    // In RTL, ArrowLeft advances to next image (index 1 -> '2.png')
    await fireEvent.keyDown(window, { key: 'ArrowLeft' });
    await waitFor(() => {
      expect(document.querySelector('.svadmin-image-preview__stage img')?.getAttribute('src')).toBe('2.png');
    });
  });

  it('localizes previously hardcoded labels across TreeTransfer, TableTransfer, TagsInput, DateRangeInput, DirectoryTree, and ImagePreview', async () => {
    const enTt = render(TreeTransfer, { props: { dataSource: [{ key: '1', title: 'Node' }] } });
    expect(enTt.container.textContent).not.toContain('源列表');
    expect(enTt.container.textContent).toContain('Source');

    cleanup();
    const zhCtx = new Map<unknown, unknown>([
      [CONFIG_CONTEXT_KEY, { ...DEFAULT_COMPONENT_CONFIG, locale: 'zh-CN' }],
    ]);
    const zhTt = render(TreeTransfer, { context: zhCtx, props: { dataSource: [{ key: '1', title: 'Node' }] } });
    expect(zhTt.container.textContent).toContain('源列表');
    expect(zhTt.container.textContent).toContain('目标列表');

    const zhTags = render(TagsInput, { context: zhCtx, props: { value: ['a'], allowClear: true } });
    expect(zhTags.container.querySelector('input:not([type="hidden"])')?.getAttribute('placeholder')).toBe('添加标签');
    expect(zhTags.container.querySelector('.svadmin-tags-input__clear')?.getAttribute('aria-label')).toBe('清空全部标签');

    const zhDir = render(DirectoryTree, { context: zhCtx, props: { searchable: true, nodes: [] } });
    expect(zhDir.container.querySelector('input')?.getAttribute('placeholder')).toBe('筛选文件…');

    const zhDri = render(DateRangeInput, {
      context: zhCtx,
      props: { value: { start: '2026-01-01', end: '2026-01-02' }, allowClear: true },
    });
    expect(zhDri.container.querySelector('button[aria-label="清除日期范围"]')).not.toBeNull();

    const zhTbl = render(TableTransfer, { context: zhCtx, props: { dataSource: [] } });
    expect(zhTbl.container.textContent).toContain('源列表');

    cleanup();
    render(ImagePreview, { context: zhCtx, props: { open: true, src: '1.png', alt: 'Demo' } });
    await waitFor(() => {
      expect(document.querySelector('[aria-label="关闭预览"]')).not.toBeNull();
      expect(document.querySelector('[aria-label="放大"]')).not.toBeNull();
    });
  });

  it('ChartContainer bridges svadmin-chart-config CSS vars/context and deduplicates inner slider', async () => {
    let observedColor: string | undefined;
    let unregisterFn: (() => void) | undefined;

    const childSnippet = createRawSnippet(() => ({
      render: () => '<div data-chart-child>Chart Body</div>',
      setup: () => {
        const cfgBox = getContext<{ current: Record<string, { color?: string }> }>(Symbol.for('svadmin-chart-config'));
        observedColor = cfgBox?.current?.['revenue']?.color;
        const brush = getContext<{
          registerInnerSlider?: () => () => void;
          unregisterInnerSlider?: () => void;
        }>('svadmin-chart-brush');
        unregisterFn = brush?.registerInnerSlider?.();
        return () => {
          unregisterFn?.();
        };
      },
    }));

    const view = render(ChartContainer, {
      props: {
        title: 'Revenue',
        config: { revenue: { label: 'Revenue', color: 'rgb(37, 99, 235)' } },
        data: [
          { label: 'Jan', revenue: 10 },
          { label: 'Feb', revenue: 20 },
          { label: 'Mar', revenue: 30 },
        ],
        showBrush: true,
        children: childSnippet,
      },
    });

    const body = view.container.querySelector('.svadmin-chart-container__body') as HTMLElement;
    expect(body.style.getPropertyValue('--color-revenue')).toBe('rgb(37, 99, 235)');
    expect(observedColor).toBe('rgb(37, 99, 235)');
    // Outer brush suppressed while inner slider is registered
    await waitFor(() => {
      expect(view.container.querySelector('[data-chart-brush]')).toBeNull();
    });

    // Unregistering inner slider restores outer brush
    unregisterFn?.();
    await waitFor(() => {
      expect(view.container.querySelector('[data-chart-brush]')).not.toBeNull();
    });
  });

  it('DevToolsStatePanel inspects tree-scoped models without throwing getContext outside init', async () => {
    const scopedHost = createRawSnippet(() => ({
      render: () => '',
      setup: () => {
        provideModels({
          scopedCounter: () => ({ count: 42, secretToken: 'tok-123' }),
        });
      },
    }));
    void scopedHost;

    // Provide tree-scoped models via a wrapper context setup in render
    const contexts = new Map<unknown, unknown>();
    const registry = {
      get: (ns: string) => {
        if (ns === 'scopedCounter') return { count: 42, apiKey: 'secret' };
        throw new Error(`SVAdmin model "${ns}" is not registered.`);
      },
      set: () => {},
      has: (ns: string) => ns === 'scopedCounter',
    };
    contexts.set(Symbol('svadmin-models-registry'), registry);

    const view = render(DevToolsStatePanel, {
      context: contexts,
      props: {
        path: '/home',
        theme: 'light',
        colorTheme: 'default',
        locale: 'en',
        resources: [],
      },
    });

    const input = view.container.querySelector('[data-testid="devtools-model-inspector"] input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'scopedCounter' } });
    const inspectBtn = view.getByRole('button', { name: 'Inspect' });
    await fireEvent.click(inspectBtn);

    await waitFor(() => {
      expect(view.container.textContent).toContain('"count": 42');
      expect(view.container.textContent).not.toContain('secret');
    });
  });

  it('DashboardView renders kind="chart" widgets with custom renderChart snippet and default ChartContainer fallback', async () => {
    const requestContext = createEnterpriseRequestContext({ tenantId: 't-1', requestId: 'req-1', traceId: 'tr-1' });
    const provider: DashboardProvider = {
      get: vi.fn(async () => ({
        version: 1,
        widgets: [
          {
            id: 'kpi',
            title: 'KPI',
            kind: 'metric',
            metrics: [{ id: 'm1', label: 'Orders', value: 88 }],
          },
          {
            id: 'trend',
            title: 'Revenue Trend',
            kind: 'chart',
            chartType: 'line',
            chartProps: {
              description: 'Monthly revenue',
              data: [{ month: 'Jan', revenue: 100 }],
            },
          },
        ],
      })),
    };

    const view = render(DashboardView, {
      props: { provider, dashboardId: 'exec', requestContext },
    });

    await waitFor(() => {
      const chartSection = view.container.querySelector('[data-dashboard-widget="trend"]');
      expect(chartSection?.getAttribute('data-widget-kind')).toBe('chart');
      expect(chartSection?.getAttribute('data-chart-type')).toBe('line');
      expect(view.container.textContent).toContain('Revenue Trend');
      expect(view.container.textContent).toContain('Monthly revenue');
      expect(view.container.textContent).toContain('Orders');
    });

    cleanup();
    const renderChart = createRawSnippet((widgetGetter: () => DashboardChartWidget) => ({
      render: () => `<div data-custom-dashboard-chart>${widgetGetter().title}:${widgetGetter().chartType}</div>`,
    }));

    const customView = render(DashboardView, {
      props: { provider, dashboardId: 'exec', requestContext, renderChart },
    });
    await waitFor(() => {
      expect(customView.container.querySelector('[data-custom-dashboard-chart]')?.textContent).toBe('Revenue Trend:line');
    });
  });
});
