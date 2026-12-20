import { describe, expect, test } from 'bun:test';
import { parseBlockRegistryManifest } from '@svadmin/core/block-registry';
import {
  SURFACE_SCHEMA_VERSION,
  parseSurfaceDsl,
  validateSurfaceSpec,
  type SurfacePolicy,
  type SurfaceSpec,
} from '@svadmin/surface';
import { defaultSurfaceDefinitions } from '@svadmin/surface/workflows';
import {
  buildSurfaceCliCommand,
  buildSurfaceExportBundle,
} from './surfaceCodegenExport';

describe('surfaceCodegenExport bundle & CLI contract round-trip', () => {
  const samplePolicy: SurfacePolicy = {
    resources: {
      orders: {
        readFields: ['id', 'customerName', 'totalAmount', 'status'],
        filterFields: ['status'],
        sortFields: ['totalAmount'],
        allowGetOne: true,
      },
    },
  };

  const sampleSpec: SurfaceSpec = {
    schemaVersion: SURFACE_SCHEMA_VERSION,
    catalogVersion: defaultSurfaceDefinitions.version,
    surfaceId: 'v5-settlement-cockpit',
    title: 'Settlement Audit Cockpit',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [{ id: 'ordersList', type: 'resource-list', resource: 'orders', pageSize: 8 }],
    widgets: [
      {
        id: 'kpiOrders',
        type: 'metric',
        binding: { sourceId: 'ordersList', pointer: '/total' },
        placement: { columnSpan: 4 },
        props: { label: 'Active Ledger Count', format: 'number', description: 'Verified Orders' },
      },
      {
        id: 'ordersTbl',
        type: 'resource-table',
        binding: { sourceId: 'ordersList', pointer: '/items' },
        placement: { columnSpan: 8 },
        props: {
          title: 'High-Precision Orders',
          columns: [
            { field: 'id', label: 'Order ID' },
            { field: 'customerName', label: 'Customer' },
            { field: 'status', label: 'Status' },
          ],
        },
      },
    ],
  };

  test('generates downloadable .dsl, .surface.json, and blocks.v1.json payloads that pass strict schema & DSL validation', () => {
    const bundle = buildSurfaceExportBundle({
      spec: sampleSpec,
      catalog: defaultSurfaceDefinitions,
      blockName: 'settlement-audit-cockpit',
      componentName: 'SettlementAuditCockpit',
      category: 'ai',
    });

    expect(bundle.dslFileName).toBe('settlement-audit-cockpit.dsl');
    expect(bundle.jsonFileName).toBe('settlement-audit-cockpit.surface.json');
    expect(bundle.svelteFileName).toBe('SettlementAuditCockpit.svelte');
    expect(bundle.dslContent).toContain('root = Surface("v5-settlement-cockpit"');
    expect(bundle.jsonContent).toContain('"surfaceId": "v5-settlement-cockpit"');

    const parsedDsl = parseSurfaceDsl(bundle.dslContent, defaultSurfaceDefinitions, samplePolicy);
    expect(parsedDsl.ok).toBe(true);
    if (parsedDsl.ok && parsedDsl.action === 'propose') {
      expect(parsedDsl.preview?.widgets).toHaveLength(2);
    }

    const parsedJson = validateSurfaceSpec(
      JSON.parse(bundle.jsonContent),
      defaultSurfaceDefinitions,
      samplePolicy,
    );
    expect(parsedJson.ok).toBe(true);

    const parsedManifest = parseBlockRegistryManifest(bundle.manifestJson);
    expect(parsedManifest.$schemaVersion).toBe('svadmin-block-registry/v1');
    expect(parsedManifest.blocks[0]?.name).toBe('settlement-audit-cockpit');
  });

  test('builds copy-ready create-svadmin surface CLI commands across .dsl/.surface.json and --write/--diff/--export-manifest', () => {
    expect(
      buildSurfaceCliCommand({
        dslFileName: 'ops-cockpit.dsl',
        jsonFileName: 'ops-cockpit.surface.json',
        blockName: 'ops-cockpit',
        componentName: 'OpsCockpitSurface',
        inputKind: 'dsl',
        actionMode: 'write',
      }),
    ).toBe(
      'bunx @svadmin/create surface ./ops-cockpit.dsl --block-name ops-cockpit --component-name OpsCockpitSurface --write',
    );

    expect(
      buildSurfaceCliCommand({
        dslFileName: 'ops-cockpit.dsl',
        jsonFileName: 'ops-cockpit.surface.json',
        blockName: 'ops-cockpit',
        componentName: 'OpsCockpitSurface',
        inputKind: 'json',
        actionMode: 'diff',
      }),
    ).toBe(
      'bunx @svadmin/create surface ./ops-cockpit.surface.json --block-name ops-cockpit --component-name OpsCockpitSurface --diff',
    );

    expect(
      buildSurfaceCliCommand({
        dslFileName: 'ops-cockpit.dsl',
        jsonFileName: 'ops-cockpit.surface.json',
        blockName: 'ops-cockpit',
        componentName: 'OpsCockpitSurface',
        inputKind: 'dsl',
        actionMode: 'manifest',
      }),
    ).toBe(
      'bunx @svadmin/create surface ./ops-cockpit.dsl --block-name ops-cockpit --component-name OpsCockpitSurface --export-manifest ./registry/ops-cockpit.blocks.v1.json',
    );
  });
});
