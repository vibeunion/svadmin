/**
 * Horizon-43: Pure-Tailwind Generative In-Canvas SupplyChainAttestationCard, QueueDeadLetterCard,
 * TenantQuotaAnomalyCard, and SearchRelevanceBenchCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const slsaLevelSchema = Type.Union([
  Type.Literal('L1'),
  Type.Literal('L2'),
  Type.Literal('L3'),
  Type.Literal('L4'),
]);

export const supplyChainGateStatusSchema = Type.Union([
  Type.Literal('verified'),
  Type.Literal('unsigned'),
  Type.Literal('provenance-mismatch'),
  Type.Literal('policy-blocked'),
]);

export const supplyChainArtifactItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    artifactName: Type.String({ minLength: 1, maxLength: 120 }),
    digestShort: Type.String({ minLength: 6, maxLength: 64 }),
    slsaLevel: slsaLevelSchema,
    signed: Type.Boolean(),
    hermeticBuild: Type.Boolean(),
    provenanceIssuer: Type.String({ minLength: 1, maxLength: 100 }),
    gateStatus: supplyChainGateStatusSchema,
  },
  { additionalProperties: false },
);

export const supplyChainAttestationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    artifacts: Type.Array(supplyChainArtifactItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const dlqFailureClassSchema = Type.Union([
  Type.Literal('schema-decode'),
  Type.Literal('downstream-timeout'),
  Type.Literal('quota-throttled'),
  Type.Literal('idempotency-conflict'),
]);

export const queueDeadLetterItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    queueName: Type.String({ minLength: 1, maxLength: 120 }),
    consumerGroup: Type.String({ minLength: 1, maxLength: 100 }),
    deadLetterCount: Type.Integer({ minimum: 0 }),
    oldestAgeMinutes: Type.Number({ minimum: 0 }),
    failureClass: dlqFailureClassSchema,
    redriveEligible: Type.Boolean(),
  },
  { additionalProperties: false },
);

export const queueDeadLetterCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    queues: Type.Array(queueDeadLetterItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const tenantIsolationPostureSchema = Type.Union([
  Type.Literal('isolated'),
  Type.Literal('throttled'),
  Type.Literal('noisy-alert'),
]);

export const tenantQuotaAnomalyItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tenantName: Type.String({ minLength: 1, maxLength: 100 }),
    tier: Type.Union([
      Type.Literal('enterprise'),
      Type.Literal('growth'),
      Type.Literal('sandbox'),
    ]),
    baselineRps: Type.Number({ minimum: 0.1 }),
    burstRps: Type.Number({ minimum: 0 }),
    throttleRejectPercent: Type.Number({ minimum: 0, maximum: 100 }),
    posture: tenantIsolationPostureSchema,
  },
  { additionalProperties: false },
);

export const tenantQuotaAnomalyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tenants: Type.Array(tenantQuotaAnomalyItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const searchRelevanceVerdictSchema = Type.Union([
  Type.Literal('optimal'),
  Type.Literal('watch'),
  Type.Literal('degraded'),
]);

export const searchRelevanceCohortItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    cohortName: Type.String({ minLength: 1, maxLength: 100 }),
    retrieverMode: Type.Union([
      Type.Literal('hybrid-rrf'),
      Type.Literal('dense-vector'),
      Type.Literal('lexical-bm25'),
      Type.Literal('cross-encoder-rerank'),
    ]),
    ndcgAt10: Type.Number({ minimum: 0, maximum: 1 }),
    mrrAt10: Type.Number({ minimum: 0, maximum: 1 }),
    zeroResultPercent: Type.Number({ minimum: 0, maximum: 100 }),
    latencyP95Ms: Type.Number({ minimum: 0 }),
    verdict: searchRelevanceVerdictSchema,
  },
  { additionalProperties: false },
);

export const searchRelevanceBenchCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    cohorts: Type.Array(searchRelevanceCohortItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type SupplyChainAttestationCardWidgetProps = Static<typeof supplyChainAttestationCardPropsSchema>;
export type QueueDeadLetterCardWidgetProps = Static<typeof queueDeadLetterCardPropsSchema>;
export type TenantQuotaAnomalyCardWidgetProps = Static<typeof tenantQuotaAnomalyCardPropsSchema>;
export type SearchRelevanceBenchCardWidgetProps = Static<typeof searchRelevanceBenchCardPropsSchema>;

export interface ComputedSupplyChainAttestationSummary {
  readonly totalArtifacts: number;
  readonly verifiedCount: number;
  readonly blockedCount: number;
  readonly hermeticPercent: number;
  readonly promotionReady: boolean;
}

export function computeSupplyChainAttestationSummary(
  artifacts: SupplyChainAttestationCardWidgetProps['artifacts'],
): ComputedSupplyChainAttestationSummary {
  let verifiedCount = 0;
  let blockedCount = 0;
  let hermeticCount = 0;

  for (const item of artifacts) {
    if (item.hermeticBuild) hermeticCount += 1;
    if (item.gateStatus === 'verified' && item.signed) {
      verifiedCount += 1;
    } else {
      blockedCount += 1;
    }
  }

  return {
    totalArtifacts: artifacts.length,
    verifiedCount,
    blockedCount,
    hermeticPercent:
      artifacts.length > 0 ? Number(((hermeticCount / artifacts.length) * 100).toFixed(1)) : 100,
    promotionReady: blockedCount === 0 && artifacts.length > 0,
  };
}

export interface ComputedQueueDeadLetterSummary {
  readonly totalQueues: number;
  readonly totalDeadLetters: number;
  readonly redriveableQueues: number;
  readonly maxOldestAgeMinutes: number;
}

export function computeQueueDeadLetterSummary(
  queues: QueueDeadLetterCardWidgetProps['queues'],
): ComputedQueueDeadLetterSummary {
  let totalDeadLetters = 0;
  let redriveableQueues = 0;
  let maxOldestAgeMinutes = 0;

  for (const q of queues) {
    const cnt = Math.max(0, Math.trunc(q.deadLetterCount));
    totalDeadLetters += cnt;
    if (q.redriveEligible && cnt > 0) redriveableQueues += 1;
    if (q.oldestAgeMinutes > maxOldestAgeMinutes) {
      maxOldestAgeMinutes = q.oldestAgeMinutes;
    }
  }

  return {
    totalQueues: queues.length,
    totalDeadLetters,
    redriveableQueues,
    maxOldestAgeMinutes: Number(maxOldestAgeMinutes.toFixed(1)),
  };
}

export interface ComputedTenantQuotaAnomalySummary {
  readonly totalTenants: number;
  readonly noisyAlertCount: number;
  readonly throttledCount: number;
  readonly maxBurstMultiplier: number;
}

export function computeTenantQuotaAnomalySummary(
  tenants: TenantQuotaAnomalyCardWidgetProps['tenants'],
): ComputedTenantQuotaAnomalySummary {
  let noisyAlertCount = 0;
  let throttledCount = 0;
  let maxBurstMultiplier = 0;

  for (const t of tenants) {
    if (t.posture === 'noisy-alert') noisyAlertCount += 1;
    else if (t.posture === 'throttled') throttledCount += 1;
    const base = Math.max(0.1, t.baselineRps);
    const mult = t.burstRps / base;
    if (mult > maxBurstMultiplier) maxBurstMultiplier = mult;
  }

  return {
    totalTenants: tenants.length,
    noisyAlertCount,
    throttledCount,
    maxBurstMultiplier: Number(maxBurstMultiplier.toFixed(2)),
  };
}

export interface ComputedSearchRelevanceBenchSummary {
  readonly totalCohorts: number;
  readonly degradedCount: number;
  readonly avgNdcgAt10: number;
  readonly avgZeroResultPercent: number;
}

export function computeSearchRelevanceBenchSummary(
  cohorts: SearchRelevanceBenchCardWidgetProps['cohorts'],
): ComputedSearchRelevanceBenchSummary {
  let degradedCount = 0;
  let sumNdcg = 0;
  let sumZero = 0;

  for (const c of cohorts) {
    if (c.verdict === 'degraded' || c.ndcgAt10 < 0.7) degradedCount += 1;
    sumNdcg += Math.min(1, Math.max(0, c.ndcgAt10));
    sumZero += Math.min(100, Math.max(0, c.zeroResultPercent));
  }

  return {
    totalCohorts: cohorts.length,
    degradedCount,
    avgNdcgAt10: cohorts.length > 0 ? Number((sumNdcg / cohorts.length).toFixed(3)) : 0,
    avgZeroResultPercent: cohorts.length > 0 ? Number((sumZero / cohorts.length).toFixed(2)) : 0,
  };
}

export const slsaDlqQuotaSearchWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'supply-chain-attestation-card',
    dataKind: 'none',
    propsSchema: supplyChainAttestationCardPropsSchema,
    description:
      'Software supply-chain build provenance & SLSA L1-L4 signature attestation card displaying container/package digests, SLSA levels, OIDC provenance issuers, hermetic build flags, cryptographic signature verification, $param artifact selection, and actionParam release-bundle promotion gate.',
    examples: [
      {
        title: 'SLSA Build Provenance & Signature Gate',
        param: '$selectedArtifactId',
        actionLabel: 'Promote Verified Bundle',
        actionParam: '$promoteBundleAction',
        artifacts: [
          {
            id: 'art-gateway',
            artifactName: 'oci://registry.internal/edge-gateway:v2.19.0',
            digestShort: 'sha256:9f4c2e81b0a7',
            slsaLevel: 'L3',
            signed: true,
            hermeticBuild: true,
            provenanceIssuer: 'oidc://ci.internal/release-workflow',
            gateStatus: 'verified',
          },
          {
            id: 'art-worker',
            artifactName: 'oci://registry.internal/async-indexer:v2.19.0',
            digestShort: 'sha256:3b18a74d5c09',
            slsaLevel: 'L1',
            signed: false,
            hermeticBuild: false,
            provenanceIssuer: 'unverified-local-runner',
            gateStatus: 'unsigned',
          },
        ],
      },
    ],
  },
  {
    type: 'queue-dead-letter-card',
    dataKind: 'none',
    propsSchema: queueDeadLetterCardPropsSchema,
    description:
      'Enterprise event-bus & message-broker dead-letter queue (DLQ) poison-message triage card displaying queue topics, consumer groups, dead-letter backlog counts, oldest message age (minutes), dominant failure classification, $param queue selection, and actionParam batch redrive trigger.',
    examples: [
      {
        title: 'Event-Bus Dead-Letter Queue Triage',
        param: '$selectedDlqId',
        actionLabel: 'Redrive Eligible Batches',
        actionParam: '$dlqRedriveAction',
        queues: [
          {
            id: 'dlq-billing-webhook',
            queueName: 'events.billing.invoice-settled.dlq',
            consumerGroup: 'cg-ledger-writer',
            deadLetterCount: 48,
            oldestAgeMinutes: 34.5,
            failureClass: 'downstream-timeout',
            redriveEligible: true,
          },
          {
            id: 'dlq-audit-ingest',
            queueName: 'events.security.audit-span.dlq',
            consumerGroup: 'cg-compliance-sink',
            deadLetterCount: 12,
            oldestAgeMinutes: 112,
            failureClass: 'schema-decode',
            redriveEligible: false,
          },
        ],
      },
    ],
  },
  {
    type: 'tenant-quota-anomaly-card',
    dataKind: 'none',
    propsSchema: tenantQuotaAnomalyCardPropsSchema,
    description:
      'Multi-tenant noisy-neighbor burst traffic & adaptive rate-limit telemetry card displaying tenant tiers, baseline vs burst RPS, throttle rejection %, isolation posture (isolated/throttled/noisy-alert), $param tenant selection, and actionParam adaptive quota enforcement trigger.',
    examples: [
      {
        title: 'Multi-Tenant Noisy-Neighbor & Quota Telemetry',
        param: '$selectedTenantQuotaId',
        actionLabel: 'Enforce Adaptive Cap',
        actionParam: '$tenantQuotaCapAction',
        tenants: [
          {
            id: 'ten-acme-fin',
            tenantName: 'Global Settlement Corp',
            tier: 'enterprise',
            baselineRps: 420,
            burstRps: 1980,
            throttleRejectPercent: 18.4,
            posture: 'noisy-alert',
          },
          {
            id: 'ten-retail-ops',
            tenantName: 'Pacific Retail Logistics',
            tier: 'growth',
            baselineRps: 150,
            burstRps: 175,
            throttleRejectPercent: 0,
            posture: 'isolated',
          },
        ],
      },
    ],
  },
  {
    type: 'search-relevance-bench-card',
    dataKind: 'none',
    propsSchema: searchRelevanceBenchCardPropsSchema,
    description:
      'Enterprise hybrid lexical + dense vector retrieval relevance benchmark scorecard displaying query evaluation cohorts, retriever modes (hybrid-rrf/dense-vector/lexical-bm25/cross-encoder-rerank), NDCG@10, MRR@10, zero-result rate %, P95 retrieval latency (ms), $param cohort selection, and actionParam reranker tuning trigger.',
    examples: [
      {
        title: 'Hybrid Search & RAG Retrieval Relevance Benchmark',
        param: '$selectedSearchCohortId',
        actionLabel: 'Tune RRF Weights',
        actionParam: '$searchTuneAction',
        cohorts: [
          {
            id: 'coh-policy-exact',
            cohortName: 'Regulatory Clause Exact Lookup',
            retrieverMode: 'cross-encoder-rerank',
            ndcgAt10: 0.912,
            mrrAt10: 0.884,
            zeroResultPercent: 0.6,
            latencyP95Ms: 68,
            verdict: 'optimal',
          },
          {
            id: 'coh-multilingual-longtail',
            cohortName: 'Multilingual Troubleshooting Long-Tail',
            retrieverMode: 'dense-vector',
            ndcgAt10: 0.642,
            mrrAt10: 0.598,
            zeroResultPercent: 8.4,
            latencyP95Ms: 94,
            verdict: 'degraded',
          },
        ],
      },
    ],
  },
];
