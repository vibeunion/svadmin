import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeCassandraSaiUcsTombstoneSummary,
  computeDruidMsqDartSegmentCacheSummary,
  computeKubevirtLiveMigrationDirtyRateNumaSummary,
  computeQuestdbWalSequencerO3CommitSummary,
} from './cassandra-kubevirt-druid-questdb-definitions.js';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  ROUSSEEUW_CROUX_QN_BREAKDOWN_POINT,
  ROUSSEEUW_CROUX_QN_GAUSSIAN_CONSISTENCY,
  ROUSSEEUW_CROUX_QN_GAUSSIAN_EFFICIENCY,
  ROUSSEEUW_CROUX_QN_GROSS_ERROR_SENSITIVITY,
  cassandraSaiUcsCompactionPolicyVerdictOpenUI,
  cassandraSaiUcsTombstoneVerdictOpenUI,
  druidMsqDartHandoffPolicyVerdictOpenUI,
  druidMsqDartSegmentCacheVerdictOpenUI,
  evaluateRousseeuwCrouxQnFiniteSampleFactor,
  kubevirtLiveMigrationDirtyRateVerdictOpenUI,
  kubevirtLiveMigrationNumaPolicyVerdictOpenUI,
  questdbWalSequencerO3CommitVerdictOpenUI,
  rousseeuwCrouxFiniteSampleQnScaleValueOpenUI,
} from './openui-cassandra-kubevirt-druid-questdb-stdlib.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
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

