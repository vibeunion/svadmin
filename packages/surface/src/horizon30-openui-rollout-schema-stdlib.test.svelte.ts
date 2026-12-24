import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_NETWORK_SCHEMA_STDLIB_FUNCTIONS,
  base64UrlEncodeOpenUI,
  byteLengthOpenUI,
  cidrContainsOpenUI,
  computeCostBreakdownSummary,
  computeReleaseRolloutSummary,
  computeSchemaFieldSummary,
  diffKeysOpenUI,
  evaluateOpenUIComputed,
  formatLatencyOpenUI,
  generateOpenUIAgentGuide,
  isValidEmailOpenUI,
  isValidUuidOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  shannonEntropyOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy } from './types.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

function collectSvelteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectSvelteFiles(full));
    } else if (entry.endsWith('.svelte')) {
      out.push(full);
    }
  }
  return out;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-30 Lane 2: BreadcrumbBar/SchemaFieldTable/ReleaseRolloutCard/CostBreakdownCard (83 Rich / 95 Total Widgets) & 109-Function Zero-Eval Stdlib', () => {
  it('maintains 100% package-wide zero <style> blocks AND zero raw Tailwind palette leaks across all 50 @svadmin/surface src Svelte components', () => {
    const allSurfaceSvelte = collectSvelteFiles(currentDir);
    expect(allSurfaceSvelte.length).toBeGreaterThanOrEqual(50);
    for (const filePath of allSurfaceSvelte) {
      const src = readFileSync(filePath, 'utf8');
      expect(src, filePath).not.toContain('<style');
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(withoutVars, filePath).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('reaches >= 83 Rich catalog widgets (95 total surface widget definitions) and >= 109 built-in extended zero-eval stdlib functions', () => {
    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(83);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(109);

    const richTypes = new Set(richDefs.widgets.map((d) => d.type));
    for (const widgetType of [
      'breadcrumb-bar',
      'schema-field-table',
      'release-rollout-card',
      'cost-breakdown-card',
    ]) {
      expect(richTypes.has(widgetType)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === widgetType)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('BreadcrumbBar');
    expect(guide.markdown).toContain('SchemaFieldTable');
    expect(guide.markdown).toContain('ReleaseRolloutCard');
    expect(guide.markdown).toContain('CostBreakdownCard');
    expect(guide.markdown).toContain('@CidrContains');
    expect(guide.markdown).toContain('@IsValidUuid');
    expect(guide.markdown).toContain('@ShannonEntropy');
    expect(guide.markdown).toContain('@DiffKeys');
    expect(guide.markdown).toContain('@FormatLatency');
  });

  it('parses, renders, interacts with BreadcrumbBar/SchemaFieldTable/ReleaseRolloutCard/CostBreakdownCard, and compiles to Svelte 5 & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$activeScope = "payments-api"',
      '$selectedField = ""',
      '$selectedWave = ""',
      '$rolloutDecision = ""',
      '$selectedCostCategory = ""',
      'crumbs = BreadcrumbBar("bb_1", {"title":"Cluster Scope","param":"$activeScope","activeKey":"payments-api","items":[{"key":"global","label":"Global Fleet"},{"key":"ap-northeast-1","label":"Tokyo Prod","badge":"AZ-1"},{"key":"payments-api","label":"payments-api"}]})',
      'schema = SchemaFieldTable("sf_1", {"title":"Invoice Payload Contract","entityName":"InvoiceRecord","format":"openapi","param":"$selectedField","fields":[{"name":"invoice_id","type":"uuid","required":true,"primaryKey":true,"description":"Primary ID"},{"name":"legacy_code","type":"string","nullable":true,"deprecated":true}]})',
      'rollout = ReleaseRolloutCard("rr_1", {"title":"Edge Canary Rollout","version":"v3.8.0","baselineVersion":"v3.7.4","strategy":"canary","maxErrorRatePercent":0.5,"actionLabel":"Promote 100%","actionParam":"$rolloutDecision","param":"$selectedWave","waves":[{"id":"w1","label":"Ring 1","weightPercent":10,"status":"completed","errorRatePercent":0.05,"p95LatencyMs":34},{"id":"w2","label":"Ring 2","weightPercent":25,"status":"active","errorRatePercent":0.12,"p95LatencyMs":40}]})',
      'cost = CostBreakdownCard("cb_1", {"title":"Monthly Cloud Spend","currency":"$","periodLabel":"2026-12 MTD","budgetCap":10000,"param":"$selectedCostCategory","items":[{"key":"gpu","label":"GPU Inference","amount":5000,"deltaPercent":10.5,"tone":"primary"},{"key":"db","label":"Postgres HA","amount":3000,"deltaPercent":-2.5,"tone":"info"}]})',
      'Stack("h30_workbench_1", [crumbs, schema, rollout, cost], "Platform Rollout & FinOps Console", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected valid SurfaceSpec');

    expect(
      computeSchemaFieldSummary([
        { name: 'invoice_id', type: 'uuid', required: true, primaryKey: true },
        { name: 'legacy_code', type: 'string', deprecated: true },
      ]),
    ).toEqual({
      totalFields: 2,
      requiredCount: 1,
      primaryKeyCount: 1,
      deprecatedCount: 1,
    });

    expect(
      computeReleaseRolloutSummary({
        maxErrorRatePercent: 0.5,
        waves: [
          { id: 'w1', label: 'Ring 1', weightPercent: 10, status: 'completed', errorRatePercent: 0.05 },
          { id: 'w2', label: 'Ring 2', weightPercent: 25, status: 'active', errorRatePercent: 0.12 },
        ],
      }),
    ).toEqual({
      activeTrafficPercent: 25,
      completedWaves: 1,
      totalWaves: 2,
      breachedErrorGate: false,
      overallStatus: 'healthy',
    });

    const costSummary = computeCostBreakdownSummary({
      budgetCap: 10000,
      items: [
        { key: 'gpu', label: 'GPU Inference', amount: 5000, tone: 'primary' },
        { key: 'db', label: 'Postgres HA', amount: 3000, tone: 'info' },
      ],
    });
    expect(costSummary.totalAmount).toBe(8000);
    expect(costSummary.budgetUtilizationPercent).toBe(80);
    expect(costSummary.overBudget).toBe(false);
    expect(costSummary.shares.map((s) => s.sharePercent)).toEqual([62.5, 37.5]);

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-breadcrumb-item-bb_1-ap-northeast-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ activeScope: 'ap-northeast-1' }),
    );

    await fireEvent.click(view.getByTestId('surface-schema-field-sf_1-invoice_id'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedField: 'invoice_id' }),
    );

    await fireEvent.click(view.getByTestId('surface-rollout-wave-rr_1-w2'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ selectedWave: 'w2' }));

    await fireEvent.click(view.getByTestId('surface-rollout-action-rr_1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ rolloutDecision: 'v3.8.0:Promote 100%' }),
    );

    await fireEvent.click(view.getByTestId('surface-cost-item-cb_1-gpu'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedCostCategory: 'gpu' }),
    );

    const codegen = compileSurfaceToSvelte(parsed.spec, { componentName: 'H30RolloutConsole' });
    expect(codegen.svelteCode).toContain('Cluster Scope');
    expect(codegen.svelteCode).toContain('Invoice Payload Contract');
    expect(codegen.svelteCode).toContain('Edge Canary Rollout');
    expect(codegen.svelteCode).toContain('Monthly Cloud Spend');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec);
    const telegram = compileSurfaceToTelegramMessage(parsed.spec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec);
    expect(JSON.stringify(discord.components)).toContain('Edge Canary Rollout');
    expect(telegram.text).toContain('Invoice Payload Contract');
    expect(whatsapp.interactive.body.text).toContain('Monthly Cloud Spend');
  });

  it('evaluates all 8 zero-eval CIDR/Email/UUID/Entropy/ByteLength/Base64Url/DiffKeys/FormatLatency stdlib functions safely', () => {
    expect(BUILTIN_NETWORK_SCHEMA_STDLIB_FUNCTIONS.map((f) => f.name)).toEqual([
      '@CidrContains',
      '@IsValidEmail',
      '@IsValidUuid',
      '@ShannonEntropy',
      '@ByteLength',
      '@Base64UrlEncode',
      '@DiffKeys',
      '@FormatLatency',
    ]);

    expect(cidrContainsOpenUI('10.24.0.0/16', '10.24.99.5')).toBe(true);
    expect(cidrContainsOpenUI('10.24.0.0/16', '10.25.0.1')).toBe(false);
    expect(isValidEmailOpenUI('ops.team+alert@svadmin.dev')).toBe(true);
    expect(isValidEmailOpenUI('bad..dots@svadmin.dev')).toBe(false);
    expect(isValidUuidOpenUI('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUuidOpenUI('not-a-uuid')).toBe(false);
    expect(shannonEntropyOpenUI('aaaa')).toBe(0);
    expect(shannonEntropyOpenUI('0123456789abcdef', 2)).toBe(4);
    expect(byteLengthOpenUI('SVAdmin中文')).toBe(13);
    expect(base64UrlEncodeOpenUI('{"alg":"EdDSA"}')).toBe('eyJhbGciOiJFZERTQSJ9');
    expect(
      diffKeysOpenUI(
        { host: 'db-1', replicas: 2, legacy: true },
        { host: 'db-1', replicas: 4, tls: 'strict' },
      ),
    ).toEqual({
      added: ['tls'],
      removed: ['legacy'],
      changed: ['replicas'],
      unchangedCount: 1,
    });
    expect(formatLatencyOpenUI(0.45)).toBe('450µs');
    expect(formatLatencyOpenUI(42.34)).toBe('42.3ms');
    expect(formatLatencyOpenUI(1480)).toBe('1.48s');
    expect(formatLatencyOpenUI(125000)).toBe('2m 5s');

    const ctx = {
      data: {
        cfgA: { region: 'ap-northeast-1', maxConn: 100 },
        cfgB: { region: 'ap-northeast-1', maxConn: 250, pooler: true },
      },
      params: {},
    };
    expect(evaluateOpenUIComputed('@CidrContains', ['192.168.1.0/24', '192.168.1.42'], ctx)).toBe(true);
    expect(evaluateOpenUIComputed('@IsValidEmail', ['sre@example.org'], ctx)).toBe(true);
    expect(
      evaluateOpenUIComputed('@IsValidUuid', ['018f3a90-5d2e-7b1a-8c3d-9f0e1a2b3c4d'], ctx),
    ).toBe(true);
    expect(evaluateOpenUIComputed('@ShannonEntropy', ['abab', 2], ctx)).toBe(1);
    expect(evaluateOpenUIComputed('@ByteLength', ['hello'], ctx)).toBe(5);
    expect(evaluateOpenUIComputed('@Base64UrlEncode', ['ok'], ctx)).toBe('b2s');
    expect(evaluateOpenUIComputed('@DiffKeys', ['cfgA', 'cfgB'], ctx)).toEqual({
      added: ['pooler'],
      removed: [],
      changed: ['maxConn'],
      unchangedCount: 1,
    });
    expect(evaluateOpenUIComputed('@FormatLatency', [2450], ctx)).toBe('2.45s');
  });
});
