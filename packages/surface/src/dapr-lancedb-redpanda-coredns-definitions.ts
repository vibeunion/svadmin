/**
 * Horizon-60: Pure-Tailwind Generative In-Canvas DaprActorPlacementSkewCard,
 * LancedbIvfPqRecallDriftCard, RedpandaRackPartitionSkewCard, and CorednsUpstreamServfailCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const daprActorSkewPostureSchema = Type.Union([
  Type.Literal('vnode-ring-balanced'),
  Type.Literal('rebalance-lock-watch'),
  Type.Literal('turn-queue-hotspot-risk'),
]);

export const daprActorSkewItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    actorType: Type.String({ minLength: 1, maxLength: 120 }),
    vnodeSkewPct: Type.Number({ minimum: 0, maximum: 100 }),
    rebalanceLockMs: Type.Number({ minimum: 0 }),
    turnQueueDepth: Type.Integer({ minimum: 0 }),
    posture: daprActorSkewPostureSchema,
  },
  { additionalProperties: false },
);

export const daprActorPlacementSkewCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    actors: Type.Array(daprActorSkewItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type DaprActorPlacementSkewCardWidgetProps = Static<
  typeof daprActorPlacementSkewCardPropsSchema
>;

export interface DaprActorPlacementSummary {
  readonly actorCount: number;
  readonly hotspotActorCount: number;
  readonly peakVnodeSkewPct: number;
  readonly totalTurnQueueDepth: number;
}

export function computeDaprActorPlacementSummary(
  actors: readonly Static<typeof daprActorSkewItemSchema>[],
): DaprActorPlacementSummary {
  let hotspotActorCount = 0;
  let peakVnodeSkewPct = 0;
  let totalTurnQueueDepth = 0;
  for (const a of actors) {
    if (
      a.posture === 'turn-queue-hotspot-risk' ||
      a.vnodeSkewPct >= 25 ||
      a.turnQueueDepth >= 200
    ) {
      hotspotActorCount += 1;
    }
    if (a.vnodeSkewPct > peakVnodeSkewPct) peakVnodeSkewPct = a.vnodeSkewPct;
    totalTurnQueueDepth += a.turnQueueDepth;
  }
  return {
    actorCount: actors.length,
    hotspotActorCount,
    peakVnodeSkewPct,
    totalTurnQueueDepth,
  };
}

export const lancedbRecallDriftPostureSchema = Type.Union([
  Type.Literal('ivfpq-recall-locked'),
  Type.Literal('unindexed-fragment-watch'),
  Type.Literal('ann-recall-degraded-risk'),
]);

export const lancedbRecallDriftItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    datasetTable: Type.String({ minLength: 1, maxLength: 120 }),
    recallAt10Pct: Type.Number({ minimum: 0, maximum: 100 }),
    unindexedFragments: Type.Integer({ minimum: 0 }),
    p99QueryMs: Type.Number({ minimum: 0 }),
    posture: lancedbRecallDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const lancedbIvfPqRecallDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(lancedbRecallDriftItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type LancedbIvfPqRecallDriftCardWidgetProps = Static<
  typeof lancedbIvfPqRecallDriftCardPropsSchema
>;

export interface LancedbIvfPqRecallSummary {
  readonly tableCount: number;
  readonly degradedTableCount: number;
  readonly minRecallAt10Pct: number;
  readonly totalUnindexedFragments: number;
}

export function computeLancedbIvfPqRecallSummary(
  tables: readonly Static<typeof lancedbRecallDriftItemSchema>[],
): LancedbIvfPqRecallSummary {
  let degradedTableCount = 0;
  let minRecallAt10Pct = tables.length > 0 ? 100 : 0;
  let totalUnindexedFragments = 0;
  for (const t of tables) {
    if (
      t.posture === 'ann-recall-degraded-risk' ||
      t.recallAt10Pct < 90 ||
      t.unindexedFragments >= 64
    ) {
      degradedTableCount += 1;
    }
    if (t.recallAt10Pct < minRecallAt10Pct) minRecallAt10Pct = t.recallAt10Pct;
    totalUnindexedFragments += t.unindexedFragments;
  }
  return {
    tableCount: tables.length,
    degradedTableCount,
    minRecallAt10Pct,
    totalUnindexedFragments,
  };
}

export const redpandaRackSkewPostureSchema = Type.Union([
  Type.Literal('rack-quorum-balanced'),
  Type.Literal('tiered-upload-lag-watch'),
  Type.Literal('rack-violation-or-stall-risk'),
]);

export const redpandaRackSkewItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterTopic: Type.String({ minLength: 1, maxLength: 120 }),
    leaderSkewPct: Type.Number({ minimum: 0, maximum: 100 }),
    rackViolations: Type.Integer({ minimum: 0 }),
    tieredUploadLagMb: Type.Number({ minimum: 0 }),
    posture: redpandaRackSkewPostureSchema,
  },
  { additionalProperties: false },
);

export const redpandaRackPartitionSkewCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    topics: Type.Array(redpandaRackSkewItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type RedpandaRackPartitionSkewCardWidgetProps = Static<
  typeof redpandaRackPartitionSkewCardPropsSchema
>;

export interface RedpandaRackPartitionSummary {
  readonly topicCount: number;
  readonly violatedTopicCount: number;
  readonly totalRackViolations: number;
  readonly totalTieredUploadLagMb: number;
}

export function computeRedpandaRackPartitionSummary(
  topics: readonly Static<typeof redpandaRackSkewItemSchema>[],
): RedpandaRackPartitionSummary {
  let violatedTopicCount = 0;
  let totalRackViolations = 0;
  let totalTieredUploadLagMb = 0;
  for (const tp of topics) {
    if (
      tp.posture === 'rack-violation-or-stall-risk' ||
      tp.rackViolations > 0 ||
      tp.leaderSkewPct >= 30
    ) {
      violatedTopicCount += 1;
    }
    totalRackViolations += tp.rackViolations;
    totalTieredUploadLagMb += tp.tieredUploadLagMb;
  }
  return {
    topicCount: topics.length,
    violatedTopicCount,
    totalRackViolations,
    totalTieredUploadLagMb: Number(totalTieredUploadLagMb.toFixed(2)),
  };
}

export const corednsServfailPostureSchema = Type.Union([
  Type.Literal('resolver-cache-healthy'),
  Type.Literal('ndots-amplification-watch'),
  Type.Literal('servfail-storm-or-drop-risk'),
]);

export const corednsServfailItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    zoneForwarder: Type.String({ minLength: 1, maxLength: 120 }),
    servfailRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    ndotsAmpRatio: Type.Number({ minimum: 1 }),
    cacheHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: corednsServfailPostureSchema,
  },
  { additionalProperties: false },
);

export const corednsUpstreamServfailCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    zones: Type.Array(corednsServfailItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CorednsUpstreamServfailCardWidgetProps = Static<
  typeof corednsUpstreamServfailCardPropsSchema
>;

export interface CorednsUpstreamServfailSummary {
  readonly zoneCount: number;
  readonly stormZoneCount: number;
  readonly peakServfailRatePct: number;
  readonly minCacheHitPct: number;
}

export function computeCorednsUpstreamServfailSummary(
  zones: readonly Static<typeof corednsServfailItemSchema>[],
): CorednsUpstreamServfailSummary {
  let stormZoneCount = 0;
  let peakServfailRatePct = 0;
  let minCacheHitPct = zones.length > 0 ? 100 : 0;
  for (const z of zones) {
    if (
      z.posture === 'servfail-storm-or-drop-risk' ||
      z.servfailRatePct >= 2 ||
      z.ndotsAmpRatio >= 4
    ) {
      stormZoneCount += 1;
    }
    if (z.servfailRatePct > peakServfailRatePct) {
      peakServfailRatePct = z.servfailRatePct;
    }
    if (z.cacheHitPct < minCacheHitPct) minCacheHitPct = z.cacheHitPct;
  }
  return {
    zoneCount: zones.length,
    stormZoneCount,
    peakServfailRatePct,
    minCacheHitPct,
  };
}

export const daprLancedbRedpandaCorednsWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'dapr-actor-placement-skew-card',
      dataKind: 'none',
      description:
        'CNCF Dapr virtual actor consistent-hashing placement vnode skew, rebalance lock duration, and turn queue hotspot monitor card.',
      propsSchema: daprActorPlacementSkewCardPropsSchema,
      examples: [
        {
        title: 'Dapr Virtual Actor Placement Ring Skew',
        actors: [
          {
            id: 'a1',
            actorType: 'OrderFulfillmentActor',
            vnodeSkewPct: 4.2,
            rebalanceLockMs: 120,
            turnQueueDepth: 14,
            posture: 'vnode-ring-balanced',
          },
        ],
        },
      ],
    },
    {
      type: 'lancedb-ivf-pq-recall-drift-card',
      dataKind: 'none',
      description:
        'LanceDB multimodal lakehouse IVF-PQ / HNSW unindexed fragment backlog, recall@10 drift, and p99 ANN query latency card.',
      propsSchema: lancedbIvfPqRecallDriftCardPropsSchema,
      examples: [
        {
        title: 'LanceDB IVF-PQ Recall & Fragment Drift',
        tables: [
          {
            id: 't1',
            datasetTable: 'embeddings_multimodal_v3',
            recallAt10Pct: 97.4,
            unindexedFragments: 6,
            p99QueryMs: 11.8,
            posture: 'ivfpq-recall-locked',
          },
        ],
        },
      ],
    },
    {
      type: 'redpanda-rack-partition-skew-card',
      dataKind: 'none',
      description:
        'Redpanda shard-per-core Raft leader skew, cross-AZ rack-awareness violation, and tiered cloud storage upload lag card.',
      propsSchema: redpandaRackPartitionSkewCardPropsSchema,
      examples: [
        {
        title: 'Redpanda Rack Partition & Tiered Upload Skew',
        topics: [
          {
            id: 'rp1',
            clusterTopic: 'settlement.ledger.events',
            leaderSkewPct: 5.5,
            rackViolations: 0,
            tieredUploadLagMb: 18.4,
            posture: 'rack-quorum-balanced',
          },
        ],
        },
      ],
    },
    {
      type: 'coredns-upstream-servfail-card',
      dataKind: 'none',
      description:
        'Kubernetes CoreDNS cluster resolver SERVFAIL storm rate, ndots:5 search-path query amplification, and cache hit ratio card.',
      propsSchema: corednsUpstreamServfailCardPropsSchema,
      examples: [
        {
        title: 'CoreDNS Resolver SERVFAIL & ndots Amplification',
        zones: [
          {
            id: 'dns1',
            zoneForwarder: 'cluster.local -> 169.254.20.10',
            servfailRatePct: 0.08,
            ndotsAmpRatio: 1.4,
            cacheHitPct: 96.2,
            posture: 'resolver-cache-healthy',
          },
        ],
        },
      ],
    },
  ];
