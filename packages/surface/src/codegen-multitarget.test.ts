import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { Type } from 'typebox';
import {
  applySurfaceWritebackPatch,
  compilePatchedSurface,
  compileSurfaceToGpuiSvelte,
  compileSurfaceToRustGpui,
} from './codegen.js';
import type { SurfaceCatalog, SurfacePolicy, SurfaceSpec } from './types.js';

const testSpec: SurfaceSpec = {
  schemaVersion: 'surface/v1',
  catalogVersion: '1.0.0',
  surfaceId: 'ops-board',
  title: 'Ops "Control" Board',
  layout: { type: 'grid', columns: 12, gap: 'md' },
  dataSources: [
    { id: 'orders', type: 'resource-list', resource: 'orders', pageSize: 15 },
    { id: 'active-summary', type: 'resource-one', resource: 'summaries', recordId: 's-1' },
  ],
  widgets: [
    {
      id: 'top-row',
      type: 'stack-container',
      props: { direction: 'row', widgetIds: ['kpi-total', 'alert-box'] },
      placement: { columnSpan: 12 },
    },
    {
      id: 'kpi-total',
      type: 'metric',
      props: { label: 'Open Orders', value: 42 },
      binding: { sourceId: 'orders', pointer: '/total' },
      placement: { columnSpan: 6 },
    },
    {
      id: 'alert-box',
      type: 'callout',
      props: { title: 'Note', content: 'Review queue "priority"\nCheck SLA.' },
      placement: { columnSpan: 6 },
      visibleWhen: { param: 'showAlert', operator: 'truthy' },
    },
    {
      id: 'orders-table',
      type: 'data-table',
      props: {
        title: 'Orders',
        columns: [
          { key: 'type', label: 'Type' },
          { key: 'self', label: 'Owner' },
          { key: 'amount', label: 'Amount' },
        ],
      },
      binding: { sourceId: 'orders', pointer: '/items' },
      placement: { columnSpan: 8 },
    },
    {
      id: 'summary-kv',
      type: 'key-value',
      props: {
        title: 'Summary',
        fields: [
          { key: 'region', label: 'Region' },
          { key: 'status', label: 'Status' },
        ],
      },
      binding: { sourceId: 'active-summary' },
      placement: { columnSpan: 4 },
      visibleWhen: { param: 'score', operator: 'gte', value: 5 },
    },
  ],
};

function checkRustSyntaxWithRustfmt(code: string, label: string): void {
  const result = spawnSync('rustfmt', ['--edition', '2024', '--emit', 'stdout'], {
    input: code,
    encoding: 'utf8',
  });
  expect(result.error).toBeUndefined();
  expect(result.status, `rustfmt failed for ${label}: ${result.stderr}`).toBe(0);
  expect(result.stdout.length).toBeGreaterThan(0);
}

