<script lang="ts">
  import { untrack } from 'svelte';
  import {
    init as defaultInit,
    registerTheme as defaultRegisterTheme,
    use as defaultUse,
    type ECElementEvent,
    type EChartsCoreOption,
    type EChartsInitOpts,
    type EChartsType,
  } from 'echarts/core';
  import { CanvasRenderer, SVGRenderer } from 'echarts/renderers';
  import { cn } from '../components/chart-utils.js';
  import {
    createSvadminEChartsTheme,
    registerSvadminEChartsTheme,
    resolveSvadminEChartsTokens,
    type EChartsThemeRegistrar,
  } from './svadmin-echarts-theme.js';

  type EChartsModulesInput = Parameters<typeof defaultUse>[0];

  export interface EChartsNamespaceLike extends EChartsThemeRegistrar {
    init: (
      dom?: HTMLElement | null,
      theme?: string | Record<string, unknown> | null,
      opts?: EChartsInitOpts,
    ) => EChartsType;
    use?: (ext: EChartsModulesInput) => void;
  }

  interface Props {
    option: EChartsCoreOption;
    theme?: string | Record<string, unknown> | undefined;
    renderer?: 'canvas' | 'svg' | undefined;
    echartsModules?: EChartsModulesInput | undefined;
    echartsInstance?: EChartsNamespaceLike | undefined;
    initOptions?: Omit<EChartsInitOpts, 'renderer'> | undefined;
    notMerge?: boolean | undefined;
    lazyUpdate?: boolean | undefined;
    loading?: boolean | undefined;
    height?: number | string | undefined;
    class?: string | undefined;
    onChartReady?: ((instance: EChartsType) => void) | undefined;
    onClick?: ((params: ECElementEvent) => void) | undefined;
  }

  let {
    option,
    theme = 'svadmin',
    renderer = 'canvas',
    echartsModules,
    echartsInstance,
    initOptions,
    notMerge = false,
    lazyUpdate = false,
    loading = false,
    height = 280,
    class: className = '',
    onChartReady,
    onClick,
  }: Props = $props();

  let containerEl = $state<HTMLDivElement | null>(null);
  let chartInstance = $state<EChartsType | null>(null);

  const resolvedHeight = $derived(typeof height === 'number' ? `${height}px` : height);
  const activeRenderer = $derived(renderer);
  const activeEChartsInstance = $derived(echartsInstance);

  export function getInstance(): EChartsType | null {
    return chartInstance;
  }

  export function exportDataURL(
    opts?: Parameters<EChartsType['getDataURL']>[0],
  ): string | undefined {
    return chartInstance?.getDataURL(opts);
  }

  function applyLoadingState(chart: EChartsType, isLoading: boolean): void {
    if (isLoading) {
      const tokens = resolveSvadminEChartsTokens('auto');
      chart.showLoading('default', {
        text: '',
        color: tokens.primary,
        textColor: tokens.textPrimary,
        maskColor: tokens.loadingMask,
      });
    } else {
      chart.hideLoading();
    }
  }

  // 初始化并托管 ECharts 实例生命周期（仅浏览器端运行，SSR 安全跳过）
  $effect(() => {
    if (typeof window === 'undefined' || !containerEl) return;

    const currentEl = containerEl;
    const currentRenderer = activeRenderer;
    const customNs = activeEChartsInstance;
    const modules = untrack(() => echartsModules);
    const initOpts = untrack(() => initOptions);
    const initialTheme = untrack(() => theme);

    const registerFn = customNs
      ? (name: string, obj: Record<string, unknown>) => customNs.registerTheme(name, obj)
      : (name: string, obj: Record<string, unknown>) => defaultRegisterTheme(name, obj);

    if (customNs?.use && modules) {
      customNs.use(modules);
    } else if (!customNs) {
      defaultUse([CanvasRenderer, SVGRenderer]);
      if (modules) defaultUse(modules);
    }

    if (initialTheme === 'svadmin') {
      registerSvadminEChartsTheme({ registerTheme: registerFn }, 'svadmin', 'auto');
    }

    const chart = (customNs?.init ?? defaultInit)(currentEl, initialTheme, {
      ...initOpts,
      renderer: currentRenderer,
    });
    chartInstance = chart;

    const handleClick = (params: ECElementEvent) => {
      onClick?.(params);
    };
    chart.on('click', handleClick);

    const initialOption = untrack(() => option);
    const initialNotMerge = untrack(() => notMerge);
    const initialLazyUpdate = untrack(() => lazyUpdate);
    chart.setOption(initialOption, {
      notMerge: initialNotMerge,
      lazyUpdate: initialLazyUpdate,
    });
    applyLoadingState(chart, untrack(() => loading));
    untrack(() => onChartReady?.(chart));

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            chart.resize();
          })
        : null;
    resizeObserver?.observe(currentEl);

    const themeObserver =
      typeof document !== 'undefined' && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            if (theme === 'svadmin') {
              const nextTheme = createSvadminEChartsTheme('auto');
              registerFn('svadmin', nextTheme as unknown as Record<string, unknown>);
              chart.setTheme(nextTheme);
            }
          })
        : null;
    if (typeof document !== 'undefined') {
      themeObserver?.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-color-scheme'],
      });
    }

    return () => {
      resizeObserver?.disconnect();
      themeObserver?.disconnect();
      chart.off('click', handleClick);
      chart.dispose();
      if (chartInstance === chart) {
        chartInstance = null;
      }
    };
  });

  // 响应式同步 option 更新
  $effect(() => {
    const chart = chartInstance;
    if (!chart) return;
    chart.setOption(option, { notMerge, lazyUpdate });
  });

  // 响应式同步 loading 状态
  $effect(() => {
    const chart = chartInstance;
    if (!chart) return;
    applyLoadingState(chart, loading);
  });

  // 响应式同步显式 theme 变更
  $effect(() => {
    const chart = chartInstance;
    if (!chart) return;
    if (theme === 'svadmin') {
      const nextTheme = createSvadminEChartsTheme('auto');
      chart.setTheme(nextTheme);
    } else if (theme) {
      chart.setTheme(theme);
    }
  });
</script>

<div
  bind:this={containerEl}
  class={cn('svadmin-echart w-full min-w-0', className)}
  style:height={resolvedHeight}
  data-svadmin-component="EChart"
  data-renderer={renderer}
></div>
