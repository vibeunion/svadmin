/**
 * Horizon-67: Pure-Tailwind Generative In-Canvas ExternalSecretsSyncDriftCard,
 * FlinkRocksdbSavepointBarrierCard, CnpgWalArchiveQuorumCard, and
 * CrossplaneCompositionDriftCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const externalSecretsSyncPostureSchema = Type.Union([
  Type.Literal('eso-secret-synced-lease-fresh'),
  Type.Literal('refresh-lag-or-provider-429-watch'),
  Type.Literal('secret-sync-error-or-auth-expired-risk'),
]);

export const externalSecretsSyncItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceSecretStore: Type.String({ minLength: 1, maxLength: 120 }),
    staleSecretAgeMin: Type.Number({ minimum: 0 }),
    failedSyncAttempts: Type.Integer({ minimum: 0 }),
    provider429PerMin: Type.Number({ minimum: 0 }),
    posture: externalSecretsSyncPostureSchema,
  },
  { additionalProperties: false },
);

export const externalSecretsSyncDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    secrets: Type.Array(externalSecretsSyncItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ExternalSecretsSyncDriftCardWidgetProps = Static<
  typeof externalSecretsSyncDriftCardPropsSchema
>;

export interface ExternalSecretsSyncDriftSummary {
  readonly secretCount: number;
  readonly syncRiskCount: number;
  readonly maxStaleAgeMin: number;
  readonly totalFailedSyncs: number;
}

export function computeExternalSecretsSyncDriftSummary(
  secrets: readonly Static<typeof externalSecretsSyncItemSchema>[],
): ExternalSecretsSyncDriftSummary {
  let syncRiskCount = 0;
  let maxStaleAgeMin = 0;
  let totalFailedSyncs = 0;
  for (const s of secrets) {
    if (
      s.posture === 'secret-sync-error-or-auth-expired-risk' ||
      s.failedSyncAttempts > 0 ||
      s.staleSecretAgeMin >= 120
    ) {
      syncRiskCount += 1;
    }
    if (s.staleSecretAgeMin > maxStaleAgeMin) maxStaleAgeMin = s.staleSecretAgeMin;
    totalFailedSyncs += s.failedSyncAttempts;
  }
  return {
    secretCount: secrets.length,
    syncRiskCount,
    maxStaleAgeMin,
    totalFailedSyncs,
  };
}

export const flinkCheckpointPostureSchema = Type.Union([
  Type.Literal('exactly-once-barriers-aligned-healthy'),
  Type.Literal('barrier-skew-or-rocksdb-growth-watch'),
  Type.Literal('checkpoint-timeout-or-backpressure-stall-risk'),
]);

export const flinkCheckpointItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    jobOperatorPipeline: Type.String({ minLength: 1, maxLength: 120 }),
    backpressureRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    failedCheckpoints: Type.Integer({ minimum: 0 }),
    stateSizeGib: Type.Number({ minimum: 0 }),
    posture: flinkCheckpointPostureSchema,
  },
  { additionalProperties: false },
);

export const flinkRocksdbSavepointBarrierCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pipelines: Type.Array(flinkCheckpointItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type FlinkRocksdbSavepointBarrierCardWidgetProps = Static<
  typeof flinkRocksdbSavepointBarrierCardPropsSchema
>;

export interface FlinkRocksdbSavepointBarrierSummary {
  readonly pipelineCount: number;
  readonly stalledRiskCount: number;
  readonly maxBackpressurePct: number;
  readonly totalFailedCheckpoints: number;
}

export function computeFlinkRocksdbSavepointBarrierSummary(
  pipelines: readonly Static<typeof flinkCheckpointItemSchema>[],
): FlinkRocksdbSavepointBarrierSummary {
  let stalledRiskCount = 0;
  let maxBackpressurePct = 0;
  let totalFailedCheckpoints = 0;
  for (const p of pipelines) {
    if (
      p.posture === 'checkpoint-timeout-or-backpressure-stall-risk' ||
      p.failedCheckpoints > 0 ||
      p.backpressureRatioPct >= 80
    ) {
      stalledRiskCount += 1;
    }
    if (p.backpressureRatioPct > maxBackpressurePct) {
      maxBackpressurePct = p.backpressureRatioPct;
    }
    totalFailedCheckpoints += p.failedCheckpoints;
  }
  return {
    pipelineCount: pipelines.length,
    stalledRiskCount,
    maxBackpressurePct,
    totalFailedCheckpoints,
  };
}

export const cnpgWalQuorumPostureSchema = Type.Union([
  Type.Literal('quorum-sync-wal-archived-healthy'),
  Type.Literal('wal-queue-or-replica-replay-watch'),
  Type.Literal('quorum-degraded-or-archive-stalled-risk'),
]);

export const cnpgWalQuorumItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterPrimaryStandby: Type.String({ minLength: 1, maxLength: 120 }),
    walArchiveBacklogFiles: Type.Integer({ minimum: 0 }),
    replayLagMb: Type.Number({ minimum: 0 }),
    syncStandbysReady: Type.Integer({ minimum: 0 }),
    posture: cnpgWalQuorumPostureSchema,
  },
  { additionalProperties: false },
);

export const cnpgWalArchiveQuorumCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    clusters: Type.Array(cnpgWalQuorumItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CnpgWalArchiveQuorumCardWidgetProps = Static<
  typeof cnpgWalArchiveQuorumCardPropsSchema
>;

export interface CnpgWalArchiveQuorumSummary {
  readonly clusterCount: number;
  readonly quorumOrArchiveRiskCount: number;
  readonly totalWalBacklogFiles: number;
  readonly maxReplayLagMb: number;
}

export function computeCnpgWalArchiveQuorumSummary(
  clusters: readonly Static<typeof cnpgWalQuorumItemSchema>[],
): CnpgWalArchiveQuorumSummary {
  let quorumOrArchiveRiskCount = 0;
  let totalWalBacklogFiles = 0;
  let maxReplayLagMb = 0;
  for (const c of clusters) {
    if (
      c.posture === 'quorum-degraded-or-archive-stalled-risk' ||
      c.syncStandbysReady < 1 ||
      c.walArchiveBacklogFiles >= 64
    ) {
      quorumOrArchiveRiskCount += 1;
    }
    totalWalBacklogFiles += c.walArchiveBacklogFiles;
    if (c.replayLagMb > maxReplayLagMb) maxReplayLagMb = c.replayLagMb;
  }
  return {
    clusterCount: clusters.length,
    quorumOrArchiveRiskCount,
    totalWalBacklogFiles,
    maxReplayLagMb,
  };
}

export const crossplaneDriftPostureSchema = Type.Union([
  Type.Literal('composition-synced-managed-ready'),
  Type.Literal('reconcile-backoff-or-patch-watch'),
  Type.Literal('managed-resource-drift-or-orphan-risk'),
]);

export const crossplaneDriftItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    claimCompositionTarget: Type.String({ minLength: 1, maxLength: 120 }),
    driftedManagedResources: Type.Integer({ minimum: 0 }),
    providerApiErrors: Type.Integer({ minimum: 0 }),
    reconcileAgeMin: Type.Number({ minimum: 0 }),
    posture: crossplaneDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const crossplaneCompositionDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    compositions: Type.Array(crossplaneDriftItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CrossplaneCompositionDriftCardWidgetProps = Static<
  typeof crossplaneCompositionDriftCardPropsSchema
>;

export interface CrossplaneCompositionDriftSummary {
  readonly compositionCount: number;
  readonly driftOrErrorRiskCount: number;
  readonly totalDriftedManaged: number;
  readonly totalProviderErrors: number;
}

export function computeCrossplaneCompositionDriftSummary(
  compositions: readonly Static<typeof crossplaneDriftItemSchema>[],
): CrossplaneCompositionDriftSummary {
  let driftOrErrorRiskCount = 0;
  let totalDriftedManaged = 0;
  let totalProviderErrors = 0;
  for (const x of compositions) {
    if (
      x.posture === 'managed-resource-drift-or-orphan-risk' ||
      x.driftedManagedResources > 0 ||
      x.providerApiErrors > 0
    ) {
      driftOrErrorRiskCount += 1;
    }
    totalDriftedManaged += x.driftedManagedResources;
    totalProviderErrors += x.providerApiErrors;
  }
  return {
    compositionCount: compositions.length,
    driftOrErrorRiskCount,
    totalDriftedManaged,
    totalProviderErrors,
  };
}

export const esoFlinkCnpgCrossplaneWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'external-secrets-sync-drift-card',
      dataKind: 'none',
      description:
        'CNCF External Secrets Operator ClusterSecretStore sync lag, vault 429 rate-limit, and failed secret refresh posture card.',
      propsSchema: externalSecretsSyncDriftCardPropsSchema,
      examples: [
        {
          title: 'External Secrets Operator Sync Drift',
          secrets: [
            {
              id: 'eso1',
              namespaceSecretStore: 'payments/db-creds :: vault-prod-cluster-store',
              staleSecretAgeMin: 4,
              failedSyncAttempts: 0,
              provider429PerMin: 0,
              posture: 'eso-secret-synced-lease-fresh',
            },
          ],
        },
      ],
    },
    {
      type: 'flink-rocksdb-savepoint-barrier-card',
      dataKind: 'none',
      description:
        'Apache Flink streaming checkpoint barrier backpressure ratio, checkpoint timeout failures, and RocksDB state growth card.',
      propsSchema: flinkRocksdbSavepointBarrierCardPropsSchema,
      examples: [
        {
          title: 'Apache Flink Checkpoint & Backpressure',
          pipelines: [
            {
              id: 'flk1',
              jobOperatorPipeline: 'payments-fraud-enrichment :: keyed-window-join',
              backpressureRatioPct: 12.5,
              failedCheckpoints: 0,
              stateSizeGib: 48.2,
              posture: 'exactly-once-barriers-aligned-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'cnpg-wal-archive-quorum-card',
      dataKind: 'none',
      description:
        'CloudNativePG HA PostgreSQL synchronous standby quorum readiness, Barman WAL archive backlog, and replica replay lag card.',
      propsSchema: cnpgWalArchiveQuorumCardPropsSchema,
      examples: [
        {
          title: 'CloudNativePG Sync Quorum & WAL Archive',
          clusters: [
            {
              id: 'cnpg1',
              clusterPrimaryStandby: 'pg-ledger-ha-1 -> pg-ledger-ha-2/3',
              walArchiveBacklogFiles: 1,
              replayLagMb: 0.4,
              syncStandbysReady: 2,
              posture: 'quorum-sync-wal-archived-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'crossplane-composition-drift-card',
      dataKind: 'none',
      description:
        'CNCF Crossplane XR/Composition managed-resource reconciliation drift, cloud provider API errors, and orphan risk card.',
      propsSchema: crossplaneCompositionDriftCardPropsSchema,
      examples: [
        {
          title: 'Crossplane Composition Reconciliation Drift',
          compositions: [
            {
              id: 'xp1',
              claimCompositionTarget: 'xpostgresqlinstances.db.internal/prod-core',
              driftedManagedResources: 0,
              providerApiErrors: 0,
              reconcileAgeMin: 2,
              posture: 'composition-synced-managed-ready',
            },
          ],
        },
      ],
    },
  ];
