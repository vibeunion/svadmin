/**
 * Horizon-55: Pure-Tailwind Generative In-Canvas MilvusHnswSegmentHealthCard,
 * FlinkCheckpointBackpressureCard, LitellmRouterTpmQuotaCard, and FalcoRuntimeSyscallDriftCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const milvusSegmentPostureSchema = Type.Union([
  Type.Literal('sealed-indexed-optimal'),
  Type.Literal('growing-flush-backlog-watch'),
  Type.Literal('recall-drift-or-oom-risk'),
]);

export const milvusCollectionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    collectionName: Type.String({ minLength: 1, maxLength: 120 }),
    unindexedSegments: Type.Integer({ minimum: 0 }),
    recallAt10Pct: Type.Number({ minimum: 0, maximum: 100 }),
    mmapResidentRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: milvusSegmentPostureSchema,
  },
  { additionalProperties: false },
);

export const milvusHnswSegmentHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    collections: Type.Array(milvusCollectionItemSchema, {
      minItems: 1,
      maxItems: 30,
    }),
  },
  { additionalProperties: false },
);

export const flinkOperatorPostureSchema = Type.Union([
  Type.Literal('aligned-barrier-healthy'),
  Type.Literal('unaligned-backpressure-watch'),
  Type.Literal('checkpoint-timeout-stalled'),
]);

export const flinkOperatorItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    operatorJob: Type.String({ minLength: 1, maxLength: 120 }),
    backpressurePct: Type.Number({ minimum: 0, maximum: 100 }),
    checkpointAlignMs: Type.Number({ minimum: 0 }),
    failedCheckpoints: Type.Integer({ minimum: 0 }),
    posture: flinkOperatorPostureSchema,
  },
  { additionalProperties: false },
);

export const flinkCheckpointBackpressureCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    operators: Type.Array(flinkOperatorItemSchema, {
      minItems: 1,
      maxItems: 30,
    }),
  },
  { additionalProperties: false },
);

export const litellmRoutePostureSchema = Type.Union([
  Type.Literal('primary-headroom-healthy'),
  Type.Literal('tpm-saturation-failover-watch'),
  Type.Literal('quota-exhausted-429-tripped'),
]);

export const litellmRouteItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    routeGroup: Type.String({ minLength: 1, maxLength: 120 }),
    tpmUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    rateLimit429Count: Type.Integer({ minimum: 0 }),
    cooldownDeployments: Type.Integer({ minimum: 0 }),
    posture: litellmRoutePostureSchema,
  },
  { additionalProperties: false },
);

export const litellmRouterTpmQuotaCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    routes: Type.Array(litellmRouteItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const falcoWorkloadPostureSchema = Type.Union([
  Type.Literal('baseline-seccomp-clean'),
  Type.Literal('unexpected-execve-watch'),
  Type.Literal('privilege-escalation-critical'),
]);

export const falcoWorkloadItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    workloadPod: Type.String({ minLength: 1, maxLength: 120 }),
    criticalAlerts: Type.Integer({ minimum: 0 }),
    warningAlerts: Type.Integer({ minimum: 0 }),
    ringdropPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: falcoWorkloadPostureSchema,
  },
  { additionalProperties: false },
);

export const falcoRuntimeSyscallDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    workloads: Type.Array(falcoWorkloadItemSchema, {
      minItems: 1,
      maxItems: 30,
    }),
  },
  { additionalProperties: false },
);

export type MilvusHnswSegmentHealthCardWidgetProps = Static<
  typeof milvusHnswSegmentHealthCardPropsSchema
>;
export type FlinkCheckpointBackpressureCardWidgetProps = Static<
  typeof flinkCheckpointBackpressureCardPropsSchema
>;
export type LitellmRouterTpmQuotaCardWidgetProps = Static<
  typeof litellmRouterTpmQuotaCardPropsSchema
>;
export type FalcoRuntimeSyscallDriftCardWidgetProps = Static<
  typeof falcoRuntimeSyscallDriftCardPropsSchema
>;

export interface MilvusHnswSegmentSummary {
  readonly collectionCount: number;
  readonly degradedCollectionCount: number;
  readonly totalUnindexedSegments: number;
  readonly minRecallAt10Pct: number;
}

export function computeMilvusHnswSegmentSummary(
  collections: MilvusHnswSegmentHealthCardWidgetProps['collections'],
): MilvusHnswSegmentSummary {
  let degradedCollectionCount = 0;
  let totalUnindexedSegments = 0;
  let minRecallAt10Pct = collections.length > 0 ? 100 : 0;
  for (const c of collections) {
    if (c.posture === 'recall-drift-or-oom-risk' || c.recallAt10Pct < 90) {
      degradedCollectionCount += 1;
    }
    totalUnindexedSegments += c.unindexedSegments;
    if (c.recallAt10Pct < minRecallAt10Pct) minRecallAt10Pct = c.recallAt10Pct;
  }
  return {
    collectionCount: collections.length,
    degradedCollectionCount,
    totalUnindexedSegments,
    minRecallAt10Pct: Number(minRecallAt10Pct.toFixed(1)),
  };
}

export interface FlinkCheckpointBackpressureSummary {
  readonly operatorCount: number;
  readonly stalledOperatorCount: number;
  readonly peakBackpressurePct: number;
  readonly totalFailedCheckpoints: number;
}

export function computeFlinkCheckpointBackpressureSummary(
  operators: FlinkCheckpointBackpressureCardWidgetProps['operators'],
): FlinkCheckpointBackpressureSummary {
  let stalledOperatorCount = 0;
  let peakBackpressurePct = 0;
  let totalFailedCheckpoints = 0;
  for (const op of operators) {
    if (
      op.posture === 'checkpoint-timeout-stalled' ||
      op.failedCheckpoints > 0
    ) {
      stalledOperatorCount += 1;
    }
    if (op.backpressurePct > peakBackpressurePct) {
      peakBackpressurePct = op.backpressurePct;
    }
    totalFailedCheckpoints += op.failedCheckpoints;
  }
  return {
    operatorCount: operators.length,
    stalledOperatorCount,
    peakBackpressurePct: Number(peakBackpressurePct.toFixed(1)),
    totalFailedCheckpoints,
  };
}

export interface LitellmRouterTpmQuotaSummary {
  readonly routeCount: number;
  readonly exhaustedRouteCount: number;
  readonly total429Count: number;
  readonly totalCooldownDeployments: number;
}

export function computeLitellmRouterTpmQuotaSummary(
  routes: LitellmRouterTpmQuotaCardWidgetProps['routes'],
): LitellmRouterTpmQuotaSummary {
  let exhaustedRouteCount = 0;
  let total429Count = 0;
  let totalCooldownDeployments = 0;
  for (const r of routes) {
    if (
      r.posture === 'quota-exhausted-429-tripped' ||
      r.tpmUtilizationPct >= 95
    ) {
      exhaustedRouteCount += 1;
    }
    total429Count += r.rateLimit429Count;
    totalCooldownDeployments += r.cooldownDeployments;
  }
  return {
    routeCount: routes.length,
    exhaustedRouteCount,
    total429Count,
    totalCooldownDeployments,
  };
}

export interface FalcoRuntimeSyscallDriftSummary {
  readonly workloadCount: number;
  readonly criticalWorkloadCount: number;
  readonly totalCriticalAlerts: number;
  readonly peakRingdropPct: number;
}

export function computeFalcoRuntimeSyscallDriftSummary(
  workloads: FalcoRuntimeSyscallDriftCardWidgetProps['workloads'],
): FalcoRuntimeSyscallDriftSummary {
  let criticalWorkloadCount = 0;
  let totalCriticalAlerts = 0;
  let peakRingdropPct = 0;
  for (const w of workloads) {
    if (
      w.posture === 'privilege-escalation-critical' ||
      w.criticalAlerts > 0
    ) {
      criticalWorkloadCount += 1;
    }
    totalCriticalAlerts += w.criticalAlerts;
    if (w.ringdropPct > peakRingdropPct) peakRingdropPct = w.ringdropPct;
  }
  return {
    workloadCount: workloads.length,
    criticalWorkloadCount,
    totalCriticalAlerts,
    peakRingdropPct: Number(peakRingdropPct.toFixed(2)),
  };
}

export const milvusFlinkLitellmFalcoWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'milvus-hnsw-segment-health-card',
      dataKind: 'none',
      propsSchema: milvusHnswSegmentHealthCardPropsSchema,
      description:
        'Milvus / Qdrant ANN vector HNSW unindexed growing-segment backlog, recall@10 drift & mmap resident-memory pressure card with $param collection selection and actionParam force-compact trigger.',
      examples: [
        {
          title: 'Milvus HNSW Segment Compaction & Recall Health',
          param: '$selectedMilvusCollectionId',
          actionLabel: 'Compact & Seal HNSW',
          actionParam: '$compactMilvusHnswAction',
          collections: [
            {
              id: 'mv-1',
              collectionName: 'rag_knowledge_chunks_1536d',
              unindexedSegments: 42,
              recallAt10Pct: 84.2,
              mmapResidentRatioPct: 93.5,
              posture: 'recall-drift-or-oom-risk',
            },
            {
              id: 'mv-2',
              collectionName: 'product_catalog_bge_m3',
              unindexedSegments: 2,
              recallAt10Pct: 98.7,
              mmapResidentRatioPct: 61.0,
              posture: 'sealed-indexed-optimal',
            },
          ],
        },
      ],
    },
    {
      type: 'flink-checkpoint-backpressure-card',
      dataKind: 'none',
      propsSchema: flinkCheckpointBackpressureCardPropsSchema,
      description:
        'Apache Flink stateful stream operator backpressure %, Chandy-Lamport checkpoint barrier alignment skew & failed checkpoint governance card with $param operator selection and actionParam unaligned-checkpoint failover trigger.',
      examples: [
        {
          title: 'Apache Flink Checkpoint Alignment & Backpressure',
          param: '$selectedFlinkOperatorId',
          actionLabel: 'Enable Unaligned Barrier',
          actionParam: '$unalignFlinkBarrierAction',
          operators: [
            {
              id: 'fk-1',
              operatorJob: 'fraud-window-join-rocksdb-v4',
              backpressurePct: 88.5,
              checkpointAlignMs: 42500,
              failedCheckpoints: 3,
              posture: 'checkpoint-timeout-stalled',
            },
            {
              id: 'fk-2',
              operatorJob: 'clickstream-session-agg-v2',
              backpressurePct: 9.0,
              checkpointAlignMs: 140,
              failedCheckpoints: 0,
              posture: 'aligned-barrier-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'litellm-router-tpm-quota-card',
      dataKind: 'none',
      propsSchema: litellmRouterTpmQuotaCardPropsSchema,
      description:
        'LiteLLM / AI Gateway multi-provider TPM/RPM quota saturation %, HTTP 429 rate-limit storm & cooldown deployment failover card with $param route selection and actionParam shift-fallback-weight trigger.',
      examples: [
        {
          title: 'LiteLLM Multi-Provider TPM Quota & Cooldown Failover',
          param: '$selectedLitellmRouteId',
          actionLabel: 'Shift Traffic to Fallback',
          actionParam: '$shiftLitellmFallbackAction',
          routes: [
            {
              id: 'll-1',
              routeGroup: 'tier1-reasoning-eu-west',
              tpmUtilizationPct: 97.8,
              rateLimit429Count: 64,
              cooldownDeployments: 2,
              posture: 'quota-exhausted-429-tripped',
            },
            {
              id: 'll-2',
              routeGroup: 'tier2-fast-embed-global',
              tpmUtilizationPct: 41.2,
              rateLimit429Count: 0,
              cooldownDeployments: 0,
              posture: 'primary-headroom-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'falco-runtime-syscall-drift-card',
      dataKind: 'none',
      propsSchema: falcoRuntimeSyscallDriftCardPropsSchema,
      description:
        'Falco / Tetragon eBPF runtime syscall drift, unexpected container execve/ptrace privilege-escalation alerts & kernel ring-buffer drop governance card with $param workload selection and actionParam cordon-pod trigger.',
      examples: [
        {
          title: 'Falco eBPF Runtime Syscall & Privilege Drift',
          param: '$selectedFalcoWorkloadId',
          actionLabel: 'Isolate & Cordon Pod',
          actionParam: '$isolateFalcoPodAction',
          workloads: [
            {
              id: 'fc-1',
              workloadPod: 'ns-payments/worker-exec-7d9f',
              criticalAlerts: 4,
              warningAlerts: 11,
              ringdropPct: 0.2,
              posture: 'privilege-escalation-critical',
            },
            {
              id: 'fc-2',
              workloadPod: 'ns-core/api-gateway-5b2c',
              criticalAlerts: 0,
              warningAlerts: 0,
              ringdropPct: 0,
              posture: 'baseline-seccomp-clean',
            },
          ],
        },
      ],
    },
  ];
