/**
 * Horizon-86: Pure-Tailwind Generative In-Canvas KvrocksRocksdbCompactionWalLagCard,
 * VolcanoGangQueueHypernodeTopologyCard, AmoroSelfOptimizingEvaluatorLagCard,
 * and GreptimedbMito2RegionPuffinIndexCard Surface Widgets
 * (311 Rich / 302 Chat / 323 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const kvrocksRocksdbPostureSchema = Type.Union([
  Type.Literal('rocksdb-l0-bounded-wal-psync-healthy'),
  Type.Literal('l0-slowdown-or-slot-migrate-throttle-watch'),
  Type.Literal('l0-write-stop-or-wal-full-resync-storm-risk'),
]);

export const kvrocksRocksdbItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    shardNodeSlotRange: Type.String({ minLength: 1, maxLength: 120 }),
    level0SstFileCount: Type.Number({ minimum: 0, maximum: 1000 }),
    pendingCompactionGiB: Type.Number({ minimum: 0, maximum: 10000 }),
    walSequenceLagPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: kvrocksRocksdbPostureSchema,
  },
  { additionalProperties: false },
);

export const kvrocksRocksdbCompactionWalLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    shards: Type.Array(kvrocksRocksdbItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KvrocksRocksdbCompactionWalLagCardWidgetProps = Static<
  typeof kvrocksRocksdbCompactionWalLagCardPropsSchema
>;

export interface KvrocksRocksdbCompactionWalLagSummary {
  readonly shardCount: number;
  readonly writeStopOrFullResyncRiskCount: number;
  readonly maxLevel0SstFileCount: number;
  readonly totalPendingCompactionGiB: number;
}

export function computeKvrocksRocksdbCompactionWalLagSummary(
  shards: readonly Static<typeof kvrocksRocksdbItemSchema>[],
): KvrocksRocksdbCompactionWalLagSummary {
  let writeStopOrFullResyncRiskCount = 0;
  let maxLevel0SstFileCount = 0;
  let totalPendingCompactionGiB = 0;
  for (const s of shards) {
    if (
      s.posture === 'l0-write-stop-or-wal-full-resync-storm-risk' ||
      s.level0SstFileCount >= 40 ||
      s.pendingCompactionGiB >= 64 ||
      s.walSequenceLagPct >= 85
    ) {
      writeStopOrFullResyncRiskCount += 1;
    }
    if (s.level0SstFileCount > maxLevel0SstFileCount) {
      maxLevel0SstFileCount = s.level0SstFileCount;
    }
    totalPendingCompactionGiB += s.pendingCompactionGiB;
  }
  return {
    shardCount: shards.length,
    writeStopOrFullResyncRiskCount,
    maxLevel0SstFileCount,
    totalPendingCompactionGiB: Number(totalPendingCompactionGiB.toFixed(2)),
  };
}

export const volcanoHypernodePostureSchema = Type.Union([
  Type.Literal('gang-quorum-hard-hypernode-binpack-healthy'),
  Type.Literal('inqueue-wait-or-soft-cross-tier-spill-watch'),
  Type.Literal('gang-deadlock-or-preemption-thrash-risk'),
]);

export const volcanoHypernodeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    queuePodGroupHyperNode: Type.String({ minLength: 1, maxLength: 120 }),
    inqueueWaitSeconds: Type.Number({ minimum: 0, maximum: 86400 }),
    crossSpineTierSpillPct: Type.Number({ minimum: 0, maximum: 100 }),
    hourlyPreemptionEvictions: Type.Number({ minimum: 0, maximum: 10000 }),
    posture: volcanoHypernodePostureSchema,
  },
  { additionalProperties: false },
);

export const volcanoGangQueueHypernodeTopologyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    podGroups: Type.Array(volcanoHypernodeItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VolcanoGangQueueHypernodeTopologyCardWidgetProps = Static<
  typeof volcanoGangQueueHypernodeTopologyCardPropsSchema
>;

export interface VolcanoGangQueueHypernodeTopologySummary {
  readonly podGroupCount: number;
  readonly deadlockOrPreemptionThrashCount: number;
  readonly maxInqueueWaitSeconds: number;
  readonly totalHourlyPreemptionEvictions: number;
}

export function computeVolcanoGangQueueHypernodeTopologySummary(
  podGroups: readonly Static<typeof volcanoHypernodeItemSchema>[],
): VolcanoGangQueueHypernodeTopologySummary {
  let deadlockOrPreemptionThrashCount = 0;
  let maxInqueueWaitSeconds = 0;
  let totalHourlyPreemptionEvictions = 0;
  for (const g of podGroups) {
    if (
      g.posture === 'gang-deadlock-or-preemption-thrash-risk' ||
      g.inqueueWaitSeconds >= 600 ||
      g.crossSpineTierSpillPct >= 40 ||
      g.hourlyPreemptionEvictions >= 6
    ) {
      deadlockOrPreemptionThrashCount += 1;
    }
    if (g.inqueueWaitSeconds > maxInqueueWaitSeconds) {
      maxInqueueWaitSeconds = g.inqueueWaitSeconds;
    }
    totalHourlyPreemptionEvictions += g.hourlyPreemptionEvictions;
  }
  return {
    podGroupCount: podGroups.length,
    deadlockOrPreemptionThrashCount,
    maxInqueueWaitSeconds,
    totalHourlyPreemptionEvictions,
  };
}

export const amoroOptimizerPostureSchema = Type.Union([
  Type.Literal('layered-minor-major-full-optimizing-healthy'),
  Type.Literal('pending-equality-delete-or-quota-queue-watch'),
  Type.Literal('dangling-position-delete-or-optimizer-halt-risk'),
]);

export const amoroOptimizerItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    optimizerGroupCatalogTable: Type.String({ minLength: 1, maxLength: 120 }),
    smallFragmentFileCount: Type.Number({ minimum: 0, maximum: 100000 }),
    danglingDeleteRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    consecutiveOptimizerFailures: Type.Number({ minimum: 0, maximum: 100 }),
    posture: amoroOptimizerPostureSchema,
  },
  { additionalProperties: false },
);

export const amoroSelfOptimizingEvaluatorLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(amoroOptimizerItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type AmoroSelfOptimizingEvaluatorLagCardWidgetProps = Static<
  typeof amoroSelfOptimizingEvaluatorLagCardPropsSchema
>;

export interface AmoroSelfOptimizingEvaluatorLagSummary {
  readonly tableCount: number;
  readonly danglingDeleteOrHaltedOptimizerCount: number;
  readonly maxSmallFragmentFileCount: number;
  readonly totalConsecutiveOptimizerFailures: number;
}

export function computeAmoroSelfOptimizingEvaluatorLagSummary(
  tables: readonly Static<typeof amoroOptimizerItemSchema>[],
): AmoroSelfOptimizingEvaluatorLagSummary {
  let danglingDeleteOrHaltedOptimizerCount = 0;
  let maxSmallFragmentFileCount = 0;
  let totalConsecutiveOptimizerFailures = 0;
  for (const t of tables) {
    if (
      t.posture === 'dangling-position-delete-or-optimizer-halt-risk' ||
      t.smallFragmentFileCount >= 100 ||
      t.danglingDeleteRatioPct >= 30 ||
      t.consecutiveOptimizerFailures >= 4
    ) {
      danglingDeleteOrHaltedOptimizerCount += 1;
    }
    if (t.smallFragmentFileCount > maxSmallFragmentFileCount) {
      maxSmallFragmentFileCount = t.smallFragmentFileCount;
    }
    totalConsecutiveOptimizerFailures += t.consecutiveOptimizerFailures;
  }
  return {
    tableCount: tables.length,
    danglingDeleteOrHaltedOptimizerCount,
    maxSmallFragmentFileCount,
    totalConsecutiveOptimizerFailures,
  };
}

export const greptimeMitoPostureSchema = Type.Union([
  Type.Literal('mito2-twcs-puffin-cache-healthy'),
  Type.Literal('async-index-staging-or-write-buffer-watch'),
  Type.Literal('write-buffer-reject-or-puffin-cache-thrash-risk'),
]);

export const greptimeMitoItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    datanodeTableRegionGroup: Type.String({ minLength: 1, maxLength: 120 }),
    writeBufferUsagePct: Type.Number({ minimum: 0, maximum: 100 }),
    puffinIndexCacheMissPct: Type.Number({ minimum: 0, maximum: 100 }),
    twcsPendingCompactionWindows: Type.Number({ minimum: 0, maximum: 1000 }),
    posture: greptimeMitoPostureSchema,
  },
  { additionalProperties: false },
);

export const greptimedbMito2RegionPuffinIndexCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    regions: Type.Array(greptimeMitoItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type GreptimedbMito2RegionPuffinIndexCardWidgetProps = Static<
  typeof greptimedbMito2RegionPuffinIndexCardPropsSchema
>;

export interface GreptimedbMito2RegionPuffinIndexSummary {
  readonly regionCount: number;
  readonly writeRejectOrPuffinThrashCount: number;
  readonly maxWriteBufferUsagePct: number;
  readonly totalPendingCompactionWindows: number;
}

export function computeGreptimedbMito2RegionPuffinIndexSummary(
  regions: readonly Static<typeof greptimeMitoItemSchema>[],
): GreptimedbMito2RegionPuffinIndexSummary {
  let writeRejectOrPuffinThrashCount = 0;
  let maxWriteBufferUsagePct = 0;
  let totalPendingCompactionWindows = 0;
  for (const r of regions) {
    if (
      r.posture === 'write-buffer-reject-or-puffin-cache-thrash-risk' ||
      r.writeBufferUsagePct >= 85 ||
      r.puffinIndexCacheMissPct >= 45 ||
      r.twcsPendingCompactionWindows >= 24
    ) {
      writeRejectOrPuffinThrashCount += 1;
    }
    if (r.writeBufferUsagePct > maxWriteBufferUsagePct) {
      maxWriteBufferUsagePct = r.writeBufferUsagePct;
    }
    totalPendingCompactionWindows += r.twcsPendingCompactionWindows;
  }
  return {
    regionCount: regions.length,
    writeRejectOrPuffinThrashCount,
    maxWriteBufferUsagePct,
    totalPendingCompactionWindows,
  };
}

export const kvrocksRocksdbCompactionWalLagCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'kvrocks-rocksdb-compaction-wal-lag-card',
  dataKind: 'none',
  description:
    'Apache Kvrocks 2.11+ RocksDB Level-0 SST count (20 slowdown / 40 stop), pending compaction GiB, and WAL sequence PSYNC lag % operational card.',
  propsSchema: kvrocksRocksdbCompactionWalLagCardPropsSchema,
  examples: [
    {
      title: 'Apache Kvrocks RocksDB L0 Compaction & WAL PSYNC Monitor',
      shards: [
        {
          id: 'kvr-1',
          shardNodeSlotRange: 'kvrocks-shard-01 :: slots 0..5460',
          level0SstFileCount: 6,
          pendingCompactionGiB: 2.4,
          walSequenceLagPct: 11.5,
          posture: 'rocksdb-l0-bounded-wal-psync-healthy',
        },
      ],
    },
  ],
};

export const volcanoGangQueueHypernodeTopologyCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'volcano-gang-queue-hypernode-topology-card',
  dataKind: 'none',
  description:
    'CNCF Volcano v1.11+ PodGroup gang-scheduling Inqueue wait seconds, HyperNode cross-spine tier spill %, and hourly preemption eviction count card.',
  propsSchema: volcanoGangQueueHypernodeTopologyCardPropsSchema,
  examples: [
    {
      title: 'CNCF Volcano Gang Queue & HyperNode Topology Monitor',
      podGroups: [
        {
          id: 'vol-1',
          queuePodGroupHyperNode: 'llm-pretrain :: pg-qwen-72b :: hypernode-tier1-nvswitch-01',
          inqueueWaitSeconds: 12,
          crossSpineTierSpillPct: 0,
          hourlyPreemptionEvictions: 0,
          posture: 'gang-quorum-hard-hypernode-binpack-healthy',
        },
      ],
    },
  ],
};

export const amoroSelfOptimizingEvaluatorLagCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'amoro-self-optimizing-evaluator-lag-card',
  dataKind: 'none',
  description:
    'Apache Amoro 0.9+ AMS self-optimizing small fragment file count, dangling Iceberg position-delete ratio %, and consecutive optimizer failure count card.',
  propsSchema: amoroSelfOptimizingEvaluatorLagCardPropsSchema,
  examples: [
    {
      title: 'Apache Amoro Layered Self-Optimizing & Delete-File Cleanup Monitor',
      tables: [
        {
          id: 'amr-1',
          optimizerGroupCatalogTable: 'flink-opt-group :: prod_iceberg.orders_cdc',
          smallFragmentFileCount: 8,
          danglingDeleteRatioPct: 3.2,
          consecutiveOptimizerFailures: 0,
          posture: 'layered-minor-major-full-optimizing-healthy',
        },
      ],
    },
  ],
};

export const greptimedbMito2RegionPuffinIndexCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'greptimedb-mito2-region-puffin-index-card',
  dataKind: 'none',
  description:
    'GreptimeDB 0.12+ Mito2 global/region write-buffer usage %, Puffin inverted/fulltext index cache miss %, and TWCS pending compaction window count card.',
  propsSchema: greptimedbMito2RegionPuffinIndexCardPropsSchema,
  examples: [
    {
      title: 'GreptimeDB Mito2 Region Write-Buffer & Puffin Index Cache Monitor',
      regions: [
        {
          id: 'gt-1',
          datanodeTableRegionGroup: 'datanode-03 :: otel_logs_v2 :: region-12',
          writeBufferUsagePct: 34.5,
          puffinIndexCacheMissPct: 6.8,
          twcsPendingCompactionWindows: 2,
          posture: 'mito2-twcs-puffin-cache-healthy',
        },
      ],
    },
  ],
};

export const kvrocksVolcanoAmoroGreptimedbWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  kvrocksRocksdbCompactionWalLagCardWidgetDefinition,
  volcanoGangQueueHypernodeTopologyCardWidgetDefinition,
  amoroSelfOptimizingEvaluatorLagCardWidgetDefinition,
  greptimedbMito2RegionPuffinIndexCardWidgetDefinition,
];
