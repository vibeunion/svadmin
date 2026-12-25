import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_COST_ZT_SUNSET_CDC_STDLIB_FUNCTIONS,
  cidrHostCapacityOpenUI,
  computeApiDeprecationSunsetSummary,
  computeCdcReplicationSlotSummary,
  computeCostAnomalyAttributionSummary,
  computeZeroTrustDevicePostureSummary,
  costSpikeSigmaOpenUI,
  durationHumanizeOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  groupIqrOpenUI,
  openuiChatSurfaceCatalog,
  pareto80CountOpenUI,
  parseOpenUIArbitraryProgram,
  sunsetUrgencyBandOpenUI,
  walSlotRiskVerdictOpenUI,
  zeroTrustScorePctOpenUI,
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
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<!&)#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

function buildSampleSpec(catalogVersion: string): SurfaceSpec {
  return {
    schemaVersion: 'surface/v1',
    catalogVersion,
    surfaceId: 'h44_cost_zt_sunset_cdc',
    title: 'Horizon-44 FinOps Spike Attribution, Zero-Trust Posture, API Sunset & CDC WAL Guard',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [],
    widgets: [
      {
        id: 'cost1',
        type: 'cost-anomaly-attribution-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Cloud & AI Token Spend Anomaly Attribution',
          currency: '$',
          param: '$selectedCostDriverId',
          actionLabel: 'Enforce Spend Cap',
          actionParam: '$enforceCostCapAction',
          drivers: [
            {
              id: 'drv-rerank',
              dimensionLabel: 'prod-apac / cross-encoder-rerank-gpu',
              costCategory: 'ai-inference',
              baselineDailyUsd: 340,
              observedDailyUsd: 1190,
              sigmaZScore: 4.6,
              severity: 'runaway',
            },
            {
              id: 'drv-egress',
              dimensionLabel: 'prod-eu / multi-az-replication-egress',
              costCategory: 'egress',
              baselineDailyUsd: 210,
              observedDailyUsd: 245,
              sigmaZScore: 1.1,
              severity: 'normal',
            },
          ],
        },
      },
      {
        id: 'zt1',
        type: 'zero-trust-device-posture-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Zero-Trust Endpoint Posture & mTLS Fleet Attestation',
          param: '$selectedPostureCohortId',
          actionLabel: 'Quarantine Non-Compliant',
          actionParam: '$zeroTrustQuarantineAction',
          cohorts: [
            {
              id: 'zt-macos-eng',
              cohortLabel: 'Engineering Workstations (APAC)',
              platform: 'macos',
              totalEndpoints: 180,
              mtlsBoundCount: 180,
              diskEncryptedCount: 180,
              edrHealthyCount: 180,
              verdict: 'trusted',
            },
            {
              id: 'zt-vendor-linux',
              cohortLabel: 'External Build Nodes',
              platform: 'linux',
              totalEndpoints: 20,
              mtlsBoundCount: 15,
              diskEncryptedCount: 18,
              edrHealthyCount: 10,
              verdict: 'quarantined',
            },
          ],
        },
      },
      {
        id: 'sun1',
        type: 'api-deprecation-sunset-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'RFC 8594 API Deprecation & Sunset Migration Tracker',
          param: '$selectedSunsetEndpointId',
          actionLabel: 'Schedule Brownout Window',
          actionParam: '$sunsetBrownoutAction',
          endpoints: [
            {
              id: 'ep-legacy-auth',
              endpointRoute: 'POST /v1/auth/legacy-apikey',
              replacementRoute: 'POST /v2/oauth/token-exchange',
              daysUntilSunset: 9,
              activeCallersCount: 14,
              residualTrafficPercent: 6.8,
              urgency: 'imminent',
            },
            {
              id: 'ep-batch-csv',
              endpointRoute: 'GET /v1/ledger/raw-csv',
              replacementRoute: 'POST /v2/ledger/parquet-stream',
              daysUntilSunset: 62,
              activeCallersCount: 4,
              residualTrafficPercent: 1.2,
              urgency: 'planned',
            },
          ],
        },
      },
      {
        id: 'cdc1',
        type: 'cdc-replication-slot-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'PostgreSQL CDC Logical Replication Slot & WAL Guard',
          param: '$selectedCdcSlotId',
          actionLabel: 'Reclaim Stale WAL Slot',
          actionParam: '$cdcWalReclaimAction',
          slots: [
            {
              id: 'slot-olap',
              slotName: 'cdc_ledger_olap_slot',
              sinkConnector: 'olap-warehouse-sink-01',
              active: true,
              retainedWalMb: 420,
              maxSafeWalMb: 8192,
              applyLagSeconds: 1.4,
              health: 'healthy',
            },
            {
              id: 'slot-orphan',
              slotName: 'cdc_legacy_search_sync',
              sinkConnector: 'decommissioned-indexer',
              active: false,
              retainedWalMb: 7480,
              maxSafeWalMb: 8192,
              applyLagSeconds: 5400,
              health: 'disk-exhaustion-risk',
            },
          ],
        },
      },
    ],
  };
}

