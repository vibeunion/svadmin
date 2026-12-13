import { render, screen } from '@testing-library/svelte';
import { describe, expect, test } from 'vitest';
import type { BaseRecord, GetListParams, GetListResult, GetOneParams, GetOneResult } from '@svadmin/core';
import { defaultSurfaceCatalog } from './catalog.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { createSurfaceDslStream } from './dsl.js';
import type { SurfaceDataProvider, SurfacePolicy } from './types.js';

const policy: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'amount'],
      maxPageSize: 25,
    },
  },
};

const provider: SurfaceDataProvider = {
  async getList<TData extends BaseRecord = BaseRecord>(_params: GetListParams): Promise<GetListResult<TData>> {
    return {
      data: [{ id: 1, customer: 'Acme', amount: 120 }] as unknown as TData[],
      total: 1,
    };
  },
  async getOne<TData extends BaseRecord = BaseRecord>(_params: GetOneParams): Promise<GetOneResult<TData>> {
    return { data: { id: 1 } as unknown as TData };
  },
};

describe('SurfaceRenderer progressive pending skeleton slots', () => {
  test('renders pending skeleton slots in exact root order alongside resolved widgets', async () => {
    const stream = createSurfaceDslStream({ catalog: defaultSurfaceCatalog, policy });
    stream.push('root = Surface("orders", "Live Orders", [ordersSrc], [firstPending, readyKpi, lastPending], "md")\n');
    stream.push('ordersSrc = Source({"id":"orders","type":"resource-list","resource":"orders","pageSize":10})\n');
    const step = stream.push(
      'readyKpi = Metric("kpi-ready", {"label":"Orders","format":"number"}, {"sourceId":"orders","pointer":"/total"}, 4)\n',
    );

    expect(step.ok).toBe(true);
    if (!step.ok || step.action !== 'propose' || !step.preview) {
      throw new Error('Expected progressive preview');
    }

    const { container } = render(SurfaceRenderer, {
      spec: step.preview,
      policy,
      catalog: defaultSurfaceCatalog,
      dataProvider: provider,
      pendingWidgets: step.pendingWidgets,
      locale: 'zh-CN',
    });

    expect(screen.getByTestId('surface-pending-firstPending')).not.toBeNull();
    expect(screen.getByTestId('surface-widget-kpi-ready')).not.toBeNull();
    expect(screen.getByTestId('surface-pending-lastPending')).not.toBeNull();

    const gridChildren = [...container.querySelectorAll('.surface-grid > .surface-widget')];
    expect(gridChildren.map((el) => el.getAttribute('data-testid'))).toEqual([
      'surface-pending-firstPending',
      'surface-widget-kpi-ready',
      'surface-pending-lastPending',
    ]);
  });
});
