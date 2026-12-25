/**
 * Horizon-44: Pure-Tailwind Generative In-Canvas CostAnomalyAttributionCard, ZeroTrustDevicePostureCard,
 * ApiDeprecationSunsetCard, and CdcReplicationSlotCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const costSpikeSeveritySchema = Type.Union([
  Type.Literal('normal'),
  Type.Literal('elevated'),
  Type.Literal('runaway'),
]);

export const costAnomalyDriverItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    dimensionLabel: Type.String({ minLength: 1, maxLength: 120 }),
    costCategory: Type.Union([
      Type.Literal('compute'),
      Type.Literal('ai-inference'),
      Type.Literal('egress'),
      Type.Literal('storage'),
    ]),
    baselineDailyUsd: Type.Number({ minimum: 0 }),
    observedDailyUsd: Type.Number({ minimum: 0 }),
    sigmaZScore: Type.Number({ minimum: 0 }),
    severity: costSpikeSeveritySchema,
  },
  { additionalProperties: false },
);

export const costAnomalyAttributionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    currency: Type.Optional(Type.String({ minLength: 1, maxLength: 8 })),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    drivers: Type.Array(costAnomalyDriverItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const zeroTrustPostureVerdictSchema = Type.Union([
  Type.Literal('trusted'),
  Type.Literal('step-up-required'),
  Type.Literal('quarantined'),
]);

export const zeroTrustDeviceCohortItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    cohortLabel: Type.String({ minLength: 1, maxLength: 120 }),
    platform: Type.Union([
      Type.Literal('macos'),
      Type.Literal('linux'),
      Type.Literal('windows'),
      Type.Literal('ios-managed'),
    ]),
    totalEndpoints: Type.Integer({ minimum: 1 }),
    mtlsBoundCount: Type.Integer({ minimum: 0 }),
    diskEncryptedCount: Type.Integer({ minimum: 0 }),
    edrHealthyCount: Type.Integer({ minimum: 0 }),
    verdict: zeroTrustPostureVerdictSchema,
  },
  { additionalProperties: false },
);

export const zeroTrustDevicePostureCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    cohorts: Type.Array(zeroTrustDeviceCohortItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const sunsetUrgencyBandSchema = Type.Union([
  Type.Literal('planned'),
  Type.Literal('imminent'),
  Type.Literal('overdue'),
]);

export const apiDeprecationEndpointItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    endpointRoute: Type.String({ minLength: 1, maxLength: 120 }),
    replacementRoute: Type.String({ minLength: 1, maxLength: 120 }),
    daysUntilSunset: Type.Integer({ minimum: -3650, maximum: 3650 }),
    activeCallersCount: Type.Integer({ minimum: 0 }),
    residualTrafficPercent: Type.Number({ minimum: 0, maximum: 100 }),
    urgency: sunsetUrgencyBandSchema,
  },
  { additionalProperties: false },
);

export const apiDeprecationSunsetCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    endpoints: Type.Array(apiDeprecationEndpointItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const cdcSlotHealthSchema = Type.Union([
  Type.Literal('healthy'),
  Type.Literal('retaining-wal'),
  Type.Literal('disk-exhaustion-risk'),
]);

export const cdcReplicationSlotItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    slotName: Type.String({ minLength: 1, maxLength: 120 }),
    sinkConnector: Type.String({ minLength: 1, maxLength: 100 }),
    active: Type.Boolean(),
    retainedWalMb: Type.Number({ minimum: 0 }),
    maxSafeWalMb: Type.Number({ minimum: 1 }),
    applyLagSeconds: Type.Number({ minimum: 0 }),
    health: cdcSlotHealthSchema,
  },
  { additionalProperties: false },
);

export const cdcReplicationSlotCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    slots: Type.Array(cdcReplicationSlotItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type CostAnomalyAttributionCardWidgetProps = Static<
  typeof costAnomalyAttributionCardPropsSchema
>;
export type ZeroTrustDevicePostureCardWidgetProps = Static<
  typeof zeroTrustDevicePostureCardPropsSchema
>;
export type ApiDeprecationSunsetCardWidgetProps = Static<
  typeof apiDeprecationSunsetCardPropsSchema
>;
export type CdcReplicationSlotCardWidgetProps = Static<
  typeof cdcReplicationSlotCardPropsSchema
>;

export interface ComputedCostAnomalyAttributionSummary {
  readonly totalDrivers: number;
  readonly runawayCount: number;
  readonly totalDeltaDailyUsd: number;
  readonly maxSigmaZScore: number;
}

export function computeCostAnomalyAttributionSummary(
  drivers: CostAnomalyAttributionCardWidgetProps['drivers'],
): ComputedCostAnomalyAttributionSummary {
  let runawayCount = 0;
  let totalDeltaDailyUsd = 0;
  let maxSigmaZScore = 0;

  for (const d of drivers) {
    if (d.severity === 'runaway' || d.sigmaZScore >= 3) runawayCount += 1;
    totalDeltaDailyUsd += Math.max(0, d.observedDailyUsd - d.baselineDailyUsd);
    if (d.sigmaZScore > maxSigmaZScore) maxSigmaZScore = d.sigmaZScore;
  }

  return {
    totalDrivers: drivers.length,
    runawayCount,
    totalDeltaDailyUsd: Number(totalDeltaDailyUsd.toFixed(2)),
    maxSigmaZScore: Number(maxSigmaZScore.toFixed(2)),
  };
}

export interface ComputedZeroTrustDevicePostureSummary {
  readonly totalCohorts: number;
  readonly totalEndpoints: number;
  readonly quarantinedCohorts: number;
  readonly overallCompliancePercent: number;
}

export function computeZeroTrustDevicePostureSummary(
  cohorts: ZeroTrustDevicePostureCardWidgetProps['cohorts'],
): ComputedZeroTrustDevicePostureSummary {
  let totalEndpoints = 0;
  let compliantWeighted = 0;
  let quarantinedCohorts = 0;

  for (const c of cohorts) {
    const tot = Math.max(1, Math.trunc(c.totalEndpoints));
    totalEndpoints += tot;
    if (c.verdict === 'quarantined') quarantinedCohorts += 1;
    const minCompliant = Math.min(
      tot,
      Math.max(0, Math.min(c.mtlsBoundCount, c.diskEncryptedCount, c.edrHealthyCount)),
    );
    compliantWeighted += minCompliant;
  }

  return {
    totalCohorts: cohorts.length,
    totalEndpoints,
    quarantinedCohorts,
    overallCompliancePercent:
      totalEndpoints > 0 ? Number(((compliantWeighted / totalEndpoints) * 100).toFixed(1)) : 100,
  };
}

export interface ComputedApiDeprecationSunsetSummary {
  readonly totalEndpoints: number;
  readonly urgentCount: number;
  readonly totalActiveCallers: number;
  readonly minDaysUntilSunset: number;
}

export function computeApiDeprecationSunsetSummary(
  endpoints: ApiDeprecationSunsetCardWidgetProps['endpoints'],
): ComputedApiDeprecationSunsetSummary {
  let urgentCount = 0;
  let totalActiveCallers = 0;
  let minDaysUntilSunset = endpoints.length > 0 ? Number.POSITIVE_INFINITY : 0;

  for (const ep of endpoints) {
    if (ep.urgency !== 'planned' || ep.daysUntilSunset <= 14) urgentCount += 1;
    totalActiveCallers += Math.max(0, Math.trunc(ep.activeCallersCount));
    if (ep.daysUntilSunset < minDaysUntilSunset) minDaysUntilSunset = ep.daysUntilSunset;
  }

  return {
    totalEndpoints: endpoints.length,
    urgentCount,
    totalActiveCallers,
    minDaysUntilSunset: Number.isFinite(minDaysUntilSunset) ? minDaysUntilSunset : 0,
  };
}

export interface ComputedCdcReplicationSlotSummary {
  readonly totalSlots: number;
  readonly inactiveSlots: number;
  readonly dangerSlots: number;
  readonly totalRetainedWalMb: number;
}

export function computeCdcReplicationSlotSummary(
  slots: CdcReplicationSlotCardWidgetProps['slots'],
): ComputedCdcReplicationSlotSummary {
  let inactiveSlots = 0;
  let dangerSlots = 0;
  let totalRetainedWalMb = 0;

  for (const s of slots) {
    if (!s.active) inactiveSlots += 1;
    if (s.health === 'disk-exhaustion-risk' || s.retainedWalMb >= s.maxSafeWalMb * 0.85) {
      dangerSlots += 1;
    }
    totalRetainedWalMb += Math.max(0, s.retainedWalMb);
  }

  return {
    totalSlots: slots.length,
    inactiveSlots,
    dangerSlots,
    totalRetainedWalMb: Number(totalRetainedWalMb.toFixed(1)),
  };
}

export const costZtSunsetCdcWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'cost-anomaly-attribution-card',
    dataKind: 'none',
    propsSchema: costAnomalyAttributionCardPropsSchema,
    description:
      'FinOps multi-dimensional cloud & AI token spend spike root-cause attribution card displaying workload cost drivers, category (compute/ai-inference/egress/storage), baseline vs observed daily spend, Z-score sigma deviation, $param driver selection, and actionParam budget guardrail cap trigger.',
    examples: [
      {
        title: 'Cloud & AI Token Spend Anomaly Attribution',
        currency: '$',
        param: '$selectedCostDriverId',
        actionLabel: 'Enforce Spend Cap',
        actionParam: '$enforceCostCapAction',
        drivers: [
          {
            id: 'drv-rag-rerank',
            dimensionLabel: 'prod-apac / cross-encoder-rerank-gpu',
            costCategory: 'ai-inference',
            baselineDailyUsd: 340,
            observedDailyUsd: 1190,
            sigmaZScore: 4.6,
            severity: 'runaway',
          },
          {
            id: 'drv-nat-egress',
            dimensionLabel: 'prod-eu / multi-az-replication-egress',
            costCategory: 'egress',
            baselineDailyUsd: 210,
            observedDailyUsd: 245,
            sigmaZScore: 1.1,
            severity: 'normal',
          },
        ],
      },
    ],
  },
  {
    type: 'zero-trust-device-posture-card',
    dataKind: 'none',
    propsSchema: zeroTrustDevicePostureCardPropsSchema,
    description:
      'Zero-Trust endpoint mTLS device certificate, full-disk encryption & EDR posture compliance scorecard displaying OS fleet cohorts, mTLS-bound / disk-encrypted / EDR-healthy endpoint counts, posture verdict (trusted/step-up-required/quarantined), $param cohort selection, and actionParam quarantine policy enforcement trigger.',
    examples: [
      {
        title: 'Zero-Trust Endpoint Posture & mTLS Fleet Attestation',
        param: '$selectedPostureCohortId',
        actionLabel: 'Quarantine Non-Compliant',
        actionParam: '$zeroTrustQuarantineAction',
        cohorts: [
          {
            id: 'zt-macos-eng',
            cohortLabel: 'Engineering Workstations (APAC)',
            platform: 'macos',
            totalEndpoints: 180,
            mtlsBoundCount: 180,
            diskEncryptedCount: 180,
            edrHealthyCount: 179,
            verdict: 'trusted',
          },
          {
            id: 'zt-contractor-linux',
            cohortLabel: 'External Vendor Build Nodes',
            platform: 'linux',
            totalEndpoints: 24,
            mtlsBoundCount: 19,
            diskEncryptedCount: 22,
            edrHealthyCount: 16,
            verdict: 'quarantined',
          },
        ],
      },
    ],
  },
  {
    type: 'api-deprecation-sunset-card',
    dataKind: 'none',
    propsSchema: apiDeprecationSunsetCardPropsSchema,
    description:
      'RFC 8594 HTTP Sunset & API version deprecation consumer migration tracker card displaying deprecated routes, v2 replacement paths, days remaining until sunset, active caller counts, residual traffic share %, urgency band (planned/imminent/overdue), $param endpoint selection, and actionParam brownout notice dispatch trigger.',
    examples: [
      {
        title: 'RFC 8594 API Deprecation & Sunset Migration Tracker',
        param: '$selectedSunsetEndpointId',
        actionLabel: 'Schedule Brownout Window',
        actionParam: '$sunsetBrownoutAction',
        endpoints: [
          {
            id: 'ep-legacy-tokens',
            endpointRoute: 'POST /v1/auth/legacy-apikey',
            replacementRoute: 'POST /v2/oauth/token-exchange',
            daysUntilSunset: 9,
            activeCallersCount: 14,
            residualTrafficPercent: 6.8,
            urgency: 'imminent',
          },
          {
            id: 'ep-batch-export',
            endpointRoute: 'GET /v1/ledger/raw-csv',
            replacementRoute: 'POST /v2/ledger/parquet-stream',
            daysUntilSunset: 62,
            activeCallersCount: 4,
            residualTrafficPercent: 1.2,
            urgency: 'planned',
          },
        ],
      },
    ],
  },
  {
    type: 'cdc-replication-slot-card',
    dataKind: 'none',
    propsSchema: cdcReplicationSlotCardPropsSchema,
    description:
      'PostgreSQL logical decoding / Change-Data-Capture (CDC) replication slot WAL retention & disk-exhaustion guard card displaying slot names, downstream sink connectors, active lease flag, retained vs max-safe WAL (MB), apply lag (s), $param slot selection, and actionParam stale-slot checkpoint/reclaim trigger.',
    examples: [
      {
        title: 'PostgreSQL CDC Logical Replication Slot & WAL Guard',
        param: '$selectedCdcSlotId',
        actionLabel: 'Reclaim Stale WAL Slot',
        actionParam: '$cdcWalReclaimAction',
        slots: [
          {
            id: 'slot-clickhouse-ledger',
            slotName: 'cdc_ledger_olap_slot',
            sinkConnector: 'olap-warehouse-sink-01',
            active: true,
            retainedWalMb: 420,
            maxSafeWalMb: 8192,
            applyLagSeconds: 1.4,
            health: 'healthy',
          },
          {
            id: 'slot-orphaned-audit',
            slotName: 'cdc_legacy_search_sync',
            sinkConnector: 'decommissioned-indexer',
            active: false,
            retainedWalMb: 7480,
            maxSafeWalMb: 8192,
            applyLagSeconds: 5400,
            health: 'disk-exhaustion-risk',
          },
        ],
      },
    ],
  },
];
