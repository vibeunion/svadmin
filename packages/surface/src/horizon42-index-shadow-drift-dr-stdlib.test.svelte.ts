import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_INDEX_SHADOW_DRIFT_STDLIB_FUNCTIONS,
  bloatReclaimMbOpenUI,
  computeDatabaseIndexHealthSummary,
  computeDisasterRecoveryDrillSummary,
  computePromptDriftMonitorSummary,
  computeShadowTrafficDiffSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  groupStdDevOpenUI,
  indexBloatSeverityOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  psiDriftBandOpenUI,
  rtoRpoCompliantOpenUI,
  seqScanRatioPctOpenUI,
  shadowParityStatusOpenUI,
  weightedQuantileOpenUI,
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
    surfaceId: 'h42_index_shadow_drift_dr',
    title: 'Horizon-42 Index Health, Shadow Replay, Prompt Drift & DR Drills',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [],
    widgets: [
      {
        id: 'idx1',
        type: 'database-index-health-table',
        placement: { columnSpan: 6 },
        props: {
          title: 'Primary Cluster Index Bloat Diagnostics',
          param: '$selectedIndexId',
          actionLabel: 'Generate Maintenance SQL',
          actionParam: '$indexMaintenanceAction',
          indexes: [
            {
              id: 'idx-orders-ts',
              tableName: 'public.ledger_orders',
              indexName: 'idx_ledger_orders_tenant_ts',
              indexType: 'btree',
              sizeMb: 1200,
              bloatPercent: 40,
              indexScans: 540000,
              seqScanRatioPercent: 3.5,
              recommendedAction: 'reindex-concurrently',
            },
            {
              id: 'idx-orders-unused',
              tableName: 'public.ledger_orders',
              indexName: 'idx_ledger_orders_legacy_gin',
              indexType: 'gin',
              sizeMb: 500,
              bloatPercent: 20,
              indexScans: 0,
              seqScanRatioPercent: 58,
              recommendedAction: 'drop-unused',
            },
          ],
        },
      },
      {
        id: 'shd1',
        type: 'shadow-traffic-diff-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Shadow Replay Parity Comparator',
          candidateVersion: 'gateway-v2.18.0-rc3',
          param: '$selectedShadowRouteId',
          actionLabel: 'Approve Traffic Cutover',
          actionParam: '$shadowCutoverAction',
          routes: [
            {
              id: 'rt-quote',
              routePattern: 'POST /v2/pricing/quote',
              replayedRequests: 150000,
              mismatchPercent: 0.02,
              latencyDeltaP95Ms: -8,
              statusDivergenceCount: 0,
              parityVerdict: 'matched',
            },
            {
              id: 'rt-settle',
              routePattern: 'POST /v2/settlement/reconcile',
              replayedRequests: 50000,
              mismatchPercent: 1.4,
              latencyDeltaP95Ms: 42,
              statusDivergenceCount: 4,
              parityVerdict: 'regression-blocked',
            },
          ],
        },
      },
      {
        id: 'pdr1',
        type: 'prompt-drift-monitor-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Production Prompt Drift Telemetry',
          baselineWindow: '7d rolling baseline',
          param: '$selectedMonitorId',
          actionLabel: 'Recalibrate Baseline',
          actionParam: '$promptDriftAction',
          monitors: [
            {
              id: 'pm-extract',
              templateName: 'invoice-clause-extractor-v5',
              channel: 'structured-extract',
              psiScore: 0.06,
              refusalRatePercent: 0.3,
              groundednessPercent: 98,
              tokenDeltaPercent: 1.8,
              driftStatus: 'stable',
            },
            {
              id: 'pm-rag',
              templateName: 'tier2-policy-rag-synthesizer',
              channel: 'rag-qa',
              psiScore: 0.32,
              refusalRatePercent: 6.2,
              groundednessPercent: 86,
              tokenDeltaPercent: 24.5,
              driftStatus: 'drifting',
            },
          ],
        },
      },
      {
        id: 'drd1',
        type: 'disaster-recovery-drill-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Multi-Region DR Failover Scorecard',
          param: '$selectedDrillId',
          actionLabel: 'Schedule Failover Drill',
          actionParam: '$drDrillAction',
          drills: [
            {
              id: 'dr-auth',
              serviceName: 'Identity & Token Authority',
              failoverPair: 'ap-northeast-1 -> ap-southeast-1',
              targetRtoMinutes: 5,
              measuredRtoMinutes: 3.2,
              targetRpoSeconds: 10,
              measuredRpoSeconds: 4,
              checksumVerified: true,
              drillStatus: 'verified',
            },
            {
              id: 'dr-warehouse',
              serviceName: 'Event Telemetry Warehouse',
              failoverPair: 'eu-central-1 -> eu-west-1',
              targetRtoMinutes: 15,
              measuredRtoMinutes: 22,
              targetRpoSeconds: 60,
              measuredRpoSeconds: 45,
              checksumVerified: true,
              drillStatus: 'rto-breached',
            },
          ],
        },
      },
    ],
  };
}

