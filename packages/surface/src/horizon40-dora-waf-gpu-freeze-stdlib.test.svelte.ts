import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_DORA_GPU_WAF_STDLIB_FUNCTIONS,
  changeFailureStatusOpenUI,
  computeChangeFreezeSummary,
  computeDoraMetricsSummary,
  computeGpuClusterSummary,
  computeWafThreatRuleSummary,
  doraTierOpenUI,
  evaluateOpenUIComputed,
  formatDurationHoursOpenUI,
  generateOpenUIAgentGuide,
  gpuEfficiencyScoreOpenUI,
  groupRatioOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  vramHeadroomPctOpenUI,
  wafBlockRatePctOpenUI,
  zScoreNormalizeOpenUI,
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
    surfaceId: 'h40_dora_waf_gpu_freeze',
    title: 'Horizon-40 Platform & AI Infrastructure Governance',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [],
    widgets: [
      {
        id: 'dora1',
        type: 'dora-metrics-scorecard',
        placement: { columnSpan: 6 },
        props: {
          title: 'Engineering DORA Four-Key Scorecard',
          param: '$selectedDoraTeamId',
          actionLabel: 'Audit Lagging Streams',
          actionParam: '$doraAuditAction',
          teams: [
            {
              id: 'team-edge',
              teamName: 'Edge Runtime',
              deploymentFrequencyPerDay: 5.2,
              leadTimeHours: 2.8,
              changeFailureRatePercent: 1.5,
              mttrHours: 0.4,
              band: 'elite',
            },
            {
              id: 'team-ledger',
              teamName: 'Ledger Core',
              deploymentFrequencyPerDay: 0.6,
              leadTimeHours: 32.0,
              changeFailureRatePercent: 14.0,
              mttrHours: 4.5,
              band: 'medium',
            },
          ],
        },
      },
      {
        id: 'waf1',
        type: 'waf-threat-rule-table',
        placement: { columnSpan: 6 },
        props: {
          title: 'Edge WAF & Prompt-Injection Matrix',
          param: '$selectedWafRuleId',
          rules: [
            {
              id: 'rule-sqli',
              ruleId: 'CRS-942100',
              ruleName: 'SQLi Tautology Block',
              category: 'sqli',
              action: 'block',
              matchedRequests: 12000,
              blockedRequests: 12000,
              falsePositivePercent: 0.1,
              latencyOverheadMs: 0.3,
            },
            {
              id: 'rule-prompt',
              ruleId: 'AI-401',
              ruleName: 'Prompt-Injection Strip',
              category: 'prompt-injection',
              action: 'managed-challenge',
              matchedRequests: 500,
              blockedRequests: 450,
              falsePositivePercent: 2.5,
              latencyOverheadMs: 1.4,
            },
          ],
        },
      },
      {
        id: 'gpu1',
        type: 'gpu-cluster-utilization-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'AI Accelerator GPU Cluster Telemetry',
          param: '$selectedGpuPoolId',
          actionLabel: 'Rebalance Shards',
          actionParam: '$gpuRebalanceAction',
          pools: [
            {
              id: 'pool-h200',
              poolName: 'prod-prefill-tokyo',
              acceleratorType: 'H200-141G',
              allocatedGpus: 64,
              totalGpus: 64,
              smUtilizationPercent: 88.0,
              vramUsedGb: 134.0,
              vramTotalGb: 141,
              eccErrors: 0,
              status: 'vram-bound',
            },
          ],
        },
      },
      {
        id: 'freeze1',
        type: 'change-freeze-calendar-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Production Change-Freeze Windows',
          param: '$selectedFreezeId',
          windows: [
            {
              id: 'win-q4',
              windowTitle: 'FY2026 Q4 Close Freeze',
              scope: 'billing-*',
              reason: 'quarter-close',
              enforcement: 'strict-lock',
              remainingHours: 24.5,
              breakGlassApprovals: 1,
              state: 'active',
            },
          ],
        },
      },
    ],
  };
}

