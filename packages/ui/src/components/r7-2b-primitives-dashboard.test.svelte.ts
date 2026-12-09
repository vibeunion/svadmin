import { createRawSnippet } from 'svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import axe from 'axe-core';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createEnterpriseRequestContext,
  resetContext,
  type DashboardProvider,
} from '@svadmin/core';
import { CONFIG_CONTEXT_KEY, DEFAULT_COMPONENT_CONFIG } from './component-config.js';
import DashboardView from './DashboardView.svelte';
import ChartContainer from './content/ChartContainer.svelte';
import ColorPicker from './ColorPicker.svelte';
import Calendar from './Calendar.svelte';
import TimePicker from './TimePicker.svelte';
import TimeRangePicker from './TimeRangePicker.svelte';
import Transfer from './Transfer.svelte';
import RichSelect from './RichSelect.svelte';
import CheckboxGroup from './CheckboxGroup.svelte';
import Steps from './Steps.svelte';
import Rate from './Rate.svelte';
import OtpInput from './OtpInput.svelte';
import Image from './Image.svelte';
import MentionsInput from './MentionsInput.svelte';
import MicroApp from './MicroApp.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readSrc = (rel: string) => readFileSync(join(currentDir, rel), 'utf8');

function makeConfigContext(overrides: Partial<typeof DEFAULT_COMPONENT_CONFIG> = {}) {
  return new Map<unknown, unknown>([
    [
      CONFIG_CONTEXT_KEY,
      {
        ...DEFAULT_COMPONENT_CONFIG,
        ...overrides,
      },
    ],
  ]);
}

async function runAxe(container: HTMLElement) {
  const host = document.createElement('main');
  host.appendChild(container);
  document.body.appendChild(host);
  try {
    return await axe.run(host, {
      rules: {
        // Color contrast in jsdom without full stylesheet computation is non-actionable
        'color-contrast': { enabled: false },
      },
    });
  } finally {
    host.remove();
  }
}

