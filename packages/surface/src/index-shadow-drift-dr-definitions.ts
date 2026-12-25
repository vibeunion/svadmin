/**
 * Horizon-42: Pure-Tailwind Generative In-Canvas DatabaseIndexHealthTable, ShadowTrafficDiffCard,
 * PromptDriftMonitorCard, and DisasterRecoveryDrillCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const databaseIndexTypeSchema = Type.Union([
  Type.Literal('btree'),
  Type.Literal('gin'),
  Type.Literal('gist'),
  Type.Literal('brin'),
  Type.Literal('hnsw'),
]);

export const databaseIndexActionSchema = Type.Union([
  Type.Literal('keep'),
  Type.Literal('reindex-concurrently'),
  Type.Literal('drop-unused'),
  Type.Literal('analyze-table'),
]);

export const databaseIndexHealthItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tableName: Type.String({ minLength: 1, maxLength: 100 }),
    indexName: Type.String({ minLength: 1, maxLength: 120 }),
    indexType: databaseIndexTypeSchema,
    sizeMb: Type.Number({ minimum: 0 }),
    bloatPercent: Type.Number({ minimum: 0, maximum: 100 }),
    indexScans: Type.Integer({ minimum: 0 }),
    seqScanRatioPercent: Type.Number({ minimum: 0, maximum: 100 }),
    recommendedAction: databaseIndexActionSchema,
  },
  { additionalProperties: false },
);

export const databaseIndexHealthTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    indexes: Type.Array(databaseIndexHealthItemSchema, { minItems: 1, maxItems: 50 }),
  },
  { additionalProperties: false },
);

export const shadowParityVerdictSchema = Type.Union([
  Type.Literal('matched'),
  Type.Literal('drift-warning'),
  Type.Literal('regression-blocked'),
]);

export const shadowTrafficRouteItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    routePattern: Type.String({ minLength: 1, maxLength: 120 }),
    replayedRequests: Type.Integer({ minimum: 1 }),
    mismatchPercent: Type.Number({ minimum: 0, maximum: 100 }),
    latencyDeltaP95Ms: Type.Number(),
    statusDivergenceCount: Type.Integer({ minimum: 0 }),
    parityVerdict: shadowParityVerdictSchema,
  },
  { additionalProperties: false },
);

export const shadowTrafficDiffCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    candidateVersion: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    routes: Type.Array(shadowTrafficRouteItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const promptDriftChannelSchema = Type.Union([
  Type.Literal('copilot-chat'),
  Type.Literal('agent-workflow'),
  Type.Literal('structured-extract'),
  Type.Literal('rag-qa'),
]);

export const promptDriftStatusSchema = Type.Union([
  Type.Literal('stable'),
  Type.Literal('watch'),
  Type.Literal('drifting'),
]);

export const promptDriftMonitorItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    templateName: Type.String({ minLength: 1, maxLength: 100 }),
    channel: promptDriftChannelSchema,
    psiScore: Type.Number({ minimum: 0 }),
    refusalRatePercent: Type.Number({ minimum: 0, maximum: 100 }),
    groundednessPercent: Type.Number({ minimum: 0, maximum: 100 }),
    tokenDeltaPercent: Type.Number(),
    driftStatus: promptDriftStatusSchema,
  },
  { additionalProperties: false },
);

export const promptDriftMonitorCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    baselineWindow: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    monitors: Type.Array(promptDriftMonitorItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const disasterRecoveryDrillStatusSchema = Type.Union([
  Type.Literal('verified'),
  Type.Literal('rto-breached'),
  Type.Literal('rpo-breached'),
  Type.Literal('overdue'),
]);

export const disasterRecoveryDrillItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    serviceName: Type.String({ minLength: 1, maxLength: 100 }),
    failoverPair: Type.String({ minLength: 1, maxLength: 80 }),
    targetRtoMinutes: Type.Number({ minimum: 0.1 }),
    measuredRtoMinutes: Type.Number({ minimum: 0 }),
    targetRpoSeconds: Type.Number({ minimum: 0 }),
    measuredRpoSeconds: Type.Number({ minimum: 0 }),
    checksumVerified: Type.Boolean(),
    drillStatus: disasterRecoveryDrillStatusSchema,
  },
  { additionalProperties: false },
);

export const disasterRecoveryDrillCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    drills: Type.Array(disasterRecoveryDrillItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type DatabaseIndexHealthTableWidgetProps = Static<typeof databaseIndexHealthTablePropsSchema>;
export type ShadowTrafficDiffCardWidgetProps = Static<typeof shadowTrafficDiffCardPropsSchema>;
export type PromptDriftMonitorCardWidgetProps = Static<typeof promptDriftMonitorCardPropsSchema>;
export type DisasterRecoveryDrillCardWidgetProps = Static<typeof disasterRecoveryDrillCardPropsSchema>;

export interface ComputedDatabaseIndexHealthSummary {
  readonly totalIndexes: number;
  readonly totalSizeMb: number;
  readonly bloatedCount: number;
  readonly unusedCount: number;
  readonly reclaimableMb: number;
}

export function computeDatabaseIndexHealthSummary(
  indexes: DatabaseIndexHealthTableWidgetProps['indexes'],
): ComputedDatabaseIndexHealthSummary {
  let totalSizeMb = 0;
  let bloatedCount = 0;
  let unusedCount = 0;
  let reclaimableMb = 0;

  for (const idx of indexes) {
    const safeSize = Math.max(0, idx.sizeMb);
    const safeBloat = Math.min(100, Math.max(0, idx.bloatPercent));
    totalSizeMb += safeSize;
    reclaimableMb += safeSize * (safeBloat / 100);
    if (safeBloat >= 30 || idx.recommendedAction === 'reindex-concurrently') {
      bloatedCount += 1;
    }
    if (idx.indexScans === 0 || idx.recommendedAction === 'drop-unused') {
      unusedCount += 1;
    }
  }

  return {
    totalIndexes: indexes.length,
    totalSizeMb: Number(totalSizeMb.toFixed(1)),
    bloatedCount,
    unusedCount,
    reclaimableMb: Number(reclaimableMb.toFixed(1)),
  };
}

export interface ComputedShadowTrafficDiffSummary {
  readonly totalRoutes: number;
  readonly totalReplayedRequests: number;
  readonly regressionBlockedCount: number;
  readonly driftWarningCount: number;
  readonly weightedMismatchPercent: number;
  readonly cutoverReady: boolean;
}

export function computeShadowTrafficDiffSummary(
  routes: ShadowTrafficDiffCardWidgetProps['routes'],
): ComputedShadowTrafficDiffSummary {
  let totalReplayedRequests = 0;
  let regressionBlockedCount = 0;
  let driftWarningCount = 0;
  let weightedMismatchNumerator = 0;

  for (const route of routes) {
    const reqs = Math.max(1, route.replayedRequests);
    const mismatch = Math.min(100, Math.max(0, route.mismatchPercent));
    totalReplayedRequests += reqs;
    weightedMismatchNumerator += reqs * mismatch;
    if (route.parityVerdict === 'regression-blocked' || route.statusDivergenceCount > 0) {
      regressionBlockedCount += 1;
    } else if (route.parityVerdict === 'drift-warning') {
      driftWarningCount += 1;
    }
  }

  return {
    totalRoutes: routes.length,
    totalReplayedRequests,
    regressionBlockedCount,
    driftWarningCount,
    weightedMismatchPercent:
      totalReplayedRequests > 0
        ? Number((weightedMismatchNumerator / totalReplayedRequests).toFixed(2))
        : 0,
    cutoverReady: regressionBlockedCount === 0 && routes.length > 0,
  };
}

export interface ComputedPromptDriftMonitorSummary {
  readonly totalMonitors: number;
  readonly driftingCount: number;
  readonly watchCount: number;
  readonly maxPsiScore: number;
  readonly avgGroundednessPercent: number;
}

export function computePromptDriftMonitorSummary(
  monitors: PromptDriftMonitorCardWidgetProps['monitors'],
): ComputedPromptDriftMonitorSummary {
  let driftingCount = 0;
  let watchCount = 0;
  let maxPsiScore = 0;
  let sumGroundedness = 0;

  for (const item of monitors) {
    if (item.driftStatus === 'drifting' || item.psiScore >= 0.25) driftingCount += 1;
    else if (item.driftStatus === 'watch' || item.psiScore >= 0.1) watchCount += 1;
    if (item.psiScore > maxPsiScore) maxPsiScore = item.psiScore;
    sumGroundedness += Math.min(100, Math.max(0, item.groundednessPercent));
  }

  return {
    totalMonitors: monitors.length,
    driftingCount,
    watchCount,
    maxPsiScore: Number(maxPsiScore.toFixed(3)),
    avgGroundednessPercent:
      monitors.length > 0 ? Number((sumGroundedness / monitors.length).toFixed(1)) : 100,
  };
}

export interface ComputedDisasterRecoveryDrillSummary {
  readonly totalDrills: number;
  readonly verifiedCount: number;
  readonly breachedCount: number;
  readonly checksumFailureCount: number;
  readonly resiliencePassPercent: number;
}

export function computeDisasterRecoveryDrillSummary(
  drills: DisasterRecoveryDrillCardWidgetProps['drills'],
): ComputedDisasterRecoveryDrillSummary {
  let verifiedCount = 0;
  let breachedCount = 0;
  let checksumFailureCount = 0;

  for (const d of drills) {
    if (!d.checksumVerified) checksumFailureCount += 1;
    const withinRto = d.measuredRtoMinutes <= d.targetRtoMinutes;
    const withinRpo = d.measuredRpoSeconds <= d.targetRpoSeconds;
    if (d.drillStatus === 'verified' && withinRto && withinRpo && d.checksumVerified) {
      verifiedCount += 1;
    } else {
      breachedCount += 1;
    }
  }

  return {
    totalDrills: drills.length,
    verifiedCount,
    breachedCount,
    checksumFailureCount,
    resiliencePassPercent:
      drills.length > 0 ? Number(((verifiedCount / drills.length) * 100).toFixed(1)) : 100,
  };
}

export const indexShadowDriftDrWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'database-index-health-table',
    dataKind: 'none',
    propsSchema: databaseIndexHealthTablePropsSchema,
    description:
      'Relational database index bloat, unused index scan, and sequential-scan pressure diagnostics table displaying index engine types (btree/gin/gist/brin/hnsw), storage MB, bloat %, idx_scan count, seq-scan ratio %, online maintenance recommendations, $param index selection, and actionParam maintenance plan trigger.',
    examples: [
      {
        title: 'Primary Cluster Index Bloat & Scan Diagnostics',
        param: '$selectedIndexHealthId',
        actionLabel: 'Generate Maintenance SQL',
        actionParam: '$indexMaintenanceAction',
        indexes: [
          {
            id: 'idx-orders-tenant-ts',
            tableName: 'public.ledger_orders',
            indexName: 'idx_ledger_orders_tenant_created_at',
            indexType: 'btree',
            sizeMb: 1420,
            bloatPercent: 42.5,
            indexScans: 894120,
            seqScanRatioPercent: 4.2,
            recommendedAction: 'reindex-concurrently',
          },
          {
            id: 'idx-orders-legacy-tag',
            tableName: 'public.ledger_orders',
            indexName: 'idx_ledger_orders_legacy_promo_gin',
            indexType: 'gin',
            sizeMb: 680,
            bloatPercent: 18.0,
            indexScans: 0,
            seqScanRatioPercent: 61.5,
            recommendedAction: 'drop-unused',
          },
        ],
      },
    ],
  },
  {
    type: 'shadow-traffic-diff-card',
    dataKind: 'none',
    propsSchema: shadowTrafficDiffCardPropsSchema,
    description:
      'Dark-launch & shadow traffic replay parity comparator displaying candidate release routes, replayed production request volume, JSON payload mismatch %, P95 latency delta (ms), HTTP status divergence count, cutover readiness verdict, $param route selection, and actionParam cutover gate trigger.',
    examples: [
      {
        title: 'Shadow Replay Parity Comparator',
        candidateVersion: 'gateway-v2.18.0-rc3',
        param: '$selectedShadowRouteId',
        actionLabel: 'Approve Traffic Cutover',
        actionParam: '$shadowCutoverAction',
        routes: [
          {
            id: 'rt-quote-calc',
            routePattern: 'POST /v2/pricing/quote',
            replayedRequests: 185000,
            mismatchPercent: 0.02,
            latencyDeltaP95Ms: -14,
            statusDivergenceCount: 0,
            parityVerdict: 'matched',
          },
          {
            id: 'rt-settlement-batch',
            routePattern: 'POST /v2/settlement/reconcile',
            replayedRequests: 42000,
            mismatchPercent: 1.85,
            latencyDeltaP95Ms: 48,
            statusDivergenceCount: 7,
            parityVerdict: 'regression-blocked',
          },
        ],
      },
    ],
  },
  {
    type: 'prompt-drift-monitor-card',
    dataKind: 'none',
    propsSchema: promptDriftMonitorCardPropsSchema,
    description:
      'Production LLM prompt & embedding distribution drift telemetry card displaying template channels, Population Stability Index (PSI) drift scores, guardrail refusal rates %, RAG groundedness %, token length delta %, $param template selection, and actionParam baseline recalibration trigger.',
    examples: [
      {
        title: 'Production Prompt & Embedding Drift Telemetry',
        baselineWindow: '7d rolling golden baseline',
        param: '$selectedPromptMonitorId',
        actionLabel: 'Recalibrate Baseline',
        actionParam: '$promptDriftAction',
        monitors: [
          {
            id: 'pm-contract-extract',
            templateName: 'invoice-clause-extractor-v5',
            channel: 'structured-extract',
            psiScore: 0.064,
            refusalRatePercent: 0.4,
            groundednessPercent: 97.8,
            tokenDeltaPercent: 2.1,
            driftStatus: 'stable',
          },
          {
            id: 'pm-support-rag',
            templateName: 'tier2-policy-rag-synthesizer',
            channel: 'rag-qa',
            psiScore: 0.312,
            refusalRatePercent: 6.8,
            groundednessPercent: 84.5,
            tokenDeltaPercent: 28.4,
            driftStatus: 'drifting',
          },
        ],
      },
    ],
  },
  {
    type: 'disaster-recovery-drill-card',
    dataKind: 'none',
    propsSchema: disasterRecoveryDrillCardPropsSchema,
    description:
      'Enterprise multi-region disaster-recovery failover gameday scorecard displaying tier-0/tier-1 services, primary-to-standby region pairs, target vs measured RTO (minutes) and RPO (seconds), state checksum verification, $param drill selection, and actionParam failover gameday trigger.',
    examples: [
      {
        title: 'Multi-Region DR Failover Gameday Scorecard',
        param: '$selectedDrDrillId',
        actionLabel: 'Schedule Failover Drill',
        actionParam: '$drDrillAction',
        drills: [
          {
            id: 'dr-auth-ledger',
            serviceName: 'Identity & Token Authority',
            failoverPair: 'ap-northeast-1 -> ap-southeast-1',
            targetRtoMinutes: 5,
            measuredRtoMinutes: 3.4,
            targetRpoSeconds: 10,
            measuredRpoSeconds: 4,
            checksumVerified: true,
            drillStatus: 'verified',
          },
          {
            id: 'dr-analytics-warehouse',
            serviceName: 'Event Telemetry Warehouse',
            failoverPair: 'eu-central-1 -> eu-west-1',
            targetRtoMinutes: 15,
            measuredRtoMinutes: 21.5,
            targetRpoSeconds: 60,
            measuredRpoSeconds: 45,
            checksumVerified: true,
            drillStatus: 'rto-breached',
          },
        ],
      },
    ],
  },
];