describe('Horizon-40 Wave 2: Zero-<style> OpenUI DORA/WAF/GPU/ChangeFreeze Widgets & 8 Zero-Eval Stdlib Functions', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, and <= 800L across Horizon-40 Surface modules', () => {
    for (const rel of [
      'components/DoraWafGpuFreezeSurfaceWidget.svelte',
      'dora-waf-gpu-freeze-definitions.ts',
      'codegen-dora-waf-gpu-widgets.ts',
      'openui-dora-gpu-waf-stdlib.ts',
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
    for (const wt of [
      'dora-metrics-scorecard',
      'waf-threat-rule-table',
      'gpu-cluster-utilization-card',
      'change-freeze-calendar-card',
    ]) {
      expect(richDefs.widgets.some((w) => w.type === wt)).toBe(true);
      expect(richCatalog.widgets.some((w) => w.type === wt)).toBe(true);
      expect(openuiChatSurfaceCatalog.widgets.some((w) => w.type === wt)).toBe(true);
    }

    const guide = generateOpenUIAgentGuide();
    for (const token of [
      'DoraMetricsScorecard',
      'WafThreatRuleTable',
      'GpuClusterUtilizationCard',
      'ChangeFreezeCalendarCard',
      '@DoraTier',
      '@VramHeadroomPct',
      '@WafBlockRatePct',
      '@GpuEfficiencyScore',
      '@ChangeFailureStatus',
      '@FormatDurationHours',
      '@GroupRatio',
      '@ZScoreNormalize',
    ]) {
      expect(guide.markdown).toContain(token);
    }

    const sampleSpec = buildSampleSpec(richDefs.version);
    const compiled = compileSurfaceToSvelte(sampleSpec, { componentName: 'DoraWafGpuCockpit' });
    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="dora-metrics-scorecard"');
    expect(compiled.svelteCode).toContain('data-surface-widget="waf-threat-rule-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="gpu-cluster-utilization-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="change-freeze-calendar-card"');

    const discord = compileSurfaceToDiscordComponentsV2(sampleSpec);
    const telegram = compileSurfaceToTelegramMessage(sampleSpec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(sampleSpec);
    expect(JSON.stringify(discord)).toContain('Edge Runtime');
    expect(telegram.text).toContain('CRS-942100');
    expect(whatsapp.interactive.body.text).toContain('prod-prefill-tokyo');
    expect(whatsapp.interactive.body.text).toContain('FY2026 Q4 Close Freeze');
  });

  it('computes widget summaries and dispatches in-canvas $param and actionParam interactions via SurfaceRenderer', async () => {
    expect(
      computeDoraMetricsSummary([
        { id: '1', teamName: 'A', deploymentFrequencyPerDay: 4, leadTimeHours: 2, changeFailureRatePercent: 2, mttrHours: 0.5, band: 'elite' },
        { id: '2', teamName: 'B', deploymentFrequencyPerDay: 0.5, leadTimeHours: 30, changeFailureRatePercent: 14, mttrHours: 5, band: 'medium' },
      ]),
    ).toEqual({
      totalTeams: 2,
      eliteCount: 1,
      highCount: 0,
      laggingCount: 1,
      avgChangeFailureRatePercent: 8,
      avgLeadTimeHours: 16,
    });

    expect(
      computeWafThreatRuleSummary([
        { id: '1', ruleId: 'R1', ruleName: 'SQLi', category: 'sqli', action: 'block', matchedRequests: 100, blockedRequests: 100, falsePositivePercent: 0.1, latencyOverheadMs: 0.2 },
        { id: '2', ruleId: 'R2', ruleName: 'Prompt', category: 'prompt-injection', action: 'log-only', matchedRequests: 50, blockedRequests: 0, falsePositivePercent: 3.2, latencyOverheadMs: 1.1 },
      ]),
    ).toEqual({
      totalRules: 2,
      enforcingBlockCount: 1,
      logOnlyCount: 1,
      highFalsePositiveCount: 1,
      totalMatchedRequests: 150,
      totalBlockedRequests: 100,
    });

    expect(
      computeGpuClusterSummary([
        { id: '1', poolName: 'p1', acceleratorType: 'H200-141G', allocatedGpus: 32, totalGpus: 32, smUtilizationPercent: 85, vramUsedGb: 135, vramTotalGb: 141, eccErrors: 1, status: 'vram-bound' },
      ]),
    ).toEqual({
      totalPools: 1,
      allocatedGpus: 32,
      totalGpus: 32,
      constrainedPoolCount: 1,
      avgSmUtilizationPercent: 85,
      totalEccErrors: 1,
    });

    expect(
      computeChangeFreezeSummary([
        { id: '1', windowTitle: 'Q4', scope: '*', reason: 'quarter-close', enforcement: 'strict-lock', remainingHours: 12, breakGlassApprovals: 2, state: 'active' },
      ]),
    ).toEqual({
      totalWindows: 1,
      activeFreezeCount: 1,
      strictLockCount: 1,
      totalBreakGlassApprovals: 2,
    });

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedDoraTeamId = ""',
      '$doraAuditAction = ""',
      '$selectedWafRuleId = ""',
      '$selectedGpuPoolId = ""',
      '$gpuRebalanceAction = ""',
      '$selectedFreezeId = ""',
      'd1 = DoraMetricsScorecard("dora1", {"title":"DORA Four-Key","param":"$selectedDoraTeamId","actionLabel":"Audit Lagging","actionParam":"$doraAuditAction","teams":[{"id":"team-edge","teamName":"Edge Runtime","deploymentFrequencyPerDay":5.2,"leadTimeHours":2.8,"changeFailureRatePercent":1.5,"mttrHours":0.4,"band":"elite"}]})',
      'w1 = WafThreatRuleTable("waf1", {"title":"Edge WAF","param":"$selectedWafRuleId","rules":[{"id":"rule-sqli","ruleId":"CRS-942100","ruleName":"SQLi Block","category":"sqli","action":"block","matchedRequests":12000,"blockedRequests":12000,"falsePositivePercent":0.1,"latencyOverheadMs":0.3}]})',
      'g1 = GpuClusterUtilizationCard("gpu1", {"title":"GPU Cluster","param":"$selectedGpuPoolId","actionLabel":"Rebalance Shards","actionParam":"$gpuRebalanceAction","pools":[{"id":"pool-h200","poolName":"prod-prefill-tokyo","acceleratorType":"H200-141G","allocatedGpus":64,"totalGpus":64,"smUtilizationPercent":88,"vramUsedGb":134,"vramTotalGb":141,"eccErrors":0,"status":"vram-bound"}]})',
      'f1 = ChangeFreezeCalendarCard("freeze1", {"title":"Freeze Windows","param":"$selectedFreezeId","windows":[{"id":"win-q4","windowTitle":"FY2026 Q4 Close Freeze","scope":"billing-*","reason":"quarter-close","enforcement":"strict-lock","remainingHours":24.5,"breakGlassApprovals":1,"state":"active"}]})',
      'Stack("h40_platform_live", [d1, w1, g1, f1], "Horizon 40 Platform Governance", "column")',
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

    await fireEvent.click(view.getByTestId('surface-dora-row-dora1-team-edge'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedDoraTeamId: 'team-edge' }),
    );

    await fireEvent.click(view.getByTestId('surface-dora-action-dora1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ doraAuditAction: 'audit_lagging_dora_streams' }),
    );

    await fireEvent.click(view.getByTestId('surface-waf-row-waf1-rule-sqli'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedWafRuleId: 'rule-sqli' }),
    );

    await fireEvent.click(view.getByTestId('surface-gpu-action-gpu1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ gpuRebalanceAction: 'rebalance_gpu_pools' }),
    );

    await fireEvent.click(view.getByTestId('surface-freeze-row-freeze1-win-q4'));
    expect(onParamChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectedFreezeId: 'win-q4' }),
    );
  });

  it('evaluates all 8 zero-eval DORA/GPU/WAF stdlib functions with prototype-pollution safety', () => {
    expect(BUILTIN_DORA_GPU_WAF_STDLIB_FUNCTIONS.length).toBe(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(189);
    const h40Names = BUILTIN_DORA_GPU_WAF_STDLIB_FUNCTIONS.map((f) => f.name);
    expect(new Set(h40Names).size).toBe(8);
    expect(
      ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => h40Names.includes(f.name)).length,
    ).toBe(8);

    expect(doraTierOpenUI(4.2, 3.5, 1.8, 0.5)).toBe('ELITE');
    expect(doraTierOpenUI(0.5, 48, 10, 4)).toBe('HIGH');
    expect(doraTierOpenUI(0.05, 300, 22, 48)).toBe('MEDIUM');
    expect(doraTierOpenUI(0.01, 900, 45, 240)).toBe('LOW');

    expect(vramHeadroomPctOpenUI(112.8, 141, 1)).toBe(20);
    expect(wafBlockRatePctOpenUI(950, 1000, 1)).toBe(95);
    expect(gpuEfficiencyScoreOpenUI(90, 80, 1)).toBe(86.5);
    expect(changeFailureStatusOpenUI(2.5, 10)).toBe('HEALTHY');
    expect(changeFailureStatusOpenUI(7.5, 10)).toBe('WATCH');
    expect(changeFailureStatusOpenUI(14, 10)).toBe('FREEZE');
    expect(formatDurationHoursOpenUI(0.75)).toBe('45m');
    expect(formatDurationHoursOpenUI(6.5)).toBe('6.5h');
    expect(formatDurationHoursOpenUI(60)).toBe('2d 12h');

    const rows = [
      { team: 'edge', blocked: 180, matched: 200 },
      { team: 'edge', blocked: 90, matched: 100 },
      { team: 'ai', blocked: 340, matched: 400 },
      { team: '__proto__', blocked: 999, matched: 1000 },
    ];
    const grouped = groupRatioOpenUI(rows, 'team', 'blocked', 'matched', 1);
    expect(grouped).toEqual({ edge: 90, ai: 85 });
    expect(groupRatioOpenUI([{ a: 1, b: 2 }], '__proto__', 'a', 'b')).toEqual({});

    expect(zScoreNormalizeOpenUI([10, 20, 30], undefined, 2)).toEqual([-1.22, 0, 1.22]);
    expect(zScoreNormalizeOpenUI([5, 5, 5])).toEqual([0, 0, 0]);

    const ctx = { data: { rows, series: [10, 20, 30] }, params: {} };
    expect(evaluateOpenUIComputed('@DoraTier', [3.0, 4.0, 2.0, 0.5], ctx)).toBe('ELITE');
    expect(evaluateOpenUIComputed('@VramHeadroomPct', [112.8, 141, 1], ctx)).toBe(20);
    expect(evaluateOpenUIComputed('@WafBlockRatePct', [950, 1000, 1], ctx)).toBe(95);
    expect(evaluateOpenUIComputed('@GpuEfficiencyScore', [90, 80, 1], ctx)).toBe(86.5);
    expect(evaluateOpenUIComputed('@ChangeFailureStatus', [14, 10], ctx)).toBe('FREEZE');
    expect(evaluateOpenUIComputed('@FormatDurationHours', [60], ctx)).toBe('2d 12h');
    expect(
      evaluateOpenUIComputed('@GroupRatio', ['rows', 'team', 'blocked', 'matched', 1], ctx),
    ).toEqual({
      edge: 90,
      ai: 85,
    });
    expect(evaluateOpenUIComputed('@ZScoreNormalize', ['series', undefined, 2], ctx)).toEqual([
      -1.22,
      0,
      1.22,
    ]);
  });
});
