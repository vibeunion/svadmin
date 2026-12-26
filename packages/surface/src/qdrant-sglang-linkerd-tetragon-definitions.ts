/**
 * Horizon-56: Pure-Tailwind Generative In-Canvas QdrantPayloadIndexDriftCard,
 * SglangRadixCacheHitCard, LinkerdSuccessRateBudgetCard, and TetragonKprobeEnforcementCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const qdrantPayloadPostureSchema = Type.Union([
  Type.Literal('payload-indexed-optimal'),
  Type.Literal('tombstone-vacuum-watch'),
  Type.Literal('full-scan-filter-latency-risk'),
]);

export const qdrantPayloadCollectionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    collectionShard: Type.String({ minLength: 1, maxLength: 120 }),
    unindexedFilterScanMs: Type.Number({ minimum: 0 }),
    tombstoneRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    indexedPayloadFields: Type.Integer({ minimum: 0 }),
    posture: qdrantPayloadPostureSchema,
  },
  { additionalProperties: false },
);

export const qdrantPayloadIndexDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    shards: Type.Array(qdrantPayloadCollectionItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type QdrantPayloadIndexDriftCardWidgetProps = Static<
  typeof qdrantPayloadIndexDriftCardPropsSchema
>;

export interface QdrantPayloadIndexSummary {
  readonly shardCount: number;
  readonly degradedShardCount: number;
  readonly peakUnindexedScanMs: number;
  readonly peakTombstoneRatioPct: number;
}

export function computeQdrantPayloadIndexSummary(
  shards: readonly QdrantPayloadIndexDriftCardWidgetProps['shards'][number][],
): QdrantPayloadIndexSummary {
  let degradedShardCount = 0;
  let peakUnindexedScanMs = 0;
  let peakTombstoneRatioPct = 0;
  for (const s of shards) {
    if (s.posture !== 'payload-indexed-optimal') degradedShardCount += 1;
    if (s.unindexedFilterScanMs > peakUnindexedScanMs) {
      peakUnindexedScanMs = s.unindexedFilterScanMs;
    }
    if (s.tombstoneRatioPct > peakTombstoneRatioPct) {
      peakTombstoneRatioPct = s.tombstoneRatioPct;
    }
  }
  return {
    shardCount: shards.length,
    degradedShardCount,
    peakUnindexedScanMs: Number(peakUnindexedScanMs.toFixed(1)),
    peakTombstoneRatioPct: Number(peakTombstoneRatioPct.toFixed(1)),
  };
}

export const sglangRadixPostureSchema = Type.Union([
  Type.Literal('radix-prefix-hit-optimal'),
  Type.Literal('prefix-churn-eviction-watch'),
  Type.Literal('cache-thrash-prefill-stall'),
]);

export const sglangRadixPoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    workerPool: Type.String({ minLength: 1, maxLength: 120 }),
    hitRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    evictedTokensPerSec: Type.Number({ minimum: 0 }),
    prefillWaitMs: Type.Number({ minimum: 0 }),
    posture: sglangRadixPostureSchema,
  },
  { additionalProperties: false },
);

export const sglangRadixCacheHitCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(sglangRadixPoolItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type SglangRadixCacheHitCardWidgetProps = Static<
  typeof sglangRadixCacheHitCardPropsSchema
>;

export interface SglangRadixCacheSummary {
  readonly poolCount: number;
  readonly thrashingPoolCount: number;
  readonly minHitRatioPct: number;
  readonly peakPrefillWaitMs: number;
}

export function computeSglangRadixCacheSummary(
  pools: readonly SglangRadixCacheHitCardWidgetProps['pools'][number][],
): SglangRadixCacheSummary {
  let thrashingPoolCount = 0;
  let minHitRatioPct = pools.length > 0 ? 100 : 0;
  let peakPrefillWaitMs = 0;
  for (const p of pools) {
    if (p.posture !== 'radix-prefix-hit-optimal') thrashingPoolCount += 1;
    if (p.hitRatioPct < minHitRatioPct) minHitRatioPct = p.hitRatioPct;
    if (p.prefillWaitMs > peakPrefillWaitMs) peakPrefillWaitMs = p.prefillWaitMs;
  }
  return {
    poolCount: pools.length,
    thrashingPoolCount,
    minHitRatioPct: Number(minHitRatioPct.toFixed(1)),
    peakPrefillWaitMs: Number(peakPrefillWaitMs.toFixed(1)),
  };
}

export const linkerdBudgetPostureSchema = Type.Union([
  Type.Literal('mtls-retry-budget-healthy'),
  Type.Literal('retry-amplification-watch'),
  Type.Literal('success-budget-breached'),
]);

export const linkerdRouteProfileItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    serviceProfile: Type.String({ minLength: 1, maxLength: 120 }),
    successRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    retryAmplificationPct: Type.Number({ minimum: 0, maximum: 100 }),
    mtlsIdentitySkewCount: Type.Integer({ minimum: 0 }),
    posture: linkerdBudgetPostureSchema,
  },
  { additionalProperties: false },
);

export const linkerdSuccessRateBudgetCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    profiles: Type.Array(linkerdRouteProfileItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type LinkerdSuccessRateBudgetCardWidgetProps = Static<
  typeof linkerdSuccessRateBudgetCardPropsSchema
>;

export interface LinkerdSuccessRateBudgetSummary {
  readonly profileCount: number;
  readonly breachedProfileCount: number;
  readonly minSuccessRatePct: number;
  readonly totalMtlsSkewCount: number;
}

export function computeLinkerdSuccessRateBudgetSummary(
  profiles: readonly LinkerdSuccessRateBudgetCardWidgetProps['profiles'][number][],
): LinkerdSuccessRateBudgetSummary {
  let breachedProfileCount = 0;
  let minSuccessRatePct = profiles.length > 0 ? 100 : 0;
  let totalMtlsSkewCount = 0;
  for (const pr of profiles) {
    if (pr.posture !== 'mtls-retry-budget-healthy') breachedProfileCount += 1;
    if (pr.successRatePct < minSuccessRatePct) {
      minSuccessRatePct = pr.successRatePct;
    }
    totalMtlsSkewCount += pr.mtlsIdentitySkewCount;
  }
  return {
    profileCount: profiles.length,
    breachedProfileCount,
    minSuccessRatePct: Number(minSuccessRatePct.toFixed(2)),
    totalMtlsSkewCount,
  };
}

export const tetragonKprobePostureSchema = Type.Union([
  Type.Literal('kprobe-sigkill-enforced'),
  Type.Literal('audit-mode-exec-watch'),
  Type.Literal('unpinned-binary-escape-risk'),
]);

export const tetragonPolicyItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tracingPolicy: Type.String({ minLength: 1, maxLength: 120 }),
    sigkillBlocks: Type.Integer({ minimum: 0 }),
    unpinnedExecCount: Type.Integer({ minimum: 0 }),
    ringLossPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: tetragonKprobePostureSchema,
  },
  { additionalProperties: false },
);

export const tetragonKprobeEnforcementCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    policies: Type.Array(tetragonPolicyItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TetragonKprobeEnforcementCardWidgetProps = Static<
  typeof tetragonKprobeEnforcementCardPropsSchema
>;

export interface TetragonKprobeEnforcementSummary {
  readonly policyCount: number;
  readonly escapeRiskPolicyCount: number;
  readonly totalSigkillBlocks: number;
  readonly totalUnpinnedExecCount: number;
}

export function computeTetragonKprobeEnforcementSummary(
  policies: readonly TetragonKprobeEnforcementCardWidgetProps['policies'][number][],
): TetragonKprobeEnforcementSummary {
  let escapeRiskPolicyCount = 0;
  let totalSigkillBlocks = 0;
  let totalUnpinnedExecCount = 0;
  for (const pol of policies) {
    if (pol.posture !== 'kprobe-sigkill-enforced') escapeRiskPolicyCount += 1;
    totalSigkillBlocks += pol.sigkillBlocks;
    totalUnpinnedExecCount += pol.unpinnedExecCount;
  }
  return {
    policyCount: policies.length,
    escapeRiskPolicyCount,
    totalSigkillBlocks,
    totalUnpinnedExecCount,
  };
}

export const qdrantPayloadIndexDriftCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'qdrant-payload-index-drift-card',
    dataKind: 'none',
    description:
      'Monitors Qdrant vector payload index coverage, unindexed filter scan latency, and HNSW deleted-point tombstones.',
    propsSchema: qdrantPayloadIndexDriftCardPropsSchema,
    examples: [
      {
        title: 'Qdrant Payload Index Health',
        shards: [
          {
            id: 'qd1',
            collectionShard: 'tenant_docs_v3/shard-02',
            unindexedFilterScanMs: 148.5,
            tombstoneRatioPct: 31.2,
            indexedPayloadFields: 2,
            posture: 'full-scan-filter-latency-risk',
          },
        ],
      },
    ],
  };

export const sglangRadixCacheHitCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'sglang-radix-cache-hit-card',
    dataKind: 'none',
    description:
      'Tracks SGLang RadixAttention prefix-tree KV cache hit ratio, evicted prefix token rate, and prefill queue wait.',
    propsSchema: sglangRadixCacheHitCardPropsSchema,
    examples: [
      {
        title: 'SGLang RadixAttention Pools',
        pools: [
          {
            id: 'sg1',
            workerPool: 'sglang-deepseek-tp8-eu1',
            hitRatioPct: 86.4,
            evictedTokensPerSec: 420,
            prefillWaitMs: 38,
            posture: 'radix-prefix-hit-optimal',
          },
        ],
      },
    ],
  };

export const linkerdSuccessRateBudgetCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'linkerd-success-rate-budget-card',
    dataKind: 'none',
    description:
      'Audits service-mesh L7 ServiceProfile success rate %, retry budget amplification %, and mTLS workload identity skew.',
    propsSchema: linkerdSuccessRateBudgetCardPropsSchema,
    examples: [
      {
        title: 'Linkerd L7 Retry Budgets',
        profiles: [
          {
            id: 'lk1',
            serviceProfile: 'ledger-api.prod.svc.cluster.local',
            successRatePct: 99.82,
            retryAmplificationPct: 4.1,
            mtlsIdentitySkewCount: 0,
            posture: 'mtls-retry-budget-healthy',
          },
        ],
      },
    ],
  };

export const tetragonKprobeEnforcementCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'tetragon-kprobe-enforcement-card',
    dataKind: 'none',
    description:
      'Audits Tetragon eBPF kernel TracingPolicy Sigkill enforcement blocks, unpinned binary executions, and ringbuffer drops.',
    propsSchema: tetragonKprobeEnforcementCardPropsSchema,
    examples: [
      {
        title: 'Tetragon TracingPolicies',
        policies: [
          {
            id: 'tg1',
            tracingPolicy: 'tp-block-unpinned-interpreters',
            sigkillBlocks: 7,
            unpinnedExecCount: 0,
            ringLossPct: 0,
            posture: 'kprobe-sigkill-enforced',
          },
        ],
      },
    ],
  };

export const qdrantSglangLinkerdTetragonWidgetDefinitions = [
  qdrantPayloadIndexDriftCardWidgetDefinition,
  sglangRadixCacheHitCardWidgetDefinition,
  linkerdSuccessRateBudgetCardWidgetDefinition,
  tetragonKprobeEnforcementCardWidgetDefinition,
] as const;
