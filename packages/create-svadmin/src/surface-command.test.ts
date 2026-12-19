import { afterEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readMaterialState } from './blocks';
import { loadBlockRegistryFromFile, planAddRegistryBlock } from './block-registry';
import {
  compileSurfaceSourceInput,
  diffSurfaceProjectBlock,
  parseSurfaceCommandArguments,
  planSurfaceProjectBlock,
  surfaceCommand,
} from './surface-command';

const tempDirectories: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-surface-cli-'));
  tempDirectories.push(dir);
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'demo-surface-app', private: true, version: '0.1.0' }, null, 2),
    'utf8',
  );
  return dir;
}

afterEach(() => {
  while (tempDirectories.length > 0) {
    const dir = tempDirectories.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

const SAMPLE_JSON_SPEC = {
  schemaVersion: 'svadmin.surface/v1',
  catalogVersion: 'styled/v1+rich/v1+charts/v1',
  surfaceId: 'ops_revenue_cockpit',
  title: 'Revenue Operations Cockpit',
  layout: { type: 'grid', columns: 12, gap: 'md' },
  dataSources: [
    {
      id: 'orders_src',
      type: 'resource-list',
      resource: 'orders',
      pageSize: 20,
      sorters: [{ field: 'amount', order: 'desc' }],
    },
  ],
  widgets: [
    {
      id: 'kpi_total',
      type: 'metric',
      props: { title: 'Total Orders', tone: 'info' },
      binding: { sourceId: 'orders_src', pointer: '/total' },
      placement: { columnSpan: 4 },
    },
    {
      id: 'rev_funnel',
      type: 'funnel-chart',
      props: { title: 'Conversion Stages', stageField: 'stage', valueField: 'amount', showValue: true },
      binding: { sourceId: 'orders_src', pointer: '/items' },
      placement: { columnSpan: 8 },
    },
    {
      id: 'orders_table',
      type: 'resource-table',
      props: {
        title: 'Recent Orders',
        columns: [
          { field: 'id', label: 'Order ID' },
          { field: 'stage', label: 'Stage' },
          { field: 'amount', label: 'Amount' },
        ],
      },
      binding: { sourceId: 'orders_src', pointer: '/items' },
      placement: { columnSpan: 12 },
    },
  ],
};

const SAMPLE_DSL_SOURCE = [
  'root = Surface("inventory_triage", "Inventory Triage Board", [inv_src], [kpi_card, tabs_panel], "md")',
  'inv_src = Source({"id": "inv_src", "type": "resource-list", "resource": "inventory", "pageSize": 15})',
  'kpi_card = Metric("kpi_card", {"title": "SKU Count", "tone": "warning"}, {"sourceId": "inv_src", "pointer": "/total"}, 4)',
  'tabs_panel = TabsContainer("tabs_panel", {"title": "Views", "defaultTab": "table", "tabs": [{"key": "table", "label": "Table", "widgetIds": ["sku_table"]}, {"key": "pie", "label": "Share", "widgetIds": ["sku_pie"]}]}, null, 8)',
  'sku_table = ResourceTable("sku_table", {"title": "SKU Table", "columns": [{"field": "sku", "label": "SKU"}, {"field": "stock", "label": "Stock"}]}, {"sourceId": "inv_src", "pointer": "/items"}, 12)',
  'sku_pie = PieChart("sku_pie", {"title": "Category Share", "labelField": "category", "valueField": "stock", "donut": true}, {"sourceId": "inv_src", "pointer": "/items"}, 12)',
].join('\n');

describe('create-svadmin surface subcommand', () => {
  test('compiles JSON SurfaceSpec into Svelte 5 Runes block and records SHA-256 in svadmin.materials.json', () => {
    const projectDir = createTempProject();
    const specPath = path.join(projectDir, 'revenue.surface.json');
    fs.writeFileSync(specPath, JSON.stringify(SAMPLE_JSON_SPEC, null, 2), 'utf8');

    const parsed = parseSurfaceCommandArguments([
      specPath,
      '--project-dir',
      projectDir,
      '--block-name',
      'revenue-cockpit',
      '--component-name',
      'RevenueCockpitPage',
      '--write',
    ]);
    expect(parsed.write).toBe(true);
    expect(parsed.blockName).toBe('revenue-cockpit');
    expect(parsed.componentName).toBe('RevenueCockpitPage');

    surfaceCommand([
      specPath,
      '--project-dir',
      projectDir,
      '--block-name',
      'revenue-cockpit',
      '--component-name',
      'RevenueCockpitPage',
      '--write',
      '--json',
    ]);

    const expectedRelPath = 'src/features/revenue-cockpit/RevenueCockpitPage.svelte';
    const emittedFile = path.join(projectDir, expectedRelPath);
    expect(fs.existsSync(emittedFile)).toBe(true);

    const code = fs.readFileSync(emittedFile, 'utf8');
    expect(code).toContain("import { useList } from '@svadmin/core';");
    expect(code).toContain("import { Chart } from '@svadmin/charts';");
    expect(code).toContain('<PageContainer title="Revenue Operations Cockpit">');
    expect(code).toContain('<AutoTable resourceName="orders"');

    const materialState = readMaterialState(projectDir);
    const blockEntry = materialState.blocks['revenue-cockpit'];
    expect(blockEntry).toBeDefined();
    expect(blockEntry?.files[expectedRelPath]).toMatch(/^[a-f0-9]{64}$/u);
  });

  test('compiles surface-dsl (.dsl) with reactive $params toolbar and nested TabsContainer into Svelte 5 $state Runes', () => {
    const projectDir = createTempProject();
    const dslPath = path.join(projectDir, 'triage.dsl');
    const paramsPath = path.join(projectDir, 'triage.params.json');
    fs.writeFileSync(dslPath, SAMPLE_DSL_SOURCE, 'utf8');
    fs.writeFileSync(
      paramsPath,
      JSON.stringify({
        params: [
          { name: 'warehouse', label: 'Warehouse', kind: 'string', defaultValue: 'APAC-1' },
          { name: 'lowStockOnly', label: 'Low Stock Only', kind: 'boolean', defaultValue: true },
        ],
      }),
      'utf8',
    );

    const outSvelte = path.join(projectDir, 'src', 'pages', 'InventoryTriage.svelte');
    surfaceCommand([
      dslPath,
      '--params',
      paramsPath,
      '--component-name',
      'InventoryTriage',
      '--out',
      outSvelte,
      '--write',
      '--json',
    ]);

    expect(fs.existsSync(outSvelte)).toBe(true);
    const svelteSource = fs.readFileSync(outSvelte, 'utf8');
    expect(svelteSource).toContain('let params = $state');
    expect(svelteSource).toContain('"warehouse": "APAC-1"');
    expect(svelteSource).toContain('let activeTabs = $state');
    expect(svelteSource).toContain('role="tablist"');
    expect(svelteSource).toContain('<Chart type="pie"');
  });

  test('enforces strict Fail-Closed --policy RBAC validation and blocks dangerous props even without --policy', () => {
    const projectDir = createTempProject();
    const strictPolicyPath = path.join(projectDir, 'strict.policy.json');
    const specPath = path.join(projectDir, 'spec.json');
    fs.writeFileSync(specPath, JSON.stringify(SAMPLE_JSON_SPEC, null, 2), 'utf8');

    // 仅放行 id 与 stage 字段，不放行 amount 字段 -> 必须触发 field_denied / sorters 拒绝
    fs.writeFileSync(
      strictPolicyPath,
      JSON.stringify({
        resources: {
          orders: {
            readFields: ['id', 'stage'],
            sortFields: ['id'],
            maxPageSize: 50,
          },
        },
      }),
      'utf8',
    );

    expect(() =>
      surfaceCommand([specPath, '--project-dir', projectDir, '--policy', strictPolicyPath, '--json']),
    ).toThrow(/field_denied/u);

    // 即使不传 --policy，注入危险属性（innerHTML / href / onclick）也必须立即拒绝
    const maliciousDsl = [
      'root = Surface("evil", "Evil", [], [bad_callout])',
      'bad_callout = Callout("bad_callout", {"title": "Hi", "body": "x", "innerHTML": "<img onerror=1>"})',
    ].join('\n');
    expect(() =>
      compileSurfaceSourceInput({ sourceText: maliciousDsl, format: 'dsl' }),
    ).toThrow(/Forbidden security property|validation failed/u);
  });

  test('protects locally edited ejected .svelte files from overwrite and emits 5-state --diff Unified LCS patch', () => {
    const projectDir = createTempProject();
    const specPath = path.join(projectDir, 'cockpit.json');
    fs.writeFileSync(specPath, JSON.stringify(SAMPLE_JSON_SPEC, null, 2), 'utf8');

    // 首次安装固化
    surfaceCommand([specPath, '--project-dir', projectDir, '--block-name', 'ops-cockpit', '--write', '--json']);
    const targetFile = path.join(projectDir, 'src/features/ops-cockpit/OpsRevenueCockpitSurface.svelte');
    expect(fs.existsSync(targetFile)).toBe(true);

    // 模拟业务开发者在本地二次定制代码
    const customizedContent = `${fs.readFileSync(targetFile, 'utf8')}\n<!-- Custom local business footer -->\n`;
    fs.writeFileSync(targetFile, customizedContent, 'utf8');

    // 上游 SurfaceSpec 演进标题
    const updatedSpec = { ...SAMPLE_JSON_SPEC, title: 'Revenue Operations Cockpit V2' };
    const updatedCompiled = compileSurfaceSourceInput({
      sourceText: JSON.stringify(updatedSpec),
      format: 'json',
      blockName: 'ops-cockpit',
    });

    // 计划升级时必须检测出 conflict 并拒绝覆盖本地手工改动
    const upgradePlan = planSurfaceProjectBlock(projectDir, updatedCompiled, { mode: 'upgrade' });
    expect(upgradePlan.entries[0]?.action).toBe('conflict');

    // 执行 --diff 必须返回 conflict 状态与包含双方差异的 Unified LCS 补丁
    const diffs = diffSurfaceProjectBlock(projectDir, updatedCompiled);
    expect(diffs).toHaveLength(1);
    expect(diffs[0]?.status).toBe('conflict');
    expect(diffs[0]?.unifiedDiff).toContain('-<PageContainer title="Revenue Operations Cockpit">');
    expect(diffs[0]?.unifiedDiff).toContain('+<PageContainer title="Revenue Operations Cockpit V2">');
    expect(diffs[0]?.unifiedDiff).toContain('-<!-- Custom local business footer -->');
  });

  test('--export-manifest emits a schema-valid svadmin-block-registry/v1 JSON consumable by add block --block-registry', () => {
    const projectDir = createTempProject();
    const dslPath = path.join(projectDir, 'board.dsl');
    const manifestOutPath = path.join(projectDir, 'registry', 'ejected-blocks.v1.json');
    fs.writeFileSync(dslPath, SAMPLE_DSL_SOURCE, 'utf8');

    surfaceCommand([
      dslPath,
      '--block-name',
      'inventory-triage',
      '--registry-name',
      'team-surface-blocks',
      '--export-manifest',
      manifestOutPath,
      '--json',
    ]);

    expect(fs.existsSync(manifestOutPath)).toBe(true);
    const loadedManifest = loadBlockRegistryFromFile(manifestOutPath);
    expect(loadedManifest.$schemaVersion).toBe('svadmin-block-registry/v1');
    expect(loadedManifest.name).toBe('team-surface-blocks');
    expect(loadedManifest.blocks[0]?.name).toBe('inventory-triage');

    const installPlan = planAddRegistryBlock(projectDir, loadedManifest, 'inventory-triage');
    expect(installPlan.entries[0]?.action).toBe('create');
    expect(installPlan.requires).toContain('@svadmin/charts');
  });
});
