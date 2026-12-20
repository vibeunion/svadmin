import { render, fireEvent } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { createBusinessSurfaceCatalog } from './business.js';
import { createBusinessSurfaceDefinitions } from './business-definitions.js';
import { createChartsSurfaceDefinitions } from './charts-definitions.js';
import { createChartsSurfaceCatalog } from './charts.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import { createRichSurfaceCatalog } from './rich.js';
import {
  applySurfaceSurgicalPatch,
  buildSurgicalWidgetContext,
  createSurfaceCheckpointTimeline,
  extractWidgetMentions,
} from './surgical-patch.js';
import type { SurfacePolicy, SurfaceSpec } from './types.js';

const FULL_CATALOG = createChartsSurfaceDefinitions(
  createRichSurfaceDefinitions(createBusinessSurfaceDefinitions()),
);
const FULL_RENDER_CATALOG = createChartsSurfaceCatalog(
  createRichSurfaceCatalog(createBusinessSurfaceCatalog()),
);

const POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'month', 'stage', 'amount', 'marginPct'],
      filterFields: ['stage'],
      sortFields: ['amount'],
      maxPageSize: 50,
    },
  },
};

const BASE_SPEC: SurfaceSpec = {
  schemaVersion: 'surface/v1',
  catalogVersion: FULL_CATALOG.version,
  surfaceId: 'v6_surgical_cockpit',
  title: 'V6 Surgical Operations Cockpit',
  layout: { type: 'grid', columns: 12, gap: 'md' },
  dataSources: [
    {
      id: 'orders_src',
      type: 'resource-list',
      resource: 'orders',
      pageSize: 20,
    },
  ],
  widgets: [
    {
      id: 'kpi_orders',
      type: 'metric',
      binding: { sourceId: 'orders_src', pointer: '/total' },
      placement: { columnSpan: 4 },
      props: { label: 'Total Orders', format: 'number', tone: 'info' },
    },
    {
      id: 'rev_funnel',
      type: 'funnel-chart',
      binding: { sourceId: 'orders_src', pointer: '/items' },
      placement: { columnSpan: 8 },
      props: { title: 'Revenue Funnel', stageField: 'stage', valueField: 'amount', showValue: true },
    },
  ],
};

describe('SVAdmin V6 @svadmin/surface Point-and-Ask & Surgical Widget Patch', () => {
  it('extracts @widget:<id> mentions, applies surgical in-place widget patch with Fail-Closed RBAC check, and supports checkpoint rollback', () => {
    const parsed = extractWidgetMentions(
      '把 @widget:rev_funnel 替换为双轴营收利润趋势图，保持 @widget:kpi_orders 不变',
    );
    expect(parsed.widgetIds).toEqual(['rev_funnel', 'kpi_orders']);
    expect(parsed.cleanedPrompt).toBe('把 替换为双轴营收利润趋势图，保持 不变');

    const ctx = buildSurgicalWidgetContext(BASE_SPEC, 'rev_funnel');
    expect(ctx?.targetWidget.type).toBe('funnel-chart');
    expect(ctx?.boundSource?.id).toBe('orders_src');
    expect(ctx?.siblingWidgetIds).toEqual(['kpi_orders']);

    const timeline = createSurfaceCheckpointTimeline(BASE_SPEC, 'Initial V1');

    // 1. 合法手术刀式替换：仅将 rev_funnel 原地升级为 dual-axes-chart，保持 kpi_orders 位置与属性零扰动
    const patchRes = applySurfaceSurgicalPatch({
      baseSpec: timeline.current.spec,
      catalog: FULL_CATALOG,
      policy: POLICY,
      patch: {
        targetWidgetId: 'rev_funnel',
        nextType: 'dual-axes-chart',
        props: {
          title: 'Orders vs Margin %',
          xField: 'month',
          barField: 'amount',
          lineField: 'marginPct',
        },
      },
    });
    expect(patchRes.ok).toBe(true);
    if (!patchRes.ok) return;
    expect(patchRes.spec.widgets.map((w) => w.id)).toEqual(['kpi_orders', 'rev_funnel']);
    expect(patchRes.updatedWidget.type).toBe('dual-axes-chart');

    const cp1 = timeline.commit(patchRes.spec, 'Patch rev_funnel -> dual-axes-chart', 'rev_funnel');
    expect(cp1.revision).toBe(1);
    expect(timeline.canUndo).toBe(true);

    // 2. 越权字段（secretCost 未在 policy.readFields 授权）必须 Fail-Closed 拦截，绝不污染当前版本
    const deniedRes = applySurfaceSurgicalPatch({
      baseSpec: timeline.current.spec,
      catalog: FULL_CATALOG,
      policy: POLICY,
      patch: {
        targetWidgetId: 'rev_funnel',
        nextType: 'bar-chart',
        props: {
          title: 'Leaked Cost',
          labelField: 'month',
          valueField: 'secretCost',
        },
      },
    });
    expect(deniedRes.ok).toBe(false);
    if (!deniedRes.ok) {
      expect(deniedRes.code).toBe('validation_failed');
      expect(deniedRes.message).toMatch(/field_denied/u);
    }

    // 3. 检查点一键回滚至 cp-0
    const rolledBack = timeline.rollbackTo('cp-0');
    expect(rolledBack?.spec.widgets[1]?.type).toBe('funnel-chart');
  });

  it('renders @widget:<id> Point-and-Ask chips in SurfaceRenderer inspectMode and emits onInspectWidget', async () => {
    const onInspect = vi.fn();
    const { getByTestId } = render(SurfaceRenderer, {
      props: {
        spec: BASE_SPEC,
        policy: POLICY,
        catalog: FULL_RENDER_CATALOG,
        inspectMode: true,
        selectedWidgetId: 'rev_funnel',
        onInspectWidget: onInspect,
      },
    });

    const widgetCell = getByTestId('surface-widget-rev_funnel');
    expect(widgetCell.getAttribute('data-surface-inspectable')).toBe('true');
    expect(widgetCell.getAttribute('data-surface-inspected')).toBe('true');

    const chipBtn = getByTestId('surface-inspect-btn-kpi_orders');
    expect(chipBtn.textContent).toBe('@widget:kpi_orders');
    await fireEvent.click(chipBtn);

    expect(onInspect).toHaveBeenCalledTimes(1);
    expect(onInspect.mock.calls[0]?.[0]).toMatchObject({
      widgetId: 'kpi_orders',
      widgetType: 'metric',
      mentionToken: '@widget:kpi_orders',
    });
  });
});
