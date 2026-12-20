import { afterEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { addCommand } from './add-command';
import { readMaterialState } from './blocks';
import { loadBlockRegistryFromFile, planAddRegistryBlock } from './block-registry';
import { loadScaffoldManifest } from './project-manifest';
import {
  compileSurfaceDirectory,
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
  schemaVersion: 'surface/v1',
  catalogVersion: 'svadmin/styled-v1+business/v1+rich/v1+charts/v1',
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
      props: { label: 'Total Orders', format: 'number', tone: 'info' },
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
  'root = Surface("inventory_triage", "Inventory Triage Board", [inv_src], [kpi_card, tabs_panel, sku_table, sku_pie], "md")',
  'inv_src = Source({"id": "inv_src", "type": "resource-list", "resource": "inventory", "pageSize": 15})',
  'kpi_card = Metric("kpi_card", {"label": "SKU Count", "format": "number", "tone": "warning"}, {"sourceId": "inv_src", "pointer": "/total"}, 4)',
  'tabs_panel = TabsContainer("tabs_panel", {"title": "Views", "defaultTab": "table", "tabs": [{"key": "table", "label": "Table", "widgetIds": ["sku_table"]}, {"key": "pie", "label": "Share", "widgetIds": ["sku_pie"]}]}, null, 8)',
  'sku_table = ResourceTable("sku_table", {"title": "SKU Table", "columns": [{"field": "sku", "label": "SKU"}, {"field": "stock", "label": "Stock"}]}, {"sourceId": "inv_src", "pointer": "/items"}, 12)',
  'sku_pie = PieChart("sku_pie", {"title": "Category Share", "labelField": "category", "valueField": "stock", "donut": true}, {"sourceId": "inv_src", "pointer": "/items"}, 12)',
].join('\n');

const SAMPLE_NESTED_SURFACE = [
  'root = Surface("billing_audit_log", "Billing Audit Log", [audit_src], [audit_kpi, audit_table], "md")',
  'audit_src = Source({"id": "audit_src", "type": "resource-list", "resource": "invoices", "pageSize": 25})',
  'audit_kpi = Metric("audit_kpi", {"label": "Audited Invoices", "format": "number", "tone": "success"}, {"sourceId": "audit_src", "pointer": "/total"}, 4)',
  'audit_table = ResourceTable("audit_table", {"title": "Invoice Events", "columns": [{"field": "id", "label": "ID"}, {"field": "status", "label": "Status"}]}, {"sourceId": "audit_src", "pointer": "/items"}, 8)',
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

    // 执行 --diff 必须返回五态中的 diverged（本地与上游同时演进）及包含双方差异的 Unified LCS 补丁
    const diffs = diffSurfaceProjectBlock(projectDir, updatedCompiled);
    expect(diffs).toHaveLength(1);
    expect(diffs[0]?.status).toBe('diverged');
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

  test('--dir batch-scans .dsl, .surface, and .surface.json with per-file sidecars into a merged multi-block blocks.v1.json', async () => {
    const projectDir = createTempProject();
    const specsDir = path.join(projectDir, 'specs');
    const nestedDir = path.join(specsDir, 'billing');
    fs.mkdirSync(nestedDir, { recursive: true });

    // 1. JSON SurfaceSpec
    fs.writeFileSync(
      path.join(specsDir, 'revenue.surface.json'),
      JSON.stringify(SAMPLE_JSON_SPEC, null, 2),
      'utf8',
    );
    // 2. DSL Surface + 自动识别的同名 triage.params.json 伴随筛选参数
    fs.writeFileSync(path.join(specsDir, 'triage.dsl'), SAMPLE_DSL_SOURCE, 'utf8');
    fs.writeFileSync(
      path.join(specsDir, 'triage.params.json'),
      JSON.stringify({
        params: [{ name: 'region', label: 'Region', kind: 'string', defaultValue: 'CN-EAST' }],
      }),
      'utf8',
    );
    // 3. 嵌套子目录中的 .surface + 同名 audit.policy.json RBAC 伴随白名单
    fs.writeFileSync(path.join(nestedDir, 'audit.surface'), SAMPLE_NESTED_SURFACE, 'utf8');
    fs.writeFileSync(
      path.join(nestedDir, 'audit.policy.json'),
      JSON.stringify({
        resources: {
          invoices: {
            readFields: ['id', 'status'],
            maxPageSize: 50,
          },
        },
      }),
      'utf8',
    );
    // 4. 非 Surface 元数据与隐藏文件必须被安全忽略
    fs.writeFileSync(path.join(specsDir, 'tsconfig.json'), JSON.stringify({ compilerOptions: {} }), 'utf8');
    fs.writeFileSync(path.join(specsDir, '.draft.dsl'), 'invalid hidden draft', 'utf8');

    const manifestPath = path.join(specsDir, 'blocks.v1.json');
    surfaceCommand([
      '--dir',
      specsDir,
      '--registry-name',
      'enterprise-team-surfaces',
      '--export-manifest',
      manifestPath,
      '--json',
    ]);

    expect(fs.existsSync(manifestPath)).toBe(true);
    const mergedManifest = loadBlockRegistryFromFile(manifestPath);
    expect(mergedManifest.$schemaVersion).toBe('svadmin-block-registry/v1');
    expect(mergedManifest.name).toBe('enterprise-team-surfaces');
    // 按 POSIX 相对路径字典序稳定输出：billing/audit.surface -> revenue.surface.json -> triage.dsl
    expect(mergedManifest.blocks.map((b) => b.name)).toEqual([
      'billing-audit-log',
      'ops-revenue-cockpit',
      'inventory-triage',
    ]);

    // 验证 triage.params.json 伴随参数已被编译进 inventory-triage 区块代码
    const triageBlock = mergedManifest.blocks.find((b) => b.name === 'inventory-triage');
    expect(triageBlock?.files[0]?.content).toContain('"region": "CN-EAST"');

    // 验证位置目录参数（无 --dir）与已存在的 blocks.v1.json 同目录幂等重跑，以及 --no-recursive 过滤子目录
    const nonRecursiveOut = compileSurfaceDirectory({
      directory: specsDir,
      recursive: false,
    });
    expect(nonRecursiveOut.blockNames).toEqual(['ops-revenue-cockpit', 'inventory-triage']);

    const positionalManifestPath = path.join(projectDir, 'positional-blocks.v1.json');
    surfaceCommand([specsDir, '--export-manifest', positionalManifestPath, '--json']);
    const positionalLoaded = loadBlockRegistryFromFile(positionalManifestPath);
    expect(positionalLoaded.blocks.map((b) => b.name)).toEqual([
      'billing-audit-log',
      'ops-revenue-cockpit',
      'inventory-triage',
    ]);

    // 验证导出的合并 blocks.v1.json 可直接被 create-svadmin add block --block-registry 消费安装
    const consumerProject = createTempProject();
    const scaffold = loadScaffoldManifest(
      path.resolve(import.meta.dir, '..', 'scaffold-manifest.json'),
    );
    await addCommand(
      [
        'block',
        'billing-audit-log',
        '--project-dir',
        consumerProject,
        '--block-registry',
        manifestPath,
        '--write',
      ],
      scaffold,
    );
    expect(
      fs.existsSync(
        path.join(consumerProject, 'src/features/billing-audit-log/BillingAuditLogSurface.svelte'),
      ),
    ).toBe(true);
  });

  test('--dir --write installs all blocks atomically into svadmin.materials.json and supports batch --diff', () => {
    const projectDir = createTempProject();
    const specsDir = path.join(projectDir, 'specs');
    fs.mkdirSync(specsDir, { recursive: true });
    fs.writeFileSync(
      path.join(specsDir, '01-revenue.surface.json'),
      JSON.stringify(SAMPLE_JSON_SPEC, null, 2),
      'utf8',
    );
    fs.writeFileSync(path.join(specsDir, '02-triage.dsl'), SAMPLE_DSL_SOURCE, 'utf8');

    surfaceCommand(['--dir', specsDir, '--project-dir', projectDir, '--write', '--json']);

    const revenueSvelte = path.join(
      projectDir,
      'src/features/ops-revenue-cockpit/OpsRevenueCockpitSurface.svelte',
    );
    const triageSvelte = path.join(
      projectDir,
      'src/features/inventory-triage/InventoryTriageSurface.svelte',
    );
    expect(fs.existsSync(revenueSvelte)).toBe(true);
    expect(fs.existsSync(triageSvelte)).toBe(true);

    const state = readMaterialState(projectDir);
    expect(Object.keys(state.blocks).sort()).toEqual(['inventory-triage', 'ops-revenue-cockpit']);

    // 本地修改其中一个区块，同时更新上游规格 -> 批量 --diff 与 --upgrade --write 必须保护本地修改且仅更新干净区块
    fs.writeFileSync(
      triageSvelte,
      `${fs.readFileSync(triageSvelte, 'utf8')}\n<!-- Local warehouse override -->\n`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(specsDir, '01-revenue.surface.json'),
      JSON.stringify({ ...SAMPLE_JSON_SPEC, title: 'Revenue Operations Cockpit V3' }, null, 2),
      'utf8',
    );

    const capturedLogs: string[] = [];
    const origLog = console.log;
    console.log = (...msg: unknown[]) => {
      capturedLogs.push(msg.map(String).join(' '));
    };
    try {
      surfaceCommand(['--dir', specsDir, '--project-dir', projectDir, '--diff', '--json']);
    } finally {
      console.log = origLog;
    }
    const diffPayload = JSON.parse(capturedLogs.join('\n')) as {
      mode: string;
      blocks: { block: string; files: { status: string }[] }[];
    };
    expect(diffPayload.mode).toBe('batch-diff');
    const revDiff = diffPayload.blocks.find((b) => b.block === 'ops-revenue-cockpit');
    const triDiff = diffPayload.blocks.find((b) => b.block === 'inventory-triage');
    expect(revDiff?.files[0]?.status).toBe('registry-updated');
    expect(triDiff?.files[0]?.status).toBe('locally-modified');

    surfaceCommand(['--dir', specsDir, '--project-dir', projectDir, '--upgrade', '--write', '--json']);
    expect(fs.readFileSync(revenueSvelte, 'utf8')).toContain('Revenue Operations Cockpit V3');
    expect(fs.readFileSync(triageSvelte, 'utf8')).toContain('<!-- Local warehouse override -->');
  });

  test('--dir fails closed on duplicate blockName slugs, RBAC sidecar violations, empty directories, and invalid flags', () => {
    const projectDir = createTempProject();
    const collisionDir = path.join(projectDir, 'collision-specs');
    fs.mkdirSync(collisionDir, { recursive: true });

    // ops_revenue_cockpit 与 ops-revenue-cockpit 归一化为相同 slug "ops-revenue-cockpit" -> 必须拒绝
    fs.writeFileSync(
      path.join(collisionDir, 'a.surface.json'),
      JSON.stringify(SAMPLE_JSON_SPEC, null, 2),
      'utf8',
    );
    fs.writeFileSync(
      path.join(collisionDir, 'b.dsl'),
      [
        'root = Surface("ops-revenue-cockpit", "Duplicate Cockpit", [], [note])',
        'note = Callout("note", {"title": "Dup", "body": "Collision"})',
      ].join('\n'),
      'utf8',
    );

    const outManifest = path.join(projectDir, 'should-not-exist.json');
    expect(() =>
      surfaceCommand(['--dir', collisionDir, '--export-manifest', outManifest, '--json']),
    ).toThrow(/Duplicate block slug "ops-revenue-cockpit"/u);
    expect(fs.existsSync(outManifest)).toBe(false);

    // 任一子文件的同名 sidecar .policy.json 触发越权字段 -> 整批原子中断，不产出残缺注册表
    const rbacDir = path.join(projectDir, 'rbac-specs');
    fs.mkdirSync(rbacDir, { recursive: true });
    fs.writeFileSync(path.join(rbacDir, 'ok.dsl'), SAMPLE_DSL_SOURCE, 'utf8');
    fs.writeFileSync(
      path.join(rbacDir, 'denied.surface.json'),
      JSON.stringify(SAMPLE_JSON_SPEC, null, 2),
      'utf8',
    );
    fs.writeFileSync(
      path.join(rbacDir, 'denied.policy.json'),
      JSON.stringify({
        resources: {
          orders: { readFields: ['id'], sortFields: ['id'], maxPageSize: 20 },
        },
      }),
      'utf8',
    );
    expect(() =>
      surfaceCommand(['--dir', rbacDir, '--export-manifest', outManifest, '--json']),
    ).toThrow(/Failed to compile "denied\.surface\.json".*field_denied/u);
    expect(fs.existsSync(outManifest)).toBe(false);

    // 空目录与互斥参数校验
    const emptyDir = path.join(projectDir, 'empty-specs');
    fs.mkdirSync(emptyDir, { recursive: true });
    expect(() => compileSurfaceDirectory({ directory: emptyDir })).toThrow(
      /No Surface specification files/u,
    );
    expect(() =>
      parseSurfaceCommandArguments(['--dir', emptyDir, '--out', 'Page.svelte']),
    ).toThrow(/cannot be combined with --out/u);
    expect(() =>
      parseSurfaceCommandArguments(['--dir', emptyDir, '--block-name', 'custom']),
    ).toThrow(/cannot be combined with --block-name/u);
    expect(() =>
      parseSurfaceCommandArguments(['spec.dsl', '--dir', emptyDir]),
    ).toThrow(/Cannot specify both/u);
  });

  test('bundled dist/index.js CLI entrypoint executes surface --dir and compile-surface alias end-to-end', async () => {
    const { spawnSync } = await import('node:child_process');
    const distEntry = path.resolve(import.meta.dir, '..', 'dist', 'index.js');
    if (!fs.existsSync(distEntry)) return;

    const projectDir = createTempProject();
    const specsDir = path.join(projectDir, 'team-specs');
    fs.mkdirSync(specsDir, { recursive: true });
    fs.writeFileSync(
      path.join(specsDir, 'cockpit.surface.json'),
      JSON.stringify(SAMPLE_JSON_SPEC, null, 2),
      'utf8',
    );
    fs.writeFileSync(path.join(specsDir, 'triage.dsl'), SAMPLE_DSL_SOURCE, 'utf8');

    const registryOut = path.join(projectDir, 'dist-blocks.v1.json');
    const proc = spawnSync(
      process.execPath,
      [
        distEntry,
        'compile-surface',
        '--dir',
        specsDir,
        '--registry-name',
        'cli-spawned-registry',
        '--export-manifest',
        registryOut,
        '--json',
      ],
      { cwd: projectDir, encoding: 'utf8' },
    );

    expect(proc.status).toBe(0);
    const parsedOut = JSON.parse(proc.stdout) as { blockCount: number; registryName: string };
    expect(parsedOut.blockCount).toBe(2);
    expect(parsedOut.registryName).toBe('cli-spawned-registry');
    const loaded = loadBlockRegistryFromFile(registryOut);
    expect(loaded.blocks.map((b) => b.name)).toEqual(['ops-revenue-cockpit', 'inventory-triage']);
  });
});
