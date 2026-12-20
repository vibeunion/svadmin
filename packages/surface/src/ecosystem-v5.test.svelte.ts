import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { Type } from 'typebox';
import { describe, expect, it } from 'vitest';
import type { DataProvider } from '@svadmin/core';
import {
  SURFACE_SCHEMA_VERSION,
  createResilientSurfaceDslStream,
  executeSurfaceMutation,
  extractPartialStreamingWidget,
  type SurfaceMutationResult,
  type SurfacePolicy,
  type SurfaceSpec,
} from './index.js';
import {
  compileSurfaceToSvelte,
  exportSurfaceAsRegistryBlock,
  exportSurfaceAsRegistryManifest,
} from './codegen.js';
import { SurfaceRenderer, defaultSurfaceCatalog } from './svelte.js';
import { createRichSurfaceCatalog } from './rich.js';
import { createChartsSurfaceCatalog } from './charts.js';

describe('Ecosystem V5 — @svadmin/surface Codegen Compiler, Policy-Guarded Mutations & Intra-Widget Streaming', () => {
  it('compiles validated SurfaceSpec into clean Svelte 5 Runes SFC and svadmin-block-registry/v1 manifest', () => {
    const catalog = createChartsSurfaceCatalog(createRichSurfaceCatalog());
    const spec: SurfaceSpec = {
      schemaVersion: SURFACE_SCHEMA_VERSION,
      catalogVersion: catalog.version,
      surfaceId: 'apac-revenue-cockpit',
      title: 'APAC Revenue Cockpit',
      layout: { type: 'grid', columns: 12, gap: 'md' },
      dataSources: [
        { id: 'ordersList', type: 'resource-list', resource: 'orders', pageSize: 20 },
      ],
      widgets: [
        {
          id: 'kpiTotal',
          type: 'metric',
          binding: { sourceId: 'ordersList', pointer: '/total' },
          placement: { columnSpan: 4 },
          props: { title: 'Total Orders', label: 'Orders', format: 'number' },
        },
        {
          id: 'splitMain',
          type: 'split-container',
          placement: { columnSpan: 8 },
          props: {
            title: 'Region Breakdown',
            leftWidgetIds: ['barRegion'],
            rightWidgetIds: ['ordersTable'],
          },
        },
        {
          id: 'barRegion',
          type: 'bar-chart',
          binding: { sourceId: 'ordersList', pointer: '/items' },
          props: { title: 'Revenue by Region', categoryField: 'region', valueField: 'amount' },
        },
        {
          id: 'ordersTable',
          type: 'resource-table',
          binding: { sourceId: 'ordersList', pointer: '/items' },
          visibleWhen: { param: 'showTable', operator: 'truthy' },
          props: {
            title: 'Active Orders',
            columns: [
              { field: 'id', label: 'Order ID' },
              { field: 'region', label: 'Region' },
              { field: 'amount', label: 'Amount' },
            ],
          },
        },
      ],
    };

    const compiled = compileSurfaceToSvelte(spec, {
      componentName: 'ApacRevenueCockpit',
      paramBindings: {
        params: [{ name: 'showTable', kind: 'boolean', label: 'Show Table', defaultValue: true }],
      },
    });

    expect(compiled.componentName).toBe('ApacRevenueCockpit');
    expect(compiled.fileName).toBe('ApacRevenueCockpit.svelte');
    expect(compiled.svelteCode).toContain('<script lang="ts">');
    expect(compiled.svelteCode).toContain('$state<Record<string, string | number | boolean | null>>');
    expect(compiled.svelteCode).toContain('useList({ resource: "orders", pagination: { pageSize: 20 } })');
    expect(compiled.svelteCode).toContain('params["showTable"]');

    const manifest = exportSurfaceAsRegistryManifest(spec, {
      blockName: 'apac-revenue-cockpit',
      category: 'ai',
    });
    expect(manifest.$schemaVersion).toBe('svadmin-block-registry/v1');
    expect(manifest.blocks.length).toBe(1);
    const block = exportSurfaceAsRegistryBlock(spec);
    expect(block.files[0]?.sha256).toMatch(/^[0-9a-f]{64}$/u);
    expect(block.requires).toContain('@svadmin/core');
  });

  it('enforces Fail-Closed SurfacePolicy.mutations, TypeBox schema validation, HITL approval editing, and auto-refresh in SurfaceRenderer', async () => {
    const records = [{ id: 'ORD-1', status: 'pending', quota: 100 }];
    let listLoads = 0;
    const mockProvider: DataProvider = {
      getList: async () => {
        listLoads += 1;
        return { data: [...records] as never[], total: records.length };
      },
      getOne: async () => ({ data: records[0] as never }),
      create: async ({ variables }) => {
        const created = { id: `ORD-${records.length + 1}`, ...(variables as Record<string, unknown>) };
        records.push(created as { id: string; status: string; quota: number });
        return { data: created as never };
      },
      update: async ({ id, variables }) => {
        const target = records.find((r) => r.id === String(id));
        if (target) Object.assign(target, variables);
        return { data: (target ?? variables) as never };
      },
      deleteOne: async () => ({ data: records[0] as never }),
      getApiUrl: () => '',
    };

    const readOnlyPolicy: SurfacePolicy = {
      resources: {
        orders: { readFields: ['id', 'status', 'quota'] },
      },
    };

    // 1. 未声明 mutations 时严格拒绝
    const denied = await executeSurfaceMutation({
      surfaceId: 's1',
      widgetId: 'f1',
      binding: { resource: 'orders', operation: 'update', recordId: 'ORD-1' },
      values: { status: 'approved' },
      policy: readOnlyPolicy,
      dataProvider: mockProvider,
    });
    expect(denied).toMatchObject({ ok: false, code: 'mutation_denied' });

    const guardedPolicy: SurfacePolicy = {
      resources: {
        orders: {
          readFields: ['id', 'status', 'quota'],
          mutations: {
            update: {
              allowedFields: ['status', 'quota'],
              schema: Type.Object({
                status: Type.Union([Type.Literal('pending'), Type.Literal('approved')]),
                quota: Type.Number({ minimum: 10, maximum: 5000 }),
              }),
              requireApproval: true,
            },
          },
        },
      },
    };

    // 2. 越权字段被拦截
    const fieldDenied = await executeSurfaceMutation({
      surfaceId: 's1',
      widgetId: 'f1',
      binding: { resource: 'orders', operation: 'update', recordId: 'ORD-1' },
      values: { status: 'approved', isAdmin: true },
      policy: guardedPolicy,
      dataProvider: mockProvider,
    });
    expect(fieldDenied).toMatchObject({ ok: false, code: 'field_denied', deniedField: 'isAdmin' });

    // 3. Schema 校验拦截超界值
    const invalidSchema = await executeSurfaceMutation({
      surfaceId: 's1',
      widgetId: 'f1',
      binding: { resource: 'orders', operation: 'update', recordId: 'ORD-1' },
      values: { status: 'approved', quota: 99999 },
      policy: guardedPolicy,
      dataProvider: mockProvider,
    });
    expect(invalidSchema).toMatchObject({ ok: false, code: 'validation_failed' });

    // 4. 在 SurfaceRenderer 中触发带 HITL 审批改参的写回并自动 refresh 数据源
    const catalog = createRichSurfaceCatalog();
    const spec: SurfaceSpec = {
      schemaVersion: SURFACE_SCHEMA_VERSION,
      catalogVersion: catalog.version,
      surfaceId: 'orders-mutation-surface',
      title: 'Order Quota Mutation',
      layout: { type: 'grid', columns: 12 },
      dataSources: [{ id: 'ordersSrc', type: 'resource-list', resource: 'orders', pageSize: 10 }],
      widgets: [
        {
          id: 'tbl1',
          type: 'resource-table',
          binding: { sourceId: 'ordersSrc', pointer: '/items' },
          props: {
            title: 'Orders',
            columns: [
              { field: 'id', label: 'ID' },
              { field: 'status', label: 'Status' },
              { field: 'quota', label: 'Quota' },
            ],
          },
        },
        {
          id: 'editForm',
          type: 'surface-form',
          props: {
            title: 'Update Order',
            submitLabel: 'Submit Update',
            fields: [
              { name: 'status', label: 'Status', kind: 'text', defaultValue: 'approved' },
              { name: 'quota', label: 'Quota', kind: 'number', defaultValue: 250 },
            ],
          },
        },
      ],
    };

    const results: SurfaceMutationResult[] = [];
    render(SurfaceRenderer, {
      props: {
        spec,
        catalog,
        policy: guardedPolicy,
        dataProvider: mockProvider,
        mutationBindings: {
          editForm: { resource: 'orders', operation: 'update', recordId: 'ORD-1' },
        },
        onMutationApproval: async (req) => ({
          approved: true,
          editedValues: { ...req.values, quota: 600 },
        }),
        onMutationResult: (_wid, res) => results.push(res),
      },
    });

    await waitFor(() => expect(listLoads).toBeGreaterThanOrEqual(1));
    const loadsBeforeSubmit = listLoads;

    const submitBtn = await screen.findByText('Submit Update');
    await fireEvent.click(submitBtn);

    await waitFor(() => expect(results.length).toBe(1));
    expect(results[0]).toMatchObject({
      ok: true,
      resource: 'orders',
      operation: 'update',
      appliedValues: { status: 'approved', quota: 600 },
    });
    await waitFor(() => expect(listLoads).toBeGreaterThan(loadsBeforeSubmit));
    expect(records[0]?.quota).toBe(600);
  });

  it('streams intra-widget partial columns and fields mid-line with trailing shimmer before statement closes', () => {
    const partialLine =
      'ordersTbl = ResourceTable("orders_tbl", {"title":"Live Orders","columns":[{"field":"id","label":"Order ID"},{"field":"region","label":"Region"},{"field":"amo';
    const snap = extractPartialStreamingWidget(partialLine);
    expect(snap).toEqual({
      ref: 'ordersTbl',
      widgetId: 'orders_tbl',
      widgetType: 'resource-table',
      title: 'Live Orders',
      items: [
        { field: 'id', label: 'Order ID' },
        { field: 'region', label: 'Region' },
      ],
      streamingIncomplete: true,
    });

    // 包含危险键的流式前缀绝不产出快照
    expect(
      extractPartialStreamingWidget(
        'badTbl = ResourceTable("bad", {"columns":[{"field":"id","label":"ID","innerHTML":"<img onerror=1>"}',
      ),
    ).toBeNull();

    // 验证 createResilientSurfaceDslStream 在行尚未闭合时暴露 partialWidget，闭合后自动清除
    const policy: SurfacePolicy = {
      resources: {
        orders: { readFields: ['id', 'region', 'amount'] },
      },
    };
    const stream = createResilientSurfaceDslStream({
      catalog: defaultSurfaceCatalog,
      policy,
    });
    stream.push('root = Surface("s_live", "Live Surface", [src], [ordersTbl])\n');
    stream.push('src = Source({"id":"s1","type":"resource-list","resource":"orders"})\n');
    const mid = stream.push(partialLine);
    expect(mid.ok).toBe(true);
    if (mid.ok && mid.action === 'propose') {
      expect(mid.partialWidget?.items.length).toBe(2);

      // 渲染 SurfaceRenderer 验证半闭合组件内列头与尾部脉冲骨架同时出现
      const view = render(SurfaceRenderer, {
        props: {
          spec: mid.preview,
          policy,
          pendingWidgets: mid.pendingWidgets,
          partialWidget: mid.partialWidget ?? null,
        },
      });
      expect(view.getByTestId('surface-partial-widget-orders_tbl')).toBeTruthy();
      expect(view.getAllByTestId('surface-partial-col').length).toBe(2);
      expect(view.getByTestId('surface-partial-trailing-shimmer')).toBeTruthy();
      view.unmount();
    }

    stream.push('unt","label":"Amount"}]}, {"sourceId":"s1","pointer":"/items"}, 12)\n');
    const done = stream.finish();
    expect(done.ok).toBe(true);
    if (done.ok && done.action === 'propose') {
      expect(done.partialWidget).toBeUndefined();
      expect(done.preview?.widgets.length).toBe(1);
    }
  });
});
