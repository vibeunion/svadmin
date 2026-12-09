import { cleanup, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  Axis,
  Bars,
  Chart,
  Grid,
  LayerChartContainer,
  LayerChartTooltip,
  Svg,
  buildLayerChartCssVars,
  createLayerChartConfig,
  resolveLayerChartColor,
} from './index.js';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark');
  document.documentElement.removeAttribute('data-color-scheme');
});

describe('@svadmin/charts/layerchart', () => {
  it('exposes curated LayerChart v2 primitives and config helpers', () => {
    expect(Chart).toBeDefined();
    expect(Svg).toBeDefined();
    expect(Axis).toBeDefined();
    expect(Grid).toBeDefined();
    expect(Bars).toBeDefined();

    const cfg = createLayerChartConfig({
      revenue: { label: 'Revenue', theme: { light: '#165DFF', dark: '#3C7EFF' } },
      cost: { label: 'Cost', color: '#14C9C9' },
    });
    expect(resolveLayerChartColor(cfg, 'revenue', 0, false)).toBe('#165DFF');
    expect(resolveLayerChartColor(cfg, 'revenue', 0, true)).toBe('#3C7EFF');
    expect(resolveLayerChartColor(cfg, 'cost', 1, true)).toBe('#14C9C9');

    const vars = buildLayerChartCssVars(cfg, false);
    expect(vars['--color-revenue']).toBe('#165DFF');
    expect(vars['--color-cost']).toBe('#14C9C9');
  });

  it('mounts LayerChartContainer with injected CSS variables and switches dark mode tokens', async () => {
    const config = createLayerChartConfig({
      desktop: { label: 'Desktop', theme: { light: '#165DFF', dark: '#3C7EFF' } },
      mobile: { label: 'Mobile', color: '#14C9C9' },
    });

    const body = createRawSnippet(() => ({
      render: () => '<div data-testid="lc-child">Chart Body</div>',
    }));

    const { container } = render(LayerChartContainer, {
      props: { id: 'traffic', config, height: 240, children: body },
    });

    const root = container.querySelector<HTMLElement>('[data-svadmin-component="LayerChartContainer"]');
    expect(root).toBeTruthy();
    expect(root?.getAttribute('data-chart')).toBe('traffic');
    expect(root?.classList.contains('lc-root-container')).toBe(true);
    expect(root?.style.getPropertyValue('--color-desktop')).toBe('#165DFF');
    expect(root?.style.getPropertyValue('--color-mobile')).toBe('#14C9C9');
    expect(root?.textContent).toContain('Chart Body');

    document.documentElement.classList.add('dark');
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));
    expect(root?.getAttribute('data-color-scheme')).toBe('dark');
    expect(root?.style.getPropertyValue('--color-desktop')).toBe('#3C7EFF');
  });

  it('renders LayerChartContainer empty/loading states and standalone LayerChartTooltip', () => {
    const { container: loadingDom } = render(LayerChartContainer, {
      props: { loading: true, height: 180 },
    });
    expect(loadingDom.querySelector('[data-chart-loading]')).toBeTruthy();

    const config = createLayerChartConfig({
      orders: { label: 'Orders', color: '#165DFF' },
    });
    const { container: tipDom } = render(LayerChartTooltip, {
      props: {
        data: { label: 'Mon', orders: 142 },
        config,
      },
    });
    const tip = tipDom.querySelector('[data-svadmin-component="LayerChartTooltip"]');
    expect(tip?.textContent).toContain('Mon');
    expect(tip?.textContent).toContain('Orders');
    expect(tip?.textContent).toContain('142');
  });
});