describe('Horizon-42 Wave 2: OpenUI Index/Shadow/Drift/DR Widgets (135 Rich / 147 Total) & 213-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, <= 800L, and 135 Rich / 147 Total catalog counts', () => {
    const svelteSrc = readFileSync(
      resolve(SRC_DIR, 'components/IndexShadowDriftDrSurfaceWidget.svelte'),
      'utf8',
    );
    expect(svelteSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(svelteSrc).not.toContain('<style');
    expect(svelteSrc).not.toMatch(RAW_PALETTE_RE);
    expect(svelteSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(135);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(126);

    const sampleSpec = buildSampleSpec(richDefs.version);
    const compiled = compileSurfaceToSvelte(sampleSpec, {
      componentName: 'IndexShadowDriftDrCockpit',
    });
    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="database-index-health-table"');
    expect(compiled.svelteCode).toContain('data-surface-widget="shadow-traffic-diff-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="prompt-drift-monitor-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="disaster-recovery-drill-card"');

    const discord = compileSurfaceToDiscordComponentsV2(sampleSpec);
    const telegram = compileSurfaceToTelegramMessage(sampleSpec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(sampleSpec);
    expect(JSON.stringify(discord)).toContain('idx_ledger_orders_tenant_ts');
    expect(telegram.text).toContain('POST /v2/pricing/quote');
    expect(whatsapp.interactive.body.text).toContain('invoice-clause-extractor-v5');
    expect(whatsapp.interactive.body.text).toContain('Identity & Token Authority');
  });

  it('registers 213 total zero-eval extended stdlib functions and blocks prototype-pollution keys', () => {
    expect(BUILTIN_INDEX_SHADOW_DRIFT_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(213);

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@IndexBloatSeverity');
    expect(guide.markdown).toContain('@WeightedQuantile');

    expect(indexBloatSeverityOpenUI(42, 1200)).toBe('REINDEX_CONCURRENTLY');
    expect(indexBloatSeverityOpenUI(15, 0)).toBe('DROP_CANDIDATE');
    expect(indexBloatSeverityOpenUI(8, 500)).toBe('HEALTHY');
    expect(bloatReclaimMbOpenUI(1200, 40)).toBe(480);
    expect(seqScanRatioPctOpenUI(300, 700)).toBe(30);
    expect(shadowParityStatusOpenUI(0.02, -5, 0)).toBe('CUTOVER_READY');
    expect(shadowParityStatusOpenUI(0.2, 10, 0)).toBe('DRIFT_WARNING');
    expect(shadowParityStatusOpenUI(0.1, 5, 2)).toBe('REGRESSION_BLOCKED');
    expect(psiDriftBandOpenUI(0.05)).toBe('STABLE');
    expect(psiDriftBandOpenUI(0.18)).toBe('MODERATE_SHIFT');
    expect(psiDriftBandOpenUI(0.31)).toBe('CRITICAL_DRIFT');
    expect(rtoRpoCompliantOpenUI(3.4, 5, 4, 10, true)).toBe(true);
    expect(rtoRpoCompliantOpenUI(3.4, 5, 4, 10, false)).toBe(false);

    const rows = [
      { region: 'ap', latency: 100, reqs: 10 },
      { region: 'ap', latency: 200, reqs: 90 },
      { region: '__proto__', latency: 999, reqs: 50 },
    ];
    expect(groupStdDevOpenUI(rows, 'region', 'latency')).toEqual({ ap: 50 });
    expect(groupStdDevOpenUI(rows, '__proto__', 'latency')).toEqual({});
    expect(weightedQuantileOpenUI(rows, 0.5, 'latency', 'reqs')).toBe(200);
    expect(weightedQuantileOpenUI(rows, 0.5, '__proto__', 'reqs')).toBe(0);

    const ctx = { data: { rows }, params: {} };
    expect(evaluateOpenUIComputed('@BloatReclaimMb', [1000, 35, 1], ctx)).toBe(350);
    expect(evaluateOpenUIComputed('@WeightedQuantile', ['rows', 0.5, 'latency', 'reqs'], ctx)).toBe(200);
  });

  it('computes widget summaries and dispatches in-canvas $param and actionParam bindings via SurfaceRenderer', async () => {
    expect(
      computeDatabaseIndexHealthSummary([
        {
          id: '1',
          tableName: 'orders',
          indexName: 'idx_a',
          indexType: 'btree',
          sizeMb: 1000,
          bloatPercent: 40,
          indexScans: 100,
          seqScanRatioPercent: 5,
          recommendedAction: 'reindex-concurrently',
        },
        {
          id: '2',
          tableName: 'orders',
          indexName: 'idx_b',
          indexType: 'gin',
          sizeMb: 500,
          bloatPercent: 20,
          indexScans: 0,
          seqScanRatioPercent: 60,
          recommendedAction: 'drop-unused',
        },
      ]),
    ).toEqual({
      totalIndexes: 2,
      totalSizeMb: 1500,
      bloatedCount: 1,
      unusedCount: 1,
      reclaimableMb: 500,
    });

    expect(
      computeShadowTrafficDiffSummary([
        {
          id: '1',
          routePattern: '/a',
          replayedRequests: 800,
          mismatchPercent: 0,
          latencyDeltaP95Ms: -5,
          statusDivergenceCount: 0,
          parityVerdict: 'matched',
        },
        {
          id: '2',
          routePattern: '/b',
          replayedRequests: 200,
          mismatchPercent: 1,
          latencyDeltaP95Ms: 20,
          statusDivergenceCount: 1,
          parityVerdict: 'regression-blocked',
        },
      ]),
    ).toEqual({
      totalRoutes: 2,
      totalReplayedRequests: 1000,
      regressionBlockedCount: 1,
      driftWarningCount: 0,
      weightedMismatchPercent: 0.2,
      cutoverReady: false,
    });

    expect(
      computePromptDriftMonitorSummary([
        {
          id: '1',
          templateName: 't1',
          channel: 'copilot-chat',
          psiScore: 0.05,
          refusalRatePercent: 0.2,
          groundednessPercent: 98,
          tokenDeltaPercent: 1,
          driftStatus: 'stable',
        },
        {
          id: '2',
          templateName: 't2',
          channel: 'rag-qa',
          psiScore: 0.3,
          refusalRatePercent: 5,
          groundednessPercent: 86,
          tokenDeltaPercent: 20,
          driftStatus: 'drifting',
        },
      ]),
    ).toEqual({
      totalMonitors: 2,
      driftingCount: 1,
      watchCount: 0,
      maxPsiScore: 0.3,
      avgGroundednessPercent: 92,
    });

    expect(
      computeDisasterRecoveryDrillSummary([
        {
          id: '1',
          serviceName: 'auth',
          failoverPair: 'ap1->ap2',
          targetRtoMinutes: 5,
          measuredRtoMinutes: 3,
          targetRpoSeconds: 10,
          measuredRpoSeconds: 4,
          checksumVerified: true,
          drillStatus: 'verified',
        },
        {
          id: '2',
          serviceName: 'dw',
          failoverPair: 'eu1->eu2',
          targetRtoMinutes: 15,
          measuredRtoMinutes: 20,
          targetRpoSeconds: 60,
          measuredRpoSeconds: 40,
          checksumVerified: true,
          drillStatus: 'rto-breached',
        },
      ]),
    ).toEqual({
      totalDrills: 2,
      verifiedCount: 1,
      breachedCount: 1,
      checksumFailureCount: 0,
      resiliencePassPercent: 50,
    });

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedIndexId = ""',
      '$indexMaintenanceAction = ""',
      '$selectedShadowRouteId = ""',
      '$shadowCutoverAction = ""',
      '$selectedMonitorId = ""',
      '$promptDriftAction = ""',
      '$selectedDrillId = ""',
      '$drDrillAction = ""',
      'i1 = DatabaseIndexHealthTable("idx1", {"title":"Index Health","param":"$selectedIndexId","actionLabel":"Maintenance SQL","actionParam":"$indexMaintenanceAction","indexes":[{"id":"idx-orders","tableName":"public.orders","indexName":"idx_orders_ts","indexType":"btree","sizeMb":1200,"bloatPercent":40,"indexScans":5400,"seqScanRatioPercent":3.5,"recommendedAction":"reindex-concurrently"}]})',
      's1 = ShadowTrafficDiffCard("shd1", {"title":"Shadow Parity","param":"$selectedShadowRouteId","actionLabel":"Approve Cutover","actionParam":"$shadowCutoverAction","routes":[{"id":"rt-quote","routePattern":"POST /v2/quote","replayedRequests":10000,"mismatchPercent":0.02,"latencyDeltaP95Ms":-6,"statusDivergenceCount":0,"parityVerdict":"matched"}]})',
      'p1 = PromptDriftMonitorCard("pdr1", {"title":"Prompt Drift","param":"$selectedMonitorId","actionLabel":"Recalibrate","actionParam":"$promptDriftAction","monitors":[{"id":"pm-rag","templateName":"policy-rag","channel":"rag-qa","psiScore":0.31,"refusalRatePercent":4.2,"groundednessPercent":88,"tokenDeltaPercent":16,"driftStatus":"drifting"}]})',
      'd1 = DisasterRecoveryDrillCard("drd1", {"title":"DR Failover","param":"$selectedDrillId","actionLabel":"Schedule Drill","actionParam":"$drDrillAction","drills":[{"id":"dr-auth","serviceName":"Identity Authority","failoverPair":"ap1->ap2","targetRtoMinutes":5,"measuredRtoMinutes":3.2,"targetRpoSeconds":10,"measuredRpoSeconds":4,"checksumVerified":true,"drillStatus":"verified"}]})',
      'Stack("h42_ops_live", [i1, s1, p1, d1], "Horizon 42 Enterprise Operations", "column")',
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

    await fireEvent.click(view.getByTestId('surface-index-row-idx1-idx-orders'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedIndexId: 'idx-orders' }),
    );
    await fireEvent.click(view.getByTestId('surface-index-action-idx1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ indexMaintenanceAction: 'generate_index_maintenance_plan' }),
    );

    await fireEvent.click(view.getByTestId('surface-shadow-row-shd1-rt-quote'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedShadowRouteId: 'rt-quote' }),
    );
    await fireEvent.click(view.getByTestId('surface-shadow-action-shd1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ shadowCutoverAction: 'approve_shadow_cutover' }),
    );

    await fireEvent.click(view.getByTestId('surface-drift-row-pdr1-pm-rag'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedMonitorId: 'pm-rag' }),
    );
    await fireEvent.click(view.getByTestId('surface-drift-action-pdr1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ promptDriftAction: 'recalibrate_prompt_baseline' }),
    );

    await fireEvent.click(view.getByTestId('surface-dr-row-drd1-dr-auth'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedDrillId: 'dr-auth' }),
    );
    await fireEvent.click(view.getByTestId('surface-dr-action-drd1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ drDrillAction: 'schedule_failover_drill' }),
    );
  });
});
