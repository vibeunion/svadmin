import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import ConversionFunnel, { type FunnelStageItem } from './ConversionFunnel.svelte';
import SankeyChart, { type SankeyNode, type SankeyLink } from './SankeyChart.svelte';

describe('FunnelChart and SankeyChart suite', () => {
  it('renders FunnelChart with conversion stages and computes dropoff rates', () => {
    const stages: FunnelStageItem[] = [
      { id: '1', label: '线索访问', value: 1000 },
      { id: '2', label: '注册咨询', value: 600 },
      { id: '3', label: '成单签署', value: 300 },
    ];

    const onSelect = vi.fn();
    const view = renderWithI18n(ConversionFunnel, {
      stages,
      title: '销售漏斗',
      onSelectStage: onSelect,
    }, 'zh-CN');

    expect(view.container.textContent).toContain('销售漏斗');
    expect(view.container.textContent).toContain('线索访问');
    expect(view.container.textContent).toContain('1,000');
    expect(view.container.textContent).toContain('100%');
    expect(view.container.textContent).toContain('600');
    expect(view.container.textContent).toContain('60%');
    expect(view.container.textContent).toContain('40% 流失');
    expect(view.container.textContent).toContain('30%');
  });

  it('supports borderless embedded mode and handles non-monotonic stage expansion cleanly', () => {
    const stages: FunnelStageItem[] = [
      { id: '1', label: '空间高标', value: 2 },
      { id: '2', label: '首板涨停池', value: 25 },
    ];

    const view = renderWithI18n(ConversionFunnel, {
      stages,
      bordered: false,
    }, 'zh-CN');

    const root = view.container.querySelector('[data-svadmin-component="ConversionFunnel"]');
    expect(root?.getAttribute('data-bordered')).toBe('false');
    expect(root?.className).not.toContain('border-border');
    expect(view.container.textContent).not.toContain('-0%');
    expect(view.container.textContent).toContain('增长');
  });

  it('renders real SVG SankeyChart with Bezier ribbons, hover tooltips, node click, and empty state', async () => {
    const nodes: SankeyNode[] = [
      { id: 'organic', label: '自然搜索', value: 500 },
      { id: 'paid', label: '广告推广', value: 300 },
      { id: 'home', label: '首页落地' },
      { id: 'pricing', label: '定价页' },
    ];
    const links: SankeyLink[] = [
      { source: '自然搜索', target: '首页落地', value: 350 },
      { source: '广告推广', target: '定价页', value: 200 },
    ];
    const onSelectNode = vi.fn();

    const view = renderWithI18n(SankeyChart, {
      nodes,
      links,
      title: '用户来源流向',
      onSelectNode,
    }, 'zh-CN');

    expect(view.container.textContent).toContain('用户来源流向');
    expect(view.container.textContent).toContain('自然搜索');
    expect(view.container.textContent).toContain('广告推广');
    expect(view.container.querySelector('[data-sankey-svg]')).toBeTruthy();

    const ribbonPaths = view.container.querySelectorAll('[data-sankey-link]');
    expect(ribbonPaths.length).toBe(2);
    const firstRibbon = ribbonPaths[0];
    if (firstRibbon) await fireEvent.mouseEnter(firstRibbon);
    const tip = view.container.querySelector('[data-sankey-tooltip]');
    expect(tip?.textContent).toContain('自然搜索');
    expect(tip?.textContent).toContain('350');

    const organicNode = view.container.querySelector('[data-sankey-node="organic"]');
    expect(organicNode).toBeTruthy();
    if (organicNode) await fireEvent.click(organicNode);
    expect(onSelectNode).toHaveBeenCalledWith(expect.objectContaining({ id: 'organic' }));

    const emptyView = renderWithI18n(SankeyChart, { nodes: [], links: [] }, 'en');
    expect(emptyView.container.querySelector('[data-sankey-empty]')).toBeTruthy();
  });
});
