/**
 * Horizon-58: Pure-Tailwind Generative In-Canvas TypesenseShardMemoryDriftCard,
 * BentoMlAdaptiveBatchLatencyCard, ArgoRolloutsCanaryAnalysisCard, and VaultLeaseRenewalDriftCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const typesenseShardPostureSchema = Type.Union([
  Type.Literal('ram-index-headroom-healthy'),
  Type.Literal('out-of-memory-threshold-watch'),
  Type.Literal('write-pause-oom-backpressure-risk'),
]);

export const typesenseShardItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    collectionShard: Type.String({ minLength: 1, maxLength: 120 }),
    ramUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    queuedWriteBatches: Type.Integer({ minimum: 0 }),
    raftPeerLagDocs: Type.Integer({ minimum: 0 }),
    posture: typesenseShardPostureSchema,
  },
  { additionalProperties: false },
);

export const typesenseShardMemoryDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    shards: Type.Array(typesenseShardItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TypesenseShardMemoryDriftCardWidgetProps = Static<
  typeof typesenseShardMemoryDriftCardPropsSchema
>;

export interface TypesenseShardMemorySummary {
  readonly shardCount: number;
  readonly pressuredShardCount: number;
  readonly peakRamUsedPct: number;
  readonly totalQueuedWriteBatches: number;
}

export function computeTypesenseShardMemorySummary(
  shards: readonly TypesenseShardMemoryDriftCardWidgetProps['shards'][number][],
): TypesenseShardMemorySummary {
  let pressuredShardCount = 0;
  let peakRamUsedPct = 0;
  let totalQueuedWriteBatches = 0;
  for (const sh of shards) {
    if (sh.posture !== 'ram-index-headroom-healthy') pressuredShardCount += 1;
    if (sh.ramUsedPct > peakRamUsedPct) peakRamUsedPct = sh.ramUsedPct;
    totalQueuedWriteBatches += sh.queuedWriteBatches;
  }
  return {
    shardCount: shards.length,
    pressuredShardCount,
    peakRamUsedPct: Number(peakRamUsedPct.toFixed(1)),
    totalQueuedWriteBatches,
  };
}

export const bentoBatchPostureSchema = Type.Union([
  Type.Literal('adaptive-window-optimal'),
  Type.Literal('max-latency-padding-watch'),
  Type.Literal('cork-timeout-shedding-risk'),
]);

export const bentoRunnerItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    runnerService: Type.String({ minLength: 1, maxLength: 120 }),
    p99BatchWaitMs: Type.Number({ minimum: 0 }),
    effectiveBatchSize: Type.Number({ minimum: 0 }),
    shedRequestsPerMin: Type.Number({ minimum: 0 }),
    posture: bentoBatchPostureSchema,
  },
  { additionalProperties: false },
);

export const bentoMlAdaptiveBatchLatencyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    runners: Type.Array(bentoRunnerItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type BentoMlAdaptiveBatchLatencyCardWidgetProps = Static<
  typeof bentoMlAdaptiveBatchLatencyCardPropsSchema
>;

export interface BentoMlAdaptiveBatchSummary {
  readonly runnerCount: number;
  readonly sheddingRunnerCount: number;
  readonly peakBatchWaitMs: number;
  readonly totalShedPerMin: number;
}

export function computeBentoMlAdaptiveBatchSummary(
  runners: readonly BentoMlAdaptiveBatchLatencyCardWidgetProps['runners'][number][],
): BentoMlAdaptiveBatchSummary {
  let sheddingRunnerCount = 0;
  let peakBatchWaitMs = 0;
  let totalShedPerMin = 0;
  for (const r of runners) {
    if (r.posture !== 'adaptive-window-optimal') sheddingRunnerCount += 1;
    if (r.p99BatchWaitMs > peakBatchWaitMs) peakBatchWaitMs = r.p99BatchWaitMs;
    totalShedPerMin += r.shedRequestsPerMin;
  }
  return {
    runnerCount: runners.length,
    sheddingRunnerCount,
    peakBatchWaitMs: Number(peakBatchWaitMs.toFixed(1)),
    totalShedPerMin: Number(totalShedPerMin.toFixed(1)),
  };
}

export const argoCanaryPostureSchema = Type.Union([
  Type.Literal('canary-analysis-slo-verified'),
  Type.Literal('inconclusive-metric-pause-watch'),
  Type.Literal('error-budget-abort-rollback-risk'),
]);

export const argoRolloutItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    rolloutName: Type.String({ minLength: 1, maxLength: 120 }),
    canaryWeightPct: Type.Number({ minimum: 0, maximum: 100 }),
    failedAnalysisRuns: Type.Integer({ minimum: 0 }),
    errorRateDeltaPct: Type.Number({ minimum: 0 }),
    posture: argoCanaryPostureSchema,
  },
  { additionalProperties: false },
);

export const argoRolloutsCanaryAnalysisCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    rollouts: Type.Array(argoRolloutItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ArgoRolloutsCanaryAnalysisCardWidgetProps = Static<
  typeof argoRolloutsCanaryAnalysisCardPropsSchema
>;

export interface ArgoRolloutsCanarySummary {
  readonly rolloutCount: number;
  readonly pausedOrAbortedCount: number;
  readonly totalFailedAnalysisRuns: number;
  readonly peakErrorRateDeltaPct: number;
}

export function computeArgoRolloutsCanarySummary(
  rollouts: readonly ArgoRolloutsCanaryAnalysisCardWidgetProps['rollouts'][number][],
): ArgoRolloutsCanarySummary {
  let pausedOrAbortedCount = 0;
  let totalFailedAnalysisRuns = 0;
  let peakErrorRateDeltaPct = 0;
  for (const ro of rollouts) {
    if (ro.posture !== 'canary-analysis-slo-verified') {
      pausedOrAbortedCount += 1;
    }
    totalFailedAnalysisRuns += ro.failedAnalysisRuns;
    if (ro.errorRateDeltaPct > peakErrorRateDeltaPct) {
      peakErrorRateDeltaPct = ro.errorRateDeltaPct;
    }
  }
  return {
    rolloutCount: rollouts.length,
    pausedOrAbortedCount,
    totalFailedAnalysisRuns,
    peakErrorRateDeltaPct: Number(peakErrorRateDeltaPct.toFixed(2)),
  };
}

export const vaultLeaseDriftPostureSchema = Type.Union([
  Type.Literal('dynamic-lease-auto-renewed'),
  Type.Literal('max-ttl-horizon-approaching-watch'),
  Type.Literal('revocation-queue-or-expired-lease-risk'),
]);

export const vaultLeaseDriftItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    secretEngineMount: Type.String({ minLength: 1, maxLength: 120 }),
    remainingTtlSec: Type.Integer({ minimum: 0 }),
    pendingRevocations: Type.Integer({ minimum: 0 }),
    renewalJitterOk: Type.Boolean(),
    posture: vaultLeaseDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const vaultLeaseRenewalDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    mounts: Type.Array(vaultLeaseDriftItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VaultLeaseRenewalDriftCardWidgetProps = Static<
  typeof vaultLeaseRenewalDriftCardPropsSchema
>;

export interface VaultLeaseRenewalDriftSummary {
  readonly mountCount: number;
  readonly riskMountCount: number;
  readonly minRemainingTtlSec: number;
  readonly totalPendingRevocations: number;
}

export function computeVaultLeaseRenewalDriftSummary(
  mounts: readonly VaultLeaseRenewalDriftCardWidgetProps['mounts'][number][],
): VaultLeaseRenewalDriftSummary {
  let riskMountCount = 0;
  let minRemainingTtlSec = mounts.length > 0 ? Number.POSITIVE_INFINITY : 0;
  let totalPendingRevocations = 0;
  for (const m of mounts) {
    if (m.posture !== 'dynamic-lease-auto-renewed') riskMountCount += 1;
    if (m.remainingTtlSec < minRemainingTtlSec) {
      minRemainingTtlSec = m.remainingTtlSec;
    }
    totalPendingRevocations += m.pendingRevocations;
  }
  return {
    mountCount: mounts.length,
    riskMountCount,
    minRemainingTtlSec: Number.isFinite(minRemainingTtlSec)
      ? minRemainingTtlSec
      : 0,
    totalPendingRevocations,
  };
}

export const typesenseShardMemoryDriftCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'typesense-shard-memory-drift-card',
    dataKind: 'none',
    description:
      'Monitors Typesense in-memory search shard RAM watermark %, queued write batches, and Raft peer document lag.',
    propsSchema: typesenseShardMemoryDriftCardPropsSchema,
    examples: [
      {
        title: 'Typesense In-Memory Search Shards',
        shards: [
          {
            id: 'ts1',
            collectionShard: 'products_v5/shard-03',
            ramUsedPct: 91.4,
            queuedWriteBatches: 38,
            raftPeerLagDocs: 1420,
            posture: 'write-pause-oom-backpressure-risk',
          },
        ],
      },
    ],
  };

export const bentoMlAdaptiveBatchLatencyCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'bentoml-adaptive-batch-latency-card',
    dataKind: 'none',
    description:
      'Tracks BentoML adaptive batching runner P99 cork wait latency, effective batch size, and load-shedding rejections.',
    propsSchema: bentoMlAdaptiveBatchLatencyCardPropsSchema,
    examples: [
      {
        title: 'BentoML Adaptive Batching Runners',
        runners: [
          {
            id: 'bm1',
            runnerService: 'colbert-embedder-v2/runner-0',
            p99BatchWaitMs: 16.5,
            effectiveBatchSize: 28.4,
            shedRequestsPerMin: 0,
            posture: 'adaptive-window-optimal',
          },
        ],
      },
    ],
  };

export const argoRolloutsCanaryAnalysisCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'argo-rollouts-canary-analysis-card',
    dataKind: 'none',
    description:
      'Audits CNCF Argo Rollouts progressive delivery canary traffic weight %, failed AnalysisRuns, and error-rate delta vs stable.',
    propsSchema: argoRolloutsCanaryAnalysisCardPropsSchema,
    examples: [
      {
        title: 'Argo Rollouts Progressive Delivery',
        rollouts: [
          {
            id: 'ar1',
            rolloutName: 'checkout-ledger-gateway',
            canaryWeightPct: 25,
            failedAnalysisRuns: 2,
            errorRateDeltaPct: 1.85,
            posture: 'error-budget-abort-rollback-risk',
          },
        ],
      },
    ],
  };

export const vaultLeaseRenewalDriftCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'vault-lease-renewal-drift-card',
    dataKind: 'none',
    description:
      'Monitors Vault / OpenBao dynamic secret engine remaining lease TTL, revocation queue backlog, and renewal jitter compliance.',
    propsSchema: vaultLeaseRenewalDriftCardPropsSchema,
    examples: [
      {
        title: 'Vault Dynamic Secret Leases',
        mounts: [
          {
            id: 'vl1',
            secretEngineMount: 'database/creds/pg-ledger-rw',
            remainingTtlSec: 1840,
            pendingRevocations: 0,
            renewalJitterOk: true,
            posture: 'dynamic-lease-auto-renewed',
          },
        ],
      },
    ],
  };

export const typesenseBentoArgoVaultWidgetDefinitions = [
  typesenseShardMemoryDriftCardWidgetDefinition,
  bentoMlAdaptiveBatchLatencyCardWidgetDefinition,
  argoRolloutsCanaryAnalysisCardWidgetDefinition,
  vaultLeaseRenewalDriftCardWidgetDefinition,
] as const;
