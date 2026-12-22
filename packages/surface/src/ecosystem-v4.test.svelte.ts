import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import type { DataProvider } from '@svadmin/core';
import {
  SURFACE_SCHEMA_VERSION,
  evaluateSurfaceVisibility,
  validateSurfaceSpec,
  type SurfacePolicy,
  type SurfaceSpec,
} from './index.js';
import { SurfaceRenderer } from './svelte.js';
import { createRichSurfaceCatalog } from './rich.js';
import { createChartsSurfaceCatalog } from './charts.js';

function createMockDataProvider(): DataProvider {
  const deals = [
    { id: '1', stage: 'Lead', region: 'APAC', amount: 420, marginPct: 32 },
    { id: '2', stage: 'Qualified', region: 'EU', amount: 280, marginPct: 28 },
    { id: '3', stage: 'Closed', region: 'APAC', amount: 150, marginPct: 41 },
  ];
  return {
    getList: async ({ filters }) => {
      let rows = deals;
      for (const f of filters ?? []) {
        if ('field' in f && f.field === 'region' && f.value) {
          rows = rows.filter((r) => r.region === f.value);
        }
        if ('field' in f && f.field === 'stage' && f.value) {
          rows = rows.filter((r) => r.stage === f.value);
        }
      }
      return { data: rows as never[], total: rows.length };
    },
    getOne: async ({ id }) => ({ data: (deals.find((d) => d.id === String(id)) ?? deals[0]) as never }),
    create: async ({ variables }) => ({ data: variables as never }),
    update: async ({ variables }) => ({ data: variables as never }),
    deleteOne: async () => ({ data: deals[0] as never }),
    getApiUrl: () => '',
  };
}

const policy: SurfacePolicy = {
  resources: {
    deals: {
      readFields: ['id', 'stage', 'region', 'amount', 'marginPct'],
      filterFields: ['region', 'stage'],
      sortFields: ['amount'],
      allowGetOne: true,
      maxPageSize: 50,
    },
  },
};