describe('Horizon-87 OpenUI 315-Rich / 306-Chat / 327-Total Surface Widgets & 573-function zero-eval Rousseeuw & Croux Q_n Scale stdlib', () => {
  it('registers 315 rich widgets, 306 chat widgets (327 total widgets), and 573 zero-eval stdlib functions including Rousseeuw & Croux (1993, JASA 88:1273) Pairwise-Difference Q_n Scale Estimator', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(315);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(306);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(573);

    expect(ROUSSEEUW_CROUX_QN_GAUSSIAN_CONSISTENCY).toBeCloseTo(2.219144465985076, 12);
    expect(ROUSSEEUW_CROUX_QN_BREAKDOWN_POINT).toBe(0.5);
    expect(ROUSSEEUW_CROUX_QN_GAUSSIAN_EFFICIENCY).toBe(0.8227);
    expect(ROUSSEEUW_CROUX_QN_GROSS_ERROR_SENSITIVITY).toBe(2.069);

    expect(evaluateRousseeuwCrouxQnFiniteSampleFactor(2)).toBe(0.399356);
    expect(evaluateRousseeuwCrouxQnFiniteSampleFactor(6)).toBe(0.6122);
    expect(evaluateRousseeuwCrouxQnFiniteSampleFactor(9)).toBe(0.87344);
    expect(evaluateRousseeuwCrouxQnFiniteSampleFactor(21)).toBeGreaterThan(0.92);
    expect(evaluateRousseeuwCrouxQnFiniteSampleFactor(20)).toBeGreaterThan(0.84);

    // Exact R robustbase::Qn verification:
    // n=6: h=4, k=6, [1,2,3,4,5,6] -> d_(6) = 2, d_6 = 0.61220 -> 0.61220 * 2.219144465985076 * 2 = 2.7171204842 -> 2.7171
    expect(rousseeuwCrouxFiniteSampleQnScaleValueOpenUI([1, 2, 3, 4, 5, 6])).toBe(2.7171);
    // 50% breakdown resistance: replacing 6 with gross outlier 1000 leaves k=6th pairwise difference unchanged at 2!
    expect(rousseeuwCrouxFiniteSampleQnScaleValueOpenUI([1, 2, 3, 4, 5, 1000])).toBe(2.7171);
    // n=9: h=5, k=10, [1..9] -> d_(10) = 2, d_9 = 0.87344 -> 0.87344 * 2.219144465985076 * 2 = 3.8765790847 -> 3.8766
    expect(
      rousseeuwCrouxFiniteSampleQnScaleValueOpenUI(
        [{ lat: 1 }, { lat: 2 }, { lat: 3 }, { lat: 4 }, { lat: 5 }, { lat: 6 }, { lat: 7 }, { lat: 8 }, { lat: 9 }],
        'lat',
        4,
      ),
    ).toBe(3.8766);
    // Prototype-pollution safety
    expect(
      rousseeuwCrouxFiniteSampleQnScaleValueOpenUI([{ a: 1 }, { a: 5 }], '__proto__'),
    ).toBe(0);

    const widgetSvelte = readFileSync(
      resolve(HERE, 'components/CassandraKubevirtDruidQuestdbSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSvelte).not.toContain('<style');

    expect(cassandraSaiUcsTombstoneVerdictOpenUI(8, 180, 2)).toBe(
      'SAI-UCS-BTI-TOMBSTONE-BOUNDED-HEALTHY',
    );
    expect(cassandraSaiUcsTombstoneVerdictOpenUI(28, 1500, 4)).toBe(
      'SAI-SSTABLE-FANOUT-OR-UCS-SHARD-WATCH',
    );
    expect(cassandraSaiUcsTombstoneVerdictOpenUI(72, 95000, 40)).toBe(
      'TOMBSTONE-OVERWHELMING-OR-RESURRECTION-RISK',
    );

    expect(kubevirtLiveMigrationDirtyRateVerdictOpenUI(140, 480, 1)).toBe(
      'PRECOPY-CONVERGING-NUMA-PINNED-HEALTHY',
    );
    expect(kubevirtLiveMigrationDirtyRateVerdictOpenUI(360, 480, 6)).toBe(
      'AUTOCONVERGE-THROTTLE-OR-BANDWIDTH-WATCH',
    );
    expect(kubevirtLiveMigrationDirtyRateVerdictOpenUI(520, 480, 14)).toBe(
      'DIRTY-RATE-DIVERGENCE-OR-EXCESSIVE-MIGRATIONS-RISK',
    );

    expect(druidMsqDartSegmentCacheVerdictOpenUI(42.5, 18, 320)).toBe(
      'MSQ-DURABLE-DART-MERGE-BUFFERS-HEALTHY',
    );
    expect(druidMsqDartSegmentCacheVerdictOpenUI(76.0, 110, 1800)).toBe(
      'SHUFFLE-SPILL-OR-SEGMENT-HANDOFF-WATCH',
    );
    expect(druidMsqDartSegmentCacheVerdictOpenUI(94.0, 420, 4800)).toBe(
      'DART-MERGE-DEADLOCK-OR-PARSE-DROP-RISK',
    );

    expect(questdbWalSequencerO3CommitVerdictOpenUI(48000, 1, 85)).toBe(
      'WAL-SEQUENCER-O3-PARQUET-TIER-HEALTHY',
    );
    expect(questdbWalSequencerO3CommitVerdictOpenUI(240000, 8, 1400)).toBe(
      'UNCOMMITTED-ROWS-OR-O3-SPLIT-WATCH',
    );
    expect(questdbWalSequencerO3CommitVerdictOpenUI(490000, 20, 6200)).toBe(
      'WAL-SUSPENDED-OOM-OR-SEQUENCER-LAG-RISK',
    );

    expect(
      cassandraSaiUcsCompactionPolicyVerdictOpenUI(
        'keyspaceTableProfile=payments_ks.ledger; ucsScalingParameters=T4; sstableGrowthLambda=0.333; baseShardCount=4; sstableFormat=bti; saiIndexesPerQueryWarnThreshold=32; saiIndexesPerQueryFailThreshold=128; tombstoneWarnThreshold=1000; tombstoneFailureThreshold=100000; hintWindowPersistentEnabled=true; unsafeAggressiveSstableExpiration=false',
      ),
    ).toBe('CASSANDRA-5-SAI-UCS-HARDENED');
    expect(
      cassandraSaiUcsCompactionPolicyVerdictOpenUI('keyspaceTableProfile=__proto__'),
    ).toBe('INVALID-CASSANDRA-POLICY-SPEC');

    expect(
      kubevirtLiveMigrationNumaPolicyVerdictOpenUI(
        'migrationPolicyProfile=kv-prod-numa; parallelMigrationsPerCluster=5; parallelOutboundMigrationsPerNode=2; bandwidthPerMigrationMiB=512; completionTimeoutPerGiBSec=150; allowAutoConverge=true; allowPostCopy=false; unprivilegedUserfaultfdEnabled=true; numaGuestMappingPassthrough=true; dedicatedCpuPlacement=true; hugepagesPageSize=2Mi; podNetworkBinding=masquerade; disableMigrationTls=false',
      ),
    ).toBe('KUBEVIRT-MIGRATION-NUMA-HARDENED');

    expect(
      druidMsqDartHandoffPolicyVerdictOpenUI(
        'datasourceEngineProfile=druid-prod; msqMaxNumTasks=16; rowsPerSegment=3000000; durableShuffleStorage=true; faultTolerance=true; intermediateStorageCleanerEnabled=true; dartControllerConcurrentQueries=8; dartWorkerConcurrentQueries=12; historicalMergeBuffers=16; segmentCacheLoadingThreads=8; maxParseExceptions=0',
      ),
    ).toBe('DRUID-MSQ-DART-HARDENED');

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(
      registry.invoke('@RousseeuwCrouxFiniteSampleQnScaleValue', [[1, 2, 3, 4, 5, 6]]),
    ).toEqual({ ok: true, value: 2.7171 });

    expect(
      computeCassandraSaiUcsTombstoneSummary([
        {
          id: 'c1',
          keyspaceTableRack: 'ks.tbl :: rack-a',
          saiQueriedSstableIndexes: 70,
          maxTombstonesScannedPerQuery: 80000,
          pendingUcsCompactionTasks: 4,
          posture: 'tombstone-overwhelming-or-resurrection-risk',
        },
      ]).tombstoneOrSaiFanoutRiskCount,
    ).toBe(1);
    expect(
      computeKubevirtLiveMigrationDirtyRateNumaSummary([
        {
          id: 'k1',
          namespaceVmiNodePair: 'ns/vmi :: n1->n2',
          memoryDirtyRateMiBps: 500,
          migrationThroughputMiBps: 450,
          migrationsLast24h: 15,
          posture: 'dirty-rate-divergence-or-excessive-migrations-risk',
        },
      ]).divergenceOrExcessiveMigrationRiskCount,
    ).toBe(1);
    expect(
      computeDruidMsqDartSegmentCacheSummary([
        {
          id: 'd1',
          datasourceWorkerHistoricalGroup: 'ds :: hist',
          dartMergeBufferUtilizationPct: 95,
          segmentHandoffLagSec: 400,
          msqPendingPartitionBuckets: 4800,
          posture: 'dart-merge-deadlock-or-parse-drop-risk',
        },
      ]).deadlockOrHandoffRiskCount,
    ).toBe(1);
    expect(
      computeQuestdbWalSequencerO3CommitSummary([
        {
          id: 'q1',
          tablePartitionTierGroup: 'ticks :: DAY',
          uncommittedWalRows: 480000,
          o3PartitionSplitsPerHour: 19,
          walApplyLagMs: 7000,
          posture: 'wal-suspended-oom-or-sequencer-lag-risk',
        },
      ]).suspendedOrO3SplitRiskCount,
    ).toBe(1);
  });

  it('parses OpenUI DSL, renders interactive Horizon-87 cards, emits Svelte 5 codegen, and summarizes across 8 IM notification channels', async () => {
    const rich = createRichSurfaceCatalog();
    const dsl = [
      '$selectedCass = ""',
      '$cassAct = ""',
      '$selectedKv = ""',
      '$selectedDrd = ""',
      '$selectedQdb = ""',
      'cassCard = CassandraSaiUcsTombstoneCard("cassCard", {"title":"Cassandra 5 SAI Guard","param":"$selectedCass","actionLabel":"Compact UCS","actionParam":"$cassAct","tables":[{"id":"cass-1","keyspaceTableRack":"payments_ks.ledger :: rack-a","saiQueriedSstableIndexes":8,"maxTombstonesScannedPerQuery":180,"pendingUcsCompactionTasks":2,"posture":"sai-ucs-bti-tombstone-bounded-healthy"}]})',
      'kvCard = KubevirtLiveMigrationDirtyRateNumaCard("kvCard", {"title":"KubeVirt v1.5 Guard","param":"$selectedKv","vmis":[{"id":"kv-1","namespaceVmiNodePair":"prod/vmi-01 :: n4->n9","memoryDirtyRateMiBps":145,"migrationThroughputMiBps":480,"migrationsLast24h":1,"posture":"precopy-converging-numa-pinned-healthy"}]})',
      'drdCard = DruidMsqDartSegmentCacheCard("drdCard", {"title":"Druid 32 Dart Guard","param":"$selectedDrd","datasources":[{"id":"drd-1","datasourceWorkerHistoricalGroup":"ad_rt :: hist-02","dartMergeBufferUtilizationPct":42.5,"segmentHandoffLagSec":18,"msqPendingPartitionBuckets":320,"posture":"msq-durable-dart-merge-buffers-healthy"}]})',
      'qdbCard = QuestdbWalSequencerO3CommitCard("qdbCard", {"title":"QuestDB 8.2 WAL Guard","param":"$selectedQdb","walTables":[{"id":"qdb-1","tablePartitionTierGroup":"fx_ticks :: DAY","uncommittedWalRows":48000,"o3PartitionSplitsPerHour":1,"walApplyLagMs":85,"posture":"wal-sequencer-o3-parquet-tier-healthy"}]})',
      'Stack("h87_ops_stack", [cassCard, kvCard, drdCard, qdbCard], "Horizon 87 Ops", "column")',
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

    await fireEvent.click(screen.getByText('payments_ks.ledger :: rack-a'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Compact UCS'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'cassandra-sai-ucs-tombstone-card',
      'kubevirt-live-migration-dirty-rate-numa-card',
      'druid-msq-dart-segment-cache-card',
      'questdb-wal-sequencer-o3-commit-card',
    ]);
    const matched = parsed.spec.widgets.filter((it) => leafTypes.has(it.type));
    expect(matched.length).toBe(4);
    for (const w of matched) {
      const codeLines = renderExtendedSurfaceWidgetMarkup(w, '  ', String(w.props['title'] ?? w.type));
      expect(codeLines?.join('\n')).toContain(`data-surface-widget="${w.type}"`);
      expect(codeLines?.join('\n')).not.toContain('<style');
      const channelLine = summarizeH65EnterpriseWidget(w, String(w.props['title'] ?? w.type));
      expect(channelLine?.markdown).toContain(String(w.props['title']));
      expect(channelLine?.html).toContain('<b>');
    }
  });
});
