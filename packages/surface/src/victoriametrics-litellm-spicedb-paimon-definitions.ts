/**
 * Horizon-74: Pure-Tailwind Generative In-Canvas VictoriametricsVmstorageChurnIndexdbCard,
 * LitellmProxyRouterCooldownSpendCard, SpicedbDispatchCacheQuantizationCard, and
 * ApachePaimonChangelogCompactionCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const victoriametricsVmstorageChurnIndexdbPostureSchema = Type.Union([
  Type.Literal('low-churn-indexdb-cached-fast'),
  Type.Literal('elevated-churn-or-indexdb-miss-watch'),
  Type.Literal('high-cardinality-oom-or-slow-insert-risk'),
]);

export const victoriametricsVmstorageChurnIndexdbItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterVmstorageTenantShard: Type.String({ minLength: 1, maxLength: 120 }),
    dailySeriesChurnPct: Type.Number({ minimum: 0, maximum: 100 }),
    indexdbCacheMissPct: Type.Number({ minimum: 0, maximum: 100 }),
    slowInsertsPerMin: Type.Integer({ minimum: 0 }),
    posture: victoriametricsVmstorageChurnIndexdbPostureSchema,
  },
  { additionalProperties: false },
);

export const victoriametricsVmstorageChurnIndexdbCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    clusters: Type.Array(victoriametricsVmstorageChurnIndexdbItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VictoriametricsVmstorageChurnIndexdbCardWidgetProps = Static<
  typeof victoriametricsVmstorageChurnIndexdbCardPropsSchema
>;

export interface VictoriametricsVmstorageChurnIndexdbSummary {
  readonly clusterCount: number;
  readonly churnOrOomRiskCount: number;
  readonly maxDailySeriesChurnPct: number;
  readonly maxIndexdbCacheMissPct: number;
}

export function computeVictoriametricsVmstorageChurnIndexdbSummary(
  clusters: readonly Static<typeof victoriametricsVmstorageChurnIndexdbItemSchema>[],
): VictoriametricsVmstorageChurnIndexdbSummary {
  let churnOrOomRiskCount = 0;
  let maxDailySeriesChurnPct = 0;
  let maxIndexdbCacheMissPct = 0;
  for (const c of clusters) {
    if (
      c.posture === 'high-cardinality-oom-or-slow-insert-risk' ||
      c.dailySeriesChurnPct >= 45 ||
      c.indexdbCacheMissPct >= 35 ||
      c.slowInsertsPerMin >= 120
    ) {
      churnOrOomRiskCount += 1;
    }
    if (c.dailySeriesChurnPct > maxDailySeriesChurnPct) {
      maxDailySeriesChurnPct = c.dailySeriesChurnPct;
    }
    if (c.indexdbCacheMissPct > maxIndexdbCacheMissPct) {
      maxIndexdbCacheMissPct = c.indexdbCacheMissPct;
    }
  }
  return {
    clusterCount: clusters.length,
    churnOrOomRiskCount,
    maxDailySeriesChurnPct,
    maxIndexdbCacheMissPct,
  };
}

export const litellmProxyRouterCooldownSpendPostureSchema = Type.Union([
  Type.Literal('spend-bounded-deployments-healthy'),
  Type.Literal('budget-burn-or-partial-cooldown-watch'),
  Type.Literal('budget-exhaustion-or-all-deployments-cooled-risk'),
]);

export const litellmProxyRouterCooldownSpendItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    routerModelGroupTenant: Type.String({ minLength: 1, maxLength: 120 }),
    dailySpendBurnPct: Type.Number({ minimum: 0, maximum: 200 }),
    cooldownDeploymentsCount: Type.Integer({ minimum: 0 }),
    fallbackLatencyP99Ms: Type.Number({ minimum: 0 }),
    posture: litellmProxyRouterCooldownSpendPostureSchema,
  },
  { additionalProperties: false },
);

export const litellmProxyRouterCooldownSpendCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    routers: Type.Array(litellmProxyRouterCooldownSpendItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type LitellmProxyRouterCooldownSpendCardWidgetProps = Static<
  typeof litellmProxyRouterCooldownSpendCardPropsSchema
>;

export interface LitellmProxyRouterCooldownSpendSummary {
  readonly routerCount: number;
  readonly spendOrCooldownRiskCount: number;
  readonly maxDailySpendBurnPct: number;
  readonly totalCooldownDeployments: number;
}

export function computeLitellmProxyRouterCooldownSpendSummary(
  routers: readonly Static<typeof litellmProxyRouterCooldownSpendItemSchema>[],
): LitellmProxyRouterCooldownSpendSummary {
  let spendOrCooldownRiskCount = 0;
  let maxDailySpendBurnPct = 0;
  let totalCooldownDeployments = 0;
  for (const r of routers) {
    if (
      r.posture === 'budget-exhaustion-or-all-deployments-cooled-risk' ||
      r.dailySpendBurnPct >= 90 ||
      r.cooldownDeploymentsCount >= 3 ||
      r.fallbackLatencyP99Ms >= 8000
    ) {
      spendOrCooldownRiskCount += 1;
    }
    if (r.dailySpendBurnPct > maxDailySpendBurnPct) {
      maxDailySpendBurnPct = r.dailySpendBurnPct;
    }
    totalCooldownDeployments += r.cooldownDeploymentsCount;
  }
  return {
    routerCount: routers.length,
    spendOrCooldownRiskCount,
    maxDailySpendBurnPct,
    totalCooldownDeployments,
  };
}

export const spicedbDispatchCacheQuantizationPostureSchema = Type.Union([
  Type.Literal('high-cache-hit-zedtoken-fenced-fast'),
  Type.Literal('cache-miss-or-quantization-window-watch'),
  Type.Literal('dispatch-storm-or-new-enemy-staleness-risk'),
]);

export const spicedbDispatchCacheQuantizationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceRelationCaveatRoute: Type.String({ minLength: 1, maxLength: 120 }),
    dispatchCacheHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    quantizationStalenessMs: Type.Number({ minimum: 0 }),
    caveatEvalLatencyP99Ms: Type.Number({ minimum: 0 }),
    posture: spicedbDispatchCacheQuantizationPostureSchema,
  },
  { additionalProperties: false },
);

export const spicedbDispatchCacheQuantizationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    namespaces: Type.Array(spicedbDispatchCacheQuantizationItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type SpicedbDispatchCacheQuantizationCardWidgetProps = Static<
  typeof spicedbDispatchCacheQuantizationCardPropsSchema
>;

export interface SpicedbDispatchCacheQuantizationSummary {
  readonly namespaceCount: number;
  readonly dispatchOrStalenessRiskCount: number;
  readonly minDispatchCacheHitPct: number;
  readonly maxCaveatEvalLatencyP99Ms: number;
}

export function computeSpicedbDispatchCacheQuantizationSummary(
  namespaces: readonly Static<typeof spicedbDispatchCacheQuantizationItemSchema>[],
): SpicedbDispatchCacheQuantizationSummary {
  let dispatchOrStalenessRiskCount = 0;
  let minDispatchCacheHitPct = namespaces.length > 0 ? 100 : 0;
  let maxCaveatEvalLatencyP99Ms = 0;
  for (const ns of namespaces) {
    if (
      ns.posture === 'dispatch-storm-or-new-enemy-staleness-risk' ||
      ns.dispatchCacheHitPct < 55 ||
      ns.quantizationStalenessMs >= 30000 ||
      ns.caveatEvalLatencyP99Ms >= 150
    ) {
      dispatchOrStalenessRiskCount += 1;
    }
    if (ns.dispatchCacheHitPct < minDispatchCacheHitPct) {
      minDispatchCacheHitPct = ns.dispatchCacheHitPct;
    }
    if (ns.caveatEvalLatencyP99Ms > maxCaveatEvalLatencyP99Ms) {
      maxCaveatEvalLatencyP99Ms = ns.caveatEvalLatencyP99Ms;
    }
  }
  return {
    namespaceCount: namespaces.length,
    dispatchOrStalenessRiskCount,
    minDispatchCacheHitPct,
    maxCaveatEvalLatencyP99Ms,
  };
}

export const apachePaimonChangelogCompactionPostureSchema = Type.Union([
  Type.Literal('lsm-compacted-lookup-changelog-fresh'),
  Type.Literal('sorted-run-growth-or-changelog-lag-watch'),
  Type.Literal('write-stall-backpressure-or-manifest-bloat-risk'),
]);

export const apachePaimonChangelogCompactionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    catalogDatabasePaimonTable: Type.String({ minLength: 1, maxLength: 120 }),
    lsmSortedRunsCount: Type.Integer({ minimum: 0 }),
    changelogProducerLagSec: Type.Number({ minimum: 0 }),
    smallManifestFilesPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: apachePaimonChangelogCompactionPostureSchema,
  },
  { additionalProperties: false },
);

export const apachePaimonChangelogCompactionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(apachePaimonChangelogCompactionItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ApachePaimonChangelogCompactionCardWidgetProps = Static<
  typeof apachePaimonChangelogCompactionCardPropsSchema
>;

export interface ApachePaimonChangelogCompactionSummary {
  readonly tableCount: number;
  readonly stallOrBloatRiskCount: number;
  readonly maxLsmSortedRunsCount: number;
  readonly maxChangelogProducerLagSec: number;
}

export function computeApachePaimonChangelogCompactionSummary(
  tables: readonly Static<typeof apachePaimonChangelogCompactionItemSchema>[],
): ApachePaimonChangelogCompactionSummary {
  let stallOrBloatRiskCount = 0;
  let maxLsmSortedRunsCount = 0;
  let maxChangelogProducerLagSec = 0;
  for (const t of tables) {
    if (
      t.posture === 'write-stall-backpressure-or-manifest-bloat-risk' ||
      t.lsmSortedRunsCount >= 12 ||
      t.changelogProducerLagSec >= 180 ||
      t.smallManifestFilesPct >= 45
    ) {
      stallOrBloatRiskCount += 1;
    }
    if (t.lsmSortedRunsCount > maxLsmSortedRunsCount) {
      maxLsmSortedRunsCount = t.lsmSortedRunsCount;
    }
    if (t.changelogProducerLagSec > maxChangelogProducerLagSec) {
      maxChangelogProducerLagSec = t.changelogProducerLagSec;
    }
  }
  return {
    tableCount: tables.length,
    stallOrBloatRiskCount,
    maxLsmSortedRunsCount,
    maxChangelogProducerLagSec,
  };
}

export const victoriametricsLitellmSpicedbPaimonWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'victoriametrics-vmstorage-churn-indexdb-card',
      dataKind: 'none',
      description:
        'VictoriaMetrics vmstorage daily time-series churn percentage, indexdb cache miss rate, and slow insert / high-cardinality OOM posture card.',
      propsSchema: victoriametricsVmstorageChurnIndexdbCardPropsSchema,
      examples: [
        {
          title: 'VictoriaMetrics vmstorage Series Churn & IndexDB Cache',
          clusters: [
            {
              id: 'vm1',
              clusterVmstorageTenantShard: 'vmcluster-telemetry-prod :: tenant-1042',
              dailySeriesChurnPct: 7.4,
              indexdbCacheMissPct: 4.1,
              slowInsertsPerMin: 2,
              posture: 'low-churn-indexdb-cached-fast',
            },
          ],
        },
      ],
    },
    {
      type: 'litellm-proxy-router-cooldown-spend-card',
      dataKind: 'none',
      description:
        'LiteLLM AI Gateway model-group daily virtual-key spend burn percentage, cooled-down upstream deployments count, and fallback p99 latency card.',
      propsSchema: litellmProxyRouterCooldownSpendCardPropsSchema,
      examples: [
        {
          title: 'LiteLLM Router Cooldown & Daily Spend Burn',
          routers: [
            {
              id: 'll1',
              routerModelGroupTenant: 'frontier-reasoning-tier :: enterprise-finops',
              dailySpendBurnPct: 42.5,
              cooldownDeploymentsCount: 0,
              fallbackLatencyP99Ms: 1180,
              posture: 'spend-bounded-deployments-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'spicedb-dispatch-cache-quantization-card',
      dataKind: 'none',
      description:
        'AuthZed SpiceDB parallel graph dispatch cache hit percentage, ZedToken quantization staleness window ms, and CEL caveat p99 evaluation latency card.',
      propsSchema: spicedbDispatchCacheQuantizationCardPropsSchema,
      examples: [
        {
          title: 'SpiceDB Dispatch Cache & ZedToken Quantization',
          namespaces: [
            {
              id: 'sp1',
              namespaceRelationCaveatRoute: 'document#view_with_ip_caveat',
              dispatchCacheHitPct: 94.8,
              quantizationStalenessMs: 4200,
              caveatEvalLatencyP99Ms: 5.6,
              posture: 'high-cache-hit-zedtoken-fenced-fast',
            },
          ],
        },
      ],
    },
    {
      type: 'apache-paimon-changelog-compaction-card',
      dataKind: 'none',
      description:
        'Apache Paimon streaming lakehouse LSM sorted-run backlog count, lookup/full-compaction changelog producer lag seconds, and small-manifest bloat card.',
      propsSchema: apachePaimonChangelogCompactionCardPropsSchema,
      examples: [
        {
          title: 'Apache Paimon LSM Compaction & Changelog Lag',
          tables: [
            {
              id: 'pm1',
              catalogDatabasePaimonTable: 'lakehouse_prod.realtime.orders_paimon',
              lsmSortedRunsCount: 3,
              changelogProducerLagSec: 4.5,
              smallManifestFilesPct: 6.8,
              posture: 'lsm-compacted-lookup-changelog-fresh',
            },
          ],
        },
      ],
    },
  ];
