/**
 * Horizon-71: Pure-Tailwind Generative In-Canvas RookcephBluestoreCrushQuorumCard,
 * PulsarBookkeeperEnsembleAckCard, HarborOciCosignImmutabilityCard, and
 * SupersetCelerySqlQueryTimeoutCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const rookcephBluestoreCrushPostureSchema = Type.Union([
  Type.Literal('crush-zone-active-clean-scrubbed'),
  Type.Literal('nearfull-osd-or-backfill-watch'),
  Type.Literal('undersized-pg-or-scrub-inconsistent-risk'),
]);

export const rookcephBluestoreCrushItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterPoolCrushDomain: Type.String({ minLength: 1, maxLength: 120 }),
    undersizedOrDegradedPgs: Type.Integer({ minimum: 0 }),
    maxOsdNearfullUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    scrubInconsistentObjects: Type.Integer({ minimum: 0 }),
    posture: rookcephBluestoreCrushPostureSchema,
  },
  { additionalProperties: false },
);

export const rookcephBluestoreCrushQuorumCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(rookcephBluestoreCrushItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type RookcephBluestoreCrushQuorumCardWidgetProps = Static<
  typeof rookcephBluestoreCrushQuorumCardPropsSchema
>;

export interface RookcephBluestoreCrushQuorumSummary {
  readonly poolCount: number;
  readonly crushOrScrubRiskCount: number;
  readonly totalUndersizedPgs: number;
  readonly maxOsdNearfullUsedPct: number;
}

export function computeRookcephBluestoreCrushQuorumSummary(
  pools: readonly Static<typeof rookcephBluestoreCrushItemSchema>[],
): RookcephBluestoreCrushQuorumSummary {
  let crushOrScrubRiskCount = 0;
  let totalUndersizedPgs = 0;
  let maxOsdNearfullUsedPct = 0;
  for (const p of pools) {
    if (
      p.posture === 'undersized-pg-or-scrub-inconsistent-risk' ||
      p.scrubInconsistentObjects > 0 ||
      p.undersizedOrDegradedPgs >= 8 ||
      p.maxOsdNearfullUsedPct >= 88
    ) {
      crushOrScrubRiskCount += 1;
    }
    totalUndersizedPgs += p.undersizedOrDegradedPgs;
    if (p.maxOsdNearfullUsedPct > maxOsdNearfullUsedPct) {
      maxOsdNearfullUsedPct = p.maxOsdNearfullUsedPct;
    }
  }
  return {
    poolCount: pools.length,
    crushOrScrubRiskCount,
    totalUndersizedPgs,
    maxOsdNearfullUsedPct,
  };
}

export const pulsarBookkeeperEnsembleAckPostureSchema = Type.Union([
  Type.Literal('ensemble-quorum-synced-dedup-clean'),
  Type.Literal('journal-fsync-or-offload-lag-watch'),
  Type.Literal('underreplicated-ledger-or-quota-block-risk'),
]);

export const pulsarBookkeeperEnsembleAckItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tenantNamespaceTopicQuorum: Type.String({ minLength: 1, maxLength: 120 }),
    underReplicatedLedgers: Type.Integer({ minimum: 0 }),
    bookieJournalSyncP99Ms: Type.Number({ minimum: 0 }),
    backlogQuotaUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: pulsarBookkeeperEnsembleAckPostureSchema,
  },
  { additionalProperties: false },
);

export const pulsarBookkeeperEnsembleAckCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    topics: Type.Array(pulsarBookkeeperEnsembleAckItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type PulsarBookkeeperEnsembleAckCardWidgetProps = Static<
  typeof pulsarBookkeeperEnsembleAckCardPropsSchema
>;

export interface PulsarBookkeeperEnsembleAckSummary {
  readonly topicCount: number;
  readonly ledgerOrQuotaRiskCount: number;
  readonly totalUnderReplicatedLedgers: number;
  readonly maxBookieJournalSyncP99Ms: number;
}

export function computePulsarBookkeeperEnsembleAckSummary(
  topics: readonly Static<typeof pulsarBookkeeperEnsembleAckItemSchema>[],
): PulsarBookkeeperEnsembleAckSummary {
  let ledgerOrQuotaRiskCount = 0;
  let totalUnderReplicatedLedgers = 0;
  let maxBookieJournalSyncP99Ms = 0;
  for (const t of topics) {
    if (
      t.posture === 'underreplicated-ledger-or-quota-block-risk' ||
      t.underReplicatedLedgers >= 5 ||
      t.bookieJournalSyncP99Ms >= 80 ||
      t.backlogQuotaUsedPct >= 92
    ) {
      ledgerOrQuotaRiskCount += 1;
    }
    totalUnderReplicatedLedgers += t.underReplicatedLedgers;
    if (t.bookieJournalSyncP99Ms > maxBookieJournalSyncP99Ms) {
      maxBookieJournalSyncP99Ms = t.bookieJournalSyncP99Ms;
    }
  }
  return {
    topicCount: topics.length,
    ledgerOrQuotaRiskCount,
    totalUnderReplicatedLedgers,
    maxBookieJournalSyncP99Ms,
  };
}

export const harborOciCosignImmutabilityPostureSchema = Type.Union([
  Type.Literal('cosign-verified-zero-critical-immutable'),
  Type.Literal('high-cve-fixable-or-gc-backlog-watch'),
  Type.Literal('unsigned-digest-or-critical-cve-pull-risk'),
]);

export const harborOciCosignImmutabilityItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    projectRepositoryDigestTag: Type.String({ minLength: 1, maxLength: 120 }),
    criticalHighCvesCount: Type.Integer({ minimum: 0 }),
    unsignedPullAttemptsCount: Type.Integer({ minimum: 0 }),
    untaggedBlobsGib: Type.Number({ minimum: 0 }),
    posture: harborOciCosignImmutabilityPostureSchema,
  },
  { additionalProperties: false },
);

export const harborOciCosignImmutabilityCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    artifacts: Type.Array(harborOciCosignImmutabilityItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type HarborOciCosignImmutabilityCardWidgetProps = Static<
  typeof harborOciCosignImmutabilityCardPropsSchema
>;

export interface HarborOciCosignImmutabilitySummary {
  readonly artifactCount: number;
  readonly unsignedOrCveRiskCount: number;
  readonly totalCriticalHighCves: number;
  readonly totalUnsignedPullAttempts: number;
}

export function computeHarborOciCosignImmutabilitySummary(
  artifacts: readonly Static<typeof harborOciCosignImmutabilityItemSchema>[],
): HarborOciCosignImmutabilitySummary {
  let unsignedOrCveRiskCount = 0;
  let totalCriticalHighCves = 0;
  let totalUnsignedPullAttempts = 0;
  for (const a of artifacts) {
    if (
      a.posture === 'unsigned-digest-or-critical-cve-pull-risk' ||
      a.criticalHighCvesCount >= 3 ||
      a.unsignedPullAttemptsCount > 0
    ) {
      unsignedOrCveRiskCount += 1;
    }
    totalCriticalHighCves += a.criticalHighCvesCount;
    totalUnsignedPullAttempts += a.unsignedPullAttemptsCount;
  }
  return {
    artifactCount: artifacts.length,
    unsignedOrCveRiskCount,
    totalCriticalHighCves,
    totalUnsignedPullAttempts,
  };
}

export const supersetCelerySqlTimeoutPostureSchema = Type.Union([
  Type.Literal('async-celery-bounded-cache-warm'),
  Type.Literal('worker-queue-or-cache-miss-watch'),
  Type.Literal('sql-timeout-spike-or-worker-starvation-risk'),
]);

export const supersetCelerySqlTimeoutItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    databaseEngineCeleryQueue: Type.String({ minLength: 1, maxLength: 120 }),
    queuedAsyncQueriesCount: Type.Integer({ minimum: 0 }),
    queryExecutionP95Sec: Type.Number({ minimum: 0 }),
    timedOutQueriesPerHour: Type.Integer({ minimum: 0 }),
    posture: supersetCelerySqlTimeoutPostureSchema,
  },
  { additionalProperties: false },
);

export const supersetCelerySqlQueryTimeoutCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    queues: Type.Array(supersetCelerySqlTimeoutItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type SupersetCelerySqlQueryTimeoutCardWidgetProps = Static<
  typeof supersetCelerySqlQueryTimeoutCardPropsSchema
>;

export interface SupersetCelerySqlQueryTimeoutSummary {
  readonly queueCount: number;
  readonly timeoutOrStarvationRiskCount: number;
  readonly totalQueuedAsyncQueries: number;
  readonly maxQueryExecutionP95Sec: number;
}

export function computeSupersetCelerySqlQueryTimeoutSummary(
  queues: readonly Static<typeof supersetCelerySqlTimeoutItemSchema>[],
): SupersetCelerySqlQueryTimeoutSummary {
  let timeoutOrStarvationRiskCount = 0;
  let totalQueuedAsyncQueries = 0;
  let maxQueryExecutionP95Sec = 0;
  for (const q of queues) {
    if (
      q.posture === 'sql-timeout-spike-or-worker-starvation-risk' ||
      q.timedOutQueriesPerHour >= 5 ||
      q.queryExecutionP95Sec >= 120 ||
      q.queuedAsyncQueriesCount >= 64
    ) {
      timeoutOrStarvationRiskCount += 1;
    }
    totalQueuedAsyncQueries += q.queuedAsyncQueriesCount;
    if (q.queryExecutionP95Sec > maxQueryExecutionP95Sec) {
      maxQueryExecutionP95Sec = q.queryExecutionP95Sec;
    }
  }
  return {
    queueCount: queues.length,
    timeoutOrStarvationRiskCount,
    totalQueuedAsyncQueries,
    maxQueryExecutionP95Sec,
  };
}

export const rookcephPulsarHarborSupersetWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'rookceph-bluestore-crush-quorum-card',
      dataKind: 'none',
      description:
        'CNCF Rook-Ceph BlueStore CRUSH failure-domain pool quorum, undersized/degraded PGs, OSD nearfull utilization, and deep-scrub inconsistent object card.',
      propsSchema: rookcephBluestoreCrushQuorumCardPropsSchema,
      examples: [
        {
          title: 'Rook-Ceph CRUSH Quorum & BlueStore Deep-Scrub Health',
          pools: [
            {
              id: 'ceph1',
              clusterPoolCrushDomain: 'ceph-prod :: rbd-nvme-prod (zone 3/2)',
              undersizedOrDegradedPgs: 0,
              maxOsdNearfullUsedPct: 62.4,
              scrubInconsistentObjects: 0,
              posture: 'crush-zone-active-clean-scrubbed',
            },
          ],
        },
      ],
    },
    {
      type: 'pulsar-bookkeeper-ensemble-ack-card',
      dataKind: 'none',
      description:
        'Apache Pulsar & BookKeeper topic ensemble E/Qw/Qa quorum, under-replicated ledgers, Bookie journal fsync p99 latency, and backlog quota card.',
      propsSchema: pulsarBookkeeperEnsembleAckCardPropsSchema,
      examples: [
        {
          title: 'Apache Pulsar BookKeeper Ensemble & Ack Quorum Posture',
          topics: [
            {
              id: 'pul1',
              tenantNamespaceTopicQuorum: 'payments/ledger-events (E=3 Qw=3 Qa=2)',
              underReplicatedLedgers: 0,
              bookieJournalSyncP99Ms: 3.8,
              backlogQuotaUsedPct: 24.5,
              posture: 'ensemble-quorum-synced-dedup-clean',
            },
          ],
        },
      ],
    },
    {
      type: 'harbor-oci-cosign-immutability-card',
      dataKind: 'none',
      description:
        'CNCF Harbor OCI artifact Trivy critical/high CVE gate, Cosign attestation unsigned pull interceptions, and untagged blob GC card.',
      propsSchema: harborOciCosignImmutabilityCardPropsSchema,
      examples: [
        {
          title: 'Harbor OCI Cosign Signature & Vulnerability Gate',
          artifacts: [
            {
              id: 'har1',
              projectRepositoryDigestTag: 'prod-core/payment-gateway:v2.14.0',
              criticalHighCvesCount: 0,
              unsignedPullAttemptsCount: 0,
              untaggedBlobsGib: 4.2,
              posture: 'cosign-verified-zero-critical-immutable',
            },
          ],
        },
      ],
    },
    {
      type: 'superset-celery-sql-query-timeout-card',
      dataKind: 'none',
      description:
        'Apache Superset SQL Lab async Celery worker queue depth, query execution p95 duration, and hourly SQL timeout starvation card.',
      propsSchema: supersetCelerySqlQueryTimeoutCardPropsSchema,
      examples: [
        {
          title: 'Apache Superset Async Celery & SQL Lab Query Posture',
          queues: [
            {
              id: 'sup1',
              databaseEngineCeleryQueue: 'trino-finops :: sql_lab_async_fast',
              queuedAsyncQueriesCount: 4,
              queryExecutionP95Sec: 6.4,
              timedOutQueriesPerHour: 0,
              posture: 'async-celery-bounded-cache-warm',
            },
          ],
        },
      ],
    },
  ];
