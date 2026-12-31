import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeAmoroSelfOptimizingEvaluatorLagSummary,
  computeGreptimedbMito2RegionPuffinIndexSummary,
  computeKvrocksRocksdbCompactionWalLagSummary,
  computeVolcanoGangQueueHypernodeTopologySummary,
} from './kvrocks-volcano-amoro-greptimedb-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  HAMPEL_17A_BREAKDOWN_POINT,
  HAMPEL_17A_BREAKPOINT_A,
  HAMPEL_17A_BREAKPOINT_B,
  HAMPEL_17A_GAUSSIAN_EFFICIENCY,
  HAMPEL_17A_REJECTION_POINT_C,
  amoroSelfOptimizingDeleteLagVerdictOpenUI,
  amoroSelfOptimizingQuotaPolicyVerdictOpenUI,
  evaluateHampel17ARedescendingWeight,
  greptimedbMito2PuffinCacheVerdictOpenUI,
  hampelRedescendingLocationValueOpenUI,
  kvrocksRocksdbCompactionWalVerdictOpenUI,
  kvrocksRocksdbMigratePolicyVerdictOpenUI,
  volcanoGangHypernodeTopologyVerdictOpenUI,
  volcanoHypernodeQueuePolicyVerdictOpenUI,
} from './openui-kvrocks-volcano-amoro-greptimedb-stdlib.js';
import { createOpenUIFunctionRegistry } from './openui-lang-v1.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-86 OpenUI 311-Rich / 302-Chat / 323-Total Surface Widgets & 565-function zero-eval Hampel 17A Redescending M-Location stdlib', () => {
  it('registers 311 rich widgets, 302 chat widgets (323 total widgets), and 565 zero-eval stdlib functions including Hampel (1974, JASA 69:383) 17A Three-Part Redescending M-Estimator of Location', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(311);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(302);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(565);

    expect(HAMPEL_17A_BREAKPOINT_A).toBe(1.7);
    expect(HAMPEL_17A_BREAKPOINT_B).toBe(3.4);
    expect(HAMPEL_17A_REJECTION_POINT_C).toBe(8.5);
    expect(HAMPEL_17A_BREAKDOWN_POINT).toBe(0.5);
    expect(HAMPEL_17A_GAUSSIAN_EFFICIENCY).toBe(0.9773);

    expect(evaluateHampel17ARedescendingWeight(1.2)).toBe(1);
    expect(evaluateHampel17ARedescendingWeight(2.5)).toBeCloseTo(1.7 / 2.5, 6);
    expect(evaluateHampel17ARedescendingWeight(8.5)).toBe(0);
    expect(evaluateHampel17ARedescendingWeight(50.0)).toBe(0);

    const widgetSvelte = readFileSync(
      resolve(HERE, 'components/KvrocksVolcanoAmoroGreptimedbSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSvelte).not.toContain('<style');

    expect(kvrocksRocksdbCompactionWalVerdictOpenUI(6, 2.4, 11.5)).toBe(
      'ROCKSDB-L0-BOUNDED-WAL-PSYNC-HEALTHY',
    );
    expect(kvrocksRocksdbCompactionWalVerdictOpenUI(24, 18.0, 52.0)).toBe(
      'L0-SLOWDOWN-OR-SLOT-MIGRATE-THROTTLE-WATCH',
    );
    expect(kvrocksRocksdbCompactionWalVerdictOpenUI(44, 72.0, 91.0)).toBe(
      'L0-WRITE-STOP-OR-WAL-FULL-RESYNC-STORM-RISK',
    );

    expect(volcanoGangHypernodeTopologyVerdictOpenUI(12, 0, 0)).toBe(
      'GANG-QUORUM-HARD-HYPERNODE-BINPACK-HEALTHY',
    );
    expect(volcanoGangHypernodeTopologyVerdictOpenUI(180, 12, 2)).toBe(
      'INQUEUE-WAIT-OR-SOFT-CROSS-TIER-SPILL-WATCH',
    );
    expect(volcanoGangHypernodeTopologyVerdictOpenUI(720, 48, 9)).toBe(
      'GANG-DEADLOCK-OR-PREEMPTION-THRASH-RISK',
    );

    expect(amoroSelfOptimizingDeleteLagVerdictOpenUI(8, 3.2, 0)).toBe(
      'LAYERED-MINOR-MAJOR-FULL-OPTIMIZING-HEALTHY',
    );
    expect(amoroSelfOptimizingDeleteLagVerdictOpenUI(22, 14.0, 1)).toBe(
      'PENDING-EQUALITY-DELETE-OR-QUOTA-QUEUE-WATCH',
    );
    expect(amoroSelfOptimizingDeleteLagVerdictOpenUI(140, 38.0, 4)).toBe(
      'DANGLING-POSITION-DELETE-OR-OPTIMIZER-HALT-RISK',
    );

    expect(greptimedbMito2PuffinCacheVerdictOpenUI(34.5, 6.8, 2)).toBe(
      'MITO2-TWCS-PUFFIN-CACHE-HEALTHY',
    );
    expect(greptimedbMito2PuffinCacheVerdictOpenUI(66.0, 21.0, 10)).toBe(
      'ASYNC-INDEX-STAGING-OR-WRITE-BUFFER-WATCH',
    );
    expect(greptimedbMito2PuffinCacheVerdictOpenUI(91.0, 52.0, 30)).toBe(
      'WRITE-BUFFER-REJECT-OR-PUFFIN-CACHE-THRASH-RISK',
    );

    expect(
      kvrocksRocksdbMigratePolicyVerdictOpenUI(
        'clusterProfile=kvr-prod; migrateBatchRateLimitMb=16; level0SlowdownWritesTrigger=20; level0StopWritesTrigger=40; walTtlSeconds=10800; walSizeLimitMb=32768; enableBlobFiles=true; deprecatedMigrateSpeedUsed=false',
      ),
    ).toBe('KVROCKS-ROCKSDB-HARDENED');
    expect(
      volcanoHypernodeQueuePolicyVerdictOpenUI(
        'queueProfile=vol-prod; queuePluginMode=capacity; networkTopologyMode=hard; highestTierAllowed=1; guaranteeDeservedCapabilityOrdered=true; nonInterruptibleReclaimProtected=true; binpackWithTopologyEnabled=true',
      ),
    ).toBe('VOLCANO-HYPERNODE-HARDENED');
    expect(
      amoroSelfOptimizingQuotaPolicyVerdictOpenUI(
        'optimizerGroupProfile=amr-prod; fullOptimizingScheduleMode=daily-offpeak; minorTriggerSmallFileCount=12; snapshotKeepHours=72; optimizerFailoverMaxRetries=4; externalConcurrentCompactorDisabled=true',
      ),
    ).toBe('AMORO-SELF-OPTIMIZING-HARDENED');

    // Hampel 17A exact symmetry & complete rejection of extreme gross outlier clusters (|u| > 8.5 -> weight 0!)
    expect(hampelRedescendingLocationValueOpenUI([10, 12, 14, 16, 18])).toBe(14);
    // Cluster of extreme gross outliers [10, 12, 14, 16, 18, 50000, 99999]:
    // Unlike Huber's monotone psi (which shifts >14 due to +k pull), Hampel 17A gives exact 0 weight to 50000 & 99999 -> exact 14!
    expect(
      hampelRedescendingLocationValueOpenUI([10, 12, 14, 16, 18, 50000, 99999], 4),
    ).toBe(14);
    expect(hampelRedescendingLocationValueOpenUI([42, 42, 42, 42])).toBe(42);
    expect(hampelRedescendingLocationValueOpenUI([{ p99Ms: 12 }, { p99Ms: 18 }], '__proto__')).toBe(0);

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(
      registry.invoke('@HampelRedescendingLocationValue', [
        [
          { p99Ms: 10 },
          { p99Ms: 12 },
          { p99Ms: 14 },
          { p99Ms: 16 },
          { p99Ms: 18 },
          { p99Ms: 88888 },
        ],
        'p99Ms',
        4,
      ]),
    ).toEqual({
      ok: true,
      value: 14,
    });
  });

  it('parses OpenUI 1.x DSL, emits Svelte 5 codegen & 8-channel IM summaries, and renders interactive H86 operational cards', async () => {
    const rich = createRichSurfaceCatalog();
    const dsl = [
      '$selectedKvrocks = ""',
      '$kvrocksAct = ""',
      '$selectedVolcano = ""',
      '$selectedAmoro = ""',
      '$selectedGreptime = ""',
      'kvrCard = KvrocksRocksdbCompactionWalLagCard("kvrCard", {"title":"Kvrocks RocksDB Guard","param":"$selectedKvrocks","actionLabel":"Throttle Migrate","actionParam":"$kvrocksAct","shards":[{"id":"kvr-1","shardNodeSlotRange":"kvrocks-01 :: slots 0..5460","level0SstFileCount":6,"pendingCompactionGiB":2.4,"walSequenceLagPct":11.5,"posture":"rocksdb-l0-bounded-wal-psync-healthy"}]})',
      'volCard = VolcanoGangQueueHypernodeTopologyCard("volCard", {"title":"Volcano HyperNode Guard","param":"$selectedVolcano","podGroups":[{"id":"vol-1","queuePodGroupHyperNode":"llm-train :: pg-72b :: tier1-01","inqueueWaitSeconds":12,"crossSpineTierSpillPct":0,"hourlyPreemptionEvictions":0,"posture":"gang-quorum-hard-hypernode-binpack-healthy"}]})',
      'amrCard = AmoroSelfOptimizingEvaluatorLagCard("amrCard", {"title":"Amoro Optimizing Guard","param":"$selectedAmoro","tables":[{"id":"amr-1","optimizerGroupCatalogTable":"flink-opt :: orders_cdc","smallFragmentFileCount":8,"danglingDeleteRatioPct":3.2,"consecutiveOptimizerFailures":0,"posture":"layered-minor-major-full-optimizing-healthy"}]})',
      'gtCard = GreptimedbMito2RegionPuffinIndexCard("gtCard", {"title":"GreptimeDB Mito2 Guard","param":"$selectedGreptime","regions":[{"id":"gt-1","datanodeTableRegionGroup":"dn-03 :: otel_logs :: r12","writeBufferUsagePct":34.5,"puffinIndexCacheMissPct":6.8,"twcsPendingCompactionWindows":2,"posture":"mito2-twcs-puffin-cache-healthy"}]})',
      'Stack("h86_ops_stack", [kvrCard, volCard, amrCard, gtCard], "Horizon 86 Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog: rich,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog: rich,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(screen.getByText('kvrocks-01 :: slots 0..5460'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Throttle Migrate'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'kvrocks-rocksdb-compaction-wal-lag-card',
      'volcano-gang-queue-hypernode-topology-card',
      'amoro-self-optimizing-evaluator-lag-card',
      'greptimedb-mito2-region-puffin-index-card',
    ]);
    for (const w of parsed.spec.widgets.filter((it) => leafTypes.has(it.type))) {
      const code = renderExtendedSurfaceWidgetMarkup(w, '  ', String(w.props['title'] ?? w.type));
      expect(code).not.toBeNull();
      expect((code ?? []).join('\n')).not.toContain('<style');
      const ch = summarizeH65EnterpriseWidget(w, String(w.props['title'] ?? w.type));
      expect(ch).not.toBeNull();
      expect(ch?.markdown).toContain(String(w.props['title'] ?? w.type));
    }

    expect(
      computeKvrocksRocksdbCompactionWalLagSummary([
        {
          id: 'k1',
          shardNodeSlotRange: 's1',
          level0SstFileCount: 42,
          pendingCompactionGiB: 68,
          walSequenceLagPct: 88,
          posture: 'l0-write-stop-or-wal-full-resync-storm-risk',
        },
      ]).writeStopOrFullResyncRiskCount,
    ).toBe(1);
    expect(
      computeVolcanoGangQueueHypernodeTopologySummary([
        {
          id: 'v1',
          queuePodGroupHyperNode: 'pg1',
          inqueueWaitSeconds: 700,
          crossSpineTierSpillPct: 50,
          hourlyPreemptionEvictions: 7,
          posture: 'gang-deadlock-or-preemption-thrash-risk',
        },
      ]).deadlockOrPreemptionThrashCount,
    ).toBe(1);
    expect(
      computeAmoroSelfOptimizingEvaluatorLagSummary([
        {
          id: 'a1',
          optimizerGroupCatalogTable: 't1',
          smallFragmentFileCount: 120,
          danglingDeleteRatioPct: 35,
          consecutiveOptimizerFailures: 4,
          posture: 'dangling-position-delete-or-optimizer-halt-risk',
        },
      ]).danglingDeleteOrHaltedOptimizerCount,
    ).toBe(1);
    expect(
      computeGreptimedbMito2RegionPuffinIndexSummary([
        {
          id: 'g1',
          datanodeTableRegionGroup: 'r1',
          writeBufferUsagePct: 90,
          puffinIndexCacheMissPct: 50,
          twcsPendingCompactionWindows: 26,
          posture: 'write-buffer-reject-or-puffin-cache-thrash-risk',
        },
      ]).writeRejectOrPuffinThrashCount,
    ).toBe(1);

  });
});
