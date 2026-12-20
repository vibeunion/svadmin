import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BaseRecord, GetListParams, GetListResult, GetOneParams, GetOneResult } from '@svadmin/core';
import { resetAccessControlProvider } from '@svadmin/core/permissions';
import { resetI18n } from '@svadmin/core/i18n';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import {
  createSurfaceParamController,
  validateSurfaceParamBindings,
  type SurfaceParamBindingsSpec,
} from './reactive-params.js';
import { validateSurfaceSpec } from './validation.js';
import type { SurfaceDataProvider, SurfacePolicy, SurfaceSpec } from './types.js';

const richDefinitions = createRichSurfaceDefinitions();
const richCatalog = createRichSurfaceCatalog();

const policy: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'region', 'amount'],
      filterFields: ['region'],
      sortFields: ['amount'],
      maxPageSize: 50,
    },
    regionBreakdown: {
      readFields: ['region', 'amount'],
      maxPageSize: 20,
    },
  },
};

const baseSpec: SurfaceSpec = {
  schemaVersion: 'surface/v1',
  catalogVersion: richCatalog.version,
  surfaceId: 'regional-command',
  title: 'Regional Operations',
  layout: { type: 'grid', columns: 12, gap: 'md' },
  dataSources: [
    { id: 'breakdownSrc', type: 'resource-list', resource: 'regionBreakdown', pageSize: 10 },
    { id: 'ordersSrc', type: 'resource-list', resource: 'orders', pageSize: 20 },
  ],
  widgets: [
    {
      id: 'notice',
      type: 'callout',
      placement: { columnSpan: 12 },
      props: {
        title: 'Live Drill-Down Active',
        body: 'Click a pie slice, switch tabs, or submit the filter form to update $params locally.',
        tone: 'info',
        badge: 'Reactive',
      },
    },
    {
      id: 'regionTabs',
      type: 'tabs-container',
      placement: { columnSpan: 6 },
      props: {
        title: 'Region Playbooks',
        defaultTab: 'APAC',
        tabs: [
          { key: 'APAC', label: 'Asia-Pacific', summary: 'Tokyo & Singapore primary clusters.', badge: '2' },
          { key: 'EU', label: 'Europe', summary: 'Frankfurt & Dublin sovereign clusters.', badge: '2' },
        ],
      },
    },
    {
      id: 'runbookCollapse',
      type: 'collapse-container',
      placement: { columnSpan: 6 },
      props: {
        title: 'Diagnostic Steps',
        accordion: true,
        panels: [
          { key: 'p1', title: 'Check Replication Lag', body: 'Ensure WAL lag stays below 50ms.', meta: 'Step 1' },
          { key: 'p2', title: 'Inspect Ingress Rate', body: 'Verify edge gateway RPS distribution.', meta: 'Step 2' },
        ],
      },
    },
    {
      id: 'sharePie',
      type: 'pie-chart',
      placement: { columnSpan: 5 },
      binding: { sourceId: 'breakdownSrc', pointer: '/items' },
      props: {
        title: 'Revenue by Region',
        labelField: 'region',
        valueField: 'amount',
        donut: true,
      },
    },
    {
      id: 'filterForm',
      type: 'surface-form',
      placement: { columnSpan: 7 },
      props: {
        title: 'Quick Region Override',
        submitLabel: 'Apply Filter',
        fields: [
          {
            name: 'regionInput',
            label: 'Target Region',
            kind: 'select',
            defaultValue: 'APAC',
            options: [
              { label: 'APAC', value: 'APAC' },
              { label: 'EU', value: 'EU' },
            ],
          },
        ],
      },
    },
    {
      id: 'ordersTable',
      type: 'resource-table',
      placement: { columnSpan: 12 },
      binding: { sourceId: 'ordersSrc', pointer: '/items' },
      props: {
        title: 'Filtered Orders',
        columns: [
          { field: 'customer', label: 'Customer' },
          { field: 'region', label: 'Region' },
          { field: 'amount', label: 'Amount', format: 'number' },
        ],
      },
    },
  ],
};

const paramBindings: SurfaceParamBindingsSpec = {
  params: [
    {
      name: 'regionFilter',
      kind: 'enum',
      label: 'Region',
      defaultValue: null,
      options: [null, 'APAC', 'EU'],
    },
  ],
  filters: [
    {
      sourceId: 'ordersSrc',
      field: 'region',
      operator: 'eq',
      paramName: 'regionFilter',
    },
  ],
  actions: [
    {
      widgetId: 'sharePie',
      event: 'select-record',
      paramMap: { region: 'regionFilter' },
    },
    {
      widgetId: 'regionTabs',
      event: 'select-record',
      paramMap: { tabKey: 'regionFilter' },
    },
    {
      widgetId: 'filterForm',
      event: 'submit-values',
      paramMap: { regionInput: 'regionFilter' },
    },
  ],
};

afterEach(() => {
  cleanup();
  resetAccessControlProvider();
  resetI18n();
});

