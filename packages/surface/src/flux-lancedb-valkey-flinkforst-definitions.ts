/**
 * Horizon-84: Pure-Tailwind Generative In-Canvas FluxOciCosignDriftRemediationCard,
 * LancedbV2FragmentCompactionRetentionCard, ValkeyEvictionDefragReplbufferAclCard,
 * and FlinkForstDisaggregatedWatermarkIdlenessCard Surface Widgets
 * (303 Rich / 294 Chat / 315 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const fluxOciDriftPostureSchema = Type.Union([
  Type.Literal('oci-cosign-pinned-drift-remediation-healthy'),
  Type.Literal('keyless-root-warn-drift-or-concurrency-watch'),
  Type.Literal('unverified-oci-force-prune-or-oom-stall-risk'),
]);

export const fluxOciDriftItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterNamespaceWorkload: Type.String({ minLength: 1, maxLength: 120 }),
    reconcileLagSeconds: Type.Number({ minimum: 0, maximum: 86400 }),
    driftedResourceCount: Type.Number({ minimum: 0, maximum: 10000 }),
    controllerMemoryUsagePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: fluxOciDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const fluxOciCosignDriftRemediationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    reconcilers: Type.Array(fluxOciDriftItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type FluxOciCosignDriftRemediationCardWidgetProps = Static<
  typeof fluxOciCosignDriftRemediationCardPropsSchema
>;

export interface FluxOciCosignDriftRemediationSummary {
  readonly reconcilerCount: number;
  readonly unverifiedOrOomRiskCount: number;
  readonly maxReconcileLagSeconds: number;
  readonly totalDriftedResourceCount: number;
}

export function computeFluxOciCosignDriftRemediationSummary(
  reconcilers: readonly Static<typeof fluxOciDriftItemSchema>[],
): FluxOciCosignDriftRemediationSummary {
  let unverifiedOrOomRiskCount = 0;
  let maxReconcileLagSeconds = 0;
  let totalDriftedResourceCount = 0;
  for (const r of reconcilers) {
    if (
      r.posture === 'unverified-oci-force-prune-or-oom-stall-risk' ||
      r.reconcileLagSeconds >= 600 ||
      r.driftedResourceCount >= 5 ||
      r.controllerMemoryUsagePct >= 88
    ) {
      unverifiedOrOomRiskCount += 1;
    }
    if (r.reconcileLagSeconds > maxReconcileLagSeconds) {
      maxReconcileLagSeconds = r.reconcileLagSeconds;
    }
    totalDriftedResourceCount += r.driftedResourceCount;
  }
  return {
    reconcilerCount: reconcilers.length,
    unverifiedOrOomRiskCount,
    maxReconcileLagSeconds,
    totalDriftedResourceCount,
  };
}

export const lancedbV2CompactionPostureSchema = Type.Union([
  Type.Literal('v2-compacted-verified-gc-hnsw-healthy'),
  Type.Literal('small-fragment-backlog-or-tombstone-watch'),
  Type.Literal('tiny-fragment-iops-storm-or-unverified-gc-risk'),
]);

export const lancedbV2CompactionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tableUriPartitionShard: Type.String({ minLength: 1, maxLength: 120 }),
    uncompactedSmallFragmentCount: Type.Number({ minimum: 0, maximum: 1000000 }),
    deletionTombstoneRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    occCommitConflictRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: lancedbV2CompactionPostureSchema,
  },
  { additionalProperties: false },
);

export const lancedbV2FragmentCompactionRetentionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    datasets: Type.Array(lancedbV2CompactionItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type LancedbV2FragmentCompactionRetentionCardWidgetProps = Static<
  typeof lancedbV2FragmentCompactionRetentionCardPropsSchema
>;

export interface LancedbV2FragmentCompactionRetentionSummary {
  readonly datasetCount: number;
  readonly iopsStormOrUnverifiedGcRiskCount: number;
  readonly maxUncompactedSmallFragmentCount: number;
  readonly maxDeletionTombstoneRatioPct: number;
}

export function computeLancedbV2FragmentCompactionRetentionSummary(
  datasets: readonly Static<typeof lancedbV2CompactionItemSchema>[],
): LancedbV2FragmentCompactionRetentionSummary {
  let iopsStormOrUnverifiedGcRiskCount = 0;
  let maxUncompactedSmallFragmentCount = 0;
  let maxDeletionTombstoneRatioPct = 0;
  for (const d of datasets) {
    if (
      d.posture === 'tiny-fragment-iops-storm-or-unverified-gc-risk' ||
      d.uncompactedSmallFragmentCount >= 500 ||
      d.deletionTombstoneRatioPct >= 35 ||
      d.occCommitConflictRatePct >= 8
    ) {
      iopsStormOrUnverifiedGcRiskCount += 1;
    }
    if (d.uncompactedSmallFragmentCount > maxUncompactedSmallFragmentCount) {
      maxUncompactedSmallFragmentCount = d.uncompactedSmallFragmentCount;
    }
    if (d.deletionTombstoneRatioPct > maxDeletionTombstoneRatioPct) {
      maxDeletionTombstoneRatioPct = d.deletionTombstoneRatioPct;
    }
  }
  return {
    datasetCount: datasets.length,
    iopsStormOrUnverifiedGcRiskCount,
    maxUncompactedSmallFragmentCount,
    maxDeletionTombstoneRatioPct,
  };
}

export const valkeyEvictionReplPostureSchema = Type.Union([
  Type.Literal('lfu-defrag-bounded-replbuffer-acl-healthy'),
  Type.Literal('memory-pressure-frag-ratio-or-replbuffer-watch'),
  Type.Literal('noeviction-stall-repl-resync-loop-or-lua-acl-risk'),
]);

export const valkeyEvictionReplItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    shardPrimaryReplicaPair: Type.String({ minLength: 1, maxLength: 120 }),
    usedMemoryRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    memFragmentationRatio: Type.Number({ minimum: 0.5, maximum: 20 }),
    replicaBufferUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: valkeyEvictionReplPostureSchema,
  },
  { additionalProperties: false },
);

export const valkeyEvictionDefragReplbufferAclCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    shards: Type.Array(valkeyEvictionReplItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ValkeyEvictionDefragReplbufferAclCardWidgetProps = Static<
  typeof valkeyEvictionDefragReplbufferAclCardPropsSchema
>;

export interface ValkeyEvictionDefragReplbufferAclSummary {
  readonly shardCount: number;
  readonly stallOrResyncLoopRiskCount: number;
  readonly maxUsedMemoryRatioPct: number;
  readonly maxReplicaBufferUtilizationPct: number;
}

export function computeValkeyEvictionDefragReplbufferAclSummary(
  shards: readonly Static<typeof valkeyEvictionReplItemSchema>[],
): ValkeyEvictionDefragReplbufferAclSummary {
  let stallOrResyncLoopRiskCount = 0;
  let maxUsedMemoryRatioPct = 0;
  let maxReplicaBufferUtilizationPct = 0;
  for (const s of shards) {
    if (
      s.posture === 'noeviction-stall-repl-resync-loop-or-lua-acl-risk' ||
      s.usedMemoryRatioPct >= 92 ||
      s.memFragmentationRatio >= 2.2 ||
      s.replicaBufferUtilizationPct >= 85
    ) {
      stallOrResyncLoopRiskCount += 1;
    }
    if (s.usedMemoryRatioPct > maxUsedMemoryRatioPct) {
      maxUsedMemoryRatioPct = s.usedMemoryRatioPct;
    }
    if (s.replicaBufferUtilizationPct > maxReplicaBufferUtilizationPct) {
      maxReplicaBufferUtilizationPct = s.replicaBufferUtilizationPct;
    }
  }
  return {
    shardCount: shards.length,
    stallOrResyncLoopRiskCount,
    maxUsedMemoryRatioPct,
    maxReplicaBufferUtilizationPct,
  };
}

export const flinkForstWatermarkPostureSchema = Type.Union([
  Type.Literal('forst-ssd-cache-idle-watermark-unaligned-healthy'),
  Type.Literal('forst-cache-dip-or-checkpoint-alignment-watch'),
  Type.Literal('idle-partition-frozen-watermark-or-state-oom-risk'),
]);

export const flinkForstWatermarkItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    jobOperatorSubtaskGroup: Type.String({ minLength: 1, maxLength: 120 }),
    forstBlockCacheHitRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    idlePartitionFrozenWatermarkSec: Type.Number({ minimum: 0, maximum: 86400 }),
    checkpointAlignmentDurationMs: Type.Number({ minimum: 0, maximum: 600000 }),
    posture: flinkForstWatermarkPostureSchema,
  },
  { additionalProperties: false },
);

export const flinkForstDisaggregatedWatermarkIdlenessCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    operators: Type.Array(flinkForstWatermarkItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type FlinkForstDisaggregatedWatermarkIdlenessCardWidgetProps = Static<
  typeof flinkForstDisaggregatedWatermarkIdlenessCardPropsSchema
>;

export interface FlinkForstDisaggregatedWatermarkIdlenessSummary {
  readonly operatorCount: number;
  readonly frozenWatermarkOrOomRiskCount: number;
  readonly minForstBlockCacheHitRatePct: number;
  readonly maxIdlePartitionFrozenWatermarkSec: number;
}

export function computeFlinkForstDisaggregatedWatermarkIdlenessSummary(
  operators: readonly Static<typeof flinkForstWatermarkItemSchema>[],
): FlinkForstDisaggregatedWatermarkIdlenessSummary {
  let frozenWatermarkOrOomRiskCount = 0;
  let minForstBlockCacheHitRatePct = operators.length > 0 ? 100 : 0;
  let maxIdlePartitionFrozenWatermarkSec = 0;
  for (const op of operators) {
    if (
      op.posture === 'idle-partition-frozen-watermark-or-state-oom-risk' ||
      op.forstBlockCacheHitRatePct < 85 ||
      op.idlePartitionFrozenWatermarkSec >= 120 ||
      op.checkpointAlignmentDurationMs >= 30000
    ) {
      frozenWatermarkOrOomRiskCount += 1;
    }
    if (op.forstBlockCacheHitRatePct < minForstBlockCacheHitRatePct) {
      minForstBlockCacheHitRatePct = op.forstBlockCacheHitRatePct;
    }
    if (op.idlePartitionFrozenWatermarkSec > maxIdlePartitionFrozenWatermarkSec) {
      maxIdlePartitionFrozenWatermarkSec = op.idlePartitionFrozenWatermarkSec;
    }
  }
  return {
    operatorCount: operators.length,
    frozenWatermarkOrOomRiskCount,
    minForstBlockCacheHitRatePct,
    maxIdlePartitionFrozenWatermarkSec,
  };
}

export const fluxOciCosignDriftRemediationCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'flux-oci-cosign-drift-remediation-card',
    dataKind: 'none',
    description:
      'CNCF Flux CD v2.8+ OCI Cosign/Notation artifact verification, Kustomization/HelmRelease drift resource counter, and kustomize-controller memory utilization % card.',
    propsSchema: fluxOciCosignDriftRemediationCardPropsSchema,
    examples: [
      {
        title: 'Flux CD OCI Cosign Verification & Drift Monitor',
        reconcilers: [
          {
            id: 'flux-1',
            clusterNamespaceWorkload: 'prod-eu :: payments-helmrelease',
            reconcileLagSeconds: 18,
            driftedResourceCount: 0,
            controllerMemoryUsagePct: 48.5,
            posture: 'oci-cosign-pinned-drift-remediation-healthy',
          },
        ],
      },
    ],
  };

export const lancedbV2FragmentCompactionRetentionCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'lancedb-v2-fragment-compaction-retention-card',
    dataKind: 'none',
    description:
      'Lance V2 / LanceDB uncompacted small-fragment backlog, deletion tombstone overlay ratio %, and OCC manifest commit conflict rate % card.',
    propsSchema: lancedbV2FragmentCompactionRetentionCardPropsSchema,
    examples: [
      {
        title: 'LanceDB V2 Fragment Compaction & Retention Guard',
        datasets: [
          {
            id: 'lance-1',
            tableUriPartitionShard: 's3://ai-lake/rag_chunks_v2 :: p0',
            uncompactedSmallFragmentCount: 14,
            deletionTombstoneRatioPct: 4.2,
            occCommitConflictRatePct: 0.3,
            posture: 'v2-compacted-verified-gc-hnsw-healthy',
          },
        ],
      },
    ],
  };

export const valkeyEvictionDefragReplbufferAclCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'valkey-eviction-defrag-replbuffer-acl-card',
    dataKind: 'none',
    description:
      'Valkey v9.0 LFU memory ratio %, allocator fragmentation ratio, and replica client-output-buffer utilization % card.',
    propsSchema: valkeyEvictionDefragReplbufferAclCardPropsSchema,
    examples: [
      {
        title: 'Valkey v9.0 Eviction, ActiveDefrag & Replica Buffer Monitor',
        shards: [
          {
            id: 'vk-1',
            shardPrimaryReplicaPair: 'valkey9-cache :: shard-03-primary',
            usedMemoryRatioPct: 62.4,
            memFragmentationRatio: 1.14,
            replicaBufferUtilizationPct: 19.0,
            posture: 'lfu-defrag-bounded-replbuffer-acl-healthy',
          },
        ],
      },
    ],
  };

export const flinkForstDisaggregatedWatermarkIdlenessCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'flink-forst-disaggregated-watermark-idleness-card',
    dataKind: 'none',
    description:
      'Apache Flink v2.1+ ForSt disaggregated state local SSD block-cache hit %, idle Kafka/Pulsar partition frozen-watermark seconds, and unaligned checkpoint alignment duration ms card.',
    propsSchema: flinkForstDisaggregatedWatermarkIdlenessCardPropsSchema,
    examples: [
      {
        title: 'Apache Flink ForSt Disaggregated State & Watermark Idleness Monitor',
        operators: [
          {
            id: 'flk-1',
            jobOperatorSubtaskGroup: 'realtime-attrib :: window-join-0',
            forstBlockCacheHitRatePct: 96.2,
            idlePartitionFrozenWatermarkSec: 0,
            checkpointAlignmentDurationMs: 420,
            posture: 'forst-ssd-cache-idle-watermark-unaligned-healthy',
          },
        ],
      },
    ],
  };

export const fluxLancedbValkeyFlinkforstWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    fluxOciCosignDriftRemediationCardWidgetDefinition,
    lancedbV2FragmentCompactionRetentionCardWidgetDefinition,
    valkeyEvictionDefragReplbufferAclCardWidgetDefinition,
    flinkForstDisaggregatedWatermarkIdlenessCardWidgetDefinition,
  ];
