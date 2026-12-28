/**
 * Horizon-65: Pure-Tailwind Generative In-Canvas ArgocdApplicationSyncDriftCard,
 * VitessShardTabletReplicationCard, LinkerdServiceProfileBudgetCard, and
 * RayClusterAutoscalerSpillCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const argoCdSyncDriftPostureSchema = Type.Union([
  Type.Literal('synced-healthy-prune-clean'),
  Type.Literal('out-of-sync-self-heal-watch'),
  Type.Literal('degraded-hook-failed-or-prune-blocked-risk'),
]);

export const argoCdSyncDriftItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    appTargetRevision: Type.String({ minLength: 1, maxLength: 120 }),
    outOfSyncResources: Type.Integer({ minimum: 0 }),
    failedSyncHooks: Type.Integer({ minimum: 0 }),
    driftAgeMinutes: Type.Number({ minimum: 0 }),
    posture: argoCdSyncDriftPostureSchema,
  },
  { additionalProperties: false },
);

export const argoCdApplicationSyncDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    applications: Type.Array(argoCdSyncDriftItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ArgocdApplicationSyncDriftCardWidgetProps = Static<
  typeof argoCdApplicationSyncDriftCardPropsSchema
>;

export interface ArgoCdSyncDriftSummary {
  readonly applicationCount: number;
  readonly degradedOrHookRiskCount: number;
  readonly totalOutOfSyncResources: number;
  readonly totalFailedSyncHooks: number;
}

export function computeArgoCdSyncDriftSummary(
  applications: readonly Static<typeof argoCdSyncDriftItemSchema>[],
): ArgoCdSyncDriftSummary {
  let degradedOrHookRiskCount = 0;
  let totalOutOfSyncResources = 0;
  let totalFailedSyncHooks = 0;
  for (const app of applications) {
    if (
      app.posture === 'degraded-hook-failed-or-prune-blocked-risk' ||
      app.failedSyncHooks > 0 ||
      app.driftAgeMinutes >= 30
    ) {
      degradedOrHookRiskCount += 1;
    }
    totalOutOfSyncResources += app.outOfSyncResources;
    totalFailedSyncHooks += app.failedSyncHooks;
  }
  return {
    applicationCount: applications.length,
    degradedOrHookRiskCount,
    totalOutOfSyncResources,
    totalFailedSyncHooks,
  };
}

export const vitessTabletReplicationPostureSchema = Type.Union([
  Type.Literal('serving-gtid-caught-up'),
  Type.Literal('vreplication-catchup-watch'),
  Type.Literal('shard-lag-or-reparent-stall-risk'),
]);

export const vitessTabletReplicationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    keyspaceShardTablet: Type.String({ minLength: 1, maxLength: 120 }),
    replicationLagSec: Type.Number({ minimum: 0 }),
    throttledQueriesPerSec: Type.Number({ minimum: 0 }),
    reparentFailures: Type.Integer({ minimum: 0 }),
    posture: vitessTabletReplicationPostureSchema,
  },
  { additionalProperties: false },
);

export const vitessShardTabletReplicationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tablets: Type.Array(vitessTabletReplicationItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VitessShardTabletReplicationCardWidgetProps = Static<
  typeof vitessShardTabletReplicationCardPropsSchema
>;

export interface VitessTabletReplicationSummary {
  readonly tabletCount: number;
  readonly lagOrReparentRiskCount: number;
  readonly peakReplicationLagSec: number;
  readonly totalReparentFailures: number;
}

export function computeVitessTabletReplicationSummary(
  tablets: readonly Static<typeof vitessTabletReplicationItemSchema>[],
): VitessTabletReplicationSummary {
  let lagOrReparentRiskCount = 0;
  let peakReplicationLagSec = 0;
  let totalReparentFailures = 0;
  for (const t of tablets) {
    if (
      t.posture === 'shard-lag-or-reparent-stall-risk' ||
      t.reparentFailures > 0 ||
      t.replicationLagSec >= 15
    ) {
      lagOrReparentRiskCount += 1;
    }
    if (t.replicationLagSec > peakReplicationLagSec) {
      peakReplicationLagSec = t.replicationLagSec;
    }
    totalReparentFailures += t.reparentFailures;
  }
  return {
    tabletCount: tablets.length,
    lagOrReparentRiskCount,
    peakReplicationLagSec,
    totalReparentFailures,
  };
}

export const linkerdRetryBudgetPostureSchema = Type.Union([
  Type.Literal('mtls-success-retry-headroom-healthy'),
  Type.Literal('retry-ratio-elevated-watch'),
  Type.Literal('retry-budget-exhausted-or-circuit-tripped-risk'),
]);

export const linkerdRetryBudgetItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    routeServiceProfile: Type.String({ minLength: 1, maxLength: 120 }),
    retryBudgetUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    routeLatencyP99Ms: Type.Number({ minimum: 0 }),
    trippedEndpoints: Type.Integer({ minimum: 0 }),
    posture: linkerdRetryBudgetPostureSchema,
  },
  { additionalProperties: false },
);

export const linkerdServiceProfileBudgetCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    routes: Type.Array(linkerdRetryBudgetItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type LinkerdServiceProfileBudgetCardWidgetProps = Static<
  typeof linkerdServiceProfileBudgetCardPropsSchema
>;

export interface LinkerdRetryBudgetSummary {
  readonly routeCount: number;
  readonly budgetOrCircuitRiskCount: number;
  readonly peakRetryBudgetUsedPct: number;
  readonly totalTrippedEndpoints: number;
}

export function computeLinkerdRetryBudgetSummary(
  routes: readonly Static<typeof linkerdRetryBudgetItemSchema>[],
): LinkerdRetryBudgetSummary {
  let budgetOrCircuitRiskCount = 0;
  let peakRetryBudgetUsedPct = 0;
  let totalTrippedEndpoints = 0;
  for (const r of routes) {
    if (
      r.posture === 'retry-budget-exhausted-or-circuit-tripped-risk' ||
      r.trippedEndpoints > 0 ||
      r.retryBudgetUsedPct >= 85
    ) {
      budgetOrCircuitRiskCount += 1;
    }
    if (r.retryBudgetUsedPct > peakRetryBudgetUsedPct) {
      peakRetryBudgetUsedPct = r.retryBudgetUsedPct;
    }
    totalTrippedEndpoints += r.trippedEndpoints;
  }
  return {
    routeCount: routes.length,
    budgetOrCircuitRiskCount,
    peakRetryBudgetUsedPct,
    totalTrippedEndpoints,
  };
}

export const rayObjectSpillPostureSchema = Type.Union([
  Type.Literal('plasma-in-memory-placement-ready'),
  Type.Literal('disk-spill-or-pending-pg-watch'),
  Type.Literal('plasma-oom-kill-or-gang-starvation-risk'),
]);

export const rayObjectSpillItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterWorkerGroup: Type.String({ minLength: 1, maxLength: 120 }),
    plasmaSpillGib: Type.Number({ minimum: 0 }),
    pendingPlacementGroups: Type.Integer({ minimum: 0 }),
    workerOomKills: Type.Integer({ minimum: 0 }),
    posture: rayObjectSpillPostureSchema,
  },
  { additionalProperties: false },
);

export const rayClusterAutoscalerSpillCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    workerGroups: Type.Array(rayObjectSpillItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type RayClusterAutoscalerSpillCardWidgetProps = Static<
  typeof rayClusterAutoscalerSpillCardPropsSchema
>;

export interface RayObjectSpillSummary {
  readonly groupCount: number;
  readonly oomOrStarvationRiskCount: number;
  readonly totalPlasmaSpillGib: number;
  readonly totalWorkerOomKills: number;
}

export function computeRayObjectSpillSummary(
  workerGroups: readonly Static<typeof rayObjectSpillItemSchema>[],
): RayObjectSpillSummary {
  let oomOrStarvationRiskCount = 0;
  let totalPlasmaSpillGib = 0;
  let totalWorkerOomKills = 0;
  for (const g of workerGroups) {
    if (
      g.posture === 'plasma-oom-kill-or-gang-starvation-risk' ||
      g.workerOomKills > 0 ||
      g.plasmaSpillGib >= 100
    ) {
      oomOrStarvationRiskCount += 1;
    }
    totalPlasmaSpillGib += g.plasmaSpillGib;
    totalWorkerOomKills += g.workerOomKills;
  }
  return {
    groupCount: workerGroups.length,
    oomOrStarvationRiskCount,
    totalPlasmaSpillGib: Number(totalPlasmaSpillGib.toFixed(2)),
    totalWorkerOomKills,
  };
}

export const argoCdVitessLinkerdRayWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'argocd-application-sync-drift-card',
      dataKind: 'none',
      description:
        'CNCF Argo CD GitOps application out-of-sync resource count, failed PreSync/Sync hooks, and drift duration minutes card.',
      propsSchema: argoCdApplicationSyncDriftCardPropsSchema,
      examples: [
        {
          title: 'Argo CD GitOps Application Sync Drift',
          applications: [
            {
              id: 'ag1',
              appTargetRevision: 'payments-mesh :: main@7c4e91a',
              outOfSyncResources: 0,
              failedSyncHooks: 0,
              driftAgeMinutes: 0,
              posture: 'synced-healthy-prune-clean',
            },
          ],
        },
      ],
    },
    {
      type: 'vitess-shard-tablet-replication-card',
      dataKind: 'none',
      description:
        'CNCF Vitess keyspace shard vttablet GTID replication lag seconds, tablet throttler QPS, and PRS reparent failure card.',
      propsSchema: vitessShardTabletReplicationCardPropsSchema,
      examples: [
        {
          title: 'Vitess Keyspace Shard Tablet Replication',
          tablets: [
            {
              id: 'vt1',
              keyspaceShardTablet: 'commerce/-80 :: zone1-0000101',
              replicationLagSec: 0.4,
              throttledQueriesPerSec: 0,
              reparentFailures: 0,
              posture: 'serving-gtid-caught-up',
            },
          ],
        },
      ],
    },
    {
      type: 'linkerd-service-profile-budget-card',
      dataKind: 'none',
      description:
        'CNCF Linkerd mTLS ServiceProfile retry-budget utilization %, P99 route latency ms, and failure-accrual tripped endpoint card.',
      propsSchema: linkerdServiceProfileBudgetCardPropsSchema,
      examples: [
        {
          title: 'Linkerd ServiceProfile Retry Budget & Circuit',
          routes: [
            {
              id: 'lk1',
              routeServiceProfile: 'checkout.prod :: POST /v2/authorize',
              retryBudgetUsedPct: 14.2,
              routeLatencyP99Ms: 38,
              trippedEndpoints: 0,
              posture: 'mtls-success-retry-headroom-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'ray-cluster-autoscaler-spill-card',
      dataKind: 'none',
      description:
        'Ray distributed AI compute Plasma object-store disk spill GiB, pending GPU gang placement groups, and worker OOM kill card.',
      propsSchema: rayClusterAutoscalerSpillCardPropsSchema,
      examples: [
        {
          title: 'Ray Autoscaler Plasma Spill & Placement Groups',
          workerGroups: [
            {
              id: 'ry1',
              clusterWorkerGroup: 'ray-train-prod :: h100-worker-pool',
              plasmaSpillGib: 2.5,
              pendingPlacementGroups: 0,
              workerOomKills: 0,
              posture: 'plasma-in-memory-placement-ready',
            },
          ],
        },
      ],
    },
  ];
