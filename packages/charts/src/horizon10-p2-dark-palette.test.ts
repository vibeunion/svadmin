import { describe, expect, it } from 'vitest';
import {
  DARK_SAFE_CHART_PALETTE,
  buildAdaptiveDarkChartConfig,
  buildChartThemeCss,
} from './components/chart-config.js';

describe('Horizon-10 P2: @svadmin/charts Adaptive Dark-Mode Categorical Palette (h10-10)', () => {
  it('builds dual-mode light/dark ChartConfig with elevated dark-surface categorical colors', () => {
    expect(DARK_SAFE_CHART_PALETTE.length).toBeGreaterThanOrEqual(8);
    const cfg = buildAdaptiveDarkChartConfig(['revenue', 'cost', 'margin'], {
      labels: { revenue: 'Revenue', cost: 'Cost', margin: 'Net Margin' },
    });
    expect(cfg['revenue']?.label).toBe('Revenue');
    expect(cfg['revenue']?.theme?.dark).toBe(DARK_SAFE_CHART_PALETTE[0]);
    expect(cfg['revenue']?.theme?.light).not.toBe(cfg['revenue']?.theme?.dark);

    const css = buildChartThemeCss('fin-q4', cfg);
    expect(css).toContain('[data-chart="fin-q4"]');
    expect(css).toContain('.dark [data-chart="fin-q4"]');
    expect(css).toContain(`--color-revenue: ${DARK_SAFE_CHART_PALETTE[0]};`);
  });
});
