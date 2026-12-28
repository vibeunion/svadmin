import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeDeltalakeLiquidClusteringVacuumSummary,
  computeKarpenterNodepoolDisruptionBudgetSummary,
  computeOpenfgaZanzibarTupleCheckLatencySummary,
  computeThanosCompactorBlockDownsampleSummary,
} from './karpenter-thanos-openfga-deltalake-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  deltalakeLiquidClusteringVerdictOpenUI,
  harrellDavisQuantileMedianValueOpenUI,
  karpenterConsolidationPolicyVerdictOpenUI,
  karpenterDisruptionBudgetVerdictOpenUI,
  openfgaAuthorizationModelPolicyVerdictOpenUI,
  openfgaZanzibarCheckLatencyVerdictOpenUI,
  thanosCompactorDownsampleVerdictOpenUI,
  thanosCompactorRetentionPolicyVerdictOpenUI,
} from './openui-karpenter-thanos-openfga-deltalake-stdlib.js';
import { createOpenUIFunctionRegistry } from './openui-lang-v1.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-73 OpenUI 259-Rich / 250-Chat dual-surface widgets & 461-function zero-eval stdlib', () => {
  it('registers 259 rich widgets, 250 chat widgets, and 461 zero-eval stdlib functions including Harrell-Davis quantile median', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(259);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(250);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(461);

    expect(karpenterDisruptionBudgetVerdictOpenUI(8.5, 0, 1)).toBe(
      'KARPENTER-CONSOLIDATION-BALANCED',
    );
    expect(karpenterDisruptionBudgetVerdictOpenUI(32, 1, 0)).toBe(
      'UNDERUTILIZED-BACKLOG-OR-REBALANCE-WATCH',
    );
    expect(karpenterDisruptionBudgetVerdictOpenUI(65, 12, 9)).toBe(
      'PDB-DEADLOCK-OR-SPOT-STARVATION-RISK',
    );

    expect(thanosCompactorDownsampleVerdictOpenUI(28, 1.5, 0)).toBe(
      'THANOS-COMPACTOR-DOWNSAMPLING-HEALTHY',
    );
    expect(thanosCompactorDownsampleVerdictOpenUI(150, 14, 0)).toBe(
      'RAW-BLOCK-BACKLOG-OR-LAG-WATCH',
    );
    expect(thanosCompactorDownsampleVerdictOpenUI(50, 4, 2)).toBe(
      'COMPACTOR-HALTED-OR-BLOCK-BACKLOG-RISK',
    );

    expect(openfgaZanzibarCheckLatencyVerdictOpenUI(6.4, 4, 1.2)).toBe(
      'OPENFGA-ZANZIBAR-CHECK-FAST',
    );
    expect(openfgaZanzibarCheckLatencyVerdictOpenUI(55, 8, 5)).toBe(
      'DEEP-HIERARCHY-OR-CACHE-LAG-WATCH',
    );
    expect(openfgaZanzibarCheckLatencyVerdictOpenUI(320, 28, 75)).toBe(
      'GRAPH-FANOUT-TIMEOUT-OR-STALE-TUPLE-RISK',
    );

    expect(deltalakeLiquidClusteringVerdictOpenUI(6.2, 3.1, 168)).toBe(
      'DELTALAKE-LIQUID-CLUSTERED-CLEAN',
    );
    expect(deltalakeLiquidClusteringVerdictOpenUI(24, 5, 168)).toBe(
      'UNCLUSTERED-APPEND-OR-DV-BLOAT-WATCH',
    );
    expect(deltalakeLiquidClusteringVerdictOpenUI(10, 4, 48)).toBe(
      'SMALL-FILE-EXPLOSION-OR-UNSAFE-VACUUM-RISK',
    );

    expect(
      karpenterConsolidationPolicyVerdictOpenUI(
        'nodepoolName=gpu-inference-spot; consolidationPolicy=WhenEmptyOrUnderutilized; consolidateAfterSec=30; maxDisruptedNodesPct=10; spotFallbackToOnDemand=true; doNotDisruptPodBudgetEnforced=true',
      ),
    ).toBe('KARPENTER-POOL-HARDENED');
    expect(karpenterConsolidationPolicyVerdictOpenUI('__proto__=bad')).toBe(
      'INVALID-KARPENTER-SPEC',
    );

    expect(
      thanosCompactorRetentionPolicyVerdictOpenUI(
        'objstoreBucket=s3://thanos-metrics-prod; retentionRawDays=14; retention5mDays=90; retention1hDays=365; compactionConcurrency=4; verticalCompactionDeduplication=true',
      ),
    ).toBe('THANOS-COMPACTOR-HARDENED');

    expect(
      openfgaAuthorizationModelPolicyVerdictOpenUI(
        'storeModelId=fga-ledger-prod/01HV8Z9K4M; resolveNodeLimit=25; resolveNodeBreadthLimit=100; listObjectsDeadlineMs=1500; changelogCacheTtlSec=10; schemaVersion11Pinned=true',
      ),
    ).toBe('OPENFGA-REBAC-HARDENED');

    // Harrell & Davis (1982) on symmetric [10, 20, 30, 40, 50] => exact symmetric center 30
    expect(harrellDavisQuantileMedianValueOpenUI([10, 20, 30, 40, 50])).toBe(30);
    // Robust resistance against heavy upper tail [10, 12, 14, 16, 1000]: HD median stays bounded near central order statistics (~14.79 << mean 210.4)
    const hdSkew = harrellDavisQuantileMedianValueOpenUI(
      [{ v: 10 }, { v: 12 }, { v: 14 }, { v: 16 }, { v: 1000 }],
      'v',
      4,
    );
    expect(hdSkew).toBeGreaterThan(13);
    expect(hdSkew).toBeLessThan(80);
    expect(harrellDavisQuantileMedianValueOpenUI([{ v: 1 }], '__proto__')).toBe(0);

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(registry.invoke('@KarpenterDisruptionBudgetVerdict', [8.5, 0, 1])).toEqual({
      ok: true,
      value: 'KARPENTER-CONSOLIDATION-BALANCED',
    });
    expect(registry.invoke('@HarrellDavisQuantileMedianValue', [[10, 20, 30, 40, 50]])).toEqual({
      ok: true,
      value: 30,
    });
  });

  it('summarizes, code-generates, formats IM channel notifications, and renders OpenUI 1.x programs with $param & actionParam', async () => {
    const nodepools = [
      {
        id: 'kp1',
        clusterNodepoolInstanceFamily: 'prod-eks :: gpu-inference-spot (g6e/p5)',
        underutilizedNodesPct: 8.5,
        pdbBlockedEvictionsCount: 0,
        spotInterruptionFallbackQueue: 1,
        posture: 'consolidation-pdb-spot-fallback-balanced' as const,
      },
      {
        id: 'kp2',
        clusterNodepoolInstanceFamily: 'legacy-eks :: unmanaged-pool',
        underutilizedNodesPct: 68.0,
        pdbBlockedEvictionsCount: 14,
        spotInterruptionFallbackQueue: 11,
        posture: 'pdb-deadlock-or-spot-capacity-starvation-risk' as const,
      },
    ];
    expect(
      computeKarpenterNodepoolDisruptionBudgetSummary(nodepools).disruptionOrStarvationRiskCount,
    ).toBe(1);
    expect(
      computeThanosCompactorBlockDownsampleSummary([
        {
          id: 'th1',
          bucketTenantCompactorShard: 's3://legacy-thanos :: shard-03',
          pendingRawBlocksCount: 480,
          downsampleLagHours: 72,
          overlappingHaltedBlocksCount: 2,
          posture: 'compactor-halted-or-unbounded-block-risk',
        },
      ]).haltedOrBacklogRiskCount,
    ).toBe(1);
    expect(
      computeOpenfgaZanzibarTupleCheckLatencySummary([
        {
          id: 'fg1',
          storeAuthorizationModelRelation: 'fga-legacy/latest :: admin',
          checkLatencyP99Ms: 410,
          maxGraphResolutionHops: 32,
          changelogDispatchLagSec: 95,
          posture: 'graph-fanout-timeout-or-stale-tuple-risk',
        },
      ]).fanoutOrStaleRiskCount,
    ).toBe(1);
    expect(
      computeDeltalakeLiquidClusteringVacuumSummary([
        {
          id: 'dl1',
          catalogSchemaDeltaTable: 'raw.events.clickstream_delta',
          unclusteredDataPct: 62.5,
          deletionVectorBloatPct: 38.4,
          tombstoneVacuumAgeHours: 24,
          posture: 'small-file-explosion-or-short-vacuum-risk',
        },
      ]).clusteringOrVacuumRiskCount,
    ).toBe(1);

    const codegen = renderExtendedSurfaceWidgetMarkup(
      {
        id: 'karpenter_card',
        type: 'karpenter-nodepool-disruption-budget-card',
        props: { title: 'Karpenter NodePools', nodepools },
      },
      '  ',
      'Karpenter NodePools',
    );
    expect(codegen?.join('\n')).toContain(
      'data-surface-widget="karpenter-nodepool-disruption-budget-card"',
    );
    expect(codegen?.join('\n')).not.toContain('<style');

    const channel = summarizeH65EnterpriseWidget(
      {
        id: 'karpenter_card',
        type: 'karpenter-nodepool-disruption-budget-card',
        props: { title: 'Karpenter NodePools', nodepools },
      },
      'Karpenter NodePools',
    );
    expect(channel?.markdown).toContain('gpu-inference-spot');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedPool = ""',
      '$karpenterAction = ""',
      'kpCard = KarpenterNodepoolDisruptionBudgetCard("kpCard", {"title":"Karpenter NodePool Budgets","param":"$selectedPool","actionLabel":"Consolidate Empty Nodes","actionParam":"$karpenterAction","nodepools":[{"id":"kp1","clusterNodepoolInstanceFamily":"prod-eks :: gpu-inference-spot","underutilizedNodesPct":8.5,"pdbBlockedEvictionsCount":0,"spotInterruptionFallbackQueue":1,"posture":"consolidation-pdb-spot-fallback-balanced"}]})',
      'thCard = ThanosCompactorBlockDownsampleCard("thCard", {"title":"Thanos Compactor Blocks","buckets":[{"id":"th1","bucketTenantCompactorShard":"s3://thanos-metrics-prod :: shard-01","pendingRawBlocksCount":28,"downsampleLagHours":1.5,"overlappingHaltedBlocksCount":0,"posture":"tiered-downsampling-vertical-dedup-healthy"}]})',
      'fgCard = OpenfgaZanzibarTupleCheckLatencyCard("fgCard", {"title":"OpenFGA Zanzibar Check","stores":[{"id":"fg1","storeAuthorizationModelRelation":"fga-ledger-prod/01HV8Z9K4M :: viewer","checkLatencyP99Ms":6.4,"maxGraphResolutionHops":4,"changelogDispatchLagSec":1.2,"posture":"bounded-graph-submillisecond-cache-fresh"}]})',
      'dlCard = DeltalakeLiquidClusteringVacuumCard("dlCard", {"title":"Delta Lake Liquid Clustering","tables":[{"id":"dl1","catalogSchemaDeltaTable":"unity_prod.finops.ledger_events_delta","unclusteredDataPct":6.2,"deletionVectorBloatPct":3.1,"tombstoneVacuumAgeHours":168,"posture":"hilbert-z-clustered-dv-compacted-clean"}]})',
      'Stack("h73_ops_stack", [kpCard, thCard, fgCard, dlCard], "Horizon 73 Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(screen.getByText('Consolidate Empty Nodes'));
    expect(onParamChange).toHaveBeenCalled();
  });
});
