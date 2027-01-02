import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import type { DataProvider, GetListParams, GetOneParams } from '@svadmin/core/kernel';
import type { GpuiSurfaceLikeSpec } from '../surface-types.js';
import { deriveGpuiPalette } from '../theme.js';
import GpuiSurfaceRenderer from './GpuiSurfaceRenderer.svelte';

describe('GpuiSurfaceRenderer', () => {
  it('renders data sources, nested stacks, and updates visibleWhen via controlled params', async () => {
    const getList = vi.fn(async (_params: GetListParams) => ({
      data: [
        { id: '1', customer: 'Acme Corp', amount: 1200 },
        { id: '2', customer: 'Globex', amount: 450 },
      ],
      total: 2,
    }));
    const getOne = vi.fn(async (_params: GetOneParams) => ({
      data: { id: 'summary-1', owner: 'Alice Chen', region: 'APAC' },
    }));
    const provider: Pick<DataProvider, 'getList' | 'getOne'> = { getList, getOne };

    const spec: GpuiSurfaceLikeSpec = {
      schemaVersion: 'surface/v1',
      catalogVersion: '1.0.0',
      surfaceId: 'ops-overview',
      title: 'Ops Overview',
      layout: { type: 'grid', columns: 12, gap: 'md' },
      dataSources: [
        { id: 'orders', type: 'resource-list', resource: 'orders', pageSize: 10 },
        { id: 'summary', type: 'resource-one', resource: 'summaries', recordId: 'summary-1' },
      ],
      widgets: [
        {
          id: 'top-row',
          type: 'stack-container',
          props: { direction: 'row', widgetIds: ['total-kpi', 'admin-note', 'threshold-note'] },
        },
        {
          id: 'total-kpi',
          type: 'metric',
          props: { label: 'Total Orders' },
          binding: { sourceId: 'orders', pointer: '/total' },
          placement: { columnSpan: 4 },
        },
        {
          id: 'admin-note',
          type: 'callout',
          props: { title: 'Admin Alert', content: 'Elevated approval queue.' },
          placement: { columnSpan: 4 },
          visibleWhen: { param: 'showAlert', operator: 'truthy' },
        },
        {
          id: 'threshold-note',
          type: 'callout',
          props: { title: 'Score Gate', content: 'High priority score.' },
          placement: { columnSpan: 4 },
          visibleWhen: { param: 'minScore', operator: 'gte', value: 10 },
        },
        {
          id: 'orders-table',
          type: 'data-table',
          props: {
            title: 'Recent Orders',
            columns: [
              { key: 'customer', label: 'Customer' },
              { key: 'amount', label: 'Amount' },
            ],
          },
          binding: { sourceId: 'orders', pointer: '/items' },
          placement: { columnSpan: 8 },
        },
        {
          id: 'owner-detail',
          type: 'key-value',
          props: {
            title: 'Owner',
            fields: [
              { key: 'owner', label: 'Lead' },
              { key: 'region', label: 'Region' },
            ],
          },
          binding: { sourceId: 'summary' },
          placement: { columnSpan: 4 },
        },
      ],
    };

    render(GpuiSurfaceRenderer, {
      spec,
      dataProvider: provider,
      initialParams: { showAlert: true, minScore: 12 },
      palette: deriveGpuiPalette('light', 'indigo'),
    });

    expect(screen.getByTestId('gpui-surface-title').textContent?.trim()).toBe('Ops Overview');
    expect(screen.getByTestId('gpui-surface-widget-admin-note')).toBeTruthy();
    expect(screen.getByTestId('gpui-surface-widget-threshold-note')).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText('Acme Corp')).toBeTruthy();
      expect(screen.getByText('Alice Chen')).toBeTruthy();
      expect(screen.getByTestId('gpui-surface-widget-total-kpi').textContent).toContain('2');
    });

    // Toggle visibleWhen param off through controlled button (no bind:value)
    await fireEvent.click(screen.getByTestId('gpui-surface-param-showAlert'));
    await fireEvent.input(screen.getByTestId('gpui-surface-param-minScore'), { target: { value: '5' } });
    await waitFor(() => {
      expect(screen.queryByTestId('gpui-surface-widget-admin-note')).toBeNull();
      expect(screen.queryByTestId('gpui-surface-widget-threshold-note')).toBeNull();
    });
    await fireEvent.input(screen.getByTestId('gpui-surface-param-minScore'), { target: { value: '15' } });
    await waitFor(() => {
      expect(screen.getByTestId('gpui-surface-widget-threshold-note')).toBeTruthy();
    });

    expect(getList).toHaveBeenCalledTimes(1);
    expect(getOne).toHaveBeenCalledTimes(1);
  });
});
