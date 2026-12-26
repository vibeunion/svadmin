/**
 * Horizon-47: Pure-Tailwind Generative In-Canvas MtlsSpiffeTrustCard, GraphqlQueryComplexityCard,
 * ObjectStorageLifecycleCard, and TenantNoisyNeighborCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const spiffeTrustPostureSchema = Type.Union([
  Type.Literal('verified-strict'),
  Type.Literal('svid-rotation-due'),
  Type.Literal('federation-broken'),
]);

export const mtlsSpiffeWorkloadItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    spiffeId: Type.String({ minLength: 1, maxLength: 180 }),
    trustDomain: Type.String({ minLength: 1, maxLength: 120 }),
    svidTtlMinutes: Type.Integer({ minimum: 0 }),
    bundleAgeHours: Type.Integer({ minimum: 0 }),
    federationHealthy: Type.Boolean(),
    posture: spiffeTrustPostureSchema,
  },
  { additionalProperties: false },
);

export const mtlsSpiffeTrustCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    workloads: Type.Array(mtlsSpiffeWorkloadItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const graphqlComplexityPostureSchema = Type.Union([
  Type.Literal('within-budget'),
  Type.Literal('cost-warning'),
  Type.Literal('depth-rejected'),
]);

export const graphqlOperationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    operationName: Type.String({ minLength: 1, maxLength: 120 }),
    queryDepth: Type.Integer({ minimum: 1 }),
    maxAllowedDepth: Type.Integer({ minimum: 1 }),
    costPoints: Type.Integer({ minimum: 0 }),
    costBudget: Type.Integer({ minimum: 1 }),
    resolverFanout: Type.Integer({ minimum: 1 }),
    posture: graphqlComplexityPostureSchema,
  },
  { additionalProperties: false },
);

export const graphqlQueryComplexityCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    operations: Type.Array(graphqlOperationItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const storageLifecyclePostureSchema = Type.Union([
  Type.Literal('optimized'),
  Type.Literal('tiering-opportunity'),
  Type.Literal('multipart-leak'),
]);

export const objectStorageBucketItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    bucketName: Type.String({ minLength: 1, maxLength: 120 }),
    hotStorageTb: Type.Number({ minimum: 0 }),
    coldEligibleTb: Type.Number({ minimum: 0 }),
    staleMultipartGb: Type.Number({ minimum: 0 }),
    estimatedMonthlySavingsUsd: Type.Number({ minimum: 0 }),
    posture: storageLifecyclePostureSchema,
  },
  { additionalProperties: false },
);

export const objectStorageLifecycleCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    currency: Type.Optional(Type.String({ minLength: 1, maxLength: 8 })),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    buckets: Type.Array(objectStorageBucketItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const tenantNeighborPostureSchema = Type.Union([
  Type.Literal('fair-share'),
  Type.Literal('burst-throttled'),
  Type.Literal('noisy-isolation-needed'),
]);

export const tenantNeighborSliceItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tenantKey: Type.String({ minLength: 1, maxLength: 120 }),
    burstRps: Type.Number({ minimum: 0 }),
    quotaRps: Type.Number({ minimum: 1 }),
    cpuSharePct: Type.Number({ minimum: 0, maximum: 100 }),
    throttleRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: tenantNeighborPostureSchema,
  },
  { additionalProperties: false },
);

export const tenantNoisyNeighborCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tenants: Type.Array(tenantNeighborSliceItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type MtlsSpiffeTrustCardWidgetProps = Static<typeof mtlsSpiffeTrustCardPropsSchema>;
export type GraphqlQueryComplexityCardWidgetProps = Static<
  typeof graphqlQueryComplexityCardPropsSchema
>;
export type ObjectStorageLifecycleCardWidgetProps = Static<
  typeof objectStorageLifecycleCardPropsSchema
>;
export type TenantNoisyNeighborCardWidgetProps = Static<
  typeof tenantNoisyNeighborCardPropsSchema
>;

export interface MtlsSpiffeTrustSummary {
  readonly workloadCount: number;
  readonly strictCount: number;
  readonly rotationDueCount: number;
  readonly brokenFederationCount: number;
  readonly minSvidTtlMinutes: number;
}

export function computeMtlsSpiffeTrustSummary(
  workloads: MtlsSpiffeTrustCardWidgetProps['workloads'],
): MtlsSpiffeTrustSummary {
  let strictCount = 0;
  let rotationDueCount = 0;
  let brokenFederationCount = 0;
  let minSvidTtlMinutes = Number.POSITIVE_INFINITY;

  for (const w of workloads) {
    if (w.posture === 'verified-strict') strictCount += 1;
    else if (w.posture === 'svid-rotation-due') rotationDueCount += 1;
    else brokenFederationCount += 1;
    if (!w.federationHealthy && w.posture !== 'federation-broken') {
      brokenFederationCount += 1;
    }
    if (w.svidTtlMinutes < minSvidTtlMinutes) {
      minSvidTtlMinutes = w.svidTtlMinutes;
    }
  }

  return {
    workloadCount: workloads.length,
    strictCount,
    rotationDueCount,
    brokenFederationCount,
    minSvidTtlMinutes: Number.isFinite(minSvidTtlMinutes) ? minSvidTtlMinutes : 0,
  };
}

export interface GraphqlQueryComplexitySummary {
  readonly operationCount: number;
  readonly withinBudgetCount: number;
  readonly warningCount: number;
  readonly rejectedCount: number;
  readonly maxCostUtilizationPct: number;
}

export function computeGraphqlQueryComplexitySummary(
  operations: GraphqlQueryComplexityCardWidgetProps['operations'],
): GraphqlQueryComplexitySummary {
  let withinBudgetCount = 0;
  let warningCount = 0;
  let rejectedCount = 0;
  let maxCostUtilizationPct = 0;

  for (const op of operations) {
    if (op.posture === 'within-budget') withinBudgetCount += 1;
    else if (op.posture === 'cost-warning') warningCount += 1;
    else rejectedCount += 1;
    const util = op.costBudget > 0 ? (op.costPoints / op.costBudget) * 100 : 0;
    if (util > maxCostUtilizationPct) maxCostUtilizationPct = util;
  }

  return {
    operationCount: operations.length,
    withinBudgetCount,
    warningCount,
    rejectedCount,
    maxCostUtilizationPct: Number(maxCostUtilizationPct.toFixed(1)),
  };
}

export interface ObjectStorageLifecycleSummary {
  readonly bucketCount: number;
  readonly totalHotTb: number;
  readonly totalColdEligibleTb: number;
  readonly totalStaleMultipartGb: number;
  readonly totalMonthlySavingsUsd: number;
  readonly multipartLeakBuckets: number;
}

export function computeObjectStorageLifecycleSummary(
  buckets: ObjectStorageLifecycleCardWidgetProps['buckets'],
): ObjectStorageLifecycleSummary {
  let totalHotTb = 0;
  let totalColdEligibleTb = 0;
  let totalStaleMultipartGb = 0;
  let totalMonthlySavingsUsd = 0;
  let multipartLeakBuckets = 0;

  for (const b of buckets) {
    totalHotTb += b.hotStorageTb;
    totalColdEligibleTb += b.coldEligibleTb;
    totalStaleMultipartGb += b.staleMultipartGb;
    totalMonthlySavingsUsd += b.estimatedMonthlySavingsUsd;
    if (b.posture === 'multipart-leak' || b.staleMultipartGb >= 100) {
      multipartLeakBuckets += 1;
    }
  }

  return {
    bucketCount: buckets.length,
    totalHotTb: Number(totalHotTb.toFixed(2)),
    totalColdEligibleTb: Number(totalColdEligibleTb.toFixed(2)),
    totalStaleMultipartGb: Number(totalStaleMultipartGb.toFixed(1)),
    totalMonthlySavingsUsd: Number(totalMonthlySavingsUsd.toFixed(2)),
    multipartLeakBuckets,
  };
}

export interface TenantNoisyNeighborSummary {
  readonly tenantCount: number;
  readonly noisyCount: number;
  readonly throttledCount: number;
  readonly jainsFairnessIndex: number;
  readonly peakBurstRatio: number;
}

export function computeTenantNoisyNeighborSummary(
  tenants: TenantNoisyNeighborCardWidgetProps['tenants'],
): TenantNoisyNeighborSummary {
  let noisyCount = 0;
  let throttledCount = 0;
  let peakBurstRatio = 0;
  let sumX = 0;
  let sumSqX = 0;

  for (const t of tenants) {
    if (t.posture === 'noisy-isolation-needed') noisyCount += 1;
    else if (t.posture === 'burst-throttled') throttledCount += 1;
    const ratio = t.quotaRps > 0 ? t.burstRps / t.quotaRps : 0;
    if (ratio > peakBurstRatio) peakBurstRatio = ratio;
    const share = Math.max(0, t.cpuSharePct);
    sumX += share;
    sumSqX += share * share;
  }

  const n = tenants.length;
  const jains =
    n > 0 && sumSqX > 0 ? (sumX * sumX) / (n * sumSqX) : n > 0 ? 1 : 0;

  return {
    tenantCount: n,
    noisyCount,
    throttledCount,
    jainsFairnessIndex: Number(Math.min(1, Math.max(0, jains)).toFixed(4)),
    peakBurstRatio: Number(peakBurstRatio.toFixed(2)),
  };
}

export const spiffeGraphqlStorageNeighborWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'mtls-spiffe-trust-card',
      dataKind: 'none',
      propsSchema: mtlsSpiffeTrustCardPropsSchema,
      description:
        'Zero-trust mTLS SPIFFE/SPIRE workload identity & trust-bundle federation audit card displaying SPIFFE IDs, trust domains, X.509-SVID TTL minutes, bundle age hours, federation health, $param workload selection, and actionParam SVID bundle rotation trigger.',
      examples: [
        {
          title: 'Zero-Trust mTLS SPIFFE SVID & Trust-Bundle Health',
          param: '$selectedSpiffeWorkloadId',
          actionLabel: 'Rotate SVID Bundles',
          actionParam: '$rotateSpiffeBundlesAction',
          workloads: [
            {
              id: 'wl-ledger',
              spiffeId: 'spiffe://prod.internal/ns/core/sa/ledger-engine',
              trustDomain: 'prod.internal',
              svidTtlMinutes: 48,
              bundleAgeHours: 6,
              federationHealthy: true,
              posture: 'verified-strict',
            },
            {
              id: 'wl-edge-gw',
              spiffeId: 'spiffe://edge.partner/ns/dmz/sa/ingress-proxy',
              trustDomain: 'edge.partner',
              svidTtlMinutes: 8,
              bundleAgeHours: 76,
              federationHealthy: false,
              posture: 'federation-broken',
            },
          ],
        },
      ],
    },
    {
      type: 'graphql-query-complexity-card',
      dataKind: 'none',
      propsSchema: graphqlQueryComplexityCardPropsSchema,
      description:
        'GraphQL federation gateway query depth, AST cost-budget & N+1 resolver fanout governance card displaying operation names, depth vs max depth, cost points vs budget, resolver fanout, $param operation selection, and actionParam persisted-query enforcement trigger.',
      examples: [
        {
          title: 'GraphQL Gateway Query Depth & Cost Budget Governance',
          param: '$selectedGraphqlOperationId',
          actionLabel: 'Enforce Persisted Queries',
          actionParam: '$enforcePersistedQueriesAction',
          operations: [
            {
              id: 'gql-catalog',
              operationName: 'ListTenantWorkspaces',
              queryDepth: 4,
              maxAllowedDepth: 8,
              costPoints: 180,
              costBudget: 1000,
              resolverFanout: 6,
              posture: 'within-budget',
            },
            {
              id: 'gql-deep-join',
              operationName: 'NestedAuditGraphExport',
              queryDepth: 11,
              maxAllowedDepth: 8,
              costPoints: 1420,
              costBudget: 1000,
              resolverFanout: 94,
              posture: 'depth-rejected',
            },
          ],
        },
      ],
    },
    {
      type: 'object-storage-lifecycle-card',
      dataKind: 'none',
      propsSchema: objectStorageLifecycleCardPropsSchema,
      description:
        'Cloud object-storage hot-to-cold lifecycle tiering & orphaned multipart-upload waste governance card displaying buckets, hot TB, cold-eligible TB, stale multipart GB, monthly savings estimate, $param bucket selection, and actionParam lifecycle policy apply trigger.',
      examples: [
        {
          title: 'Object Storage Tiering & Orphaned Multipart Governance',
          currency: '$',
          param: '$selectedStorageBucketId',
          actionLabel: 'Apply Lifecycle Rules',
          actionParam: '$applyStorageLifecycleAction',
          buckets: [
            {
              id: 'bkt-telemetry',
              bucketName: 'prod-otel-traces-raw',
              hotStorageTb: 84.5,
              coldEligibleTb: 62.0,
              staleMultipartGb: 410,
              estimatedMonthlySavingsUsd: 1480,
              posture: 'multipart-leak',
            },
            {
              id: 'bkt-releases',
              bucketName: 'signed-artifact-bundles',
              hotStorageTb: 12.2,
              coldEligibleTb: 1.4,
              staleMultipartGb: 0,
              estimatedMonthlySavingsUsd: 24,
              posture: 'optimized',
            },
          ],
        },
      ],
    },
    {
      type: 'tenant-noisy-neighbor-card',
      dataKind: 'none',
      propsSchema: tenantNoisyNeighborCardPropsSchema,
      description:
        'Multi-tenant noisy-neighbor burst fairness, CPU share & token-bucket throttle governance card displaying tenant keys, burst vs quota RPS, CPU share %, throttle rate %, Jain fairness index, $param tenant selection, and actionParam dedicated shard isolation trigger.',
      examples: [
        {
          title: 'Multi-Tenant Noisy-Neighbor Fairness & Bulkhead Isolation',
          param: '$selectedNoisyTenantId',
          actionLabel: 'Isolate Bulkhead Shard',
          actionParam: '$isolateNoisyTenantAction',
          tenants: [
            {
              id: 'ten-alpha',
              tenantKey: 'tenant-batch-etl-09',
              burstRps: 4800,
              quotaRps: 1500,
              cpuSharePct: 68.5,
              throttleRatePct: 42.0,
              posture: 'noisy-isolation-needed',
            },
            {
              id: 'ten-core',
              tenantKey: 'tenant-retail-checkout',
              burstRps: 920,
              quotaRps: 1500,
              cpuSharePct: 19.4,
              throttleRatePct: 0,
              posture: 'fair-share',
            },
          ],
        },
      ],
    },
  ];
