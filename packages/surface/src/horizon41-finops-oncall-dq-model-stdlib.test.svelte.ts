import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_FINOPS_ONCALL_DQ_STDLIB_FUNCTIONS,
  budgetBurnStatusOpenUI,
  chargebackSharePctOpenUI,
  computeCostAllocationSummary,
  computeDataQualitySummary,
  computeModelRegistrySummary,
  computeOnCallScheduleSummary,
  dqPassRatePctOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  groupSharePctOpenUI,
  iqrBoundsOpenUI,
  oncallCoverageStatusOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  trafficSplitValidOpenUI,
  ttftSloGradeOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy, SurfaceSpec } from './types.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /(?<!&)#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

function buildSampleSpec(catalogVersion: string): SurfaceSpec {
  return {
    schemaVersion: 'surface/v1',
    catalogVersion,
    surfaceId: 'h41_finops_oncall_dq_model',
    title: 'Horizon-41 FinOps, On-Call, Data Quality & Model Registry Governance',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [],
    widgets: [
      {
        id: 'cost1',
        type: 'cost-allocation-matrix',
        placement: { columnSpan: 6 },
        props: {
          title: 'Cloud & AI Token Chargeback Matrix',
          currency: '$',
          param: '$selectedBusinessUnitId',
          actionLabel: 'Export Showback Ledger',
          actionParam: '$chargebackExportAction',
          allocations: [
            {
              id: 'bu-copilot',
              businessUnit: 'Enterprise AI Copilot',
              environment: 'production',
              computeUsd: 18400,
              aiTokensUsd: 26800,
              storageUsd: 3100,
              budgetUsd: 45000,
              taggedCoveragePercent: 98.4,
            },
            {
              id: 'bu-lake',
              businessUnit: 'Analytics Lakehouse',
              environment: 'shared-infra',
              computeUsd: 14000,
              aiTokensUsd: 3200,
              storageUsd: 6800,
              budgetUsd: 30000,
              taggedCoveragePercent: 86.0,
            },
          ],
        },
      },
      {
        id: 'rot1',
        type: 'incident-oncall-schedule-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Global SRE On-Call Roster',
          param: '$selectedRotationId',
          actionLabel: 'Trigger Pager Drill',
          actionParam: '$oncallDrillAction',
          rotations: [
            {
              id: 'rot-apac',
              rotationName: 'APAC Core Runtime',
              primaryResponder: 'lin.chen',
              secondaryResponder: 'mei.tan',
              escalationTier: 'L2-service-owner',
              handoffRemainingHours: 5.5,
              activeIncidents: 0,
              coverageState: 'covered',
            },
            {
              id: 'rot-llm',
              rotationName: 'LLM Serving Cluster',
              primaryResponder: 'alex.wu',
              secondaryResponder: 'unassigned',
              escalationTier: 'L3-principal',
              handoffRemainingHours: 1.2,
              activeIncidents: 2,
              coverageState: 'gap-alert',
            },
          ],
        },
      },
      {
        id: 'dq1',
        type: 'data-quality-rule-table',
        placement: { columnSpan: 6 },
        props: {
          title: 'Warehouse Data-Contract Assertions',
          param: '$selectedDqRuleId',
          rules: [
            {
              id: 'dq-pk',
              datasetName: 'mart.fact_settlement_orders',
              ruleName: 'order_id composite uniqueness',
              dimension: 'uniqueness',
              evaluatedRows: 1000000,
              failedRows: 0,
              thresholdPercent: 100,
              severity: 'blocking',
            },
            {
              id: 'dq-drift',
              datasetName: 'raw.telemetry_inference_spans',
              ruleName: 'token_count PSI drift',
              dimension: 'distribution-drift',
              evaluatedRows: 500000,
              failedRows: 20000,
              thresholdPercent: 98,
              severity: 'blocking',
            },
          ],
        },
      },
      {
        id: 'mdl1',
        type: 'model-registry-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Production Model Registry & Canary Split',
          param: '$selectedModelRegistryId',
          actionLabel: 'Promote Challenger',
          actionParam: '$promoteModelAction',
          models: [
            {
              id: 'mdl-champ',
              modelName: 'enterprise-reasoner-32b',
              versionTag: 'v4.2.0-int8',
              stage: 'champion',
              trafficWeightPercent: 85,
              ttftP95Ms: 310,
              evalPassPercent: 94.6,
            },
            {
              id: 'mdl-canary',
              modelName: 'enterprise-reasoner-32b',
              versionTag: 'v4.3.0-dpo-rc1',
              stage: 'challenger-canary',
              trafficWeightPercent: 15,
              ttftP95Ms: 285,
              evalPassPercent: 96.2,
            },
          ],
        },
      },
    ],
  };
}