describe('multi-target Surface IR compilers and writeback', () => {
  it('compiles SurfaceSpec to GPUI-safe Svelte 5 without bind:value, table, select, or Tailwind', () => {
    const artifact = compileSurfaceToGpuiSvelte(testSpec, {
      paramBindings: {
        params: [
          { name: 'showAlert', kind: 'boolean', label: 'Show Alert', defaultValue: true },
          { name: 'query', kind: 'string', label: 'Filter', defaultValue: '' },
        ],
      },
    });
    expect(artifact.fileName).toBe('OpsBoardGpui.svelte');
    expect(artifact.requiredPackages).toEqual(['@svadmin/core', '@svadmin/gpui']);
    expect(artifact.svelteCode).toContain("import { useList, useOne } from '@svadmin/core';");
    expect(artifact.svelteCode).toContain('readGpuiInputValue');
    expect(artifact.svelteCode).toContain('var(--sv-gpui-bg)');
    expect(artifact.svelteCode).toContain('border-width: 1px;');
    expect(artifact.svelteCode).not.toContain('bind:value');
    expect(artifact.svelteCode).not.toContain('<table');
    expect(artifact.svelteCode).not.toContain('<select');
  });

  it('compiles SurfaceSpec to valid Rust Edition 2024 GPUI source (verified with rustfmt)', () => {
    const artifact = compileSurfaceToRustGpui(testSpec);
    expect(artifact.edition).toBe('2024');
    expect(artifact.structName).toBe('OpsBoardView');
    expect(artifact.files.map((f) => f.path)).toEqual(['Cargo.toml', 'src/surface_view.rs', 'src/main.rs']);

    const viewFile = artifact.files.find((f) => f.path === 'src/surface_view.rs');
    const mainFile = artifact.files.find((f) => f.path === 'src/main.rs');
    expect(viewFile?.content).toContain('pub r#type: Option<serde_json::Value>');
    expect(viewFile?.content).toContain('pub self_field: Option<serde_json::Value>');
    expect(viewFile?.content).toContain('pub fn eval_visibility_alert_box');
    expect(viewFile?.content).toContain('pub fn eval_visibility_summary_kv');
    expect(viewFile?.content).toContain('Ops \\"Control\\" Board');

    checkRustSyntaxWithRustfmt(viewFile?.content ?? '', 'src/surface_view.rs');
    checkRustSyntaxWithRustfmt(mainFile?.content ?? '', 'src/main.rs');

    // Colliding field/widget identifiers + mixed param types + non-finite float guard
    const edgeSpec: SurfaceSpec = {
      ...testSpec,
      surfaceId: 'edge-board',
      widgets: [
        {
          id: 'a-b',
          type: 'data-table',
          props: {
            title: 'Edge',
            columns: [
              { key: 'order-id', label: 'A' },
              { key: 'order_id', label: 'B' },
            ],
          },
          binding: { sourceId: 'orders', pointer: '/items' },
          visibleWhen: { param: 'flag', operator: 'eq', value: true },
        },
        {
          id: 'a_b',
          type: 'callout',
          props: { title: 'C', content: 'D' },
          visibleWhen: { param: 'flag', operator: 'gt', value: Number.NaN },
        },
      ],
    };
    const edgeRust = compileSurfaceToRustGpui(edgeSpec);
    const edgeView = edgeRust.files.find((f) => f.path === 'src/surface_view.rs')?.content ?? '';
    expect(edgeView).toContain('pub order_id: Option<serde_json::Value>');
    expect(edgeView).toContain('pub order_id_2: Option<serde_json::Value>');
    expect(edgeView).toContain('pub fn eval_visibility_a_b(');
    expect(edgeView).toContain('pub fn eval_visibility_a_b_2(');
    expect(edgeView).not.toContain('NaN_f64');
    checkRustSyntaxWithRustfmt(edgeView, 'edge src/surface_view.rs');
  });

  it('applies immutable SurfaceWritebackPatch and enforces fail-closed policy when compiling patched surface', () => {
    const patched = applySurfaceWritebackPatch(testSpec, [
      { op: 'updateSurfaceTitle', title: 'Updated Ops Board' },
      { op: 'resizeWidgetSpan', widgetId: 'orders-table', columnSpan: 12 },
      { op: 'hideTableColumn', widgetId: 'orders-table', columnKey: 'self' },
      { op: 'reorderTableColumns', widgetId: 'orders-table', columnKeys: ['amount', 'type'] },
      { op: 'removeWidget', widgetId: 'alert-box' },
    ]);

    expect(testSpec.title).toBe('Ops "Control" Board');
    expect(patched.title).toBe('Updated Ops Board');
    const tableWidget = patched.widgets.find((w) => w.id === 'orders-table');
    expect(tableWidget?.placement?.columnSpan).toBe(12);
    expect(tableWidget?.props['columns']).toEqual([
      { key: 'amount', label: 'Amount' },
      { key: 'type', label: 'Type' },
    ]);
    const topRow = patched.widgets.find((w) => w.id === 'top-row');
    expect(topRow?.props['widgetIds']).toEqual(['kpi-total']);

    expect(() =>
      applySurfaceWritebackPatch(testSpec, { op: 'unknownOp' } as unknown as Parameters<typeof applySurfaceWritebackPatch>[1]),
    ).toThrow(/Unknown SurfaceWritebackPatch op/);

    const strictOpts = { additionalProperties: false };
    const catalog: SurfaceCatalog = {
      version: '1.0.0',
      widgets: [
        {
          type: 'stack-container',
          dataKind: 'none',
          propsSchema: Type.Object({ direction: Type.Optional(Type.String()), widgetIds: Type.Array(Type.String()) }, strictOpts),
          getChildWidgetIds: (props) =>
            Array.isArray(props['widgetIds'])
              ? props['widgetIds'].filter((x): x is string => typeof x === 'string')
              : [],
        },
        { type: 'metric', dataKind: 'scalar', propsSchema: Type.Object({ label: Type.String(), value: Type.Optional(Type.Number()) }, strictOpts) },
        { type: 'callout', dataKind: 'none', propsSchema: Type.Object({ title: Type.String(), content: Type.String() }, strictOpts) },
        {
          type: 'data-table',
          dataKind: 'items',
          propsSchema: Type.Object({ title: Type.String(), columns: Type.Array(Type.Object({ key: Type.String(), label: Type.String() }, strictOpts)) }, strictOpts),
          getReferencedFields: (props) =>
            Array.isArray(props['columns'])
              ? props['columns'].map((c) => (typeof c === 'object' && c && 'key' in c ? String(c['key']) : '')).filter(Boolean)
              : [],
        },
        {
          type: 'key-value',
          dataKind: 'record',
          propsSchema: Type.Object({ title: Type.String(), fields: Type.Array(Type.Object({ key: Type.String(), label: Type.String() }, strictOpts)) }, strictOpts),
          getReferencedFields: (props) =>
            Array.isArray(props['fields'])
              ? props['fields'].map((f) => (typeof f === 'object' && f && 'key' in f ? String(f['key']) : '')).filter(Boolean)
              : [],
        },
      ],
    };

    expect(() =>
      compilePatchedSurface(testSpec, { op: 'updateSurfaceTitle', title: 'Half' }, {
        target: 'rust-gpui',
        catalog,
      }),
    ).toThrow(/requires both catalog and policy/);

    const deniedPolicy: SurfacePolicy = {
      resources: {
        orders: { readFields: ['id'] },
        summaries: { readFields: ['id'], allowGetOne: true },
      },
    };
    expect(() =>
      compilePatchedSurface(testSpec, { op: 'updateSurfaceTitle', title: 'Bad' }, {
        target: 'rust-gpui',
        catalog,
        policy: deniedPolicy,
      }),
    ).toThrow(/Surface validation failed|field_denied/);

    const allowedPolicy: SurfacePolicy = {
      resources: {
        orders: { readFields: ['id', 'amount', 'type', 'total'] },
        summaries: { readFields: ['id', 'region', 'status'], allowGetOne: true },
      },
    };
    const compiledRust = compilePatchedSurface(
      testSpec,
      [
        { op: 'hideTableColumn', widgetId: 'orders-table', columnKey: 'self' },
        { op: 'removeWidget', widgetId: 'alert-box' },
      ],
      { target: 'rust-gpui', catalog, policy: allowedPolicy },
    );
    expect(compiledRust.target).toBe('rust-gpui');
  });
});