describe('Horizon-44 Wave 2: OpenUI CostAnomaly/ZeroTrust/ApiSunset/CdcWal Widgets (143 Rich / 134 Chat / 155 Total) & 229-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, <= 800L, and 143 Rich / 134 Chat / 155 Total catalog counts', () => {
    for (const rel of [
      'components/CostZtSunsetCdcSurfaceWidget.svelte',
      'cost-zt-sunset-cdc-definitions.ts',
      'codegen-cost-zt-sunset-cdc-widgets.ts',
      'openui-consumer-late-lines.ts',
      'openui-consumer-extra-lines.ts',
      'openui-cost-zt-sunset-cdc-stdlib.ts',
    ]) {
      const src = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      if (rel.endsWith('.svelte')) {
        expect(src).not.toContain('<style');
      }
      expect(src).not.toMatch(RAW_PALETTE_RE);
      expect(src).not.toMatch(HEX_OR_RGB_RE);
    }

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(143);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(134);

    const sampleSpec = buildSampleSpec(richDefs.version);
    const compiled = compileSurfaceToSvelte(sampleSpec, {
      componentName: 'CostZtSunsetCdcCockpit',
    });
    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="cost-anomaly-attribution-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="zero-trust-device-posture-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="api-deprecation-sunset-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="cdc-replication-slot-card"');

    const discord = compileSurfaceToDiscordComponentsV2(sampleSpec);
    const telegram = compileSurfaceToTelegramMessage(sampleSpec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(sampleSpec);
    expect(JSON.stringify(discord)).toContain('cross-encoder-rerank-gpu');
    expect(telegram.text).toContain('Engineering Workstations (APAC)');
    expect(whatsapp.interactive.body.text).toContain('/v1/auth/legacy-apikey');
    expect(whatsapp.interactive.body.text).toContain('cdc_ledger_olap_slot');
  });

  it('registers 229 total zero-eval extended stdlib functions and blocks prototype-pollution keys', () => {
    expect(BUILTIN_COST_ZT_SUNSET_CDC_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(229);

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@WalSlotRiskVerdict');
    expect(guide.markdown).toContain('@Pareto80Count');

    expect(walSlotRiskVerdictOpenUI(400, 8000, true)).toBe('HEALTHY');
    expect(walSlotRiskVerdictOpenUI(5200, 8000, true)).toBe('WAL_WATCH');
    expect(walSlotRiskVerdictOpenUI(500, 8000, false)).toBe('INACTIVE_RETAINING');
    expect(walSlotRiskVerdictOpenUI(7200, 8000, true)).toBe('DISK_EXHAUSTION_RISK');

    expect(sunsetUrgencyBandOpenUI(45, 0)).toBe('MIGRATED_READY');
    expect(sunsetUrgencyBandOpenUI(45, 6)).toBe('PLANNED');
    expect(sunsetUrgencyBandOpenUI(10, 3)).toBe('IMMINENT');
    expect(sunsetUrgencyBandOpenUI(-2, 1)).toBe('OVERDUE');

    expect(zeroTrustScorePctOpenUI(90, 100, 80, 100, 1)).toBe(90);
    expect(costSpikeSigmaOpenUI(1000, 400, 120, 2)).toBe(5);
    expect(cidrHostCapacityOpenUI('10.0.1.0/24')).toBe(254);
    expect(cidrHostCapacityOpenUI('/31')).toBe(2);
    expect(cidrHostCapacityOpenUI(32)).toBe(1);
    expect(durationHumanizeOpenUI(90_000)).toBe('1m 30s');
    expect(durationHumanizeOpenUI(450)).toBe('450ms');

    const rows = [
      { zone: 'ap', latency: 10 },
      { zone: 'ap', latency: 20 },
      { zone: 'ap', latency: 30 },
      { zone: 'ap', latency: 50 },
      { zone: '__proto__', latency: 999 },
    ];
    expect(groupIqrOpenUI(rows, 'zone', 'latency', 2)).toEqual({ ap: 17.5 });
    expect(groupIqrOpenUI(rows, '__proto__', 'latency', 2)).toEqual({});

    const spendRows = [
      { spend: 550 },
      { spend: 300 },
      { spend: 80 },
      { spend: 40 },
      { spend: 30 },
    ];
    expect(pareto80CountOpenUI(spendRows, 'spend', 0.8)).toBe(2);
    expect(pareto80CountOpenUI(spendRows, '__proto__', 0.8)).toBe(0);

    const ctx = { data: { rows, spendRows }, params: {} };
    expect(evaluateOpenUIComputed('@CidrHostCapacity', ['10.0.0.0/24'], ctx)).toBe(254);
    expect(evaluateOpenUIComputed('@GroupIqr', ['rows', 'zone', 'latency', 2], ctx)).toEqual({
      ap: 17.5,
    });
  });

  it('computes widget summaries and dispatches in-canvas $param and actionParam bindings via SurfaceRenderer', async () => {
    expect(
      computeCostAnomalyAttributionSummary([
        {
          id: 'd1',
          dimensionLabel: 'gpu-rerank',
          costCategory: 'ai-inference',
          baselineDailyUsd: 300,
          observedDailyUsd: 1100,
          sigmaZScore: 4.5,
          severity: 'runaway',
        },
        {
          id: 'd2',
          dimensionLabel: 'egress',
          costCategory: 'egress',
          baselineDailyUsd: 200,
          observedDailyUsd: 220,
          sigmaZScore: 0.9,
          severity: 'normal',
        },
      ]),
    ).toEqual({
      totalDrivers: 2,
      runawayCount: 1,
      totalDeltaDailyUsd: 820,
      maxSigmaZScore: 4.5,
    });

    expect(
      computeZeroTrustDevicePostureSummary([
        {
          id: 'z1',
          cohortLabel: 'APAC macOS',
          platform: 'macos',
          totalEndpoints: 80,
          mtlsBoundCount: 80,
          diskEncryptedCount: 80,
          edrHealthyCount: 80,
          verdict: 'trusted',
        },
        {
          id: 'z2',
          cohortLabel: 'Vendor Linux',
          platform: 'linux',
          totalEndpoints: 20,
          mtlsBoundCount: 15,
          diskEncryptedCount: 18,
          edrHealthyCount: 10,
          verdict: 'quarantined',
        },
      ]),
    ).toEqual({
      totalCohorts: 2,
      totalEndpoints: 100,
      quarantinedCohorts: 1,
      overallCompliancePercent: 90,
    });

    expect(
      computeApiDeprecationSunsetSummary([
        {
          id: 'e1',
          endpointRoute: 'POST /v1/keys',
          replacementRoute: 'POST /v2/tokens',
          daysUntilSunset: 9,
          activeCallersCount: 14,
          residualTrafficPercent: 6.5,
          urgency: 'imminent',
        },
        {
          id: 'e2',
          endpointRoute: 'GET /v1/csv',
          replacementRoute: 'POST /v2/parquet',
          daysUntilSunset: 60,
          activeCallersCount: 4,
          residualTrafficPercent: 1.1,
          urgency: 'planned',
        },
      ]),
    ).toEqual({
      totalEndpoints: 2,
      urgentCount: 1,
      totalActiveCallers: 18,
      minDaysUntilSunset: 9,
    });

    expect(
      computeCdcReplicationSlotSummary([
        {
          id: 's1',
          slotName: 'cdc_olap',
          sinkConnector: 'warehouse',
          active: true,
          retainedWalMb: 400,
          maxSafeWalMb: 8000,
          applyLagSeconds: 1.2,
          health: 'healthy',
        },
        {
          id: 's2',
          slotName: 'cdc_orphan',
          sinkConnector: 'retired',
          active: false,
          retainedWalMb: 7500,
          maxSafeWalMb: 8000,
          applyLagSeconds: 5000,
          health: 'disk-exhaustion-risk',
        },
      ]),
    ).toEqual({
      totalSlots: 2,
      inactiveSlots: 1,
      dangerSlots: 1,
      totalRetainedWalMb: 7900,
    });

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedCostDriverId = ""',
      '$enforceCostCapAction = ""',
      '$selectedPostureCohortId = ""',
      '$zeroTrustQuarantineAction = ""',
      '$selectedSunsetEndpointId = ""',
      '$sunsetBrownoutAction = ""',
      '$selectedCdcSlotId = ""',
      '$cdcWalReclaimAction = ""',
      'c1 = CostAnomalyAttributionCard("cost1", {"title":"Cost Spike","param":"$selectedCostDriverId","actionLabel":"Cap Spend","actionParam":"$enforceCostCapAction","drivers":[{"id":"drv-gpu","dimensionLabel":"prod-apac/rerank","costCategory":"ai-inference","baselineDailyUsd":300,"observedDailyUsd":1100,"sigmaZScore":4.5,"severity":"runaway"}]})',
      'z1 = ZeroTrustDevicePostureCard("zt1", {"title":"Zero Trust","param":"$selectedPostureCohortId","actionLabel":"Quarantine","actionParam":"$zeroTrustQuarantineAction","cohorts":[{"id":"zt-mac","cohortLabel":"APAC Workstations","platform":"macos","totalEndpoints":100,"mtlsBoundCount":100,"diskEncryptedCount":100,"edrHealthyCount":100,"verdict":"trusted"}]})',
      's1 = ApiDeprecationSunsetCard("sun1", {"title":"API Sunset","param":"$selectedSunsetEndpointId","actionLabel":"Brownout","actionParam":"$sunsetBrownoutAction","endpoints":[{"id":"ep-v1","endpointRoute":"POST /v1/auth","replacementRoute":"POST /v2/oauth","daysUntilSunset":9,"activeCallersCount":14,"residualTrafficPercent":6.5,"urgency":"imminent"}]})',
      'w1 = CdcReplicationSlotCard("cdc1", {"title":"CDC WAL Guard","param":"$selectedCdcSlotId","actionLabel":"Reclaim WAL","actionParam":"$cdcWalReclaimAction","slots":[{"id":"slot-1","slotName":"cdc_ledger","sinkConnector":"olap-sink","active":false,"retainedWalMb":7400,"maxSafeWalMb":8192,"applyLagSeconds":3200,"health":"disk-exhaustion-risk"}]})',
      'Stack("h44_ops_live", [c1, z1, s1, w1], "Horizon 44 Enterprise Operations", "column")',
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

    await fireEvent.click(view.getByTestId('surface-cost-row-cost1-drv-gpu'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedCostDriverId: 'drv-gpu' }),
    );
    await fireEvent.click(view.getByTestId('surface-cost-action-cost1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ enforceCostCapAction: 'enforce_cost_anomaly_cap' }),
    );

    await fireEvent.click(view.getByTestId('surface-zt-row-zt1-zt-mac'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedPostureCohortId: 'zt-mac' }),
    );
    await fireEvent.click(view.getByTestId('surface-zt-action-zt1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ zeroTrustQuarantineAction: 'quarantine_noncompliant_endpoints' }),
    );

    await fireEvent.click(view.getByTestId('surface-sunset-row-sun1-ep-v1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedSunsetEndpointId: 'ep-v1' }),
    );
    await fireEvent.click(view.getByTestId('surface-sunset-action-sun1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ sunsetBrownoutAction: 'schedule_api_sunset_brownout' }),
    );

    await fireEvent.click(view.getByTestId('surface-cdc-row-cdc1-slot-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedCdcSlotId: 'slot-1' }),
    );
    await fireEvent.click(view.getByTestId('surface-cdc-action-cdc1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ cdcWalReclaimAction: 'reclaim_stale_cdc_wal_slot' }),
    );
  });
});
