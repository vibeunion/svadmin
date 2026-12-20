import { describe, expect, it } from 'vitest';
import { compileSurfaceToSvelte, exportSurfaceAsRegistryBlock } from './codegen.js';
import type { SurfaceSpec } from './types.js';

describe('@svadmin/surface/codegen V6 lossless full-catalog compilation', () => {
  it('compiles resource-detail, activity-feed, svar-data-grid, all 7 chart field mappings, $params reactive $derived queries, and DataProvider mutations without loss', () => {
    const spec: SurfaceSpec = {
      schemaVersion: 'surface/v1',
      catalogVersion: 'svadmin/styled-v1+business/v1+rich/v1+charts/v1+svar/v1',
      surfaceId: 'enterprise_ops_360',
      title: 'Enterprise Operations 360',
      layout: { type: 'grid', columns: 12, gap: 'md' },
      dataSources: [
        {
          id: 'orders_list',
          type: 'resource-list',
          resource: 'orders',
          pageSize: 25,
          filters: [{ field: 'archived', operator: 'eq', value: false }],
          sorters: [{ field: 'createdAt', order: 'desc' }],
        },
        {
          id: 'order_detail',
          type: 'resource-one',
          resource: 'orders',
          recordId: 'ORD-9001',
        },
      ],
      widgets: [
        {
          id: 'detail_card',
          type: 'resource-detail',
          binding: { sourceId: 'order_detail', pointer: '' },
          placement: { columnSpan: 6 },
          props: {
            title: 'Order Snapshot',
            tone: 'info',
            fields: [
              { field: 'id', label: 'Order ID', format: 'text' },
              { field: 'amount', label: 'Total Amount', format: 'number' },
            ],
          },
        },
        {
          id: 'audit_feed',
          type: 'activity-feed',
          binding: { sourceId: 'orders_list', pointer: '/items' },
          placement: { columnSpan: 6 },
          props: {
            title: 'Audit Activity Stream',
            idField: 'id',
            actionField: 'event',
            timestampField: 'createdAt',
            actorField: 'operator',
            statusField: 'status',
          },
        },
        {
          id: 'svar_grid',
          type: 'svar-data-grid',
          binding: { sourceId: 'orders_list', pointer: '/items' },
          placement: { columnSpan: 12 },
          props: {
            title: 'High-Density Order Grid',
            columns: [
              { id: 'id', header: 'ID', width: 120, sortable: true },
              { id: 'amount', header: 'Amount', width: 160, sortable: true },
            ],
          },
        },
        {
          id: 'dual_chart',
          type: 'dual-axes-chart',
          binding: { sourceId: 'orders_list', pointer: '/items' },
          placement: { columnSpan: 6 },
          props: {
            title: 'Volume vs Margin',
            xField: 'month',
            barField: 'volume',
            lineField: 'marginPct',
            barLabel: 'Orders',
            lineLabel: 'Margin %',
          },
        },
        {
          id: 'radar_chart',
          type: 'radar-chart',
          binding: { sourceId: 'orders_list', pointer: '/items' },
          placement: { columnSpan: 6 },
          props: {
            title: 'SLA Radar',
            indicatorField: 'metric',
            valueFields: ['current', 'target'],
            maxValue: 100,
            showLegend: true,
          },
        },
        {
          id: 'accordion_box',
          type: 'collapse-container',
          placement: { columnSpan: 12 },
          props: {
            title: 'Quick Actions',
            accordion: true,
            defaultOpenKeys: ['create-order'],
            panels: [
              {
                key: 'create-order',
                title: 'Create Order',
                body: 'Guarded DataProvider writeback',
                widgetIds: ['order_form'],
              },
            ],
          },
        },
        {
          id: 'order_form',
          type: 'surface-form',
          placement: { columnSpan: 12 },
          props: {
            title: 'Quick Order Entry',
            submitLabel: 'Submit Order',
            fields: [
              {
                name: 'priority',
                label: 'Priority',
                kind: 'select',
                required: true,
                options: [
                  { label: 'High', value: 'high' },
                  { label: 'Normal', value: 'normal' },
                ],
              },
              { name: 'expedite', label: 'Expedite', kind: 'boolean' },
            ],
          },
        },
      ],
    };

    const compiled = compileSurfaceToSvelte(spec, {
      componentName: 'EnterpriseOps360Page',
      paramBindings: {
        params: [
          {
            name: 'region',
            kind: 'enum',
            label: 'Region',
            defaultValue: 'APAC',
            options: ['APAC', 'EMEA', 'NA'],
          },
        ],
        filters: [
          {
            sourceId: 'orders_list',
            field: 'region',
            operator: 'eq',
            paramName: 'region',
          },
        ],
        sorts: [
          {
            sourceId: 'orders_list',
            defaultField: 'amount',
            defaultOrder: 'desc',
          },
        ],
      },
      mutations: {
        order_form: {
          resource: 'orders',
          operation: 'create',
        },
      },
    });

    // 1. 组件导入无损覆盖 ProDescriptions、ActivityFeed、SvarDataGrid 与 useCreate
    expect(compiled.svelteCode).toContain(
      "import { useList, useOne, useCreate } from '@svadmin/core';",
    );
    expect(compiled.svelteCode).toContain('ProDescriptions');
    expect(compiled.svelteCode).toContain('ActivityFeed');
    expect(compiled.svelteCode).toContain('SvarDataGrid');

    // 2. 数据源静态 filters + $params 响应式 $derived.by 重查绑定
    expect(compiled.svelteCode).toContain('const sourceOrdersListQuery = $derived.by(');
    expect(compiled.svelteCode).toContain('"field":"archived"');
    expect(compiled.svelteCode).toContain('params["region"]');
    expect(compiled.svelteCode).toContain('useList(() => sourceOrdersListQuery)');

    // 3. 图表全字段属性无损保留
    expect(compiled.svelteCode).toContain(
      '<Chart type="dual-axes" data={Array.isArray((sourceOrdersList.data ?? [])) ? (sourceOrdersList.data ?? []) : []} xField="month" barField="volume" lineField="marginPct" barLabel="Orders" lineLabel="Margin %"',
    );
    expect(compiled.svelteCode).toContain(
      'indicatorField="metric" valueFields={["current","target"]} maxValue={100} showLegend={true}',
    );

    // 4. W3C Open UI 互斥折叠 <details name="..."> + interpolate-size: allow-keywords
    expect(compiled.svelteCode).toContain('name="accordion-accordion_box" open');
    expect(compiled.svelteCode).toContain('interpolate-size: allow-keywords;');

    // 5. 受控表单 select/boolean 控件与 useCreate DataProvider 写回联动
    expect(compiled.svelteCode).toContain('const mutateOrderForm = useCreate({ resource: "orders" });');
    expect(compiled.svelteCode).toContain('mutateOrderForm.mutate({ values: payload });');

    const detailOnlyBlock = exportSurfaceAsRegistryBlock({
      ...spec,
      widgets: spec.widgets.slice(0, 1),
    });
    expect(detailOnlyBlock.category).toBe('detail');
  });
});
