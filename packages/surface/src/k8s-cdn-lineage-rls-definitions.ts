/**
 * Horizon-37: Pure-Tailwind Generative In-Canvas K8sWorkloadCard, CdnCacheAnalyticsCard,
 * DataLineageCard, and RowLevelPolicyTable Surface Widgets
 * (reaching 111 Rich / 123 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const k8sWorkloadKindSchema = Type.Union([
  Type.Literal('deployment'),
  Type.Literal('statefulset'),
  Type.Literal('daemonset'),
  Type.Literal('cron-worker'),
]);

export const k8sWorkloadStatusSchema = Type.Union([
  Type.Literal('running'),
  Type.Literal('scaling'),
  Type.Literal('crash-loop'),
  Type.Literal('oom-killed'),
]);

export const k8sWorkloadItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    name: Type.String({ minLength: 1, maxLength: 120 }),
    namespace: Type.String({ minLength: 1, maxLength: 80 }),
    kind: k8sWorkloadKindSchema,
    readyReplicas: Type.Integer({ minimum: 0 }),
    desiredReplicas: Type.Integer({ minimum: 0 }),
    maxReplicas: Type.Integer({ minimum: 1 }),
    cpuPercent: Type.Number({ minimum: 0, maximum: 400 }),
    memoryPercent: Type.Number({ minimum: 0, maximum: 400 }),
    status: k8sWorkloadStatusSchema,
  },
  { additionalProperties: false },
);

export const k8sWorkloadCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    workloads: Type.Array(k8sWorkloadItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const cdnPopStatusSchema = Type.Union([
  Type.Literal('optimal'),
  Type.Literal('cold-cache'),
  Type.Literal('origin-overload'),
]);

export const cdnPopRegionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    popRegion: Type.String({ minLength: 1, maxLength: 96 }),
    hitRatioPercent: Type.Number({ minimum: 0, maximum: 100 }),
    shieldHitPercent: Type.Number({ minimum: 0, maximum: 100 }),
    p95LatencyMs: Type.Number({ minimum: 0 }),
    totalTrafficGb: Type.Number({ minimum: 0 }),
    status: cdnPopStatusSchema,
  },
  { additionalProperties: false },
);

export const cdnCacheAnalyticsCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    regions: Type.Array(cdnPopRegionItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const dataLineageStageSchema = Type.Union([
  Type.Literal('source'),
  Type.Literal('staging'),
  Type.Literal('transform'),
  Type.Literal('mart'),
  Type.Literal('consumer'),
]);

export const dataLineageStatusSchema = Type.Union([
  Type.Literal('fresh'),
  Type.Literal('delayed'),
  Type.Literal('schema-drift'),
  Type.Literal('broken'),
]);

export const dataLineageNodeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    assetName: Type.String({ minLength: 1, maxLength: 140 }),
    stage: dataLineageStageSchema,
    owner: Type.String({ minLength: 1, maxLength: 80 }),
    freshnessLagMinutes: Type.Number({ minimum: 0 }),
    slaMinutes: Type.Number({ minimum: 1 }),
    upstreamCount: Type.Integer({ minimum: 0 }),
    downstreamCount: Type.Integer({ minimum: 0 }),
    status: dataLineageStatusSchema,
  },
  { additionalProperties: false },
);

export const dataLineageCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    nodes: Type.Array(dataLineageNodeItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const rlsCommandSchema = Type.Union([
  Type.Literal('SELECT'),
  Type.Literal('INSERT'),
  Type.Literal('UPDATE'),
  Type.Literal('DELETE'),
  Type.Literal('ALL'),
]);

export const rlsPolicyModeSchema = Type.Union([
  Type.Literal('PERMISSIVE'),
  Type.Literal('RESTRICTIVE'),
]);

export const rlsPolicyStatusSchema = Type.Union([
  Type.Literal('enforced'),
  Type.Literal('permissive-warn'),
  Type.Literal('bypassed'),
  Type.Literal('missing-rls'),
]);

export const rowLevelPolicyItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tableName: Type.String({ minLength: 1, maxLength: 120 }),
    policyName: Type.String({ minLength: 1, maxLength: 120 }),
    command: rlsCommandSchema,
    mode: rlsPolicyModeSchema,
    role: Type.String({ minLength: 1, maxLength: 80 }),
    predicateExcerpt: Type.String({ minLength: 1, maxLength: 200 }),
    status: rlsPolicyStatusSchema,
  },
  { additionalProperties: false },
);

export const rowLevelPolicyTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    policies: Type.Array(rowLevelPolicyItemSchema, { minItems: 1, maxItems: 50 }),
  },
  { additionalProperties: false },
);

export type K8sWorkloadCardWidgetProps = Static<typeof k8sWorkloadCardPropsSchema>;
export type CdnCacheAnalyticsCardWidgetProps = Static<typeof cdnCacheAnalyticsCardPropsSchema>;
export type DataLineageCardWidgetProps = Static<typeof dataLineageCardPropsSchema>;
export type RowLevelPolicyTableWidgetProps = Static<typeof rowLevelPolicyTablePropsSchema>;

export interface ComputedK8sWorkloadSummary {
  readonly totalWorkloads: number;
  readonly healthyCount: number;
  readonly scalingCount: number;
  readonly unhealthyCount: number;
  readonly totalReadyReplicas: number;
  readonly totalDesiredReplicas: number;
  readonly overallReadinessPercent: number;
  readonly maxCpuPercent: number;
}

export function computeK8sWorkloadSummary(
  workloads: K8sWorkloadCardWidgetProps['workloads'],
): ComputedK8sWorkloadSummary {
  let healthyCount = 0;
  let scalingCount = 0;
  let unhealthyCount = 0;
  let totalReadyReplicas = 0;
  let totalDesiredReplicas = 0;
  let maxCpuPercent = 0;

  for (const w of workloads) {
    if (w.status === 'running') healthyCount += 1;
    else if (w.status === 'scaling') scalingCount += 1;
    else unhealthyCount += 1;

    totalReadyReplicas += w.readyReplicas;
    totalDesiredReplicas += w.desiredReplicas;
    if (w.cpuPercent > maxCpuPercent) maxCpuPercent = w.cpuPercent;
  }

  const overallReadinessPercent =
    totalDesiredReplicas > 0
      ? Number(Math.min(100, (totalReadyReplicas / totalDesiredReplicas) * 100).toFixed(1))
      : 100;

  return {
    totalWorkloads: workloads.length,
    healthyCount,
    scalingCount,
    unhealthyCount,
    totalReadyReplicas,
    totalDesiredReplicas,
    overallReadinessPercent,
    maxCpuPercent,
  };
}

export interface ComputedCdnCacheSummary {
  readonly totalRegions: number;
  readonly optimalCount: number;
  readonly degradedCount: number;
  readonly weightedHitRatioPercent: number;
  readonly totalTrafficGb: number;
  readonly totalSavedBandwidthGb: number;
  readonly maxP95LatencyMs: number;
}

export function computeCdnCacheSummary(
  regions: CdnCacheAnalyticsCardWidgetProps['regions'],
): ComputedCdnCacheSummary {
  let optimalCount = 0;
  let degradedCount = 0;
  let totalTrafficGb = 0;
  let weightedHitsGb = 0;
  let maxP95LatencyMs = 0;

  for (const r of regions) {
    if (r.status === 'optimal') optimalCount += 1;
    else degradedCount += 1;

    totalTrafficGb += r.totalTrafficGb;
    weightedHitsGb += r.totalTrafficGb * (r.hitRatioPercent / 100);
    if (r.p95LatencyMs > maxP95LatencyMs) maxP95LatencyMs = r.p95LatencyMs;
  }

  const weightedHitRatioPercent =
    totalTrafficGb > 0
      ? Number(((weightedHitsGb / totalTrafficGb) * 100).toFixed(2))
      : regions.length > 0
        ? Number(
            (
              regions.reduce((acc, item) => acc + item.hitRatioPercent, 0) / regions.length
            ).toFixed(2),
          )
        : 0;

  return {
    totalRegions: regions.length,
    optimalCount,
    degradedCount,
    weightedHitRatioPercent,
    totalTrafficGb: Number(totalTrafficGb.toFixed(2)),
    totalSavedBandwidthGb: Number(weightedHitsGb.toFixed(2)),
    maxP95LatencyMs,
  };
}

export interface ComputedDataLineageSummary {
  readonly totalNodes: number;
  readonly freshCount: number;
  readonly delayedCount: number;
  readonly brokenOrDriftCount: number;
  readonly breachedSlaCount: number;
  readonly maxFreshnessLagMinutes: number;
}

export function computeDataLineageSummary(
  nodes: DataLineageCardWidgetProps['nodes'],
): ComputedDataLineageSummary {
  let freshCount = 0;
  let delayedCount = 0;
  let brokenOrDriftCount = 0;
  let breachedSlaCount = 0;
  let maxFreshnessLagMinutes = 0;

  for (const n of nodes) {
    if (n.status === 'fresh') freshCount += 1;
    else if (n.status === 'delayed') delayedCount += 1;
    else brokenOrDriftCount += 1;

    if (n.freshnessLagMinutes > n.slaMinutes) breachedSlaCount += 1;
    if (n.freshnessLagMinutes > maxFreshnessLagMinutes) {
      maxFreshnessLagMinutes = n.freshnessLagMinutes;
    }
  }

  return {
    totalNodes: nodes.length,
    freshCount,
    delayedCount,
    brokenOrDriftCount,
    breachedSlaCount,
    maxFreshnessLagMinutes,
  };
}

export interface ComputedRowLevelPolicySummary {
  readonly totalPolicies: number;
  readonly enforcedCount: number;
  readonly warnCount: number;
  readonly criticalGapCount: number;
  readonly restrictiveCount: number;
  readonly enforcementCoveragePercent: number;
}

export function computeRowLevelPolicySummary(
  policies: RowLevelPolicyTableWidgetProps['policies'],
): ComputedRowLevelPolicySummary {
  let enforcedCount = 0;
  let warnCount = 0;
  let criticalGapCount = 0;
  let restrictiveCount = 0;

  for (const pol of policies) {
    if (pol.status === 'enforced') enforcedCount += 1;
    else if (pol.status === 'permissive-warn') warnCount += 1;
    else criticalGapCount += 1;

    if (pol.mode === 'RESTRICTIVE') restrictiveCount += 1;
  }

  const enforcementCoveragePercent =
    policies.length > 0 ? Number(((enforcedCount / policies.length) * 100).toFixed(1)) : 0;

  return {
    totalPolicies: policies.length,
    enforcedCount,
    warnCount,
    criticalGapCount,
    restrictiveCount,
    enforcementCoveragePercent,
  };
}

export const k8sCdnLineageRlsWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'k8s-workload-card',
    dataKind: 'none',
    propsSchema: k8sWorkloadCardPropsSchema,
    description:
      'Kubernetes & container workload pod readiness and HPA autoscaling card displaying deployments/statefulsets, ready/desired/max replicas, CPU & memory pressure, pod crash posture, and $param workload selection.',
    examples: [
      {
        title: 'Cluster Workloads & HPA Readiness',
        param: '$selectedWorkloadId',
        workloads: [
          {
            id: 'wk-api-gw',
            name: 'api-gateway-envoy',
            namespace: 'prod-edge',
            kind: 'deployment',
            readyReplicas: 12,
            desiredReplicas: 12,
            maxReplicas: 24,
            cpuPercent: 64,
            memoryPercent: 58,
            status: 'running',
          },
          {
            id: 'wk-reranker',
            name: 'embedding-reranker-worker',
            namespace: 'prod-ai',
            kind: 'statefulset',
            readyReplicas: 2,
            desiredReplicas: 4,
            maxReplicas: 8,
            cpuPercent: 93,
            memoryPercent: 97,
            status: 'oom-killed',
          },
        ],
      },
    ],
  },
  {
    type: 'cdn-cache-analytics-card',
    dataKind: 'none',
    propsSchema: cdnCacheAnalyticsCardPropsSchema,
    description:
      'Edge CDN cache hit ratio, origin shield efficiency, P95 edge latency, and offloaded bandwidth analytics card across regional PoPs with $param cache purge/warm trigger.',
    examples: [
      {
        title: 'Global Edge CDN & Origin Shield Telemetry',
        actionLabel: 'Purge Stale Keys',
        actionParam: '$cdnCacheAction',
        regions: [
          {
            id: 'pop-apne1',
            popRegion: 'Tokyo (NRT)',
            hitRatioPercent: 94.6,
            shieldHitPercent: 98.9,
            p95LatencyMs: 14,
            totalTrafficGb: 1840,
            status: 'optimal',
          },
          {
            id: 'pop-fra1',
            popRegion: 'Frankfurt (FRA)',
            hitRatioPercent: 68.2,
            shieldHitPercent: 84.5,
            p95LatencyMs: 79,
            totalTrafficGb: 620,
            status: 'cold-cache',
          },
        ],
      },
    ],
  },
  {
    type: 'data-lineage-card',
    dataKind: 'none',
    propsSchema: dataLineageCardPropsSchema,
    description:
      'Enterprise data warehouse & lakehouse DAG lineage card displaying source/staging/transform/mart/consumer assets, freshness lag vs SLA minutes, upstream/downstream fanout, schema drift alerts, and $param asset selection.',
    examples: [
      {
        title: 'Revenue Lakehouse Lineage & Freshness SLA',
        param: '$selectedLineageNodeId',
        nodes: [
          {
            id: 'lin-cdc-orders',
            assetName: 'raw.cdc_orders_stream',
            stage: 'source',
            owner: 'data-platform',
            freshnessLagMinutes: 3,
            slaMinutes: 15,
            upstreamCount: 1,
            downstreamCount: 6,
            status: 'fresh',
          },
          {
            id: 'lin-mart-mrr',
            assetName: 'mart.fct_daily_mrr_rollup',
            stage: 'mart',
            owner: 'revops-analytics',
            freshnessLagMinutes: 74,
            slaMinutes: 45,
            upstreamCount: 4,
            downstreamCount: 9,
            status: 'schema-drift',
          },
        ],
      },
    ],
  },
  {
    type: 'row-level-policy-table',
    dataKind: 'none',
    propsSchema: rowLevelPolicyTablePropsSchema,
    description:
      'Database Row-Level Security (RLS) & tenant isolation policy audit matrix displaying table/policy names, SQL commands, PERMISSIVE vs RESTRICTIVE enforcement, predicate excerpts, and $param policy inspection.',
    examples: [
      {
        title: 'Postgres FORCE RLS Policy Governance Matrix',
        param: '$selectedRlsPolicyId',
        policies: [
          {
            id: 'rls-orders-tenant',
            tableName: 'public.tenant_orders',
            policyName: 'tenant_isolation_restrictive',
            command: 'ALL',
            mode: 'RESTRICTIVE',
            role: 'authenticated',
            predicateExcerpt: 'tenant_id = current_setting(\'app.tenant_id\')::uuid',
            status: 'enforced',
          },
          {
            id: 'rls-exports-staging',
            tableName: 'public.export_jobs_staging',
            policyName: 'legacy_read_open',
            command: 'SELECT',
            mode: 'PERMISSIVE',
            role: 'authenticated',
            predicateExcerpt: 'true',
            status: 'bypassed',
          },
        ],
      },
    ],
  },
];
