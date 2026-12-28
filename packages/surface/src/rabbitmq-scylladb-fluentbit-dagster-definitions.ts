/**
 * Horizon-70: Pure-Tailwind Generative In-Canvas RabbitmqQuorumQueueRaftDlxCard,
 * ScylladbShardCompactionTombstoneCard, FluentbitBufferBackpressureDropCard, and
 * DagsterAssetMaterializationSensorCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const rabbitmqQuorumQueueRaftDlxPostureSchema = Type.Union([
  Type.Literal('raft-quorum-synced-dlx-clean'),
  Type.Literal('follower-lag-or-retry-redelivery-watch'),
  Type.Literal('quorum-minority-or-dlx-poison-storm-risk'),
]);

export const rabbitmqQuorumQueueRaftDlxItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    vhostQueueLeader: Type.String({ minLength: 1, maxLength: 120 }),
    unackedMessagesCount: Type.Integer({ minimum: 0 }),
    raftCommitLatencyMs: Type.Number({ minimum: 0 }),
    deadLetteredPerMin: Type.Number({ minimum: 0 }),
    posture: rabbitmqQuorumQueueRaftDlxPostureSchema,
  },
  { additionalProperties: false },
);

export const rabbitmqQuorumQueueRaftDlxCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    queues: Type.Array(rabbitmqQuorumQueueRaftDlxItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type RabbitmqQuorumQueueRaftDlxCardWidgetProps = Static<
  typeof rabbitmqQuorumQueueRaftDlxCardPropsSchema
>;

export interface RabbitmqQuorumQueueRaftDlxSummary {
  readonly queueCount: number;
  readonly quorumOrDlxRiskCount: number;
  readonly totalUnackedMessages: number;
  readonly maxRaftCommitLatencyMs: number;
}

export function computeRabbitmqQuorumQueueRaftDlxSummary(
  queues: readonly Static<typeof rabbitmqQuorumQueueRaftDlxItemSchema>[],
): RabbitmqQuorumQueueRaftDlxSummary {
  let quorumOrDlxRiskCount = 0;
  let totalUnackedMessages = 0;
  let maxRaftCommitLatencyMs = 0;
  for (const q of queues) {
    if (
      q.posture === 'quorum-minority-or-dlx-poison-storm-risk' ||
      q.raftCommitLatencyMs >= 150 ||
      q.deadLetteredPerMin >= 25
    ) {
      quorumOrDlxRiskCount += 1;
    }
    totalUnackedMessages += q.unackedMessagesCount;
    if (q.raftCommitLatencyMs > maxRaftCommitLatencyMs) {
      maxRaftCommitLatencyMs = q.raftCommitLatencyMs;
    }
  }
  return {
    queueCount: queues.length,
    quorumOrDlxRiskCount,
    totalUnackedMessages,
    maxRaftCommitLatencyMs,
  };
}

export const scylladbShardCompactionPostureSchema = Type.Union([
  Type.Literal('per-shard-ics-compacted-low-tombstone'),
  Type.Literal('sstable-backlog-or-cache-miss-watch'),
  Type.Literal('tombstone-scan-stall-or-shard-skew-risk'),
]);

export const scylladbShardCompactionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    nodeShardKeyspaceTable: Type.String({ minLength: 1, maxLength: 120 }),
    pendingCompactionsPerShard: Type.Integer({ minimum: 0 }),
    tombstonesPerReadP99: Type.Integer({ minimum: 0 }),
    reactorUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: scylladbShardCompactionPostureSchema,
  },
  { additionalProperties: false },
);

export const scylladbShardCompactionTombstoneCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    shards: Type.Array(scylladbShardCompactionItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ScylladbShardCompactionTombstoneCardWidgetProps = Static<
  typeof scylladbShardCompactionTombstoneCardPropsSchema
>;

export interface ScylladbShardCompactionTombstoneSummary {
  readonly shardCount: number;
  readonly tombstoneOrSkewRiskCount: number;
  readonly maxTombstonesPerReadP99: number;
  readonly maxReactorUtilizationPct: number;
}

export function computeScylladbShardCompactionTombstoneSummary(
  shards: readonly Static<typeof scylladbShardCompactionItemSchema>[],
): ScylladbShardCompactionTombstoneSummary {
  let tombstoneOrSkewRiskCount = 0;
  let maxTombstonesPerReadP99 = 0;
  let maxReactorUtilizationPct = 0;
  for (const s of shards) {
    if (
      s.posture === 'tombstone-scan-stall-or-shard-skew-risk' ||
      s.tombstonesPerReadP99 >= 25_000 ||
      s.pendingCompactionsPerShard >= 32 ||
      s.reactorUtilizationPct >= 92
    ) {
      tombstoneOrSkewRiskCount += 1;
    }
    if (s.tombstonesPerReadP99 > maxTombstonesPerReadP99) {
      maxTombstonesPerReadP99 = s.tombstonesPerReadP99;
    }
    if (s.reactorUtilizationPct > maxReactorUtilizationPct) {
      maxReactorUtilizationPct = s.reactorUtilizationPct;
    }
  }
  return {
    shardCount: shards.length,
    tombstoneOrSkewRiskCount,
    maxTombstonesPerReadP99,
    maxReactorUtilizationPct,
  };
}

export const fluentbitBufferBackpressurePostureSchema = Type.Union([
  Type.Literal('filesystem-chunks-draining-zero-drop'),
  Type.Literal('chunk-backlog-or-output-retry-watch'),
  Type.Literal('backpressure-stall-or-record-drop-risk'),
]);

export const fluentbitBufferBackpressureItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    daemonsetInputOutputRoute: Type.String({ minLength: 1, maxLength: 120 }),
    fsChunksBacklogCount: Type.Integer({ minimum: 0 }),
    memBufUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    droppedRecordsPerSec: Type.Number({ minimum: 0 }),
    posture: fluentbitBufferBackpressurePostureSchema,
  },
  { additionalProperties: false },
);

export const fluentbitBufferBackpressureDropCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pipelines: Type.Array(fluentbitBufferBackpressureItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type FluentbitBufferBackpressureDropCardWidgetProps = Static<
  typeof fluentbitBufferBackpressureDropCardPropsSchema
>;

export interface FluentbitBufferBackpressureDropSummary {
  readonly pipelineCount: number;
  readonly backpressureOrDropRiskCount: number;
  readonly totalFsChunksBacklog: number;
  readonly maxMemBufUsedPct: number;
}

export function computeFluentbitBufferBackpressureDropSummary(
  pipelines: readonly Static<typeof fluentbitBufferBackpressureItemSchema>[],
): FluentbitBufferBackpressureDropSummary {
  let backpressureOrDropRiskCount = 0;
  let totalFsChunksBacklog = 0;
  let maxMemBufUsedPct = 0;
  for (const p of pipelines) {
    if (
      p.posture === 'backpressure-stall-or-record-drop-risk' ||
      p.droppedRecordsPerSec > 0 ||
      p.memBufUsedPct >= 92 ||
      p.fsChunksBacklogCount >= 512
    ) {
      backpressureOrDropRiskCount += 1;
    }
    totalFsChunksBacklog += p.fsChunksBacklogCount;
    if (p.memBufUsedPct > maxMemBufUsedPct) {
      maxMemBufUsedPct = p.memBufUsedPct;
    }
  }
  return {
    pipelineCount: pipelines.length,
    backpressureOrDropRiskCount,
    totalFsChunksBacklog,
    maxMemBufUsedPct,
  };
}

export const dagsterAssetSensorPostureSchema = Type.Union([
  Type.Literal('asset-fresh-sensor-tick-bounded'),
  Type.Literal('upstream-stale-or-tick-slowdown-watch'),
  Type.Literal('freshness-sla-breach-or-daemon-stall-risk'),
]);

export const dagsterAssetSensorItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    codeLocationAssetSensor: Type.String({ minLength: 1, maxLength: 120 }),
    freshnessLagMinutes: Type.Number({ minimum: 0 }),
    sensorTickDurationSec: Type.Number({ minimum: 0 }),
    failedPartitionsCount: Type.Integer({ minimum: 0 }),
    posture: dagsterAssetSensorPostureSchema,
  },
  { additionalProperties: false },
);

export const dagsterAssetMaterializationSensorCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    assets: Type.Array(dagsterAssetSensorItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type DagsterAssetMaterializationSensorCardWidgetProps = Static<
  typeof dagsterAssetMaterializationSensorCardPropsSchema
>;

export interface DagsterAssetMaterializationSensorSummary {
  readonly assetCount: number;
  readonly freshnessOrStallRiskCount: number;
  readonly maxFreshnessLagMinutes: number;
  readonly totalFailedPartitions: number;
}

export function computeDagsterAssetMaterializationSensorSummary(
  assets: readonly Static<typeof dagsterAssetSensorItemSchema>[],
): DagsterAssetMaterializationSensorSummary {
  let freshnessOrStallRiskCount = 0;
  let maxFreshnessLagMinutes = 0;
  let totalFailedPartitions = 0;
  for (const a of assets) {
    if (
      a.posture === 'freshness-sla-breach-or-daemon-stall-risk' ||
      a.failedPartitionsCount > 0 ||
      a.freshnessLagMinutes >= 120 ||
      a.sensorTickDurationSec >= 45
    ) {
      freshnessOrStallRiskCount += 1;
    }
    if (a.freshnessLagMinutes > maxFreshnessLagMinutes) {
      maxFreshnessLagMinutes = a.freshnessLagMinutes;
    }
    totalFailedPartitions += a.failedPartitionsCount;
  }
  return {
    assetCount: assets.length,
    freshnessOrStallRiskCount,
    maxFreshnessLagMinutes,
    totalFailedPartitions,
  };
}

export const rabbitmqScylladbFluentbitDagsterWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'rabbitmq-quorum-queue-raft-dlx-card',
      dataKind: 'none',
      description:
        'RabbitMQ 4.x Raft quorum queue unacked backlog, Raft WAL commit latency, and poison-message dead-letter exchange (DLX) storm card.',
      propsSchema: rabbitmqQuorumQueueRaftDlxCardPropsSchema,
      examples: [
        {
          title: 'RabbitMQ Raft Quorum & DLX Delivery Posture',
          queues: [
            {
              id: 'rmq1',
              vhostQueueLeader: 'finops :: orders.settlement.quorum @ rabbit-2',
              unackedMessagesCount: 140,
              raftCommitLatencyMs: 4.2,
              deadLetteredPerMin: 0,
              posture: 'raft-quorum-synced-dlx-clean',
            },
          ],
        },
      ],
    },
    {
      type: 'scylladb-shard-compaction-tombstone-card',
      dataKind: 'none',
      description:
        'ScyllaDB shard-per-core Seastar reactor compaction backlog, p99 tombstones scanned per read, and shard CPU skew card.',
      propsSchema: scylladbShardCompactionTombstoneCardPropsSchema,
      examples: [
        {
          title: 'ScyllaDB Per-Shard ICS Compaction & Tombstone Guard',
          shards: [
            {
              id: 'scy1',
              nodeShardKeyspaceTable: 'scylla-eu-1:shard-03 :: ledger_prod.outbox_events',
              pendingCompactionsPerShard: 2,
              tombstonesPerReadP99: 180,
              reactorUtilizationPct: 58.5,
              posture: 'per-shard-ics-compacted-low-tombstone',
            },
          ],
        },
      ],
    },
    {
      type: 'fluentbit-buffer-backpressure-drop-card',
      dataKind: 'none',
      description:
        'CNCF Fluent Bit DaemonSet filesystem storage chunk backlog, Mem_Buf_Limit backpressure saturation, and dropped telemetry records/sec card.',
      propsSchema: fluentbitBufferBackpressureDropCardPropsSchema,
      examples: [
        {
          title: 'Fluent Bit Filesystem Buffer & Backpressure Posture',
          pipelines: [
            {
              id: 'fb1',
              daemonsetInputOutputRoute: 'k8s-audit-tail -> otel-gateway-grpc',
              fsChunksBacklogCount: 14,
              memBufUsedPct: 34.0,
              droppedRecordsPerSec: 0,
              posture: 'filesystem-chunks-draining-zero-drop',
            },
          ],
        },
      ],
    },
    {
      type: 'dagster-asset-materialization-sensor-card',
      dataKind: 'none',
      description:
        'Dagster software-defined asset freshness SLA lag, daemon sensor evaluation tick duration, and failed partition materializations card.',
      propsSchema: dagsterAssetMaterializationSensorCardPropsSchema,
      examples: [
        {
          title: 'Dagster Asset Materialization & Sensor Tick Health',
          assets: [
            {
              id: 'dg1',
              codeLocationAssetSensor: 'risk_warehouse :: mart_daily_var_sensor',
              freshnessLagMinutes: 8,
              sensorTickDurationSec: 2.1,
              failedPartitionsCount: 0,
              posture: 'asset-fresh-sensor-tick-bounded',
            },
          ],
        },
      ],
    },
  ];
