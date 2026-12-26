/**
 * Horizon-62: Pure-Tailwind Generative In-Canvas TikvRegionSplitHotspotCard,
 * PulsarTopicBacklogQuotaCard, DragonflyMemoryTieringDriftCard, and
 * SlurmGpuPartitionPreemptionCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const tikvRegionHotspotPostureSchema = Type.Union([
  Type.Literal('raft-regions-balanced'),
  Type.Literal('split-qps-imbalance-watch'),
  Type.Literal('raftstore-write-stall-or-hotspot-risk'),
]);

export const tikvRegionHotspotItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    storeRegionRange: Type.String({ minLength: 1, maxLength: 120 }),
    hotPeerQps: Type.Number({ minimum: 0 }),
    raftApplyLagMs: Type.Number({ minimum: 0 }),
    pendingCompactionGb: Type.Number({ minimum: 0 }),
    posture: tikvRegionHotspotPostureSchema,
  },
  { additionalProperties: false },
);

export const tikvRegionSplitHotspotCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    regions: Type.Array(tikvRegionHotspotItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TikvRegionSplitHotspotCardWidgetProps = Static<
  typeof tikvRegionSplitHotspotCardPropsSchema
>;

export interface TikvRegionHotspotSummary {
  readonly regionCount: number;
  readonly hotspotRiskCount: number;
  readonly peakHotPeerQps: number;
  readonly peakRaftApplyLagMs: number;
}

export function computeTikvRegionHotspotSummary(
  regions: readonly Static<typeof tikvRegionHotspotItemSchema>[],
): TikvRegionHotspotSummary {
  let hotspotRiskCount = 0;
  let peakHotPeerQps = 0;
  let peakRaftApplyLagMs = 0;
  for (const r of regions) {
    if (
      r.posture === 'raftstore-write-stall-or-hotspot-risk' ||
      r.raftApplyLagMs >= 120 ||
      r.pendingCompactionGb >= 40
    ) {
      hotspotRiskCount += 1;
    }
    if (r.hotPeerQps > peakHotPeerQps) peakHotPeerQps = r.hotPeerQps;
    if (r.raftApplyLagMs > peakRaftApplyLagMs) {
      peakRaftApplyLagMs = r.raftApplyLagMs;
    }
  }
  return {
    regionCount: regions.length,
    hotspotRiskCount,
    peakHotPeerQps,
    peakRaftApplyLagMs,
  };
}

export const pulsarBacklogQuotaPostureSchema = Type.Union([
  Type.Literal('cursor-caught-up'),
  Type.Literal('retention-quota-watch'),
  Type.Literal('producer-hold-or-eviction-risk'),
]);

export const pulsarBacklogQuotaItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    topicSubscription: Type.String({ minLength: 1, maxLength: 120 }),
    backlogQuotaUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    oldestUnackedSec: Type.Number({ minimum: 0 }),
    dlqRatePerMin: Type.Number({ minimum: 0 }),
    posture: pulsarBacklogQuotaPostureSchema,
  },
  { additionalProperties: false },
);

export const pulsarTopicBacklogQuotaCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    topics: Type.Array(pulsarBacklogQuotaItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type PulsarTopicBacklogQuotaCardWidgetProps = Static<
  typeof pulsarTopicBacklogQuotaCardPropsSchema
>;

export interface PulsarBacklogQuotaSummary {
  readonly topicCount: number;
  readonly producerHoldRiskCount: number;
  readonly peakQuotaUsedPct: number;
  readonly peakOldestUnackedSec: number;
}

export function computePulsarBacklogQuotaSummary(
  topics: readonly Static<typeof pulsarBacklogQuotaItemSchema>[],
): PulsarBacklogQuotaSummary {
  let producerHoldRiskCount = 0;
  let peakQuotaUsedPct = 0;
  let peakOldestUnackedSec = 0;
  for (const t of topics) {
    if (
      t.posture === 'producer-hold-or-eviction-risk' ||
      t.backlogQuotaUsedPct >= 85 ||
      t.oldestUnackedSec >= 900
    ) {
      producerHoldRiskCount += 1;
    }
    if (t.backlogQuotaUsedPct > peakQuotaUsedPct) {
      peakQuotaUsedPct = t.backlogQuotaUsedPct;
    }
    if (t.oldestUnackedSec > peakOldestUnackedSec) {
      peakOldestUnackedSec = t.oldestUnackedSec;
    }
  }
  return {
    topicCount: topics.length,
    producerHoldRiskCount,
    peakQuotaUsedPct,
    peakOldestUnackedSec,
  };
}

export const dragonflyTieringPostureSchema = Type.Union([
  Type.Literal('dash-shards-balanced'),
  Type.Literal('ssd-tiering-io-watch'),
  Type.Literal('oom-eviction-or-shard-skew-risk'),
]);

export const dragonflyTieringItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    shardThread: Type.String({ minLength: 1, maxLength: 120 }),
    ramUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    ssdTierReadP99Ms: Type.Number({ minimum: 0 }),
    evictionsPerSec: Type.Number({ minimum: 0 }),
    posture: dragonflyTieringPostureSchema,
  },
  { additionalProperties: false },
);

export const dragonflyMemoryTieringDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    shards: Type.Array(dragonflyTieringItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type DragonflyMemoryTieringDriftCardWidgetProps = Static<
  typeof dragonflyMemoryTieringDriftCardPropsSchema
>;

export interface DragonflyTieringSummary {
  readonly shardCount: number;
  readonly evictionRiskCount: number;
  readonly peakRamUsedPct: number;
  readonly peakSsdReadP99Ms: number;
}

export function computeDragonflyTieringSummary(
  shards: readonly Static<typeof dragonflyTieringItemSchema>[],
): DragonflyTieringSummary {
  let evictionRiskCount = 0;
  let peakRamUsedPct = 0;
  let peakSsdReadP99Ms = 0;
  for (const s of shards) {
    if (
      s.posture === 'oom-eviction-or-shard-skew-risk' ||
      s.evictionsPerSec > 0 ||
      s.ramUsedPct >= 90
    ) {
      evictionRiskCount += 1;
    }
    if (s.ramUsedPct > peakRamUsedPct) peakRamUsedPct = s.ramUsedPct;
    if (s.ssdTierReadP99Ms > peakSsdReadP99Ms) {
      peakSsdReadP99Ms = s.ssdTierReadP99Ms;
    }
  }
  return {
    shardCount: shards.length,
    evictionRiskCount,
    peakRamUsedPct,
    peakSsdReadP99Ms,
  };
}

export const slurmGpuPreemptionPostureSchema = Type.Union([
  Type.Literal('qos-partition-steady'),
  Type.Literal('backfill-queue-watch'),
  Type.Literal('nvlink-drain-or-preemption-storm-risk'),
]);

export const slurmGpuPreemptionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    partitionQos: Type.String({ minLength: 1, maxLength: 120 }),
    queuedGpuCount: Type.Integer({ minimum: 0 }),
    preemptionsPerHour: Type.Integer({ minimum: 0 }),
    drainedNodes: Type.Integer({ minimum: 0 }),
    posture: slurmGpuPreemptionPostureSchema,
  },
  { additionalProperties: false },
);

export const slurmGpuPartitionPreemptionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    partitions: Type.Array(slurmGpuPreemptionItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type SlurmGpuPartitionPreemptionCardWidgetProps = Static<
  typeof slurmGpuPartitionPreemptionCardPropsSchema
>;

export interface SlurmGpuPreemptionSummary {
  readonly partitionCount: number;
  readonly stormOrDrainRiskCount: number;
  readonly totalQueuedGpus: number;
  readonly totalDrainedNodes: number;
}

export function computeSlurmGpuPreemptionSummary(
  partitions: readonly Static<typeof slurmGpuPreemptionItemSchema>[],
): SlurmGpuPreemptionSummary {
  let stormOrDrainRiskCount = 0;
  let totalQueuedGpus = 0;
  let totalDrainedNodes = 0;
  for (const pt of partitions) {
    if (
      pt.posture === 'nvlink-drain-or-preemption-storm-risk' ||
      pt.drainedNodes >= 2 ||
      pt.preemptionsPerHour >= 15
    ) {
      stormOrDrainRiskCount += 1;
    }
    totalQueuedGpus += pt.queuedGpuCount;
    totalDrainedNodes += pt.drainedNodes;
  }
  return {
    partitionCount: partitions.length,
    stormOrDrainRiskCount,
    totalQueuedGpus,
    totalDrainedNodes,
  };
}

export const tikvPulsarDragonflySlurmWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'tikv-region-split-hotspot-card',
      dataKind: 'none',
      description:
        'CNCF TiKV Raft region hot-peer QPS skew, Raftstore apply latency ms, and RocksDB pending compaction GB monitor card.',
      propsSchema: tikvRegionSplitHotspotCardPropsSchema,
      examples: [
        {
          title: 'TiKV Raft Region Hotspot & RocksDB Compaction',
          regions: [
            {
              id: 'tk1',
              storeRegionRange: 'tikv-store-01 :: r-90412',
              hotPeerQps: 1840,
              raftApplyLagMs: 6.2,
              pendingCompactionGb: 2.4,
              posture: 'raft-regions-balanced',
            },
          ],
        },
      ],
    },
    {
      type: 'pulsar-topic-backlog-quota-card',
      dataKind: 'none',
      description:
        'Apache Pulsar persistent topic backlog quota utilization %, oldest unacknowledged message age sec, and DLQ rate monitor card.',
      propsSchema: pulsarTopicBacklogQuotaCardPropsSchema,
      examples: [
        {
          title: 'Apache Pulsar Persistent Topic Backlog Quota',
          topics: [
            {
              id: 'pl1',
              topicSubscription: 'billing/events :: ledger-sub',
              backlogQuotaUsedPct: 18.4,
              oldestUnackedSec: 4.5,
              dlqRatePerMin: 0,
              posture: 'cursor-caught-up',
            },
          ],
        },
      ],
    },
    {
      type: 'dragonfly-memory-tiering-drift-card',
      dataKind: 'none',
      description:
        'In-memory Dash-table shard RAM utilization %, NVMe SSD tiering read P99 ms, and eviction rate monitor card.',
      propsSchema: dragonflyMemoryTieringDriftCardPropsSchema,
      examples: [
        {
          title: 'In-Memory Dash Shard & NVMe Tiering Drift',
          shards: [
            {
              id: 'df1',
              shardThread: 'cache-cluster-a :: shard-03',
              ramUsedPct: 62.5,
              ssdTierReadP99Ms: 1.8,
              evictionsPerSec: 0,
              posture: 'dash-shards-balanced',
            },
          ],
        },
      ],
    },
    {
      type: 'slurm-gpu-partition-preemption-card',
      dataKind: 'none',
      description:
        'HPC Slurm GPU partition queued accelerator count, QoS job preemptions/hour, and Xid/NVLink drained node monitor card.',
      propsSchema: slurmGpuPartitionPreemptionCardPropsSchema,
      examples: [
        {
          title: 'Slurm GPU Partition QoS Preemption & Node Drain',
          partitions: [
            {
              id: 'sl1',
              partitionQos: 'h200-sxm-train :: qos-flagship',
              queuedGpuCount: 8,
              preemptionsPerHour: 1,
              drainedNodes: 0,
              posture: 'qos-partition-steady',
            },
          ],
        },
      ],
    },
  ];
