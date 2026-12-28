/**
 * Horizon-73: Pure-Tailwind Generative In-Canvas KarpenterNodepoolDisruptionBudgetCard,
 * ThanosCompactorBlockDownsampleCard, OpenfgaZanzibarTupleCheckLatencyCard, and
 * DeltalakeLiquidClusteringVacuumCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const karpenterNodepoolDisruptionBudgetPostureSchema = Type.Union([
  Type.Literal('consolidation-pdb-spot-fallback-balanced'),
  Type.Literal('underutilized-backlog-or-spot-rebalance-watch'),
  Type.Literal('pdb-deadlock-or-spot-capacity-starvation-risk'),
]);

export const karpenterNodepoolDisruptionBudgetItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterNodepoolInstanceFamily: Type.String({ minLength: 1, maxLength: 120 }),
    underutilizedNodesPct: Type.Number({ minimum: 0, maximum: 100 }),
    pdbBlockedEvictionsCount: Type.Integer({ minimum: 0 }),
    spotInterruptionFallbackQueue: Type.Integer({ minimum: 0 }),
    posture: karpenterNodepoolDisruptionBudgetPostureSchema,
  },
  { additionalProperties: false },
);

export const karpenterNodepoolDisruptionBudgetCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    nodepools: Type.Array(karpenterNodepoolDisruptionBudgetItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KarpenterNodepoolDisruptionBudgetCardWidgetProps = Static<
  typeof karpenterNodepoolDisruptionBudgetCardPropsSchema
>;

export interface KarpenterNodepoolDisruptionBudgetSummary {
  readonly nodepoolCount: number;
  readonly disruptionOrStarvationRiskCount: number;
  readonly maxUnderutilizedNodesPct: number;
  readonly totalPdbBlockedEvictions: number;
}

export function computeKarpenterNodepoolDisruptionBudgetSummary(
  nodepools: readonly Static<typeof karpenterNodepoolDisruptionBudgetItemSchema>[],
): KarpenterNodepoolDisruptionBudgetSummary {
  let disruptionOrStarvationRiskCount = 0;
  let maxUnderutilizedNodesPct = 0;
  let totalPdbBlockedEvictions = 0;
  for (const np of nodepools) {
    if (
      np.posture === 'pdb-deadlock-or-spot-capacity-starvation-risk' ||
      np.underutilizedNodesPct >= 55 ||
      np.pdbBlockedEvictionsCount >= 10 ||
      np.spotInterruptionFallbackQueue >= 8
    ) {
      disruptionOrStarvationRiskCount += 1;
    }
    if (np.underutilizedNodesPct > maxUnderutilizedNodesPct) {
      maxUnderutilizedNodesPct = np.underutilizedNodesPct;
    }
    totalPdbBlockedEvictions += np.pdbBlockedEvictionsCount;
  }
  return {
    nodepoolCount: nodepools.length,
    disruptionOrStarvationRiskCount,
    maxUnderutilizedNodesPct,
    totalPdbBlockedEvictions,
  };
}

export const thanosCompactorBlockDownsamplePostureSchema = Type.Union([
  Type.Literal('tiered-downsampling-vertical-dedup-healthy'),
  Type.Literal('raw-block-backlog-or-overlap-watch'),
  Type.Literal('compactor-halted-or-unbounded-block-risk'),
]);

export const thanosCompactorBlockDownsampleItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    bucketTenantCompactorShard: Type.String({ minLength: 1, maxLength: 120 }),
    pendingRawBlocksCount: Type.Integer({ minimum: 0 }),
    downsampleLagHours: Type.Number({ minimum: 0 }),
    overlappingHaltedBlocksCount: Type.Integer({ minimum: 0 }),
    posture: thanosCompactorBlockDownsamplePostureSchema,
  },
  { additionalProperties: false },
);

export const thanosCompactorBlockDownsampleCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    buckets: Type.Array(thanosCompactorBlockDownsampleItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ThanosCompactorBlockDownsampleCardWidgetProps = Static<
  typeof thanosCompactorBlockDownsampleCardPropsSchema
>;

export interface ThanosCompactorBlockDownsampleSummary {
  readonly bucketCount: number;
  readonly haltedOrBacklogRiskCount: number;
  readonly maxPendingRawBlocksCount: number;
  readonly maxDownsampleLagHours: number;
}

export function computeThanosCompactorBlockDownsampleSummary(
  buckets: readonly Static<typeof thanosCompactorBlockDownsampleItemSchema>[],
): ThanosCompactorBlockDownsampleSummary {
  let haltedOrBacklogRiskCount = 0;
  let maxPendingRawBlocksCount = 0;
  let maxDownsampleLagHours = 0;
  for (const b of buckets) {
    if (
      b.posture === 'compactor-halted-or-unbounded-block-risk' ||
      b.overlappingHaltedBlocksCount > 0 ||
      b.pendingRawBlocksCount >= 400 ||
      b.downsampleLagHours >= 48
    ) {
      haltedOrBacklogRiskCount += 1;
    }
    if (b.pendingRawBlocksCount > maxPendingRawBlocksCount) {
      maxPendingRawBlocksCount = b.pendingRawBlocksCount;
    }
    if (b.downsampleLagHours > maxDownsampleLagHours) {
      maxDownsampleLagHours = b.downsampleLagHours;
    }
  }
  return {
    bucketCount: buckets.length,
    haltedOrBacklogRiskCount,
    maxPendingRawBlocksCount,
    maxDownsampleLagHours,
  };
}

export const openfgaZanzibarTupleCheckLatencyPostureSchema = Type.Union([
  Type.Literal('bounded-graph-submillisecond-cache-fresh'),
  Type.Literal('deep-hierarchy-or-cache-miss-watch'),
  Type.Literal('graph-fanout-timeout-or-stale-tuple-risk'),
]);

export const openfgaZanzibarTupleCheckLatencyItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    storeAuthorizationModelRelation: Type.String({ minLength: 1, maxLength: 120 }),
    checkLatencyP99Ms: Type.Number({ minimum: 0 }),
    maxGraphResolutionHops: Type.Integer({ minimum: 0 }),
    changelogDispatchLagSec: Type.Number({ minimum: 0 }),
    posture: openfgaZanzibarTupleCheckLatencyPostureSchema,
  },
  { additionalProperties: false },
);

export const openfgaZanzibarTupleCheckLatencyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    stores: Type.Array(openfgaZanzibarTupleCheckLatencyItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type OpenfgaZanzibarTupleCheckLatencyCardWidgetProps = Static<
  typeof openfgaZanzibarTupleCheckLatencyCardPropsSchema
>;

export interface OpenfgaZanzibarTupleCheckLatencySummary {
  readonly storeCount: number;
  readonly fanoutOrStaleRiskCount: number;
  readonly maxCheckLatencyP99Ms: number;
  readonly peakGraphResolutionHops: number;
}

export function computeOpenfgaZanzibarTupleCheckLatencySummary(
  stores: readonly Static<typeof openfgaZanzibarTupleCheckLatencyItemSchema>[],
): OpenfgaZanzibarTupleCheckLatencySummary {
  let fanoutOrStaleRiskCount = 0;
  let maxCheckLatencyP99Ms = 0;
  let peakGraphResolutionHops = 0;
  for (const s of stores) {
    if (
      s.posture === 'graph-fanout-timeout-or-stale-tuple-risk' ||
      s.checkLatencyP99Ms >= 250 ||
      s.maxGraphResolutionHops >= 25 ||
      s.changelogDispatchLagSec >= 60
    ) {
      fanoutOrStaleRiskCount += 1;
    }
    if (s.checkLatencyP99Ms > maxCheckLatencyP99Ms) {
      maxCheckLatencyP99Ms = s.checkLatencyP99Ms;
    }
    if (s.maxGraphResolutionHops > peakGraphResolutionHops) {
      peakGraphResolutionHops = s.maxGraphResolutionHops;
    }
  }
  return {
    storeCount: stores.length,
    fanoutOrStaleRiskCount,
    maxCheckLatencyP99Ms,
    peakGraphResolutionHops,
  };
}

export const deltalakeLiquidClusteringVacuumPostureSchema = Type.Union([
  Type.Literal('hilbert-z-clustered-dv-compacted-clean'),
  Type.Literal('unclustered-append-or-dv-growth-watch'),
  Type.Literal('small-file-explosion-or-short-vacuum-risk'),
]);

export const deltalakeLiquidClusteringVacuumItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    catalogSchemaDeltaTable: Type.String({ minLength: 1, maxLength: 120 }),
    unclusteredDataPct: Type.Number({ minimum: 0, maximum: 100 }),
    deletionVectorBloatPct: Type.Number({ minimum: 0, maximum: 100 }),
    tombstoneVacuumAgeHours: Type.Integer({ minimum: 0 }),
    posture: deltalakeLiquidClusteringVacuumPostureSchema,
  },
  { additionalProperties: false },
);

export const deltalakeLiquidClusteringVacuumCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(deltalakeLiquidClusteringVacuumItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type DeltalakeLiquidClusteringVacuumCardWidgetProps = Static<
  typeof deltalakeLiquidClusteringVacuumCardPropsSchema
>;

export interface DeltalakeLiquidClusteringVacuumSummary {
  readonly tableCount: number;
  readonly clusteringOrVacuumRiskCount: number;
  readonly maxUnclusteredDataPct: number;
  readonly maxDeletionVectorBloatPct: number;
}

export function computeDeltalakeLiquidClusteringVacuumSummary(
  tables: readonly Static<typeof deltalakeLiquidClusteringVacuumItemSchema>[],
): DeltalakeLiquidClusteringVacuumSummary {
  let clusteringOrVacuumRiskCount = 0;
  let maxUnclusteredDataPct = 0;
  let maxDeletionVectorBloatPct = 0;
  for (const t of tables) {
    if (
      t.posture === 'small-file-explosion-or-short-vacuum-risk' ||
      t.unclusteredDataPct >= 45 ||
      t.deletionVectorBloatPct >= 30 ||
      t.tombstoneVacuumAgeHours < 168
    ) {
      clusteringOrVacuumRiskCount += 1;
    }
    if (t.unclusteredDataPct > maxUnclusteredDataPct) {
      maxUnclusteredDataPct = t.unclusteredDataPct;
    }
    if (t.deletionVectorBloatPct > maxDeletionVectorBloatPct) {
      maxDeletionVectorBloatPct = t.deletionVectorBloatPct;
    }
  }
  return {
    tableCount: tables.length,
    clusteringOrVacuumRiskCount,
    maxUnclusteredDataPct,
    maxDeletionVectorBloatPct,
  };
}

export const karpenterThanosOpenfgaDeltalakeWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'karpenter-nodepool-disruption-budget-card',
      dataKind: 'none',
      description:
        'Karpenter NodePool underutilized node consolidation percentage, PDB-blocked eviction count, and Spot-to-OnDemand fallback queue card.',
      propsSchema: karpenterNodepoolDisruptionBudgetCardPropsSchema,
      examples: [
        {
          title: 'Karpenter NodePool Consolidation & Disruption Budgets',
          nodepools: [
            {
              id: 'kp1',
              clusterNodepoolInstanceFamily: 'prod-eks :: gpu-inference-spot (g6e/p5)',
              underutilizedNodesPct: 8.5,
              pdbBlockedEvictionsCount: 0,
              spotInterruptionFallbackQueue: 1,
              posture: 'consolidation-pdb-spot-fallback-balanced',
            },
          ],
        },
      ],
    },
    {
      type: 'thanos-compactor-block-downsample-card',
      dataKind: 'none',
      description:
        'Thanos Compactor object-storage TSDB raw block backlog, 5m/1h downsampling lag hours, and overlapping halted HA block card.',
      propsSchema: thanosCompactorBlockDownsampleCardPropsSchema,
      examples: [
        {
          title: 'Thanos Compactor Block Downsampling & Vertical Dedup',
          buckets: [
            {
              id: 'th1',
              bucketTenantCompactorShard: 's3://thanos-metrics-prod :: shard-01',
              pendingRawBlocksCount: 28,
              downsampleLagHours: 1.5,
              overlappingHaltedBlocksCount: 0,
              posture: 'tiered-downsampling-vertical-dedup-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'openfga-zanzibar-tuple-check-latency-card',
      dataKind: 'none',
      description:
        'OpenFGA Zanzibar ReBAC Check/ListObjects p99 latency, authorization graph resolution hop depth, and tuple changelog cache lag card.',
      propsSchema: openfgaZanzibarTupleCheckLatencyCardPropsSchema,
      examples: [
        {
          title: 'OpenFGA Zanzibar Tuple Check & Graph Depth',
          stores: [
            {
              id: 'fg1',
              storeAuthorizationModelRelation: 'fga-ledger-prod/01HV8Z9K4M :: viewer',
              checkLatencyP99Ms: 6.4,
              maxGraphResolutionHops: 4,
              changelogDispatchLagSec: 1.2,
              posture: 'bounded-graph-submillisecond-cache-fresh',
            },
          ],
        },
      ],
    },
    {
      type: 'deltalake-liquid-clustering-vacuum-card',
      dataKind: 'none',
      description:
        'Delta Lake UniForm Liquid Clustering Hilbert Z-cube unclustered data percentage, deletion-vector bloat, and VACUUM tombstone retention card.',
      propsSchema: deltalakeLiquidClusteringVacuumCardPropsSchema,
      examples: [
        {
          title: 'Delta Lake Liquid Clustering & Deletion-Vector Vacuum',
          tables: [
            {
              id: 'dl1',
              catalogSchemaDeltaTable: 'unity_prod.finops.ledger_events_delta',
              unclusteredDataPct: 6.2,
              deletionVectorBloatPct: 3.1,
              tombstoneVacuumAgeHours: 168,
              posture: 'hilbert-z-clustered-dv-compacted-clean',
            },
          ],
        },
      ],
    },
  ];
