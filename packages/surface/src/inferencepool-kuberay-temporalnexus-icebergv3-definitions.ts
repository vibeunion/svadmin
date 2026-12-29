/**
 * Horizon-80: Pure-Tailwind Generative In-Canvas GatewayInferencepoolEppKvRoutingCard,
 * KuberayServeGcsAutoscalingHealthCard, TemporalStickyCacheNexusBacklogCard,
 * and IcebergV3DeletionVectorManifestHealthCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const gatewayInferencepoolPostureSchema = Type.Union([
  Type.Literal('epp-kv-prefix-balanced-objective-slo-healthy'),
  Type.Literal('kv-utilization-climb-or-pod-queue-skew-watch'),
  Type.Literal('kv-saturated-hol-stall-or-zero-ready-pods-risk'),
]);

export const gatewayInferencepoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    poolObjectiveModelRoute: Type.String({ minLength: 1, maxLength: 120 }),
    avgKvCacheUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    prefixIndexerHitRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    eppSchedulerE2eP99Ms: Type.Number({ minimum: 0, maximum: 10000 }),
    posture: gatewayInferencepoolPostureSchema,
  },
  { additionalProperties: false },
);

export const gatewayInferencepoolEppKvRoutingCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(gatewayInferencepoolItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type GatewayInferencepoolEppKvRoutingCardWidgetProps = Static<
  typeof gatewayInferencepoolEppKvRoutingCardPropsSchema
>;

export interface GatewayInferencepoolEppKvRoutingSummary {
  readonly poolCount: number;
  readonly kvSaturatedOrHolStallRiskCount: number;
  readonly maxAvgKvCacheUtilizationPct: number;
  readonly minPrefixIndexerHitRatioPct: number;
}

export function computeGatewayInferencepoolEppKvRoutingSummary(
  pools: readonly Static<typeof gatewayInferencepoolItemSchema>[],
): GatewayInferencepoolEppKvRoutingSummary {
  let kvSaturatedOrHolStallRiskCount = 0;
  let maxAvgKvCacheUtilizationPct = 0;
  let minPrefixIndexerHitRatioPct = pools.length > 0 ? 100 : 0;
  for (const p of pools) {
    if (
      p.posture === 'kv-saturated-hol-stall-or-zero-ready-pods-risk' ||
      p.avgKvCacheUtilizationPct >= 92 ||
      p.eppSchedulerE2eP99Ms >= 60
    ) {
      kvSaturatedOrHolStallRiskCount += 1;
    }
    if (p.avgKvCacheUtilizationPct > maxAvgKvCacheUtilizationPct) {
      maxAvgKvCacheUtilizationPct = p.avgKvCacheUtilizationPct;
    }
    if (p.prefixIndexerHitRatioPct < minPrefixIndexerHitRatioPct) {
      minPrefixIndexerHitRatioPct = p.prefixIndexerHitRatioPct;
    }
  }
  return {
    poolCount: pools.length,
    kvSaturatedOrHolStallRiskCount,
    maxAvgKvCacheUtilizationPct,
    minPrefixIndexerHitRatioPct,
  };
}

export const kuberayServeGcsPostureSchema = Type.Union([
  Type.Literal('gcs-sentinel-quorum-healthy-damped-replicas'),
  Type.Literal('queued-queries-climb-or-redis-backlog-watch'),
  Type.Literal('gcs-sentinel-splitbrain-or-replica-churn-risk'),
]);

export const kuberayServeGcsItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    rayServiceDeploymentCluster: Type.String({ minLength: 1, maxLength: 120 }),
    queuedQueriesCount: Type.Number({ minimum: 0, maximum: 100000 }),
    replicaStartsPerMin: Type.Number({ minimum: 0, maximum: 5000 }),
    gcsRedisMemoryUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: kuberayServeGcsPostureSchema,
  },
  { additionalProperties: false },
);

export const kuberayServeGcsAutoscalingHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    deployments: Type.Array(kuberayServeGcsItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type KuberayServeGcsAutoscalingHealthCardWidgetProps = Static<
  typeof kuberayServeGcsAutoscalingHealthCardPropsSchema
>;

export interface KuberayServeGcsAutoscalingHealthSummary {
  readonly deploymentCount: number;
  readonly gcsOrReplicaChurnRiskCount: number;
  readonly maxQueuedQueriesCount: number;
  readonly maxGcsRedisMemoryUsedPct: number;
}

export function computeKuberayServeGcsAutoscalingHealthSummary(
  deployments: readonly Static<typeof kuberayServeGcsItemSchema>[],
): KuberayServeGcsAutoscalingHealthSummary {
  let gcsOrReplicaChurnRiskCount = 0;
  let maxQueuedQueriesCount = 0;
  let maxGcsRedisMemoryUsedPct = 0;
  for (const d of deployments) {
    if (
      d.posture === 'gcs-sentinel-splitbrain-or-replica-churn-risk' ||
      d.replicaStartsPerMin >= 8 ||
      d.gcsRedisMemoryUsedPct >= 90
    ) {
      gcsOrReplicaChurnRiskCount += 1;
    }
    if (d.queuedQueriesCount > maxQueuedQueriesCount) {
      maxQueuedQueriesCount = d.queuedQueriesCount;
    }
    if (d.gcsRedisMemoryUsedPct > maxGcsRedisMemoryUsedPct) {
      maxGcsRedisMemoryUsedPct = d.gcsRedisMemoryUsedPct;
    }
  }
  return {
    deploymentCount: deployments.length,
    gcsOrReplicaChurnRiskCount,
    maxQueuedQueriesCount,
    maxGcsRedisMemoryUsedPct,
  };
}

export const temporalStickyNexusPostureSchema = Type.Union([
  Type.Literal('sticky-cache-warm-nexus-codec-encrypted-healthy'),
  Type.Literal('forced-sticky-eviction-or-lock-contention-watch'),
  Type.Literal('sticky-cache-cold-replay-or-replication-stuck-risk'),
]);

export const temporalStickyNexusItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceTaskQueueNexusEndpoint: Type.String({ minLength: 1, maxLength: 120 }),
    stickyCacheSize: Type.Number({ minimum: 0, maximum: 1000000 }),
    forcedStickyEvictionsPerMin: Type.Number({ minimum: 0, maximum: 100000 }),
    workflowLockUserLatencyP99Ms: Type.Number({ minimum: 0, maximum: 60000 }),
    posture: temporalStickyNexusPostureSchema,
  },
  { additionalProperties: false },
);

export const temporalStickyCacheNexusBacklogCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    taskQueues: Type.Array(temporalStickyNexusItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type TemporalStickyCacheNexusBacklogCardWidgetProps = Static<
  typeof temporalStickyCacheNexusBacklogCardPropsSchema
>;

export interface TemporalStickyCacheNexusBacklogSummary {
  readonly taskQueueCount: number;
  readonly coldReplayOrReplicationRiskCount: number;
  readonly maxForcedStickyEvictionsPerMin: number;
  readonly maxWorkflowLockUserLatencyP99Ms: number;
}

export function computeTemporalStickyCacheNexusBacklogSummary(
  taskQueues: readonly Static<typeof temporalStickyNexusItemSchema>[],
): TemporalStickyCacheNexusBacklogSummary {
  let coldReplayOrReplicationRiskCount = 0;
  let maxForcedStickyEvictionsPerMin = 0;
  let maxWorkflowLockUserLatencyP99Ms = 0;
  for (const tq of taskQueues) {
    if (
      tq.posture === 'sticky-cache-cold-replay-or-replication-stuck-risk' ||
      tq.stickyCacheSize === 0 ||
      tq.workflowLockUserLatencyP99Ms >= 1500
    ) {
      coldReplayOrReplicationRiskCount += 1;
    }
    if (tq.forcedStickyEvictionsPerMin > maxForcedStickyEvictionsPerMin) {
      maxForcedStickyEvictionsPerMin = tq.forcedStickyEvictionsPerMin;
    }
    if (tq.workflowLockUserLatencyP99Ms > maxWorkflowLockUserLatencyP99Ms) {
      maxWorkflowLockUserLatencyP99Ms = tq.workflowLockUserLatencyP99Ms;
    }
  }
  return {
    taskQueueCount: taskQueues.length,
    coldReplayOrReplicationRiskCount,
    maxForcedStickyEvictionsPerMin,
    maxWorkflowLockUserLatencyP99Ms,
  };
}

export const icebergV3DeletionVectorPostureSchema = Type.Union([
  Type.Literal('v3-puffin-dv-compacted-manifests-bounded-healthy'),
  Type.Literal('mor-delete-accumulation-or-manifest-drift-watch'),
  Type.Literal('manifest-explosion-or-unsafe-orphan-gc-window-risk'),
]);

export const icebergV3DeletionVectorItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    catalogNamespaceTableSpec: Type.String({ minLength: 1, maxLength: 120 }),
    deleteFileOrVectorCount: Type.Number({ minimum: 0, maximum: 10000000 }),
    activeManifestCount: Type.Number({ minimum: 0, maximum: 1000000 }),
    orphanRetentionDays: Type.Number({ minimum: 0, maximum: 365 }),
    posture: icebergV3DeletionVectorPostureSchema,
  },
  { additionalProperties: false },
);

export const icebergV3DeletionVectorManifestHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(icebergV3DeletionVectorItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type IcebergV3DeletionVectorManifestHealthCardWidgetProps = Static<
  typeof icebergV3DeletionVectorManifestHealthCardPropsSchema
>;

export interface IcebergV3DeletionVectorManifestHealthSummary {
  readonly tableCount: number;
  readonly manifestExplosionOrOrphanRiskCount: number;
  readonly maxActiveManifestCount: number;
  readonly minOrphanRetentionDays: number;
}

export function computeIcebergV3DeletionVectorManifestHealthSummary(
  tables: readonly Static<typeof icebergV3DeletionVectorItemSchema>[],
): IcebergV3DeletionVectorManifestHealthSummary {
  let manifestExplosionOrOrphanRiskCount = 0;
  let maxActiveManifestCount = 0;
  let minOrphanRetentionDays = tables.length > 0 ? 365 : 0;
  for (const tbl of tables) {
    if (
      tbl.posture === 'manifest-explosion-or-unsafe-orphan-gc-window-risk' ||
      tbl.activeManifestCount > 500 ||
      tbl.orphanRetentionDays < 7
    ) {
      manifestExplosionOrOrphanRiskCount += 1;
    }
    if (tbl.activeManifestCount > maxActiveManifestCount) {
      maxActiveManifestCount = tbl.activeManifestCount;
    }
    if (tbl.orphanRetentionDays < minOrphanRetentionDays) {
      minOrphanRetentionDays = tbl.orphanRetentionDays;
    }
  }
  return {
    tableCount: tables.length,
    manifestExplosionOrOrphanRiskCount,
    maxActiveManifestCount,
    minOrphanRetentionDays,
  };
}

export const gatewayInferencepoolEppKvRoutingCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'gateway-inferencepool-epp-kv-routing-card',
  dataKind: 'none',
  description:
    'Kubernetes Gateway API Inference Extension InferencePool average KV-cache utilization %, prefix-indexer hit ratio %, and EPP scheduler E2E P99 latency card.',
  propsSchema: gatewayInferencepoolEppKvRoutingCardPropsSchema,
  examples: [
    {
      title: 'Gateway API InferencePool EPP & KV-Cache Routing Guard',
      pools: [
        {
          id: 'epp-1',
          poolObjectiveModelRoute: 'llm-prod :: qwen3-72b/priority-100',
          avgKvCacheUtilizationPct: 68.4,
          prefixIndexerHitRatioPct: 81.2,
          eppSchedulerE2eP99Ms: 6.4,
          posture: 'epp-kv-prefix-balanced-objective-slo-healthy',
        },
      ],
    },
  ],
};

export const kuberayServeGcsAutoscalingHealthCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'kuberay-serve-gcs-autoscaling-health-card',
  dataKind: 'none',
  description:
    'Ray Serve & KubeRay deployment queued queries, replica start churn/min, and GCS Fault-Tolerance Redis memory utilization % card.',
  propsSchema: kuberayServeGcsAutoscalingHealthCardPropsSchema,
  examples: [
    {
      title: 'KubeRay Serve Autoscaling & GCS Redis FT Monitor',
      deployments: [
        {
          id: 'ray-1',
          rayServiceDeploymentCluster: 'ray-llm-prod :: RouterDeployment',
          queuedQueriesCount: 3,
          replicaStartsPerMin: 0.2,
          gcsRedisMemoryUsedPct: 41.5,
          posture: 'gcs-sentinel-quorum-healthy-damped-replicas',
        },
      ],
    },
  ],
};

export const temporalStickyCacheNexusBacklogCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'temporal-sticky-cache-nexus-backlog-card',
  dataKind: 'none',
  description:
    'Temporal Server & Nexus worker sticky workflow cache size, forced sticky evictions/min, and per-workflow lock contention userlatency P99 ms card.',
  propsSchema: temporalStickyCacheNexusBacklogCardPropsSchema,
  examples: [
    {
      title: 'Temporal Sticky Execution Cache & Nexus Contention Guard',
      taskQueues: [
        {
          id: 'tmp-1',
          namespaceTaskQueueNexusEndpoint: 'payments-prod :: tq-settlement/nexus-ledger',
          stickyCacheSize: 8420,
          forcedStickyEvictionsPerMin: 1.5,
          workflowLockUserLatencyP99Ms: 42.0,
          posture: 'sticky-cache-warm-nexus-codec-encrypted-healthy',
        },
      ],
    },
  ],
};

export const icebergV3DeletionVectorManifestHealthCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'iceberg-v3-deletion-vector-manifest-health-card',
  dataKind: 'none',
  description:
    'Apache Iceberg v2/v3 Puffin deletion-vector & MOR delete-file count, active manifest count, and remove_orphan_files safety window days card.',
  propsSchema: icebergV3DeletionVectorManifestHealthCardPropsSchema,
  examples: [
    {
      title: 'Apache Iceberg v3 Deletion-Vector & Manifest Compaction Guard',
      tables: [
        {
          id: 'ice-1',
          catalogNamespaceTableSpec: 'rest-prod :: telemetry.llm_traces_v3',
          deleteFileOrVectorCount: 24,
          activeManifestCount: 68,
          orphanRetentionDays: 10,
          posture: 'v3-puffin-dv-compacted-manifests-bounded-healthy',
        },
      ],
    },
  ],
};

export const inferencepoolKuberayTemporalnexusIcebergv3WidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    gatewayInferencepoolEppKvRoutingCardWidgetDefinition,
    kuberayServeGcsAutoscalingHealthCardWidgetDefinition,
    temporalStickyCacheNexusBacklogCardWidgetDefinition,
    icebergV3DeletionVectorManifestHealthCardWidgetDefinition,
  ];