describe('Wave R7-2B: DashboardView Charts, Complex Primitives, I18n/RTL, A11y & MicroApp', () => {
  beforeEach(() => {
    cleanup();
    resetContext();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    cleanup();
    resetContext();
  });

  it('DashboardView renders built-in token-styled SVG charts (bar, line, area, pie, donut) with hover tooltips', async () => {
    const requestContext = createEnterpriseRequestContext({
      tenantId: 't-r7',
      requestId: 'req-r7',
      traceId: 'trace-r7',
    });
    const provider: DashboardProvider = {
      get: vi.fn(async () => ({
        version: 1,
        widgets: [
          {
            id: 'bar-w',
            title: 'Monthly Orders',
            kind: 'chart',
            chartType: 'bar',
            chartProps: {
              data: [
                { month: 'Jan', orders: 120, refunds: 10 },
                { month: 'Feb', orders: 180, refunds: 15 },
              ],
            },
          },
          {
            id: 'line-w',
            title: 'Latency Trend',
            kind: 'chart',
            chartType: 'line',
            chartProps: {
              data: [
                { day: 'Mon', p95: 42 },
                { day: 'Tue', p95: 38 },
              ],
            },
          },
          {
            id: 'area-w',
            title: 'Throughput',
            kind: 'chart',
            chartType: 'area',
            chartProps: {
              data: [
                { hour: '00:00', rps: 200 },
                { hour: '06:00', rps: 450 },
              ],
            },
          },
          {
            id: 'pie-w',
            title: 'Traffic Mix',
            kind: 'chart',
            chartType: 'pie',
            chartProps: {
              data: [
                { source: 'Web', share: 60 },
                { source: 'Mobile', share: 40 },
              ],
            },
          },
          {
            id: 'donut-w',
            title: 'Storage Quota',
            kind: 'chart',
            chartType: 'donut',
            chartProps: {
              data: [
                { tier: 'Hot', gb: 75 },
                { tier: 'Cold', gb: 25 },
              ],
            },
          },
        ],
      })),
    };

    const view = render(DashboardView, {
      props: { provider, dashboardId: 'ops', requestContext },
    });

    await waitFor(() => {
      expect(view.container.querySelector('[data-dashboard-builtin-chart="bar"]')).not.toBeNull();
      expect(view.container.querySelector('[data-dashboard-builtin-chart="line"]')).not.toBeNull();
      expect(view.container.querySelector('[data-dashboard-builtin-chart="area"]')).not.toBeNull();
      expect(view.container.querySelector('[data-dashboard-builtin-chart="pie"]')).not.toBeNull();
      expect(view.container.querySelector('[data-dashboard-builtin-chart="donut"]')).not.toBeNull();
    });

    const firstBar = view.container.querySelector('[data-dashboard-builtin-chart="bar"] rect[data-chart-bar]') as SVGRectElement;
    expect(firstBar.getAttribute('fill')).toBe('var(--chart-1)');
    await fireEvent.mouseEnter(firstBar);
    await waitFor(() => {
      const tip = view.container.querySelector('[data-dashboard-chart-tooltip]');
      expect(tip?.textContent).toContain('Jan');
      expect(tip?.textContent).toContain('120');
    });

    const areaPath = view.container.querySelector('[data-dashboard-builtin-chart="area"] path[fill-opacity="0.18"]');
    expect(areaPath).not.toBeNull();
    expect(view.container.querySelectorAll('[data-dashboard-builtin-chart="pie"] path[data-chart-slice]').length).toBe(2);
    expect(view.container.querySelectorAll('[data-dashboard-builtin-chart="donut"] path[data-chart-slice]').length).toBe(2);
  });

  it('ChartContainer localizes chart.rangeBrush and respects showExport shorthand', () => {
    const childSvg = createRawSnippet(() => ({
      render: () => '<svg data-chart-svg="true" width="240" height="120"><rect width="60" height="40" fill="var(--chart-1)" /></svg>',
    }));

    const zhView = render(ChartContainer, {
      context: makeConfigContext({ locale: 'zh-CN' }),
      props: {
        title: '趋势',
        data: [
          { label: 'A', val: 10 },
          { label: 'B', val: 20 },
        ],
        showExport: false,
        children: childSvg,
      },
    });
    expect(zhView.container.querySelector('[data-chart-brush]')?.textContent).toContain('时间范围刷选');
    expect(zhView.container.querySelector('[data-chart-export="svg"]')).toBeNull();
    expect(zhView.container.querySelector('[data-chart-export="png"]')).toBeNull();
    expect(zhView.container.querySelector('[data-chart-export="csv"]')).toBeNull();

    cleanup();
    const overrideView = render(ChartContainer, {
      context: makeConfigContext({
        locale: 'en',
        localeMessages: { 'chart.rangeBrush': 'Window' },
      }),
      props: {
        title: 'Trend',
        data: [
          { label: 'A', val: 10 },
          { label: 'B', val: 20 },
        ],
        showExport: true,
        children: childSvg,
      },
    });
    expect(overrideView.container.querySelector('[data-chart-brush]')?.textContent).toContain('Window');
    expect(overrideView.container.querySelector('[data-chart-export="png"]')).not.toBeNull();
    expect(overrideView.container.querySelector('[data-chart-export="csv"]')).not.toBeNull();
  });

  it('ColorPicker propagates componentDisabled, aligns token control heights, mirrors RTL SV pad, and localizes panel labels', async () => {
    const src = readSrc('ColorPicker.svelte');
    expect(src).toContain('var(--svadmin-control-h-mini, 24px)');
    expect(src).toContain('var(--svadmin-control-h-sm, 28px)');
    expect(src).toContain('var(--svadmin-control-h, 32px)');
    expect(src).toContain('var(--svadmin-control-h-lg, 36px)');

    const disabledView = render(ColorPicker, {
      context: makeConfigContext({ componentDisabled: true }),
      props: { value: '#165dff' },
    });
    expect((disabledView.container.querySelector('.svadmin-color-picker__trigger') as HTMLButtonElement).disabled).toBe(true);
    cleanup();

    // EyeDropper mock to test localized eyedropper button
    const prevEyeDropper = (window as unknown as Record<string, unknown>)['EyeDropper'];
    (window as unknown as Record<string, unknown>)['EyeDropper'] = function MockEyeDropper() {
      return { open: async () => ({ sRGBHex: '#ffffff' }) };
    };

    const onchange = vi.fn();
    render(ColorPicker, {
      context: makeConfigContext({ locale: 'zh-CN', direction: 'rtl' }),
      props: {
        value: '#4080ff',
        mode: 'gradient',
        allowModeSwitch: true,
        showAlpha: true,
        open: true,
        onchange,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('[data-svadmin-color-sv]')).not.toBeNull();
    });

    expect(document.querySelector('[aria-label="颜色模式"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="渐变角度"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="添加色标"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="色标位置百分比"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="饱和度与明度"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="颜色格式"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="屏幕取色"]')).not.toBeNull();
    expect(document.body.textContent).toContain('色相');
    expect(document.body.textContent).toContain('透明度');

    const sv = document.querySelector('[data-svadmin-color-sv]') as HTMLElement;
    const beforeS = Number(sv.getAttribute('aria-valuenow'));
    await fireEvent.keyDown(sv, { key: 'ArrowLeft' });
    const afterLeftS = Number(sv.getAttribute('aria-valuenow'));
    expect(afterLeftS).toBe(Math.min(100, beforeS + 5));

    const thumb = sv.querySelector('span');
    expect(thumb?.getAttribute('style')).toContain('inset-inline-start:');
    expect(thumb?.className).toContain('rtl:translate-x-1/2');

    if (prevEyeDropper === undefined) {
      delete (window as unknown as Record<string, unknown>)['EyeDropper'];
    } else {
      (window as unknown as Record<string, unknown>)['EyeDropper'] = prevEyeDropper;
    }
  });

  it('Calendar propagates config.componentDisabled and disables prev/next header nav buttons', async () => {
    const onPanelChange = vi.fn();
    const view = render(Calendar, {
      context: makeConfigContext({ componentDisabled: true }),
      props: { onPanelChange },
    });

    const prevYear = view.container.querySelector('[aria-label="Previous year"]') as HTMLButtonElement;
    const prevMonth = view.container.querySelector('[aria-label="Previous month"]') as HTMLButtonElement;
    const nextMonth = view.container.querySelector('[aria-label="Next month"]') as HTMLButtonElement;
    const nextYear = view.container.querySelector('[aria-label="Next year"]') as HTMLButtonElement;

    expect(prevYear.disabled).toBe(true);
    expect(prevMonth.disabled).toBe(true);
    expect(nextMonth.disabled).toBe(true);
    expect(nextYear.disabled).toBe(true);

    await fireEvent.click(nextMonth);
    expect(onPanelChange).not.toHaveBeenCalled();
  });

  it('TimePicker forwards size/variant/status & error data-invalid; TimeRangePicker supports size/variant/status/invalid and ConfigProvider', () => {
    const tpFallback = render(TimePicker, {
      props: {
        panel: false,
        size: 'small',
        variant: 'filled',
        status: 'warning',
      },
    });
    const fallbackInput = tpFallback.container.querySelector('input[type="time"]') as HTMLInputElement;
    expect(fallbackInput.getAttribute('data-size')).toBe('compact');
    expect(fallbackInput.getAttribute('data-variant')).toBe('filled');
    expect(fallbackInput.getAttribute('data-input-state')).toBe('warning');

    cleanup();
    const tpPanel = render(TimePicker, {
      props: { panel: true, status: 'error' },
    });
    const tpTrigger = tpPanel.container.querySelector('.svadmin-date-picker__trigger');
    expect(tpTrigger?.getAttribute('data-invalid')).toBe('true');

    cleanup();
    const trpCfg = render(TimeRangePicker, {
      context: makeConfigContext({ componentSize: 'sm', variant: 'underlined' }),
      props: { status: 'error' },
    });
    const trpTrigger = trpCfg.container.querySelector('[data-svadmin-component="TimeRangePicker"]');
    expect(trpTrigger?.getAttribute('data-size')).toBe('small');
    expect(trpTrigger?.getAttribute('data-variant')).toBe('underlined');
    expect(trpTrigger?.getAttribute('data-status')).toBe('error');
    expect(trpTrigger?.getAttribute('data-invalid')).toBe('true');

    cleanup();
    const trpNative = render(TimeRangePicker, {
      context: makeConfigContext({ density: 'compact', variant: 'filled' }),
      props: { panel: false, invalid: true },
    });
    const trpRoot = trpNative.container.querySelector('[data-svadmin-component="TimeRangePicker"]');
    expect(trpRoot?.getAttribute('data-size')).toBe('small');
    expect(trpRoot?.getAttribute('data-variant')).toBe('filled');
    expect(trpRoot?.getAttribute('data-invalid')).toBe('true');
  });

  it('Transfer pagination buttons mirror RTL icons and expose localized aria-labels on both panes', () => {
    const dataSource = Array.from({ length: 12 }, (_, idx) => ({
      key: `k-${idx}`,
      title: `Item ${idx}`,
    }));
    const view = render(Transfer, {
      context: makeConfigContext({ locale: 'zh-CN', direction: 'rtl' }),
      props: {
        dataSource,
        targetKeys: ['k-0', 'k-1', 'k-2', 'k-3'],
        pagination: { pageSize: 2 },
      },
    });

    const leftPag = view.container.querySelector('[data-transfer-pagination="left"]');
    const rightPag = view.container.querySelector('[data-transfer-pagination="right"]');
    expect(leftPag?.querySelector('button[aria-label="上一页"] svg')?.getAttribute('class')).toContain('rtl:rotate-180');
    expect(leftPag?.querySelector('button[aria-label="下一页"] svg')?.getAttribute('class')).toContain('rtl:rotate-180');
    expect(rightPag?.querySelector('button[aria-label="上一页"] svg')?.getAttribute('class')).toContain('rtl:rotate-180');
    expect(rightPag?.querySelector('button[aria-label="下一页"] svg')?.getAttribute('class')).toContain('rtl:rotate-180');
  });

  it('RichSelect virtual disabled options and CheckboxGroup disabled/selectAll use flat --svadmin-text-4 and localized labels', async () => {
    const richSrc = readSrc('RichSelect.svelte');
    expect(richSrc).not.toContain('opacity-50');

    const richOptions = Array.from({ length: 60 }, (_, idx) => ({
      value: `opt-${idx}`,
      label: `Option ${idx}`,
      disabled: idx === 1,
    }));
    const richView = render(RichSelect, {
      props: { options: richOptions, open: true, virtual: true },
    });
    await waitFor(() => {
      const disabledOpt = document.querySelector('[role="option"][disabled]');
      expect(disabledOpt).not.toBeNull();
      expect(disabledOpt?.className).toContain('text-[var(--svadmin-text-4)]');
      expect(disabledOpt?.className).not.toContain('opacity-50');
    });
    richView.unmount();
    cleanup();

    const cbView = render(CheckboxGroup, {
      context: makeConfigContext({ locale: 'zh-CN' }),
      props: {
        showSelectAll: true,
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B', disabled: true },
        ],
      },
    });
    expect(cbView.container.textContent).toContain('全选');
    expect(cbView.container.querySelector('[data-checkbox-select-all="true"]')?.getAttribute('aria-label')).toBe('全选');
    const disabledItem = cbView.container.querySelector('[data-checkbox-value="b"]');
    expect(disabledItem?.className).toContain('text-[var(--svadmin-text-4)]');
    expect(disabledItem?.className).not.toContain('opacity-50');
  });

  it('MentionsInput, Steps, Rate, OtpInput, and Image localize labels and pass axe-core with zero violations', async () => {
    // 1. MentionsInput (closed & open)
    const mentions = render(MentionsInput, {
      props: { users: [{ id: 'u1', label: 'Alice' }] },
    });
    const ta = mentions.container.querySelector('textarea') as HTMLTextAreaElement;
    expect(ta.getAttribute('role')).toBeNull();
    expect(mentions.container.querySelector('[data-svadmin-component="MentionsInput"]')?.getAttribute('role')).toBe('combobox');
    expect((await runAxe(mentions.container)).violations).toEqual([]);

    ta.value = '@Al';
    ta.selectionStart = 3;
    await fireEvent.input(ta);
    await waitFor(() => {
      expect(mentions.container.querySelector('[role="listbox"]')).not.toBeNull();
    });
    expect(ta.getAttribute('aria-activedescendant')).toBeTruthy();
    expect((await runAxe(mentions.container)).violations).toEqual([]);
    cleanup();

    // 2. Steps
    const steps = render(Steps, {
      context: makeConfigContext({ locale: 'zh-CN' }),
      props: { items: [{ title: '第一步' }, { title: '第二步' }], current: 0 },
    });
    expect(steps.container.querySelector('ol')?.getAttribute('aria-label')).toBe('步骤条');
    expect((await runAxe(steps.container)).violations).toEqual([]);
    cleanup();

    // 3. Rate
    const rate = render(Rate, {
      context: makeConfigContext({ locale: 'zh-CN' }),
      props: { value: 2, count: 5 },
    });
    expect(rate.container.querySelector('[role="radiogroup"]')?.getAttribute('aria-label')).toBe('评分');
    expect(rate.container.querySelectorAll('[role="radio"]')[0]?.getAttribute('aria-label')).toBe('第 1 / 5 颗星');
    expect((await runAxe(rate.container)).violations).toEqual([]);
    cleanup();

    // 4. OtpInput
    const otp = render(OtpInput, {
      context: makeConfigContext({ locale: 'zh-CN' }),
      props: { length: 4 },
    });
    expect(otp.container.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('验证码输入');
    expect(otp.container.querySelectorAll('input')[0]?.getAttribute('aria-label')).toBe('第 1 位（共 4 位）');
    expect((await runAxe(otp.container)).violations).toEqual([]);
    cleanup();

    // 5. Image (loading, error fallback, preview)
    const imgFallback = render(Image, {
      context: makeConfigContext({ locale: 'zh-CN' }),
      props: { src: '' },
    });
    expect(imgFallback.container.textContent).toContain('图片暂不可用');
    expect((await runAxe(imgFallback.container)).violations).toEqual([]);
    cleanup();

    const imgPreview = render(Image, {
      context: makeConfigContext({ locale: 'zh-CN' }),
      props: { src: 'https://example.com/a.png', alt: '', loader: true, preview: true },
    });
    expect(imgPreview.container.textContent).toContain('图片加载中');
    expect(imgPreview.container.querySelector('button')?.getAttribute('aria-label')).toBe('预览图片');
    expect((await runAxe(imgPreview.container)).violations).toEqual([]);
  });

  it('MicroApp mounts HTML/ESM entries with sandbox & CSS scoping, updates props, handles errors/retry, and cleans up on unmount', async () => {
    const lifecycleLog: string[] = [];
    const onMount = vi.fn();
    const onUnmount = vi.fn();
    const onError = vi.fn();

    let shouldFail = true;
    const htmlPayload = `
      <style>.card { color: red; }</style>
      <div class="card">Hello MicroApp</div>
      <script>
        window.__TEST_MICRO__ = {
          bootstrap(ctx) { window.__LOG__('bootstrap:' + ctx.route + ':' + ctx.props.greeting); },
          mount(ctx) { window.__LOG__('mount:' + ctx.name); },
          update(ctx) { window.__LOG__('update:' + ctx.props.greeting); },
          unmount() { window.__LOG__('unmount'); }
        };
      </script>
    `;

    (window as unknown as Record<string, unknown>)['__LOG__'] = (msg: string) => lifecycleLog.push(msg);

    const fetchImpl = vi.fn(async (url: RequestInfo | URL) => {
      const urlStr = String(url);
      if (urlStr.endsWith('.mjs')) {
        return new Response(
          `export function mount(ctx) { window.__LOG__('esm-mount:' + ctx.props.mode); }
           export function unmount() { window.__LOG__('esm-unmount'); }`,
          { status: 200, headers: { 'content-type': 'application/javascript' } },
        );
      }
      if (shouldFail) {
        return new Response('Server Error', { status: 500 });
      }
      return new Response(htmlPayload, { status: 200, headers: { 'content-type': 'text/html' } });
    }) as unknown as typeof fetch;

    const view = render(MicroApp, {
      props: {
        entry: 'https://remote.example.test/app/index.html',
        name: 'billing-widget',
        basename: '/billing',
        globalName: '__TEST_MICRO__',
        props: { greeting: 'hi' },
        fetchImpl,
        onMount,
        onUnmount,
        onError,
      },
    });

    await waitFor(() => {
      expect(view.container.querySelector('[data-micro-app-error]')).not.toBeNull();
      expect(onError).toHaveBeenCalledTimes(1);
    });

    shouldFail = false;
    const retryBtn = view.container.querySelector('[data-micro-app-error] button') as HTMLButtonElement;
    await fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(onMount).toHaveBeenCalledTimes(1);
      expect(view.container.textContent).toContain('Hello MicroApp');
    });

    expect(lifecycleLog).toContain('bootstrap:/billing:hi');
    expect(lifecycleLog).toContain('mount:billing-widget');
    const hostEl = view.container.querySelector('[data-micro-app-container="billing-widget"]') as HTMLElement;
    expect(hostEl.getAttribute('data-svadmin-micro-app-host')).toBe('billing-widget');
    const styleEl = hostEl.querySelector('style[data-svadmin-micro-app="style"]');
    expect(styleEl?.textContent).toContain('[data-svadmin-micro-app-host="billing-widget"] .card');

    await view.rerender({
      props: {
        entry: 'https://remote.example.test/app/index.html',
        name: 'billing-widget',
        basename: '/billing',
        globalName: '__TEST_MICRO__',
        props: { greeting: 'updated' },
        fetchImpl,
        onMount,
        onUnmount,
        onError,
      },
    });

    await waitFor(() => {
      expect(lifecycleLog).toContain('update:updated');
    });

    // Switch to ESM entry -> previous HTML micro-app unmounts first
    await view.rerender({
      props: {
        entry: 'https://remote.example.test/app/entry.mjs',
        name: 'esm-widget',
        props: { mode: 'preview' },
        fetchImpl,
        onMount,
        onUnmount,
        onError,
      },
    });

    await waitFor(() => {
      expect(lifecycleLog).toContain('unmount');
      expect(lifecycleLog).toContain('esm-mount:preview');
      expect(onUnmount).toHaveBeenCalled();
    });

    view.unmount();
    await waitFor(() => {
      expect(lifecycleLog).toContain('esm-unmount');
    });

    delete (window as unknown as Record<string, unknown>)['__LOG__'];
  });
});
