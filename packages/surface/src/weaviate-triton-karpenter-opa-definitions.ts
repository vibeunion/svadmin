/**
 * Horizon-57: Pure-Tailwind Generative In-Canvas WeaviateShardReplicationLagCard,
 * TritonDynamicBatchQueueCard, KarpenterConsolidationDriftCard, and OpaBundleDecisionLatencyCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const weaviateShardPostureSchema = Type.Union([
  Type.Literal('raft-quorum-synced'),
  Type.Literal('async-repair-lag-watch'),
  Type.Literal('quorum-degraded-read-repair-risk'),
]);

export const weaviateShardItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tenantShard: Type.String({ minLength: 1, maxLength: 120 }),
    replicationLagMs: Type.Number({ minimum: 0 }),
    pendingAsyncObjects: Type.Integer({ minimum: 0 }),
    replicaFactorReady: Type.Integer({ minimum: 0 }),
    posture: weaviateShardPostureSchema,
  },
  { additionalProperties: false },
);

export const weaviateShardReplicationLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    shards: Type.Array(weaviateShardItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type WeaviateShardReplicationLagCardWidgetProps = Static<
  typeof weaviateShardReplicationLagCardPropsSchema
>;

export interface WeaviateShardReplicationSummary {
  readonly shardCount: number;
  readonly degradedQuorumCount: number;
  readonly peakReplicationLagMs: number;
  readonly totalPendingAsyncObjects: number;
}

export function computeWeaviateShardReplicationSummary(
  shards: readonly WeaviateShardReplicationLagCardWidgetProps['shards'][number][],
): WeaviateShardReplicationSummary {
  let degradedQuorumCount = 0;
  let peakReplicationLagMs = 0;
  let totalPendingAsyncObjects = 0;
  for (const s of shards) {
    if (s.posture !== 'raft-quorum-synced') degradedQuorumCount += 1;
    if (s.replicationLagMs > peakReplicationLagMs) {
      peakReplicationLagMs = s.replicationLagMs;
    }
    totalPendingAsyncObjects += s.pendingAsyncObjects;
  }
  return {
    shardCount: shards.length,
    degradedQuorumCount,
    peakReplicationLagMs: Number(peakReplicationLagMs.toFixed(1)),
    totalPendingAsyncObjects,
  };
}

export const tritonBatchPostureSchema = Type.Union([
  Type.Literal('dynamic-batch-saturated-optimal'),
  Type.Literal('queue-delay-padding-watch'),
  Type.Literal('queue-timeout-rejection-risk'),
]);

export const tritonModelInstanceItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    modelInstance: Type.String({ minLength: 1, maxLength: 120 }),
    p99QueueDelayMs: Type.Number({ minimum: 0 }),
    avgBatchFillPct: Type.Number({ minimum: 0, maximum: 100 }),
    rejectedRequestsPerMin: Type.Number({ minimum: 0 }),
    posture: tritonBatchPostureSchema,
  },
  { additionalProperties: false },
);

export const tritonDynamicBatchQueueCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    instances: Type.Array(tritonModelInstanceItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TritonDynamicBatchQueueCardWidgetProps = Static<
  typeof tritonDynamicBatchQueueCardPropsSchema
>;

export interface TritonDynamicBatchSummary {
  readonly instanceCount: number;
  readonly overloadedInstanceCount: number;
  readonly peakQueueDelayMs: number;
  readonly totalRejectedPerMin: number;
}

export function computeTritonDynamicBatchSummary(
  instances: readonly TritonDynamicBatchQueueCardWidgetProps['instances'][number][],
): TritonDynamicBatchSummary {
  let overloadedInstanceCount = 0;
  let peakQueueDelayMs = 0;
  let totalRejectedPerMin = 0;
  for (const inst of instances) {
    if (inst.posture !== 'dynamic-batch-saturated-optimal') {
      overloadedInstanceCount += 1;
    }
    if (inst.p99QueueDelayMs > peakQueueDelayMs) {
      peakQueueDelayMs = inst.p99QueueDelayMs;
    }
    totalRejectedPerMin += inst.rejectedRequestsPerMin;
  }
  return {
    instanceCount: instances.length,
    overloadedInstanceCount,
    peakQueueDelayMs: Number(peakQueueDelayMs.toFixed(1)),
    totalRejectedPerMin: Number(totalRejectedPerMin.toFixed(1)),
  };
}

export const karpenterDriftPostureSchema = Type.Union([
  Type.Literal('nodepool-binpacked-aligned'),
  Type.Literal('ami-drift-consolidation-watch'),
  Type.Literal('pdb-blocked-spot-interruption-risk'),
]);

export const karpenterNodePoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    nodePoolName: Type.String({ minLength: 1, maxLength: 120 }),
    driftedNodeCount: Type.Integer({ minimum: 0 }),
    pdbBlockedEvictions: Type.Integer({ minimum: 0 }),
    cpuAllocationPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: karpenterDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const karpenterConsolidationDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    nodePools: Type.Array(karpenterNodePoolItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KarpenterConsolidationDriftCardWidgetProps = Static<
  typeof karpenterConsolidationDriftCardPropsSchema
>;

export interface KarpenterConsolidationSummary {
  readonly poolCount: number;
  readonly blockedPoolCount: number;
  readonly totalDriftedNodes: number;
  readonly totalPdbBlockedEvictions: number;
}

export function computeKarpenterConsolidationSummary(
  nodePools: readonly KarpenterConsolidationDriftCardWidgetProps['nodePools'][number][],
): KarpenterConsolidationSummary {
  let blockedPoolCount = 0;
  let totalDriftedNodes = 0;
  let totalPdbBlockedEvictions = 0;
  for (const np of nodePools) {
    if (np.posture !== 'nodepool-binpacked-aligned') blockedPoolCount += 1;
    totalDriftedNodes += np.driftedNodeCount;
    totalPdbBlockedEvictions += np.pdbBlockedEvictions;
  }
  return {
    poolCount: nodePools.length,
    blockedPoolCount,
    totalDriftedNodes,
    totalPdbBlockedEvictions,
  };
}

export const opaBundlePostureSchema = Type.Union([
  Type.Literal('wasm-bundle-signed-subms'),
  Type.Literal('bundle-etag-staleness-watch'),
  Type.Literal('unsigned-bundle-or-eval-timeout-risk'),
]);

export const opaPolicyBundleItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    bundleRealm: Type.String({ minLength: 1, maxLength: 120 }),
    p99EvalMs: Type.Number({ minimum: 0 }),
    bundleAgeSec: Type.Integer({ minimum: 0 }),
    signatureVerified: Type.Boolean(),
    posture: opaBundlePostureSchema,
  },
  { additionalProperties: false },
);

export const opaBundleDecisionLatencyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    bundles: Type.Array(opaPolicyBundleItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type OpaBundleDecisionLatencyCardWidgetProps = Static<
  typeof opaBundleDecisionLatencyCardPropsSchema
>;

export interface OpaBundleDecisionSummary {
  readonly bundleCount: number;
  readonly riskBundleCount: number;
  readonly peakEvalMs: number;
  readonly unsignedBundleCount: number;
}

export function computeOpaBundleDecisionSummary(
  bundles: readonly OpaBundleDecisionLatencyCardWidgetProps['bundles'][number][],
): OpaBundleDecisionSummary {
  let riskBundleCount = 0;
  let peakEvalMs = 0;
  let unsignedBundleCount = 0;
  for (const b of bundles) {
    if (b.posture !== 'wasm-bundle-signed-subms') riskBundleCount += 1;
    if (b.p99EvalMs > peakEvalMs) peakEvalMs = b.p99EvalMs;
    if (!b.signatureVerified) unsignedBundleCount += 1;
  }
  return {
    bundleCount: bundles.length,
    riskBundleCount,
    peakEvalMs: Number(peakEvalMs.toFixed(2)),
    unsignedBundleCount,
  };
}

export const weaviateShardReplicationLagCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'weaviate-shard-replication-lag-card',
    dataKind: 'none',
    description:
      'Monitors Weaviate multi-tenant vector shard Raft replication lag, async repair queue backlog, and quorum readiness.',
    propsSchema: weaviateShardReplicationLagCardPropsSchema,
    examples: [
      {
        title: 'Weaviate Multi-Tenant Quorum',
        shards: [
          {
            id: 'wv1',
            tenantShard: 'EnterpriseKnowledge/tenant-eu-04',
            replicationLagMs: 420.5,
            pendingAsyncObjects: 1840,
            replicaFactorReady: 1,
            posture: 'quorum-degraded-read-repair-risk',
          },
        ],
      },
    ],
  };

export const tritonDynamicBatchQueueCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'triton-dynamic-batch-queue-card',
    dataKind: 'none',
    description:
      'Tracks NVIDIA Triton Inference Server dynamic batcher P99 queue delay, batch slot fill %, and queue-timeout rejections.',
    propsSchema: tritonDynamicBatchQueueCardPropsSchema,
    examples: [
      {
        title: 'Triton Dynamic Batcher Queues',
        instances: [
          {
            id: 'tr1',
            modelInstance: 'bge-reranker-v2-m3/gpu-0',
            p99QueueDelayMs: 14.2,
            avgBatchFillPct: 82.5,
            rejectedRequestsPerMin: 0,
            posture: 'dynamic-batch-saturated-optimal',
          },
        ],
      },
    ],
  };

export const karpenterConsolidationDriftCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'karpenter-consolidation-drift-card',
    dataKind: 'none',
    description:
      'Audits Kubernetes Karpenter NodePool AMI/NodeClass drift count, PDB-blocked evictions, and bin-packing CPU allocation %.',
    propsSchema: karpenterConsolidationDriftCardPropsSchema,
    examples: [
      {
        title: 'Karpenter NodePool Consolidation',
        nodePools: [
          {
            id: 'kp1',
            nodePoolName: 'gpu-spot-g6e-pool',
            driftedNodeCount: 4,
            pdbBlockedEvictions: 2,
            cpuAllocationPct: 68.4,
            posture: 'pdb-blocked-spot-interruption-risk',
          },
        ],
      },
    ],
  };

export const opaBundleDecisionLatencyCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'opa-bundle-decision-latency-card',
    dataKind: 'none',
    description:
      'Audits Open Policy Agent (OPA) Rego/Wasm bundle P99 evaluation latency, bundle ETag sync age, and cryptographic signature verification.',
    propsSchema: opaBundleDecisionLatencyCardPropsSchema,
    examples: [
      {
        title: 'OPA Wasm Decision Bundles',
        bundles: [
          {
            id: 'op1',
            bundleRealm: 'authz/tenant-rbac-v4',
            p99EvalMs: 0.74,
            bundleAgeSec: 18,
            signatureVerified: true,
            posture: 'wasm-bundle-signed-subms',
          },
        ],
      },
    ],
  };

export const weaviateTritonKarpenterOpaWidgetDefinitions = [
  weaviateShardReplicationLagCardWidgetDefinition,
  tritonDynamicBatchQueueCardWidgetDefinition,
  karpenterConsolidationDriftCardWidgetDefinition,
  opaBundleDecisionLatencyCardWidgetDefinition,
] as const;
