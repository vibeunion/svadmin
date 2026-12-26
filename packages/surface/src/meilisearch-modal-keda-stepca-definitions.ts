/**
 * Horizon-59: Pure-Tailwind Generative In-Canvas MeilisearchIndexerTaskLagCard,
 * ModalContainerColdStartCard, KedaScaledObjectLagCard, and StepcaAcmeRenewalDriftCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const meilisearchTaskLagPostureSchema = Type.Union([
  Type.Literal('autobatch-queue-drained'),
  Type.Literal('lmdb-mmap-compaction-watch'),
  Type.Literal('enqueued-backlog-stall-risk'),
]);

export const meilisearchTaskLagItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    indexUid: Type.String({ minLength: 1, maxLength: 120 }),
    enqueuedTasks: Type.Integer({ minimum: 0 }),
    oldestTaskAgeSec: Type.Number({ minimum: 0 }),
    lmdbUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: meilisearchTaskLagPostureSchema,
  },
  { additionalProperties: false },
);

export const meilisearchIndexerTaskLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    indexes: Type.Array(meilisearchTaskLagItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type MeilisearchIndexerTaskLagCardWidgetProps = Static<
  typeof meilisearchIndexerTaskLagCardPropsSchema
>;

export interface MeilisearchIndexerTaskSummary {
  readonly indexCount: number;
  readonly stalledIndexCount: number;
  readonly totalEnqueuedTasks: number;
  readonly peakOldestTaskAgeSec: number;
}

export function computeMeilisearchIndexerTaskSummary(
  indexes: readonly MeilisearchIndexerTaskLagCardWidgetProps['indexes'][number][],
): MeilisearchIndexerTaskSummary {
  let stalledIndexCount = 0;
  let totalEnqueuedTasks = 0;
  let peakOldestTaskAgeSec = 0;
  for (const idx of indexes) {
    if (idx.posture !== 'autobatch-queue-drained') stalledIndexCount += 1;
    totalEnqueuedTasks += idx.enqueuedTasks;
    if (idx.oldestTaskAgeSec > peakOldestTaskAgeSec) {
      peakOldestTaskAgeSec = idx.oldestTaskAgeSec;
    }
  }
  return {
    indexCount: indexes.length,
    stalledIndexCount,
    totalEnqueuedTasks,
    peakOldestTaskAgeSec: Number(peakOldestTaskAgeSec.toFixed(1)),
  };
}

export const modalColdStartPostureSchema = Type.Union([
  Type.Literal('memory-snapshot-warm-pool'),
  Type.Literal('image-layer-hydrate-watch'),
  Type.Literal('gpu-quota-cold-boot-spike-risk'),
]);

export const modalColdStartPoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    functionPool: Type.String({ minLength: 1, maxLength: 120 }),
    p95ColdStartMs: Type.Number({ minimum: 0 }),
    warmBufferContainers: Type.Integer({ minimum: 0 }),
    snapshotRestoreHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: modalColdStartPostureSchema,
  },
  { additionalProperties: false },
);

export const modalContainerColdStartCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(modalColdStartPoolItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ModalContainerColdStartCardWidgetProps = Static<
  typeof modalContainerColdStartCardPropsSchema
>;

export interface ModalContainerColdStartSummary {
  readonly poolCount: number;
  readonly coldSpikePoolCount: number;
  readonly peakColdStartMs: number;
  readonly totalWarmBufferContainers: number;
}

export function computeModalContainerColdStartSummary(
  pools: readonly ModalContainerColdStartCardWidgetProps['pools'][number][],
): ModalContainerColdStartSummary {
  let coldSpikePoolCount = 0;
  let peakColdStartMs = 0;
  let totalWarmBufferContainers = 0;
  for (const pl of pools) {
    if (pl.posture !== 'memory-snapshot-warm-pool') coldSpikePoolCount += 1;
    if (pl.p95ColdStartMs > peakColdStartMs) {
      peakColdStartMs = pl.p95ColdStartMs;
    }
    totalWarmBufferContainers += pl.warmBufferContainers;
  }
  return {
    poolCount: pools.length,
    coldSpikePoolCount,
    peakColdStartMs: Number(peakColdStartMs.toFixed(1)),
    totalWarmBufferContainers,
  };
}

export const kedaScalerLagPostureSchema = Type.Union([
  Type.Literal('event-scaler-proportional'),
  Type.Literal('cooldown-thrash-or-fallback-watch'),
  Type.Literal('max-replica-ceiling-backlog-risk'),
]);

export const kedaScaledObjectItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    scaledObjectName: Type.String({ minLength: 1, maxLength: 120 }),
    triggerLagMetric: Type.Number({ minimum: 0 }),
    activeReplicas: Type.Integer({ minimum: 0 }),
    maxReplicaCount: Type.Integer({ minimum: 1 }),
    posture: kedaScalerLagPostureSchema,
  },
  { additionalProperties: false },
);

export const kedaScaledObjectLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    scalers: Type.Array(kedaScaledObjectItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KedaScaledObjectLagCardWidgetProps = Static<
  typeof kedaScaledObjectLagCardPropsSchema
>;

export interface KedaScaledObjectLagSummary {
  readonly scalerCount: number;
  readonly saturatedScalerCount: number;
  readonly peakTriggerLag: number;
  readonly totalActiveReplicas: number;
}

export function computeKedaScaledObjectLagSummary(
  scalers: readonly KedaScaledObjectLagCardWidgetProps['scalers'][number][],
): KedaScaledObjectLagSummary {
  let saturatedScalerCount = 0;
  let peakTriggerLag = 0;
  let totalActiveReplicas = 0;
  for (const sc of scalers) {
    if (sc.posture !== 'event-scaler-proportional') saturatedScalerCount += 1;
    if (sc.triggerLagMetric > peakTriggerLag) {
      peakTriggerLag = sc.triggerLagMetric;
    }
    totalActiveReplicas += sc.activeReplicas;
  }
  return {
    scalerCount: scalers.length,
    saturatedScalerCount,
    peakTriggerLag: Number(peakTriggerLag.toFixed(1)),
    totalActiveReplicas,
  };
}

export const stepcaAcmeDriftPostureSchema = Type.Union([
  Type.Literal('short-lived-mtls-auto-rotated'),
  Type.Literal('ari-window-challenge-watch'),
  Type.Literal('acme-order-fail-or-expiry-imminent-risk'),
]);

export const stepcaAcmeAuthorityItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    provisionerName: Type.String({ minLength: 1, maxLength: 120 }),
    minCertRemainingHours: Type.Number({ minimum: 0 }),
    failedAcmeOrders1h: Type.Integer({ minimum: 0 }),
    ocspStaplingHealthy: Type.Boolean(),
    posture: stepcaAcmeDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const stepcaAcmeRenewalDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    provisioners: Type.Array(stepcaAcmeAuthorityItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type StepcaAcmeRenewalDriftCardWidgetProps = Static<
  typeof stepcaAcmeRenewalDriftCardPropsSchema
>;

export interface StepcaAcmeRenewalDriftSummary {
  readonly provisionerCount: number;
  readonly riskProvisionerCount: number;
  readonly minCertRemainingHours: number;
  readonly totalFailedAcmeOrders1h: number;
}

export function computeStepcaAcmeRenewalDriftSummary(
  provisioners: readonly StepcaAcmeRenewalDriftCardWidgetProps['provisioners'][number][],
): StepcaAcmeRenewalDriftSummary {
  let riskProvisionerCount = 0;
  let minCertRemainingHours =
    provisioners.length > 0 ? Number.POSITIVE_INFINITY : 0;
  let totalFailedAcmeOrders1h = 0;
  for (const pv of provisioners) {
    if (pv.posture !== 'short-lived-mtls-auto-rotated') {
      riskProvisionerCount += 1;
    }
    if (pv.minCertRemainingHours < minCertRemainingHours) {
      minCertRemainingHours = pv.minCertRemainingHours;
    }
    totalFailedAcmeOrders1h += pv.failedAcmeOrders1h;
  }
  return {
    provisionerCount: provisioners.length,
    riskProvisionerCount,
    minCertRemainingHours: Number.isFinite(minCertRemainingHours)
      ? Number(minCertRemainingHours.toFixed(1))
      : 0,
    totalFailedAcmeOrders1h,
  };
}

export const meilisearchIndexerTaskLagCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'meilisearch-indexer-task-lag-card',
    dataKind: 'none',
    description:
      'Monitors Meilisearch auto-batching indexer enqueued task backlog, oldest task age seconds, and LMDB memory-map utilization %.',
    propsSchema: meilisearchIndexerTaskLagCardPropsSchema,
    examples: [
      {
        title: 'Meilisearch Auto-Batch Indexers',
        indexes: [
          {
            id: 'ms1',
            indexUid: 'orders_hybrid_v4',
            enqueuedTasks: 1420,
            oldestTaskAgeSec: 185.4,
            lmdbUsedPct: 89.2,
            posture: 'enqueued-backlog-stall-risk',
          },
        ],
      },
    ],
  };

export const modalContainerColdStartCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'modal-container-cold-start-card',
    dataKind: 'none',
    description:
      'Tracks serverless GPU container pool P95 cold-start latency ms, warm buffer replicas, and memory-snapshot restore hit %.',
    propsSchema: modalContainerColdStartCardPropsSchema,
    examples: [
      {
        title: 'Serverless GPU Cold-Start Pools',
        pools: [
          {
            id: 'md1',
            functionPool: 'whisper-v3-turbo/h100-pool',
            p95ColdStartMs: 740.0,
            warmBufferContainers: 3,
            snapshotRestoreHitPct: 96.5,
            posture: 'memory-snapshot-warm-pool',
          },
        ],
      },
    ],
  };

export const kedaScaledObjectLagCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'keda-scaled-object-lag-card',
    dataKind: 'none',
    description:
      'Audits CNCF KEDA ScaledObject event-trigger lag metric, active vs max replica ceiling saturation, and fallback posture.',
    propsSchema: kedaScaledObjectLagCardPropsSchema,
    examples: [
      {
        title: 'KEDA Event-Driven Autoscalers',
        scalers: [
          {
            id: 'kd1',
            scaledObjectName: 'settlement-kafka-consumer',
            triggerLagMetric: 14800,
            activeReplicas: 32,
            maxReplicaCount: 32,
            posture: 'max-replica-ceiling-backlog-risk',
          },
        ],
      },
    ],
  };

export const stepcaAcmeRenewalDriftCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'stepca-acme-renewal-drift-card',
    dataKind: 'none',
    description:
      'Monitors internal step-ca ACME / Workload mTLS certificate authority remaining lifetime hours, failed ACME orders, and OCSP stapling health.',
    propsSchema: stepcaAcmeRenewalDriftCardPropsSchema,
    examples: [
      {
        title: 'Internal ACME mTLS Provisioners',
        provisioners: [
          {
            id: 'sc1',
            provisionerName: 'mesh-workload-acme-ca',
            minCertRemainingHours: 14.5,
            failedAcmeOrders1h: 0,
            ocspStaplingHealthy: true,
            posture: 'short-lived-mtls-auto-rotated',
          },
        ],
      },
    ],
  };

export const meilisearchModalKedaStepcaWidgetDefinitions = [
  meilisearchIndexerTaskLagCardWidgetDefinition,
  modalContainerColdStartCardWidgetDefinition,
  kedaScaledObjectLagCardWidgetDefinition,
  stepcaAcmeRenewalDriftCardWidgetDefinition,
] as const;