describe('Horizon-41 Wave 2: Zero-<style> OpenUI FinOps/On-Call/Data-Quality/Model-Registry Widgets & 8 Zero-Eval Stdlib Functions', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, and <= 800L across Horizon-41 Surface modules', () => {
    for (const rel of [
      'components/FinopsOncallDqModelSurfaceWidget.svelte',
      'finops-oncall-dq-model-definitions.ts',
      'codegen-finops-oncall-dq-widgets.ts',
      'openui-finops-oncall-dq-stdlib.ts',
      'codegen-extra-widgets.ts',
      'openui-consumer-extra-lines.ts',
      'openui-horizon-reexports.ts',
      'openui-param-widget-registry.ts',
      'openui-stdlib-barrel.ts',
      'openui-agent-guide.ts',
      'rich-definitions.ts',
      'rich.ts',
    ]) {
      const src = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      if (rel.endsWith('.svelte')) {
        expect(src).not.toContain('<style');
      }
      expect(src).not.toMatch(RAW_PALETTE_RE);
      expect(src).not.toMatch(HEX_OR_RGB_RE);
    }
  });

  it('registers all 4 widgets across Rich/Chat catalogs, OpenUI parser, agent guide, zero-<style> Svelte 5 codegen, and 8-channel IM compilers', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCatalog = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(127);
    for (const wt of [
      'cost-allocation-matrix',
      'incident-oncall-schedule-card',
      'data-quality-rule-table',
      'model-registry-card',
    ]) {
      expect(richDefs.widgets.some((w) => w.type === wt)).toBe(true);
      expect(richCatalog.widgets.some((w) => w.type === wt)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    for (const token of [
      'CostAllocationMatrix',
      'IncidentOnCallScheduleCard',
      'DataQualityRuleTable',
      'ModelRegistryCard',
      '@ChargebackSharePct',
      '@BudgetBurnStatus',
      '@DqPassRatePct',
      '@OncallCoverageStatus',
      '@TtftSloGrade',
      '@TrafficSplitValid',
      '@GroupSharePct',
      '@IqrBounds',
    ]) {
      expect(guide.markdown).toContain(token);
    }

    const sampleSpec = buildSampleSpec(richDefs.version);
    const compiled = compileSurfaceToSvelte(sampleSpec, { componentName: 'FinopsOncallDqCockpit' });
    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="cost-allocation-matrix"');
    expect(compiled.svelteCode).toContain('data-surface-widget="incident-oncall-schedule-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="data-quality-rule-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="model-registry-card"');

    const discord = compileSurfaceToDiscordComponentsV2(sampleSpec);
    const telegram = compileSurfaceToTelegramMessage(sampleSpec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(sampleSpec);
    expect(JSON.stringify(discord)).toContain('Enterprise AI Copilot');
    expect(telegram.text).toContain('APAC Core Runtime');
    expect(whatsapp.interactive.body.text).toContain('mart.fact_settlement_orders');
    expect(whatsapp.interactive.body.text).toContain('enterprise-reasoner-32b');
  });

  it('computes widget summaries and dispatches in-canvas $param and actionParam interactions via SurfaceRenderer', async () => {
    expect(
      computeCostAllocationSummary([
        { id: '1', businessUnit: 'AI', environment: 'production', computeUsd: 10000, aiTokensUsd: 20000, storageUsd: 2000, budgetUsd: 30000, taggedCoveragePercent: 96 },
        { id: '2', businessUnit: 'Data', environment: 'shared-infra', computeUsd: 12000, aiTokensUsd: 4000, storageUsd: 2000, budgetUsd: 20000, taggedCoveragePercent: 84 },
      ]),
    ).toEqual({
      totalUnits: 2,
      totalSpendUsd: 50000,
      totalBudgetUsd: 50000,
      overBudgetCount: 1,
      lowTagCoverageCount: 1,
      aiSpendSharePercent: 48,
    });

    expect(
      computeOnCallScheduleSummary([
        { id: '1', rotationName: 'APAC', primaryResponder: 'a', secondaryResponder: 'b', escalationTier: 'L2-service-owner', handoffRemainingHours: 6, activeIncidents: 0, coverageState: 'covered' },
        { id: '2', rotationName: 'LLM', primaryResponder: 'c', secondaryResponder: 'unassigned', escalationTier: 'L3-principal', handoffRemainingHours: 1, activeIncidents: 2, coverageState: 'gap-alert' },
      ]),
    ).toEqual({
      totalRotations: 2,
      gapAlertCount: 1,
      handoffDueCount: 0,
      totalActiveIncidents: 2,
    });

    expect(
      computeDataQualitySummary([
        { id: '1', datasetName: 'orders', ruleName: 'pk', dimension: 'uniqueness', evaluatedRows: 1000, failedRows: 0, thresholdPercent: 100, severity: 'blocking' },
        { id: '2', datasetName: 'spans', ruleName: 'drift', dimension: 'distribution-drift', evaluatedRows: 1000, failedRows: 50, thresholdPercent: 98, severity: 'blocking' },
      ]),
    ).toEqual({
      totalRules: 2,
      breachedRuleCount: 1,
      blockingBreachCount: 1,
      overallPassPercent: 97.5,
    });

    expect(
      computeModelRegistrySummary([
        { id: '1', modelName: 'm', versionTag: 'v1', stage: 'champion', trafficWeightPercent: 85, ttftP95Ms: 300, evalPassPercent: 94 },
        { id: '2', modelName: 'm', versionTag: 'v2', stage: 'challenger-canary', trafficWeightPercent: 15, ttftP95Ms: 280, evalPassPercent: 96 },
      ]),
    ).toEqual({
      totalModels: 2,
      championCount: 1,
      canaryCount: 1,
      totalTrafficPercent: 100,
      trafficBalanced: true,
      avgEvalPassPercent: 95,
    });

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedBusinessUnitId = ""',
      '$chargebackExportAction = ""',
      '$selectedRotationId = ""',
      '$oncallDrillAction = ""',
      '$selectedDqRuleId = ""',
      '$selectedModelRegistryId = ""',
      '$promoteModelAction = ""',
      'c1 = CostAllocationMatrix("cost1", {"title":"Chargeback Matrix","param":"$selectedBusinessUnitId","actionLabel":"Export Showback","actionParam":"$chargebackExportAction","allocations":[{"id":"bu-copilot","businessUnit":"Enterprise AI Copilot","environment":"production","computeUsd":18400,"aiTokensUsd":26800,"storageUsd":3100,"budgetUsd":45000,"taggedCoveragePercent":98.4}]})',
      'r1 = IncidentOnCallScheduleCard("rot1", {"title":"On-Call Roster","param":"$selectedRotationId","actionLabel":"Trigger Drill","actionParam":"$oncallDrillAction","rotations":[{"id":"rot-apac","rotationName":"APAC Core","primaryResponder":"lin.chen","secondaryResponder":"mei.tan","escalationTier":"L2-service-owner","handoffRemainingHours":5.5,"activeIncidents":0,"coverageState":"covered"}]})',
      'q1 = DataQualityRuleTable("dq1", {"title":"Data Quality","param":"$selectedDqRuleId","rules":[{"id":"dq-pk","datasetName":"mart.orders","ruleName":"order_id uniqueness","dimension":"uniqueness","evaluatedRows":10000,"failedRows":0,"thresholdPercent":100,"severity":"blocking"}]})',
      'm1 = ModelRegistryCard("mdl1", {"title":"Model Registry","param":"$selectedModelRegistryId","actionLabel":"Promote Challenger","actionParam":"$promoteModelAction","models":[{"id":"mdl-canary","modelName":"enterprise-reasoner-32b","versionTag":"v4.3.0","stage":"challenger-canary","trafficWeightPercent":100,"ttftP95Ms":285,"evalPassPercent":96.2}]})',
      'Stack("h41_governance_live", [c1, r1, q1, m1], "Horizon 41 Governance", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-cost-row-cost1-bu-copilot'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedBusinessUnitId: 'bu-copilot' }),
    );

    await fireEvent.click(view.getByTestId('surface-cost-action-cost1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ chargebackExportAction: 'export_chargeback_ledger' }),
    );

    await fireEvent.click(view.getByTestId('surface-oncall-row-rot1-rot-apac'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedRotationId: 'rot-apac' }),
    );

    await fireEvent.click(view.getByTestId('surface-oncall-action-rot1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ oncallDrillAction: 'trigger_oncall_pager_drill' }),
    );

    await fireEvent.click(view.getByTestId('surface-dq-row-dq1-dq-pk'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedDqRuleId: 'dq-pk' }),
    );

    await fireEvent.click(view.getByTestId('surface-model-row-mdl1-mdl-canary'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedModelRegistryId: 'mdl-canary' }),
    );

    await fireEvent.click(view.getByTestId('surface-model-action-mdl1'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ promoteModelAction: 'promote_challenger_model' }),
    );
  });

  it('evaluates all 8 zero-eval FinOps/On-Call/Data-Quality/Model-Registry stdlib functions with prototype-pollution safety', () => {
    expect(BUILTIN_FINOPS_ONCALL_DQ_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(197);
    const h41Names = BUILTIN_FINOPS_ONCALL_DQ_STDLIB_FUNCTIONS.map((f) => f.name);
    expect(new Set(h41Names).size).toBe(8);
    expect(
      ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => h41Names.includes(f.name)).length,
    ).toBe(8);

    expect(chargebackSharePctOpenUI(25000, 100000, 1)).toBe(25);
    expect(budgetBurnStatusOpenUI(32000, 40000)).toBe('UNDER_BUDGET');
    expect(budgetBurnStatusOpenUI(38000, 40000)).toBe('NEAR_LIMIT');
    expect(budgetBurnStatusOpenUI(45000, 40000)).toBe('OVER_BUDGET');
    expect(dqPassRatePctOpenUI(100000, 1500, 2)).toBe(98.5);
    expect(oncallCoverageStatusOpenUI(6, 0, 'mei.tan')).toBe('COVERED');
    expect(oncallCoverageStatusOpenUI(1.5, 0, 'mei.tan')).toBe('HANDOFF_SOON');
    expect(oncallCoverageStatusOpenUI(5, 0, 'unassigned')).toBe('ESCALATE');
    expect(ttftSloGradeOpenUI(280)).toBe('FAST');
    expect(ttftSloGradeOpenUI(650)).toBe('ACCEPTABLE');
    expect(ttftSloGradeOpenUI(1400)).toBe('BREACH');

    const models = [
      { trafficWeightPercent: 85 },
      { trafficWeightPercent: 15 },
    ];
    expect(trafficSplitValidOpenUI(models, 'trafficWeightPercent')).toBe(true);
    expect(trafficSplitValidOpenUI([{ trafficWeightPercent: 70 }], 'trafficWeightPercent')).toBe(false);
    expect(trafficSplitValidOpenUI(models, '__proto__')).toBe(false);

    const spendRows = [
      { bu: 'ai', spend: 60 },
      { bu: 'data', spend: 40 },
      { bu: '__proto__', spend: 999 },
    ];
    expect(groupSharePctOpenUI(spendRows, 'bu', 'spend', 1)).toEqual({ ai: 60, data: 40 });
    expect(groupSharePctOpenUI(spendRows, '__proto__', 'spend')).toEqual({});
    expect(groupSharePctOpenUI(spendRows, 'bu', 'constructor')).toEqual({});

    const iqr = iqrBoundsOpenUI([10, 12, 14, 15, 16, 18, 95], undefined, 1.5, 2);
    expect(iqr).toEqual({
      q1: 13,
      q3: 17,
      iqr: 4,
      lowerFence: 7,
      upperFence: 23,
      outlierCount: 1,
    });
    expect(iqrBoundsOpenUI([{ x: 10 }], 'prototype')).toEqual({
      q1: 0,
      q3: 0,
      iqr: 0,
      lowerFence: 0,
      upperFence: 0,
      outlierCount: 0,
    });

    const ctx = {
      data: { models, spendRows, samples: [10, 12, 14, 15, 16, 18, 95] },
      params: {},
    };
    expect(evaluateOpenUIComputed('@ChargebackSharePct', [25000, 100000, 1], ctx)).toBe(25);
    expect(evaluateOpenUIComputed('@BudgetBurnStatus', [45000, 40000], ctx)).toBe('OVER_BUDGET');
    expect(evaluateOpenUIComputed('@DqPassRatePct', [100000, 1500, 2], ctx)).toBe(98.5);
    expect(evaluateOpenUIComputed('@OncallCoverageStatus', [5, 0, 'unassigned'], ctx)).toBe('ESCALATE');
    expect(evaluateOpenUIComputed('@TtftSloGrade', [280], ctx)).toBe('FAST');
    expect(evaluateOpenUIComputed('@TrafficSplitValid', ['models', 'trafficWeightPercent'], ctx)).toBe(true);
    expect(evaluateOpenUIComputed('@GroupSharePct', ['spendRows', 'bu', 'spend', 1], ctx)).toEqual({
      ai: 60,
      data: 40,
    });
    expect(evaluateOpenUIComputed('@IqrBounds', ['samples', undefined, 1.5, 2], ctx)).toEqual({
      q1: 13,
      q3: 17,
      iqr: 4,
      lowerFence: 7,
      upperFence: 23,
      outlierCount: 1,
    });
  });
});
