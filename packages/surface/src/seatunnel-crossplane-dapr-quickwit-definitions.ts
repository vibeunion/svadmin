/**
 * Horizon-89: Pure-Tailwind Generative In-Canvas SeatunnelZetaCheckpointSplitBackpressureCard,
 * CrossplaneCompositionFunctionPipelineDriftCard, DaprActorPlacementWorkflowOutboxCard,
 * and QuickwitTantivySplitIndexerMergeCard Surface Widgets
 * (323 Rich / 314 Chat / 335 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const seatunnelZetaCheckpointPostureSchema = Type.Union([
  Type.Literal('zeta-checkpoint-cdc-split-healthy'),
  Type.Literal('checkpoint-timeout-ratio-or-split-queue-watch'),
  Type.Literal('checkpoint-barrier-stall-or-localfile-splitbrain-risk'),
]);

export const seatunnelZetaPipelineItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    jobClusterPipeline: Type.String({ minLength: 1, maxLength: 120 }),
    checkpointDurationRatioPct: Type.Number({ minimum: 0, maximum: 200 }),
    pendingCdcSplits: Type.Number({ minimum: 0, maximum: 1000000 }),
    cdcBinlogLagSec: Type.Number({ minimum: 0, maximum: 604800 }),
    posture: seatunnelZetaCheckpointPostureSchema,
  },
  { additionalProperties: false },
);

export const seatunnelZetaCheckpointSplitBackpressureCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pipelines: Type.Array(seatunnelZetaPipelineItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type SeatunnelZetaCheckpointSplitBackpressureCardWidgetProps = Static<
  typeof seatunnelZetaCheckpointSplitBackpressureCardPropsSchema
>;

export interface SeatunnelZetaCheckpointSplitBackpressureSummary {
  readonly pipelineCount: number;
  readonly barrierStallOrSplitBrainRiskCount: number;
  readonly maxCheckpointDurationRatioPct: number;
  readonly totalPendingCdcSplits: number;
}

export function computeSeatunnelZetaCheckpointSplitBackpressureSummary(
  pipelines: readonly Static<typeof seatunnelZetaPipelineItemSchema>[],
): SeatunnelZetaCheckpointSplitBackpressureSummary {
  let barrierStallOrSplitBrainRiskCount = 0;
  let maxCheckpointDurationRatioPct = 0;
  let totalPendingCdcSplits = 0;
  for (const p of pipelines) {
    if (
      p.posture === 'checkpoint-barrier-stall-or-localfile-splitbrain-risk' ||
      p.checkpointDurationRatioPct > 85 ||
      p.cdcBinlogLagSec > 300
    ) {
      barrierStallOrSplitBrainRiskCount += 1;
    }
    if (p.checkpointDurationRatioPct > maxCheckpointDurationRatioPct) {
      maxCheckpointDurationRatioPct = p.checkpointDurationRatioPct;
    }
    totalPendingCdcSplits += p.pendingCdcSplits;
  }
  return {
    pipelineCount: pipelines.length,
    barrierStallOrSplitBrainRiskCount,
    maxCheckpointDurationRatioPct,
    totalPendingCdcSplits,
  };
}

export const crossplaneCompositionDriftPostureSchema = Type.Union([
  Type.Literal('pipeline-reconcile-orphan-safe-healthy'),
  Type.Literal('manual-revision-drift-or-qps-watch'),
  Type.Literal('orphan-delete-override-or-finalizer-stall-risk'),
]);

export const crossplaneCompositionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    xrCompositionRevision: Type.String({ minLength: 1, maxLength: 120 }),
    functionPipelineP99Ms: Type.Number({ minimum: 0, maximum: 120000 }),
    pendingDriftManagedResources: Type.Number({ minimum: 0, maximum: 100000 }),
    kubeApiThrottlePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: crossplaneCompositionDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const crossplaneCompositionFunctionPipelineDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    compositions: Type.Array(crossplaneCompositionItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CrossplaneCompositionFunctionPipelineDriftCardWidgetProps = Static<
  typeof crossplaneCompositionFunctionPipelineDriftCardPropsSchema
>;

export interface CrossplaneCompositionFunctionPipelineDriftSummary {
  readonly compositionCount: number;
  readonly orphanOverrideOrFinalizerRiskCount: number;
  readonly maxFunctionPipelineP99Ms: number;
  readonly totalPendingDriftManagedResources: number;
}

export function computeCrossplaneCompositionFunctionPipelineDriftSummary(
  compositions: readonly Static<typeof crossplaneCompositionItemSchema>[],
): CrossplaneCompositionFunctionPipelineDriftSummary {
  let orphanOverrideOrFinalizerRiskCount = 0;
  let maxFunctionPipelineP99Ms = 0;
  let totalPendingDriftManagedResources = 0;
  for (const c of compositions) {
    if (
      c.posture === 'orphan-delete-override-or-finalizer-stall-risk' ||
      c.kubeApiThrottlePct > 25 ||
      c.functionPipelineP99Ms > 5000
    ) {
      orphanOverrideOrFinalizerRiskCount += 1;
    }
    if (c.functionPipelineP99Ms > maxFunctionPipelineP99Ms) {
      maxFunctionPipelineP99Ms = c.functionPipelineP99Ms;
    }
    totalPendingDriftManagedResources += c.pendingDriftManagedResources;
  }
  return {
    compositionCount: compositions.length,
    orphanOverrideOrFinalizerRiskCount,
    maxFunctionPipelineP99Ms,
    totalPendingDriftManagedResources,
  };
}

export const daprActorWorkflowOutboxPostureSchema = Type.Union([
  Type.Literal('placement-drain-outbox-circuit-healthy'),
  Type.Literal('reentrancy-depth-or-halfopen-probe-watch'),
  Type.Literal('placement-stream-reset-or-outbox-backlog-risk'),
]);

export const daprActorWorkflowItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    appActorRuntimeNamespace: Type.String({ minLength: 1, maxLength: 120 }),
    rebalanceDrainDurationSec: Type.Number({ minimum: 0, maximum: 120 }),
    pendingOutboxEvents: Type.Number({ minimum: 0, maximum: 10000000 }),
    halfOpenCircuitBreakers: Type.Number({ minimum: 0, maximum: 10000 }),
    posture: daprActorWorkflowOutboxPostureSchema,
  },
  { additionalProperties: false },
);

export const daprActorPlacementWorkflowOutboxCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    runtimes: Type.Array(daprActorWorkflowItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type DaprActorPlacementWorkflowOutboxCardWidgetProps = Static<
  typeof daprActorPlacementWorkflowOutboxCardPropsSchema
>;

export interface DaprActorPlacementWorkflowOutboxSummary {
  readonly runtimeCount: number;
  readonly placementResetOrOutboxRiskCount: number;
  readonly maxRebalanceDrainDurationSec: number;
  readonly totalPendingOutboxEvents: number;
}

export function computeDaprActorPlacementWorkflowOutboxSummary(
  runtimes: readonly Static<typeof daprActorWorkflowItemSchema>[],
): DaprActorPlacementWorkflowOutboxSummary {
  let placementResetOrOutboxRiskCount = 0;
  let maxRebalanceDrainDurationSec = 0;
  let totalPendingOutboxEvents = 0;
  for (const r of runtimes) {
    if (
      r.posture === 'placement-stream-reset-or-outbox-backlog-risk' ||
      r.rebalanceDrainDurationSec >= 8 ||
      r.pendingOutboxEvents > 5000
    ) {
      placementResetOrOutboxRiskCount += 1;
    }
    if (r.rebalanceDrainDurationSec > maxRebalanceDrainDurationSec) {
      maxRebalanceDrainDurationSec = r.rebalanceDrainDurationSec;
    }
    totalPendingOutboxEvents += r.pendingOutboxEvents;
  }
  return {
    runtimeCount: runtimes.length,
    placementResetOrOutboxRiskCount,
    maxRebalanceDrainDurationSec,
    totalPendingOutboxEvents,
  };
}

export const quickwitTantivySplitPostureSchema = Type.Union([
  Type.Literal('tantivy-split-merge-wal-grace-healthy'),
  Type.Literal('split-maturation-or-cache-miss-watch'),
  Type.Literal('wal-sigkill-truncation-or-merge-backlog-risk'),
]);

export const quickwitTantivyIndexItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    indexSourceQueuePartition: Type.String({ minLength: 1, maxLength: 120 }),
    immatureSplitsCount: Type.Number({ minimum: 0, maximum: 1000000 }),
    ingestDiskQueueUsagePct: Type.Number({ minimum: 0, maximum: 100 }),
    footerFastFieldCacheMissPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: quickwitTantivySplitPostureSchema,
  },
  { additionalProperties: false },
);

export const quickwitTantivySplitIndexerMergeCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    indexes: Type.Array(quickwitTantivyIndexItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type QuickwitTantivySplitIndexerMergeCardWidgetProps = Static<
  typeof quickwitTantivySplitIndexerMergeCardPropsSchema
>;

export interface QuickwitTantivySplitIndexerMergeSummary {
  readonly indexCount: number;
  readonly walTruncationOrMergeBacklogRiskCount: number;
  readonly maxIngestDiskQueueUsagePct: number;
  readonly totalImmatureSplitsCount: number;
}

export function computeQuickwitTantivySplitIndexerMergeSummary(
  indexes: readonly Static<typeof quickwitTantivyIndexItemSchema>[],
): QuickwitTantivySplitIndexerMergeSummary {
  let walTruncationOrMergeBacklogRiskCount = 0;
  let maxIngestDiskQueueUsagePct = 0;
  let totalImmatureSplitsCount = 0;
  for (const idx of indexes) {
    if (
      idx.posture === 'wal-sigkill-truncation-or-merge-backlog-risk' ||
      idx.ingestDiskQueueUsagePct > 85 ||
      idx.immatureSplitsCount > 500
    ) {
      walTruncationOrMergeBacklogRiskCount += 1;
    }
    if (idx.ingestDiskQueueUsagePct > maxIngestDiskQueueUsagePct) {
      maxIngestDiskQueueUsagePct = idx.ingestDiskQueueUsagePct;
    }
    totalImmatureSplitsCount += idx.immatureSplitsCount;
  }
  return {
    indexCount: indexes.length,
    walTruncationOrMergeBacklogRiskCount,
    maxIngestDiskQueueUsagePct,
    totalImmatureSplitsCount,
  };
}

export const seatunnelZetaCheckpointSplitBackpressureCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'seatunnel-zeta-checkpoint-split-backpressure-card',
    dataKind: 'none',
    description:
      'Apache SeaTunnel 2.3.9+ Zeta Engine checkpoint barrier duration/timeout ratio %, pending MySQL CDC splits, and binlog lag seconds backpressure card.',
    propsSchema: seatunnelZetaCheckpointSplitBackpressureCardPropsSchema,
    examples: [
      {
        title: 'Apache SeaTunnel 2.3.9+ Zeta Checkpoint & CDC Split Backpressure Monitor',
        pipelines: [
          {
            id: 'st-1',
            jobClusterPipeline: 'orders-mysql-cdc-to-paimon :: zeta-s3-ckpt',
            checkpointDurationRatioPct: 18.5,
            pendingCdcSplits: 2,
            cdcBinlogLagSec: 4,
            posture: 'zeta-checkpoint-cdc-split-healthy',
          },
        ],
      },
    ],
  };

export const crossplaneCompositionFunctionPipelineDriftCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'crossplane-composition-function-pipeline-drift-card',
    dataKind: 'none',
    description:
      'CNCF Crossplane v1.20/v2.0+ Function Pipeline gRPC P99 latency ms, pending drift Managed Resources, and Kubernetes API rate-limit throttle % card.',
    propsSchema: crossplaneCompositionFunctionPipelineDriftCardPropsSchema,
    examples: [
      {
        title: 'CNCF Crossplane v1.20/v2.0 Function Pipeline & Orphan-Safe Drift Monitor',
        compositions: [
          {
            id: 'xp-1',
            xrCompositionRevision: 'xpostgresqlinstances.db.internal :: rev-14 (Automatic)',
            functionPipelineP99Ms: 145,
            pendingDriftManagedResources: 0,
            kubeApiThrottlePct: 1.2,
            posture: 'pipeline-reconcile-orphan-safe-healthy',
          },
        ],
      },
    ],
  };

export const daprActorPlacementWorkflowOutboxCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'dapr-actor-placement-workflow-outbox-card',
  dataKind: 'none',
  description:
    'CNCF Dapr v1.15+ Actor Placement rebalance drain duration seconds, Transactional Outbox pending events, and half-open Circuit Breaker count card.',
  propsSchema: daprActorPlacementWorkflowOutboxCardPropsSchema,
  examples: [
    {
      title: 'CNCF Dapr v1.15+ Actor Placement Drain & Transactional Outbox Monitor',
      runtimes: [
        {
          id: 'dp-1',
          appActorRuntimeNamespace: 'order-saga-svc/OrderFulfillmentActor :: prod',
          rebalanceDrainDurationSec: 2.1,
          pendingOutboxEvents: 14,
          halfOpenCircuitBreakers: 0,
          posture: 'placement-drain-outbox-circuit-healthy',
        },
      ],
    },
  ],
};

export const quickwitTantivySplitIndexerMergeCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'quickwit-tantivy-split-indexer-merge-card',
  dataKind: 'none',
  description:
    'Quickwit v0.9+ Tantivy object-storage immature splits count, ingest WAL disk queue usage %, and searcher split-footer/fast-field cache miss % card.',
  propsSchema: quickwitTantivySplitIndexerMergeCardPropsSchema,
  examples: [
    {
      title: 'Quickwit v0.9+ Tantivy Object-Storage Split Merge & WAL Queue Monitor',
      indexes: [
        {
          id: 'qw-1',
          indexSourceQueuePartition: 'otel-traces-v0_9 :: s3-stable-log (commit=60s/grace=120s)',
          immatureSplitsCount: 18,
          ingestDiskQueueUsagePct: 24.6,
          footerFastFieldCacheMissPct: 3.1,
          posture: 'tantivy-split-merge-wal-grace-healthy',
        },
      ],
    },
  ],
};

export const seatunnelCrossplaneDaprQuickwitWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    seatunnelZetaCheckpointSplitBackpressureCardWidgetDefinition,
    crossplaneCompositionFunctionPipelineDriftCardWidgetDefinition,
    daprActorPlacementWorkflowOutboxCardWidgetDefinition,
    quickwitTantivySplitIndexerMergeCardWidgetDefinition,
  ];