describe('Surface Ecosystem Gap Closure V3 (Rich Container/Pie/Form Widgets & Cross-Widget paramActions)', () => {
  it('validates rich widget contracts and enforces readFields policy on pie-chart', () => {
    expect(validateSurfaceSpec(baseSpec, richDefinitions, policy).ok).toBe(true);

    // Unauthorized field in pie-chart must fail closed with field_denied
    const deniedPieSpec: SurfaceSpec = {
      ...baseSpec,
      widgets: baseSpec.widgets.map((w) =>
        w.id === 'sharePie'
          ? { ...w, props: { ...w.props, valueField: 'secretMargin' } }
          : w,
      ),
    };
    const deniedRes = validateSurfaceSpec(deniedPieSpec, richDefinitions, policy);
    expect(deniedRes.ok).toBe(false);
    if (!deniedRes.ok) {
      expect(deniedRes.issues[0]?.code).toBe('field_denied');
    }

    // Action binding pointing to unknown widget or unknown parameter is rejected
    const badBindingsIssues = validateSurfaceParamBindings(
      baseSpec,
      {
        ...paramBindings,
        actions: [{ widgetId: 'missingWidget', event: 'select-record', paramMap: { region: 'missingParam' } }],
      },
      policy,
    );
    expect(badBindingsIssues.length).toBeGreaterThanOrEqual(2);
  });

  it('updates SurfaceParamController via applyInteraction and re-resolves bound dataSource filters', () => {
    const ctrl = createSurfaceParamController({
      baseSpec,
      bindings: paramBindings,
      catalog: richDefinitions,
      policy,
    });

    expect(ctrl.getParams()['regionFilter']).toBeNull();

    const applied = ctrl.applyInteraction({
      type: 'select-record',
      surfaceId: 'regional-command',
      widgetId: 'sharePie',
      sourceId: 'breakdownSrc',
      record: { region: 'EU', amount: 4200 },
    });
    expect(applied?.ok).toBe(true);
    expect(ctrl.getParams()['regionFilter']).toBe('EU');

    const ordersSource = ctrl.getSpec().dataSources.find((s) => s.id === 'ordersSrc');
    expect(ordersSource && ordersSource.type === 'resource-list' ? ordersSource.filters : []).toEqual([
      { field: 'region', operator: 'eq', value: 'EU' },
    ]);
  });

  it('renders Callout, Tabs, Collapse, PieChart, and SurfaceForm and drills down into $params on click/submit', async () => {
    const ordersDataset = [
      { id: '1', customer: 'Sakura Corp', region: 'APAC', amount: 1800 },
      { id: '2', customer: 'Nordic Cloud', region: 'EU', amount: 2400 },
    ];
    const getListSpy = vi.fn(async <TData extends BaseRecord = BaseRecord>(params: GetListParams): Promise<GetListResult<TData>> => {
      if (params.resource === 'regionBreakdown') {
        return {
          data: [
            { region: 'APAC', amount: 1800 },
            { region: 'EU', amount: 2400 },
          ] as unknown as TData[],
          total: 2,
        };
      }
      const regionEq = params.filters?.find((f) => 'field' in f && f.field === 'region')?.value;
      const filtered = typeof regionEq === 'string'
        ? ordersDataset.filter((row) => row.region === regionEq)
        : ordersDataset;
      return {
        data: filtered as unknown as TData[],
        total: filtered.length,
      };
    });

    const provider: SurfaceDataProvider = {
      getList: getListSpy,
      async getOne<TData extends BaseRecord = BaseRecord>(_p: GetOneParams): Promise<GetOneResult<TData>> {
        return { data: { id: '1' } as unknown as TData };
      },
    };
    const onParamChange = vi.fn();

    const view = render(SurfaceRenderer, {
      spec: baseSpec,
      policy,
      catalog: richCatalog,
      dataProvider: provider,
      paramBindings,
      onParamChange,
    });

    expect(await screen.findByText('Live Drill-Down Active')).not.toBeNull();
    expect(await screen.findByText('Sakura Corp')).not.toBeNull();
    expect(screen.getByText('Nordic Cloud')).not.toBeNull();

    // 1. Click EU slice button in PieChartWidget -> filters ordersTable down to EU ("Nordic Cloud" only)!
    const euSliceBtn = await waitFor(() => {
      const btn = view.container.querySelector<HTMLButtonElement>('button[data-pie-slice="EU"]');
      expect(btn).not.toBeNull();
      return btn;
    });
    if (euSliceBtn) {
      await fireEvent.click(euSliceBtn);
    }
    await waitFor(() => expect(onParamChange).toHaveBeenLastCalledWith({ regionFilter: 'EU' }));
    await waitFor(() => expect(screen.queryByText('Sakura Corp')).toBeNull());
    expect(screen.getByText('Nordic Cloud')).not.toBeNull();

    // 2. Submit SurfaceFormWidget (default 'APAC') -> filters ordersTable to APAC ("Sakura Corp" only)!
    const submitBtn = view.container.querySelector<HTMLButtonElement>('button[data-surface-form-submit]');
    expect(submitBtn).not.toBeNull();
    if (submitBtn) {
      await fireEvent.click(submitBtn);
    }
    await waitFor(() => expect(onParamChange).toHaveBeenLastCalledWith({ regionFilter: 'APAC' }));
    await waitFor(() => expect(screen.queryByText('Nordic Cloud')).toBeNull());
    expect(screen.getByText('Sakura Corp')).not.toBeNull();

    // 3. Switch TabsContainerWidget to EU tab -> updates $params back to EU!
    const euTab = view.container.querySelector<HTMLButtonElement>('button[data-surface-tab="EU"]');
    expect(euTab).not.toBeNull();
    if (euTab) {
      await fireEvent.click(euTab);
    }
    await waitFor(() => expect(onParamChange).toHaveBeenLastCalledWith({ regionFilter: 'EU' }));

    // 4. Accordion CollapseContainerWidget toggles panel open state cleanly
    const step2Trigger = screen.getByRole('button', { name: /Inspect Ingress Rate/i });
    await fireEvent.click(step2Trigger);
    expect(screen.getByText('Verify edge gateway RPS distribution.')).not.toBeNull();
  });
});
