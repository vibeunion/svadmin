/**
 * Horizon-46: Pure-Tailwind Generative In-Canvas KafkaPartitionSkewCard, K8sPdbEvictionReadinessCard,
 * OauthTokenScopeAuditCard, and FinopsCommitmentCoverageCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const partitionSkewPostureSchema = Type.Union([
  Type.Literal('balanced'),
  Type.Literal('hot-partition-skew'),
  Type.Literal('urp-critical'),
]);

export const kafkaTopicSkewItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    topicName: Type.String({ minLength: 1, maxLength: 120 }),
    partitionCount: Type.Integer({ minimum: 1 }),
    maxPartitionLag: Type.Integer({ minimum: 0 }),
    medianPartitionLag: Type.Integer({ minimum: 0 }),
    underReplicatedPartitions: Type.Integer({ minimum: 0 }),
    posture: partitionSkewPostureSchema,
  },
  { additionalProperties: false },
);

export const kafkaPartitionSkewCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    topics: Type.Array(kafkaTopicSkewItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const pdbEvictionStatusSchema = Type.Union([
  Type.Literal('drain-safe'),
  Type.Literal('single-pod-margin'),
  Type.Literal('eviction-blocked'),
]);

export const k8sPdbBudgetItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    workloadName: Type.String({ minLength: 1, maxLength: 120 }),
    namespace: Type.String({ minLength: 1, maxLength: 80 }),
    desiredHealthy: Type.Integer({ minimum: 1 }),
    currentHealthy: Type.Integer({ minimum: 0 }),
    disruptionsAllowed: Type.Integer({ minimum: 0 }),
    status: pdbEvictionStatusSchema,
  },
  { additionalProperties: false },
);

export const k8sPdbEvictionReadinessCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    budgets: Type.Array(k8sPdbBudgetItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const oauthScopeRiskSchema = Type.Union([
  Type.Literal('scoped-short-lived'),
  Type.Literal('rotation-recommended'),
  Type.Literal('wildcard-exposed'),
]);

export const oauthClientScopeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clientName: Type.String({ minLength: 1, maxLength: 120 }),
    grantType: Type.String({ minLength: 1, maxLength: 48 }),
    ttlHours: Type.Number({ minimum: 0 }),
    refreshTokenRotated: Type.Boolean(),
    wildcardScopeCount: Type.Integer({ minimum: 0 }),
    risk: oauthScopeRiskSchema,
  },
  { additionalProperties: false },
);

export const oauthTokenScopeAuditCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    clients: Type.Array(oauthClientScopeItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const commitmentGradeSchema = Type.Union([
  Type.Literal('optimal'),
  Type.Literal('under-hedged'),
  Type.Literal('waste-alert'),
]);

export const finopsCommitmentPoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    poolLabel: Type.String({ minLength: 1, maxLength: 120 }),
    committedSpendUsd: Type.Number({ minimum: 0 }),
    totalEligibleSpendUsd: Type.Number({ minimum: 0 }),
    unusedWasteUsd: Type.Number({ minimum: 0 }),
    grade: commitmentGradeSchema,
  },
  { additionalProperties: false },
);

export const finopsCommitmentCoverageCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    currency: Type.Optional(Type.String({ maxLength: 8 })),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(finopsCommitmentPoolItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type KafkaPartitionSkewCardWidgetProps = Static<
  typeof kafkaPartitionSkewCardPropsSchema
>;
export type K8sPdbEvictionReadinessCardWidgetProps = Static<
  typeof k8sPdbEvictionReadinessCardPropsSchema
>;
export type OauthTokenScopeAuditCardWidgetProps = Static<
  typeof oauthTokenScopeAuditCardPropsSchema
>;
export type FinopsCommitmentCoverageCardWidgetProps = Static<
  typeof finopsCommitmentCoverageCardPropsSchema
>;

export interface ComputedKafkaPartitionSkewSummary {
  readonly totalTopics: number;
  readonly skewedOrUrpCount: number;
  readonly totalUnderReplicated: number;
  readonly peakSkewRatio: number;
}

export function computeKafkaPartitionSkewSummary(
  topics: KafkaPartitionSkewCardWidgetProps['topics'],
): ComputedKafkaPartitionSkewSummary {
  let skewedOrUrpCount = 0;
  let totalUnderReplicated = 0;
  let peakSkewRatio = 1;

  for (const t of topics) {
    if (t.posture !== 'balanced' || t.underReplicatedPartitions > 0) {
      skewedOrUrpCount += 1;
    }
    totalUnderReplicated += Math.max(0, Math.trunc(t.underReplicatedPartitions));
    const ratio =
      t.medianPartitionLag > 0
        ? t.maxPartitionLag / t.medianPartitionLag
        : t.maxPartitionLag > 0
          ? t.maxPartitionLag
          : 1;
    if (ratio > peakSkewRatio) peakSkewRatio = ratio;
  }

  return {
    totalTopics: topics.length,
    skewedOrUrpCount,
    totalUnderReplicated,
    peakSkewRatio: Number(peakSkewRatio.toFixed(1)),
  };
}

export interface ComputedK8sPdbEvictionReadinessSummary {
  readonly totalBudgets: number;
  readonly blockedDrainCount: number;
  readonly drainSafeCount: number;
  readonly totalDisruptionsAllowed: number;
}

export function computeK8sPdbEvictionReadinessSummary(
  budgets: K8sPdbEvictionReadinessCardWidgetProps['budgets'],
): ComputedK8sPdbEvictionReadinessSummary {
  let blockedDrainCount = 0;
  let drainSafeCount = 0;
  let totalDisruptionsAllowed = 0;

  for (const b of budgets) {
    if (b.status === 'eviction-blocked' || b.disruptionsAllowed === 0) {
      blockedDrainCount += 1;
    } else if (b.status === 'drain-safe') {
      drainSafeCount += 1;
    }
    totalDisruptionsAllowed += Math.max(0, Math.trunc(b.disruptionsAllowed));
  }

  return {
    totalBudgets: budgets.length,
    blockedDrainCount,
    drainSafeCount,
    totalDisruptionsAllowed,
  };
}

export interface ComputedOauthTokenScopeAuditSummary {
  readonly totalClients: number;
  readonly wildcardExposedCount: number;
  readonly rotationCompliantCount: number;
  readonly maxTtlHours: number;
}

export function computeOauthTokenScopeAuditSummary(
  clients: OauthTokenScopeAuditCardWidgetProps['clients'],
): ComputedOauthTokenScopeAuditSummary {
  let wildcardExposedCount = 0;
  let rotationCompliantCount = 0;
  let maxTtlHours = 0;

  for (const c of clients) {
    if (c.wildcardScopeCount > 0 || c.risk === 'wildcard-exposed') {
      wildcardExposedCount += 1;
    }
    if (c.refreshTokenRotated) {
      rotationCompliantCount += 1;
    }
    if (c.ttlHours > maxTtlHours) maxTtlHours = c.ttlHours;
  }

  return {
    totalClients: clients.length,
    wildcardExposedCount,
    rotationCompliantCount,
    maxTtlHours: Number(maxTtlHours.toFixed(1)),
  };
}

export interface ComputedFinopsCommitmentCoverageSummary {
  readonly totalPools: number;
  readonly aggregateCoveragePercent: number;
  readonly totalCommittedUsd: number;
  readonly totalUnusedWasteUsd: number;
}

export function computeFinopsCommitmentCoverageSummary(
  pools: FinopsCommitmentCoverageCardWidgetProps['pools'],
): ComputedFinopsCommitmentCoverageSummary {
  let totalCommittedUsd = 0;
  let totalEligibleUsd = 0;
  let totalUnusedWasteUsd = 0;

  for (const p of pools) {
    totalCommittedUsd += Math.max(0, p.committedSpendUsd);
    totalEligibleUsd += Math.max(0, p.totalEligibleSpendUsd);
    totalUnusedWasteUsd += Math.max(0, p.unusedWasteUsd);
  }

  const aggregateCoveragePercent =
    totalEligibleUsd > 0
      ? Number(Math.min(100, (totalCommittedUsd / totalEligibleUsd) * 100).toFixed(1))
      : 0;

  return {
    totalPools: pools.length,
    aggregateCoveragePercent,
    totalCommittedUsd: Number(totalCommittedUsd.toFixed(2)),
    totalUnusedWasteUsd: Number(totalUnusedWasteUsd.toFixed(2)),
  };
}

export const partitionPdbOauthCommitmentWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'kafka-partition-skew-card',
    dataKind: 'none',
    propsSchema: kafkaPartitionSkewCardPropsSchema,
    description:
      'Event-streaming broker topic partition consumer lag skew & ISR under-replicated partition health card displaying topic names, partition counts, max vs median partition lag, URP counts, $param topic selection, and actionParam partition rebalance trigger.',
    examples: [
      {
        title: 'Event Stream Partition Skew & ISR Lag Audit',
        param: '$selectedSkewTopicId',
        actionLabel: 'Rebalance Hot Partitions',
        actionParam: '$rebalancePartitionsAction',
        topics: [
          {
            id: 'top-ledger',
            topicName: 'settlement.ledger_commits.v3',
            partitionCount: 32,
            maxPartitionLag: 18400,
            medianPartitionLag: 320,
            underReplicatedPartitions: 0,
            posture: 'hot-partition-skew',
          },
          {
            id: 'top-audit',
            topicName: 'security.audit_trail.v2',
            partitionCount: 16,
            maxPartitionLag: 140,
            medianPartitionLag: 115,
            underReplicatedPartitions: 0,
            posture: 'balanced',
          },
        ],
      },
    ],
  },
  {
    type: 'k8s-pdb-eviction-readiness-card',
    dataKind: 'none',
    propsSchema: k8sPdbEvictionReadinessCardPropsSchema,
    description:
      'Kubernetes PodDisruptionBudget node-drain & rolling-upgrade eviction readiness card displaying workload names, namespaces, desired vs current healthy pods, disruptionsAllowed margin, $param PDB selection, and actionParam safe node-drain remediation trigger.',
    examples: [
      {
        title: 'Kubernetes PDB Node-Drain & Eviction Readiness',
        param: '$selectedPdbWorkloadId',
        actionLabel: 'Unblock Node Drain',
        actionParam: '$unblockPdbDrainAction',
        budgets: [
          {
            id: 'pdb-zk',
            workloadName: 'consensus-quorum-statefulset',
            namespace: 'prod-control-plane',
            desiredHealthy: 3,
            currentHealthy: 3,
            disruptionsAllowed: 0,
            status: 'eviction-blocked',
          },
          {
            id: 'pdb-api',
            workloadName: 'gateway-envoy-ingress',
            namespace: 'prod-edge',
            desiredHealthy: 6,
            currentHealthy: 8,
            disruptionsAllowed: 2,
            status: 'drain-safe',
          },
        ],
      },
    ],
  },
  {
    type: 'oauth-token-scope-audit-card',
    dataKind: 'none',
    propsSchema: oauthTokenScopeAuditCardPropsSchema,
    description:
      'OAuth 2.1 / OIDC service-client & personal access token scope, TTL & refresh-token rotation audit card displaying client names, grant types, token TTL hours, rotation flags, wildcard scope counts, $param client selection, and actionParam over-scoped token revocation trigger.',
    examples: [
      {
        title: 'OAuth 2.1 Token TTL, Rotation & Wildcard Scope Audit',
        param: '$selectedOauthClientId',
        actionLabel: 'Revoke Wildcard Tokens',
        actionParam: '$revokeOverscopedTokensAction',
        clients: [
          {
            id: 'cli-legacy-ci',
            clientName: 'legacy-ci-deploy-bot',
            grantType: 'client_credentials',
            ttlHours: 720,
            refreshTokenRotated: false,
            wildcardScopeCount: 2,
            risk: 'wildcard-exposed',
          },
          {
            id: 'cli-billing-svc',
            clientName: 'billing-webhook-worker',
            grantType: 'jwt-bearer',
            ttlHours: 1,
            refreshTokenRotated: true,
            wildcardScopeCount: 0,
            risk: 'scoped-short-lived',
          },
        ],
      },
    ],
  },
  {
    type: 'finops-commitment-coverage-card',
    dataKind: 'none',
    propsSchema: finopsCommitmentCoverageCardPropsSchema,
    description:
      'Cloud FinOps Reserved Instance & Savings Plan commitment coverage & unused commitment waste card displaying compute/DB/GPU pools, committed vs total eligible spend, unused commitment waste, $param pool selection, and actionParam commitment rebalance trigger.',
    examples: [
      {
        title: 'FinOps Savings Plan & Reserved Instance Coverage',
        currency: '$',
        param: '$selectedCommitmentPoolId',
        actionLabel: 'Rebalance Commitments',
        actionParam: '$rebalanceCommitmentsAction',
        pools: [
          {
            id: 'pool-gpu',
            poolLabel: 'APAC Inference H100 Pool',
            committedSpendUsd: 42000,
            totalEligibleSpendUsd: 46500,
            unusedWasteUsd: 380,
            grade: 'optimal',
          },
          {
            id: 'pool-analytics',
            poolLabel: 'EU Batch Spark Memory Nodes',
            committedSpendUsd: 12000,
            totalEligibleSpendUsd: 31000,
            unusedWasteUsd: 0,
            grade: 'under-hedged',
          },
        ],
      },
    ],
  },
];