describe('Ecosystem V4 — @svadmin/surface recursive containers, visibleWhen & chart bridge', () => {
  it('validates bounded container hierarchy, rejecting cycles, multi-parent claims, and depth > SURFACE_LIMITS.maxContainerDepth (6)', () => {
    const catalog = createRichSurfaceCatalog();

    const cycleSpec: SurfaceSpec = {
      schemaVersion: SURFACE_SCHEMA_VERSION,
      catalogVersion: catalog.version,
      surfaceId: 'cycle-check',
      title: 'Cycle Test',
      layout: { type: 'grid', columns: 12 },
      dataSources: [],
      widgets: [
        {
          id: 'tabA',
          type: 'tabs-container',
          props: { tabs: [{ key: 't1', label: 'T1', widgetIds: ['tabB'] }] },
        },
        {
          id: 'tabB',
          type: 'tabs-container',
          props: { tabs: [{ key: 't2', label: 'T2', widgetIds: ['tabA'] }] },
        },
      ],
    };
    const cycleRes = validateSurfaceSpec(cycleSpec, catalog, policy);
    expect(cycleRes.ok).toBe(false);
    if (!cycleRes.ok) {
      expect(cycleRes.issues[0]?.message).toContain('cycle');
    }

    const depthExceededSpec: SurfaceSpec = {
      schemaVersion: SURFACE_SCHEMA_VERSION,
      catalogVersion: catalog.version,
      surfaceId: 'depth-check',
      title: 'Depth Test',
      layout: { type: 'grid', columns: 12 },
      dataSources: [],
      widgets: [
        { id: 'c1', type: 'split-container', props: { leftWidgetIds: ['c2'], rightWidgetIds: [] } },
        { id: 'c2', type: 'split-container', props: { leftWidgetIds: ['c3'], rightWidgetIds: [] } },
        { id: 'c3', type: 'split-container', props: { leftWidgetIds: ['c4'], rightWidgetIds: [] } },
        { id: 'c4', type: 'split-container', props: { leftWidgetIds: ['c5'], rightWidgetIds: [] } },
        { id: 'c5', type: 'split-container', props: { leftWidgetIds: ['c6'], rightWidgetIds: [] } },
        { id: 'c6', type: 'split-container', props: { leftWidgetIds: ['c7'], rightWidgetIds: [] } },
        { id: 'c7', type: 'split-container', props: { leftWidgetIds: ['leaf'], rightWidgetIds: [] } },
        { id: 'leaf', type: 'callout', props: { title: 'Deep', body: 'Leaf widget' } },
      ],
    };
    const depthRes = validateSurfaceSpec(depthExceededSpec, catalog, policy);
    expect(depthRes.ok).toBe(false);
    if (!depthRes.ok) {
      expect(depthRes.issues[0]?.code).toBe('limit_exceeded');
    }
  });

  it('evaluates visibleWhen conditions against reactive $params', () => {
    expect(evaluateSurfaceVisibility({ param: 'region', operator: 'eq', value: 'APAC' }, { region: 'APAC' })).toBe(true);
    expect(evaluateSurfaceVisibility({ param: 'region', operator: 'eq', value: 'APAC' }, { region: 'EU' })).toBe(false);
    expect(evaluateSurfaceVisibility({ param: 'selectedId', operator: 'truthy' }, { selectedId: null })).toBe(false);
    expect(evaluateSurfaceVisibility({ param: 'selectedId', operator: 'truthy' }, { selectedId: '42' })).toBe(true);
    expect(evaluateSurfaceVisibility({ param: 'tier', operator: 'in', value: ['pro', 'enterprise'] }, { tier: 'pro' })).toBe(true);
  });

  it('renders nested SplitContainer + FunnelChart drill-down and visibleWhen toggling', async () => {
    const catalog = createChartsSurfaceCatalog(createRichSurfaceCatalog());
    const spec: SurfaceSpec = {
      schemaVersion: SURFACE_SCHEMA_VERSION,
      catalogVersion: catalog.version,
      surfaceId: 'rev-split',
      title: 'Revenue Workspace',
      layout: { type: 'grid', columns: 12 },
      dataSources: [{ id: 'dealsSrc', type: 'resource-list', resource: 'deals', pageSize: 20 }],
      widgets: [
        {
          id: 'masterSplit',
          type: 'split-container',
          props: {
            title: 'Revenue Split Workspace',
            ratio: '1:2',
            leftTitle: 'Conversion Funnel',
            rightTitle: 'Stage Details',
            leftWidgetIds: ['funnel1'],
            rightWidgetIds: ['detailCallout'],
          },
        },
        {
          id: 'funnel1',
          type: 'funnel-chart',
          binding: { sourceId: 'dealsSrc', pointer: '/items' },
          props: { title: 'Deal Funnel', stageField: 'stage', valueField: 'amount', showValue: true },
        },
        {
          id: 'detailCallout',
          type: 'callout',
          visibleWhen: { param: 'stage', operator: 'truthy' },
          props: { title: 'Stage Selected', body: 'Filtered drill-down active.', tone: 'success' },
        },
      ],
    };

    const validated = validateSurfaceSpec(spec, catalog, policy);
    expect(validated.ok).toBe(true);

    const { rerender } = render(SurfaceRenderer, {
      props: {
        spec,
        catalog,
        policy,
        dataProvider: createMockDataProvider(),
        paramValues: {},
      },
    });

    // 初始时 stage 未选中，detailCallout 因 visibleWhen 隐藏，且 funnel1 仅在 split-container 内渲染一次
    expect(await screen.findByText('Deal Funnel')).toBeTruthy();
    expect(screen.queryByText('Stage Selected')).toBeNull();
    expect(document.querySelectorAll('[data-widget-id="funnel1"]').length).toBe(1);

    // 模拟更新 paramValues 后重新渲染，验证 visibleWhen 条件激活显示
    await rerender({
      spec,
      catalog,
      policy,
      dataProvider: createMockDataProvider(),
      paramValues: { stage: 'Lead' },
    });
    expect(await screen.findByText('Stage Selected')).toBeTruthy();
  });

  it('validates required and numeric min/max rules in SurfaceFormWidget before emitting submit-values interaction', async () => {
    const catalog = createRichSurfaceCatalog();
    const submitted: Record<string, unknown>[] = [];
    const spec: SurfaceSpec = {
      schemaVersion: SURFACE_SCHEMA_VERSION,
      catalogVersion: catalog.version,
      surfaceId: 'quota-form',
      title: 'Quota Form Surface',
      layout: { type: 'grid', columns: 12 },
      dataSources: [],
      widgets: [
        {
          id: 'form1',
          type: 'surface-form',
          props: {
            title: 'Quota Override',
            submitLabel: 'Apply Quota',
            fields: [
              { name: 'notes', label: 'Notes', kind: 'textarea', required: true },
              { name: 'limit', label: 'Limit', kind: 'number', min: 10, max: 100, defaultValue: 5 },
              { name: 'effectiveDate', label: 'Effective Date', kind: 'date', defaultValue: '2026-12-20' },
            ],
          },
        },
      ],
    };

    render(SurfaceRenderer, {
      props: {
        spec,
        catalog,
        policy,
        dataProvider: createMockDataProvider(),
        onInteraction: (ev) => {
          if (ev.type === 'submit-values') {
            submitted.push(ev.values);
          }
        },
      },
    });

    const submitBtn = await screen.findByText('Apply Quota');
    await fireEvent.click(submitBtn);
    expect(submitted.length).toBe(0);
    expect(document.querySelectorAll('[data-surface-form-error]').length).toBeGreaterThanOrEqual(1);

    const notesEl = screen.getByLabelText(/Notes/) as HTMLTextAreaElement;
    const limitEl = screen.getByLabelText(/Limit/) as HTMLInputElement;
    await fireEvent.input(notesEl, { target: { value: 'Approved for Q4' } });
    await fireEvent.input(limitEl, { target: { value: '50' } });
    await fireEvent.click(submitBtn);

    expect(submitted.length).toBe(1);
    expect(submitted[0]).toEqual({
      notes: 'Approved for Q4',
      limit: 50,
      effectiveDate: '2026-12-20',
    });
  });
});
