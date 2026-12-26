/**
 * Horizon-61: Pure-Tailwind Generative In-Canvas ClickhouseMergePartsBacklogCard,
 * VitessVreplicationLagCard, CockroachdbRangeLeaseSkewCard, and
 * RayClusterAutoscalerPendingCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const clickhousePartsPostureSchema = Type.Union([
  Type.Literal('merge-pool-healthy'),
  Type.Literal('mutation-queue-watch'),
  Type.Literal('too-many-parts-insert-reject-risk'),
]);

export const clickhousePartsItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tablePartition: Type.String({ minLength: 1, maxLength: 120 }),
    activeParts: Type.Integer({ minimum: 0 }),
    mergeThroughputMbs: Type.Number({ minimum: 0 }),
    pendingMutations: Type.Integer({ minimum: 0 }),
    posture: clickhousePartsPostureSchema,
  },
  { additionalProperties: false },
);

export const clickhouseMergePartsBacklogCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    partitions: Type.Array(clickhousePartsItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ClickhouseMergePartsBacklogCardWidgetProps = Static<
  typeof clickhouseMergePartsBacklogCardPropsSchema
>;

export interface ClickhouseMergePartsSummary {
  readonly partitionCount: number;
  readonly rejectRiskCount: number;
  readonly peakActiveParts: number;
  readonly totalPendingMutations: number;
}

export function computeClickhouseMergePartsSummary(
  partitions: readonly Static<typeof clickhousePartsItemSchema>[],
): ClickhouseMergePartsSummary {
  let rejectRiskCount = 0;
  let peakActiveParts = 0;
  let totalPendingMutations = 0;
  for (const p of partitions) {
    if (
      p.posture === 'too-many-parts-insert-reject-risk' ||
      p.activeParts >= 250 ||
      p.pendingMutations >= 30
    ) {
      rejectRiskCount += 1;
    }
    if (p.activeParts > peakActiveParts) peakActiveParts = p.activeParts;
    totalPendingMutations += p.pendingMutations;
  }
  return {
    partitionCount: partitions.length,
    rejectRiskCount,
    peakActiveParts,
    totalPendingMutations,
  };
}

export const vitessVreplicationPostureSchema = Type.Union([
  Type.Literal('vreplication-caught-up'),
  Type.Literal('copy-catchup-watch'),
  Type.Literal('vdiff-mismatch-or-stall-risk'),
]);

export const vitessVreplicationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    workflowShard: Type.String({ minLength: 1, maxLength: 120 }),
    lagSec: Type.Number({ minimum: 0 }),
    copyProgressPct: Type.Number({ minimum: 0, maximum: 100 }),
    vdiffMismatches: Type.Integer({ minimum: 0 }),
    posture: vitessVreplicationPostureSchema,
  },
  { additionalProperties: false },
);

export const vitessVreplicationLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    workflows: Type.Array(vitessVreplicationItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VitessVreplicationLagCardWidgetProps = Static<
  typeof vitessVreplicationLagCardPropsSchema
>;

export interface VitessVreplicationSummary {
  readonly workflowCount: number;
  readonly stalledOrMismatchedCount: number;
  readonly peakLagSec: number;
  readonly totalVdiffMismatches: number;
}

export function computeVitessVreplicationSummary(
  workflows: readonly Static<typeof vitessVreplicationItemSchema>[],
): VitessVreplicationSummary {
  let stalledOrMismatchedCount = 0;
  let peakLagSec = 0;
  let totalVdiffMismatches = 0;
  for (const wf of workflows) {
    if (
      wf.posture === 'vdiff-mismatch-or-stall-risk' ||
      wf.vdiffMismatches > 0 ||
      wf.lagSec >= 60
    ) {
      stalledOrMismatchedCount += 1;
    }
    if (wf.lagSec > peakLagSec) peakLagSec = wf.lagSec;
    totalVdiffMismatches += wf.vdiffMismatches;
  }
  return {
    workflowCount: workflows.length,
    stalledOrMismatchedCount,
    peakLagSec,
    totalVdiffMismatches,
  };
}

export const cockroachRangeLeasePostureSchema = Type.Union([
  Type.Literal('leaseholder-quorum-balanced'),
  Type.Literal('clock-offset-or-skew-watch'),
  Type.Literal('under-replicated-or-hlc-risk'),
]);

export const cockroachRangeLeaseItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    localityStore: Type.String({ minLength: 1, maxLength: 120 }),
    leaseSkewPct: Type.Number({ minimum: 0, maximum: 100 }),
    underReplicatedRanges: Type.Integer({ minimum: 0 }),
    clockOffsetMs: Type.Number({ minimum: 0 }),
    posture: cockroachRangeLeasePostureSchema,
  },
  { additionalProperties: false },
);

export const cockroachdbRangeLeaseSkewCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    stores: Type.Array(cockroachRangeLeaseItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CockroachdbRangeLeaseSkewCardWidgetProps = Static<
  typeof cockroachdbRangeLeaseSkewCardPropsSchema
>;

export interface CockroachdbRangeLeaseSummary {
  readonly storeCount: number;
  readonly endangeredStoreCount: number;
  readonly totalUnderReplicatedRanges: number;
  readonly peakClockOffsetMs: number;
}

export function computeCockroachdbRangeLeaseSummary(
  stores: readonly Static<typeof cockroachRangeLeaseItemSchema>[],
): CockroachdbRangeLeaseSummary {
  let endangeredStoreCount = 0;
  let totalUnderReplicatedRanges = 0;
  let peakClockOffsetMs = 0;
  for (const s of stores) {
    if (
      s.posture === 'under-replicated-or-hlc-risk' ||
      s.underReplicatedRanges > 0 ||
      s.clockOffsetMs >= 150
    ) {
      endangeredStoreCount += 1;
    }
    totalUnderReplicatedRanges += s.underReplicatedRanges;
    if (s.clockOffsetMs > peakClockOffsetMs) {
      peakClockOffsetMs = s.clockOffsetMs;
    }
  }
  return {
    storeCount: stores.length,
    endangeredStoreCount,
    totalUnderReplicatedRanges,
    peakClockOffsetMs,
  };
}

export const rayAutoscalerPostureSchema = Type.Union([
  Type.Literal('placement-groups-scheduled'),
  Type.Literal('plasma-spill-or-scaleup-watch'),
  Type.Literal('unschedulable-bundle-or-oom-risk'),
]);

export const rayAutoscalerItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    workerGroup: Type.String({ minLength: 1, maxLength: 120 }),
    pendingBundles: Type.Integer({ minimum: 0 }),
    objectStoreSpillPct: Type.Number({ minimum: 0, maximum: 100 }),
    gcsScheduleMs: Type.Number({ minimum: 0 }),
    posture: rayAutoscalerPostureSchema,
  },
  { additionalProperties: false },
);

export const rayClusterAutoscalerPendingCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    workerGroups: Type.Array(rayAutoscalerItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type RayClusterAutoscalerPendingCardWidgetProps = Static<
  typeof rayClusterAutoscalerPendingCardPropsSchema
>;

export interface RayClusterAutoscalerSummary {
  readonly groupCount: number;
  readonly stalledGroupCount: number;
  readonly totalPendingBundles: number;
  readonly peakObjectStoreSpillPct: number;
}

export function computeRayClusterAutoscalerSummary(
  workerGroups: readonly Static<typeof rayAutoscalerItemSchema>[],
): RayClusterAutoscalerSummary {
  let stalledGroupCount = 0;
  let totalPendingBundles = 0;
  let peakObjectStoreSpillPct = 0;
  for (const wg of workerGroups) {
    if (
      wg.posture === 'unschedulable-bundle-or-oom-risk' ||
      wg.pendingBundles >= 16 ||
      wg.objectStoreSpillPct >= 80
    ) {
      stalledGroupCount += 1;
    }
    totalPendingBundles += wg.pendingBundles;
    if (wg.objectStoreSpillPct > peakObjectStoreSpillPct) {
      peakObjectStoreSpillPct = wg.objectStoreSpillPct;
    }
  }
  return {
    groupCount: workerGroups.length,
    stalledGroupCount,
    totalPendingBundles,
    peakObjectStoreSpillPct,
  };
}

export const clickhouseVitessCockroachRayWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'clickhouse-merge-parts-backlog-card',
      dataKind: 'none',
      description:
        'ClickHouse MergeTree active unmerged parts backlog, background merge throughput MB/s, and mutation queue monitor card.',
      propsSchema: clickhouseMergePartsBacklogCardPropsSchema,
      examples: [
        {
          title: 'ClickHouse MergeTree Parts & Mutation Backlog',
          partitions: [
            {
              id: 'ch1',
              tablePartition: 'otel_spans_local :: 202612',
              activeParts: 34,
              mergeThroughputMbs: 420.5,
              pendingMutations: 0,
              posture: 'merge-pool-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'vitess-vreplication-lag-card',
      dataKind: 'none',
      description:
        'CNCF Vitess VReplication MoveTables / Reshard binlog lag seconds, copy progress %, and vdiff row mismatch monitor card.',
      propsSchema: vitessVreplicationLagCardPropsSchema,
      examples: [
        {
          title: 'Vitess VReplication Reshard & VDiff Lag',
          workflows: [
            {
              id: 'vt1',
              workflowShard: 'commerce_to_sharded :: -80',
              lagSec: 0.8,
              copyProgressPct: 100,
              vdiffMismatches: 0,
              posture: 'vreplication-caught-up',
            },
          ],
        },
      ],
    },
    {
      type: 'cockroachdb-range-lease-skew-card',
      dataKind: 'none',
      description:
        'Distributed SQL range leaseholder skew %, Raft under-replicated range count, and HLC clock offset P99 monitor card.',
      propsSchema: cockroachdbRangeLeaseSkewCardPropsSchema,
      examples: [
        {
          title: 'Distributed SQL Range Leaseholder & HLC Skew',
          stores: [
            {
              id: 'cr1',
              localityStore: 'region=ap-southeast-1,az=a :: s1',
              leaseSkewPct: 4.1,
              underReplicatedRanges: 0,
              clockOffsetMs: 14.2,
              posture: 'leaseholder-quorum-balanced',
            },
          ],
        },
      ],
    },
    {
      type: 'ray-cluster-autoscaler-pending-card',
      dataKind: 'none',
      description:
        'Ray distributed AI cluster pending placement-group bundles, GCS actor scheduling latency, and Plasma object-store spill card.',
      propsSchema: rayClusterAutoscalerPendingCardPropsSchema,
      examples: [
        {
          title: 'Ray Cluster Placement Bundles & Object Store Spill',
          workerGroups: [
            {
              id: 'ray1',
              workerGroup: 'gpu-h100-tp4-workers',
              pendingBundles: 0,
              objectStoreSpillPct: 12.5,
              gcsScheduleMs: 8.4,
              posture: 'placement-groups-scheduled',
            },
          ],
        },
      ],
    },
  ];
