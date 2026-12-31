/**
 * Horizon-87: Pure-Tailwind Generative In-Canvas CassandraSaiUcsTombstoneCard,
 * KubevirtLiveMigrationDirtyRateNumaCard, DruidMsqDartSegmentCacheCard,
 * and QuestdbWalSequencerO3CommitCard Surface Widgets
 * (315 Rich / 306 Chat / 327 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const cassandraSaiUcsPostureSchema = Type.Union([
  Type.Literal('sai-ucs-bti-tombstone-bounded-healthy'),
  Type.Literal('sai-sstable-fanout-or-ucs-shard-watch'),
  Type.Literal('tombstone-overwhelming-or-resurrection-risk'),
]);

export const cassandraSaiUcsItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    keyspaceTableRack: Type.String({ minLength: 1, maxLength: 120 }),
    saiQueriedSstableIndexes: Type.Number({ minimum: 0, maximum: 50000 }),
    maxTombstonesScannedPerQuery: Type.Number({ minimum: 0, maximum: 10000000 }),
    pendingUcsCompactionTasks: Type.Number({ minimum: 0, maximum: 10000 }),
    posture: cassandraSaiUcsPostureSchema,
  },
  { additionalProperties: false },
);

export const cassandraSaiUcsTombstoneCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(cassandraSaiUcsItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CassandraSaiUcsTombstoneCardWidgetProps = Static<
  typeof cassandraSaiUcsTombstoneCardPropsSchema
>;

export interface CassandraSaiUcsTombstoneSummary {
  readonly tableCount: number;
  readonly tombstoneOrSaiFanoutRiskCount: number;
  readonly maxSaiQueriedSstableIndexes: number;
  readonly maxTombstonesScanned: number;
}

export function computeCassandraSaiUcsTombstoneSummary(
  tables: readonly Static<typeof cassandraSaiUcsItemSchema>[],
): CassandraSaiUcsTombstoneSummary {
  let tombstoneOrSaiFanoutRiskCount = 0;
  let maxSaiQueriedSstableIndexes = 0;
  let maxTombstonesScanned = 0;
  for (const t of tables) {
    if (
      t.posture === 'tombstone-overwhelming-or-resurrection-risk' ||
      t.saiQueriedSstableIndexes >= 64 ||
      t.maxTombstonesScannedPerQuery >= 50000 ||
      t.pendingUcsCompactionTasks >= 32
    ) {
      tombstoneOrSaiFanoutRiskCount += 1;
    }
    if (t.saiQueriedSstableIndexes > maxSaiQueriedSstableIndexes) {
      maxSaiQueriedSstableIndexes = t.saiQueriedSstableIndexes;
    }
    if (t.maxTombstonesScannedPerQuery > maxTombstonesScanned) {
      maxTombstonesScanned = t.maxTombstonesScannedPerQuery;
    }
  }
  return {
    tableCount: tables.length,
    tombstoneOrSaiFanoutRiskCount,
    maxSaiQueriedSstableIndexes,
    maxTombstonesScanned,
  };
}

export const kubevirtLiveMigrationPostureSchema = Type.Union([
  Type.Literal('precopy-converging-numa-pinned-healthy'),
  Type.Literal('autoconverge-throttle-or-bandwidth-watch'),
  Type.Literal('dirty-rate-divergence-or-excessive-migrations-risk'),
]);

export const kubevirtLiveMigrationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceVmiNodePair: Type.String({ minLength: 1, maxLength: 120 }),
    memoryDirtyRateMiBps: Type.Number({ minimum: 0, maximum: 100000 }),
    migrationThroughputMiBps: Type.Number({ minimum: 0, maximum: 100000 }),
    migrationsLast24h: Type.Number({ minimum: 0, maximum: 1000 }),
    posture: kubevirtLiveMigrationPostureSchema,
  },
  { additionalProperties: false },
);

export const kubevirtLiveMigrationDirtyRateNumaCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    vmis: Type.Array(kubevirtLiveMigrationItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KubevirtLiveMigrationDirtyRateNumaCardWidgetProps = Static<
  typeof kubevirtLiveMigrationDirtyRateNumaCardPropsSchema
>;

export interface KubevirtLiveMigrationDirtyRateNumaSummary {
  readonly vmiCount: number;
  readonly divergenceOrExcessiveMigrationRiskCount: number;
  readonly maxDirtyRateMiBps: number;
  readonly totalMigrationsLast24h: number;
}

export function computeKubevirtLiveMigrationDirtyRateNumaSummary(
  vmis: readonly Static<typeof kubevirtLiveMigrationItemSchema>[],
): KubevirtLiveMigrationDirtyRateNumaSummary {
  let divergenceOrExcessiveMigrationRiskCount = 0;
  let maxDirtyRateMiBps = 0;
  let totalMigrationsLast24h = 0;
  for (const v of vmis) {
    if (
      v.posture === 'dirty-rate-divergence-or-excessive-migrations-risk' ||
      (v.migrationThroughputMiBps > 0 && v.memoryDirtyRateMiBps >= v.migrationThroughputMiBps) ||
      v.migrationsLast24h > 12
    ) {
      divergenceOrExcessiveMigrationRiskCount += 1;
    }
    if (v.memoryDirtyRateMiBps > maxDirtyRateMiBps) {
      maxDirtyRateMiBps = v.memoryDirtyRateMiBps;
    }
    totalMigrationsLast24h += v.migrationsLast24h;
  }
  return {
    vmiCount: vmis.length,
    divergenceOrExcessiveMigrationRiskCount,
    maxDirtyRateMiBps,
    totalMigrationsLast24h,
  };
}

export const druidMsqDartPostureSchema = Type.Union([
  Type.Literal('msq-durable-dart-merge-buffers-healthy'),
  Type.Literal('shuffle-spill-or-segment-handoff-watch'),
  Type.Literal('dart-merge-deadlock-or-parse-drop-risk'),
]);

export const druidMsqDartItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    datasourceWorkerHistoricalGroup: Type.String({ minLength: 1, maxLength: 120 }),
    dartMergeBufferUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    segmentHandoffLagSec: Type.Number({ minimum: 0, maximum: 86400 }),
    msqPendingPartitionBuckets: Type.Number({ minimum: 0, maximum: 25000 }),
    posture: druidMsqDartPostureSchema,
  },
  { additionalProperties: false },
);

export const druidMsqDartSegmentCacheCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    datasources: Type.Array(druidMsqDartItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type DruidMsqDartSegmentCacheCardWidgetProps = Static<
  typeof druidMsqDartSegmentCacheCardPropsSchema
>;

export interface DruidMsqDartSegmentCacheSummary {
  readonly datasourceCount: number;
  readonly deadlockOrHandoffRiskCount: number;
  readonly maxMergeBufferUtilizationPct: number;
  readonly maxSegmentHandoffLagSec: number;
}

export function computeDruidMsqDartSegmentCacheSummary(
  datasources: readonly Static<typeof druidMsqDartItemSchema>[],
): DruidMsqDartSegmentCacheSummary {
  let deadlockOrHandoffRiskCount = 0;
  let maxMergeBufferUtilizationPct = 0;
  let maxSegmentHandoffLagSec = 0;
  for (const d of datasources) {
    if (
      d.posture === 'dart-merge-deadlock-or-parse-drop-risk' ||
      d.dartMergeBufferUtilizationPct >= 90 ||
      d.segmentHandoffLagSec >= 300 ||
      d.msqPendingPartitionBuckets >= 4500
    ) {
      deadlockOrHandoffRiskCount += 1;
    }
    if (d.dartMergeBufferUtilizationPct > maxMergeBufferUtilizationPct) {
      maxMergeBufferUtilizationPct = d.dartMergeBufferUtilizationPct;
    }
    if (d.segmentHandoffLagSec > maxSegmentHandoffLagSec) {
      maxSegmentHandoffLagSec = d.segmentHandoffLagSec;
    }
  }
  return {
    datasourceCount: datasources.length,
    deadlockOrHandoffRiskCount,
    maxMergeBufferUtilizationPct,
    maxSegmentHandoffLagSec,
  };
}

export const questdbWalO3PostureSchema = Type.Union([
  Type.Literal('wal-sequencer-o3-parquet-tier-healthy'),
  Type.Literal('uncommitted-rows-or-o3-split-watch'),
  Type.Literal('wal-suspended-oom-or-sequencer-lag-risk'),
]);

export const questdbWalO3ItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tablePartitionTierGroup: Type.String({ minLength: 1, maxLength: 120 }),
    uncommittedWalRows: Type.Number({ minimum: 0, maximum: 50000000 }),
    o3PartitionSplitsPerHour: Type.Number({ minimum: 0, maximum: 1000 }),
    walApplyLagMs: Type.Number({ minimum: 0, maximum: 3600000 }),
    posture: questdbWalO3PostureSchema,
  },
  { additionalProperties: false },
);

export const questdbWalSequencerO3CommitCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    walTables: Type.Array(questdbWalO3ItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type QuestdbWalSequencerO3CommitCardWidgetProps = Static<
  typeof questdbWalSequencerO3CommitCardPropsSchema
>;

export interface QuestdbWalSequencerO3CommitSummary {
  readonly walTableCount: number;
  readonly suspendedOrO3SplitRiskCount: number;
  readonly maxUncommittedWalRows: number;
  readonly maxWalApplyLagMs: number;
}

export function computeQuestdbWalSequencerO3CommitSummary(
  walTables: readonly Static<typeof questdbWalO3ItemSchema>[],
): QuestdbWalSequencerO3CommitSummary {
  let suspendedOrO3SplitRiskCount = 0;
  let maxUncommittedWalRows = 0;
  let maxWalApplyLagMs = 0;
  for (const w of walTables) {
    if (
      w.posture === 'wal-suspended-oom-or-sequencer-lag-risk' ||
      w.uncommittedWalRows >= 450000 ||
      w.o3PartitionSplitsPerHour >= 18 ||
      w.walApplyLagMs >= 5000
    ) {
      suspendedOrO3SplitRiskCount += 1;
    }
    if (w.uncommittedWalRows > maxUncommittedWalRows) {
      maxUncommittedWalRows = w.uncommittedWalRows;
    }
    if (w.walApplyLagMs > maxWalApplyLagMs) {
      maxWalApplyLagMs = w.walApplyLagMs;
    }
  }
  return {
    walTableCount: walTables.length,
    suspendedOrO3SplitRiskCount,
    maxUncommittedWalRows,
    maxWalApplyLagMs,
  };
}

export const cassandraSaiUcsTombstoneCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'cassandra-sai-ucs-tombstone-card',
  dataKind: 'none',
  description:
    'Apache Cassandra 5.0+ Storage-Attached Index (SAI) SSTable fan-out count, max tombstones scanned per query, and Unified Compaction Strategy (UCS) pending tasks card.',
  propsSchema: cassandraSaiUcsTombstoneCardPropsSchema,
  examples: [
    {
      title: 'Apache Cassandra 5.0 SAI Fan-Out, UCS Shards & Tombstone Monitor',
      tables: [
        {
          id: 'cass-1',
          keyspaceTableRack: 'payments_ks.ledger_events :: rack-apne1-a',
          saiQueriedSstableIndexes: 8,
          maxTombstonesScannedPerQuery: 180,
          pendingUcsCompactionTasks: 2,
          posture: 'sai-ucs-bti-tombstone-bounded-healthy',
        },
      ],
    },
  ],
};

export const kubevirtLiveMigrationDirtyRateNumaCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'kubevirt-live-migration-dirty-rate-numa-card',
  dataKind: 'none',
  description:
    'CNCF KubeVirt v1.5+ VirtualMachineInstance live-migration memory dirty-rate MiB/s vs network throughput MiB/s and 24h excessive migration ping-pong guard card.',
  propsSchema: kubevirtLiveMigrationDirtyRateNumaCardPropsSchema,
  examples: [
    {
      title: 'CNCF KubeVirt v1.5 Live Migration Dirty-Rate & NUMA Convergence Monitor',
      vmis: [
        {
          id: 'kv-1',
          namespaceVmiNodePair: 'prod-virt/vmi-hana-01 :: worker-04 -> worker-09',
          memoryDirtyRateMiBps: 145,
          migrationThroughputMiBps: 480,
          migrationsLast24h: 1,
          posture: 'precopy-converging-numa-pinned-healthy',
        },
      ],
    },
  ],
};

export const druidMsqDartSegmentCacheCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'druid-msq-dart-segment-cache-card',
  dataKind: 'none',
  description:
    'Apache Druid 32+ Dart worker off-heap merge-buffer utilization %, realtime-to-Historical segment handoff lag seconds, and MSQ pending shuffle partition buckets card.',
  propsSchema: druidMsqDartSegmentCacheCardPropsSchema,
  examples: [
    {
      title: 'Apache Druid 32+ MSQ Shuffle, Dart Merge-Buffer & Segment Handoff Monitor',
      datasources: [
        {
          id: 'drd-1',
          datasourceWorkerHistoricalGroup: 'ad_impressions_rt :: tier-hot-hist-02',
          dartMergeBufferUtilizationPct: 42.5,
          segmentHandoffLagSec: 18,
          msqPendingPartitionBuckets: 320,
          posture: 'msq-durable-dart-merge-buffers-healthy',
        },
      ],
    },
  ],
};

export const questdbWalSequencerO3CommitCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'questdb-wal-sequencer-o3-commit-card',
  dataKind: 'none',
  description:
    'QuestDB 8.2+ Cairo WAL uncommitted row backlog, out-of-order (O3) partition splits per hour, and WAL apply sequencer lag milliseconds card.',
  propsSchema: questdbWalSequencerO3CommitCardPropsSchema,
  examples: [
    {
      title: 'QuestDB 8.2+ Cairo WAL Sequencer, O3 Partition Split & Parquet Tier Monitor',
      walTables: [
        {
          id: 'qdb-1',
          tablePartitionTierGroup: 'fx_l2_ticks :: DAY-partition :: hot-nvme->parquet-zstd',
          uncommittedWalRows: 48000,
          o3PartitionSplitsPerHour: 1,
          walApplyLagMs: 85,
          posture: 'wal-sequencer-o3-parquet-tier-healthy',
        },
      ],
    },
  ],
};

export const cassandraKubevirtDruidQuestdbWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  cassandraSaiUcsTombstoneCardWidgetDefinition,
  kubevirtLiveMigrationDirtyRateNumaCardWidgetDefinition,
  druidMsqDartSegmentCacheCardWidgetDefinition,
  questdbWalSequencerO3CommitCardWidgetDefinition,
];
