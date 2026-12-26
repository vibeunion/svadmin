/**
 * Horizon-45: Pure-Tailwind Generative In-Canvas EgressAllowlistAuditCard, FeatureFlagBlastRadiusCard,
 * DbLockContentionCard, and GreenopsCarbonIntensityCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const egressRuleVerdictSchema = Type.Union([
  Type.Literal('enforced'),
  Type.Literal('unpinned-tls'),
  Type.Literal('ssrf-blocked'),
]);

export const egressAllowlistRuleItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    destinationPattern: Type.String({ minLength: 1, maxLength: 120 }),
    protocolPort: Type.String({ minLength: 1, maxLength: 40 }),
    tls13Required: Type.Boolean(),
    allowedRequestsCount: Type.Integer({ minimum: 0 }),
    deniedSsrfAttempts: Type.Integer({ minimum: 0 }),
    verdict: egressRuleVerdictSchema,
  },
  { additionalProperties: false },
);

export const egressAllowlistAuditCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    rules: Type.Array(egressAllowlistRuleItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const flagBlastPostureSchema = Type.Union([
  Type.Literal('contained'),
  Type.Literal('elevated'),
  Type.Literal('kill-switch-ready'),
]);

export const featureFlagBlastItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    flagKey: Type.String({ minLength: 1, maxLength: 120 }),
    ownerTeam: Type.String({ minLength: 1, maxLength: 80 }),
    exposedTenants: Type.Integer({ minimum: 0 }),
    totalTenants: Type.Integer({ minimum: 1 }),
    downstreamServicesCount: Type.Integer({ minimum: 1 }),
    errorDeltaBps: Type.Number({ minimum: -10000, maximum: 10000 }),
    posture: flagBlastPostureSchema,
  },
  { additionalProperties: false },
);

export const featureFlagBlastRadiusCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    flags: Type.Array(featureFlagBlastItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const dbLockSeveritySchema = Type.Union([
  Type.Literal('nominal'),
  Type.Literal('queueing'),
  Type.Literal('deadlock-risk'),
]);

export const dbLockBlockerItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    blockerPid: Type.Integer({ minimum: 1 }),
    relationName: Type.String({ minLength: 1, maxLength: 120 }),
    lockMode: Type.Union([
      Type.Literal('AccessExclusive'),
      Type.Literal('RowExclusive'),
      Type.Literal('ShareUpdateExclusive'),
      Type.Literal('AdvisoryXact'),
    ]),
    blockedWaitersCount: Type.Integer({ minimum: 0 }),
    maxWaitDurationMs: Type.Number({ minimum: 0 }),
    severity: dbLockSeveritySchema,
  },
  { additionalProperties: false },
);

export const dbLockContentionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    blockers: Type.Array(dbLockBlockerItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const carbonGridBandSchema = Type.Union([
  Type.Literal('low-carbon'),
  Type.Literal('moderate'),
  Type.Literal('high-carbon-defer'),
]);

export const greenopsRegionCarbonItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    regionLabel: Type.String({ minLength: 1, maxLength: 100 }),
    gramsCo2PerKwh: Type.Number({ minimum: 0 }),
    renewablePercent: Type.Number({ minimum: 0, maximum: 100 }),
    deferrableBatchKwh: Type.Number({ minimum: 0 }),
    estimatedKgCo2Saved: Type.Number({ minimum: 0 }),
    band: carbonGridBandSchema,
  },
  { additionalProperties: false },
);

export const greenopsCarbonIntensityCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    regions: Type.Array(greenopsRegionCarbonItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type EgressAllowlistAuditCardWidgetProps = Static<
  typeof egressAllowlistAuditCardPropsSchema
>;
export type FeatureFlagBlastRadiusCardWidgetProps = Static<
  typeof featureFlagBlastRadiusCardPropsSchema
>;
export type DbLockContentionCardWidgetProps = Static<
  typeof dbLockContentionCardPropsSchema
>;
export type GreenopsCarbonIntensityCardWidgetProps = Static<
  typeof greenopsCarbonIntensityCardPropsSchema
>;

export interface ComputedEgressAllowlistAuditSummary {
  readonly totalRules: number;
  readonly tls13EnforcedCount: number;
  readonly totalDeniedSsrfAttempts: number;
  readonly unpinnedCount: number;
}

export function computeEgressAllowlistAuditSummary(
  rules: EgressAllowlistAuditCardWidgetProps['rules'],
): ComputedEgressAllowlistAuditSummary {
  let tls13EnforcedCount = 0;
  let totalDeniedSsrfAttempts = 0;
  let unpinnedCount = 0;

  for (const r of rules) {
    if (r.tls13Required) tls13EnforcedCount += 1;
    totalDeniedSsrfAttempts += Math.max(0, Math.trunc(r.deniedSsrfAttempts));
    if (r.verdict === 'unpinned-tls') unpinnedCount += 1;
  }

  return {
    totalRules: rules.length,
    tls13EnforcedCount,
    totalDeniedSsrfAttempts,
    unpinnedCount,
  };
}

export interface ComputedFeatureFlagBlastRadiusSummary {
  readonly totalFlags: number;
  readonly killSwitchAlertCount: number;
  readonly maxExposurePercent: number;
  readonly maxErrorDeltaBps: number;
}

export function computeFeatureFlagBlastRadiusSummary(
  flags: FeatureFlagBlastRadiusCardWidgetProps['flags'],
): ComputedFeatureFlagBlastRadiusSummary {
  let killSwitchAlertCount = 0;
  let maxExposurePercent = 0;
  let maxErrorDeltaBps = 0;

  for (const f of flags) {
    if (f.posture === 'kill-switch-ready' || f.errorDeltaBps >= 50) {
      killSwitchAlertCount += 1;
    }
    const tot = Math.max(1, f.totalTenants);
    const pct = Math.min(100, (Math.max(0, f.exposedTenants) / tot) * 100);
    if (pct > maxExposurePercent) maxExposurePercent = pct;
    if (f.errorDeltaBps > maxErrorDeltaBps) maxErrorDeltaBps = f.errorDeltaBps;
  }

  return {
    totalFlags: flags.length,
    killSwitchAlertCount,
    maxExposurePercent: Number(maxExposurePercent.toFixed(1)),
    maxErrorDeltaBps: Number(maxErrorDeltaBps.toFixed(1)),
  };
}

export interface ComputedDbLockContentionSummary {
  readonly totalBlockers: number;
  readonly deadlockRiskCount: number;
  readonly totalBlockedWaiters: number;
  readonly maxWaitDurationMs: number;
}

export function computeDbLockContentionSummary(
  blockers: DbLockContentionCardWidgetProps['blockers'],
): ComputedDbLockContentionSummary {
  let deadlockRiskCount = 0;
  let totalBlockedWaiters = 0;
  let maxWaitDurationMs = 0;

  for (const b of blockers) {
    if (b.severity === 'deadlock-risk' || b.maxWaitDurationMs >= 5000) {
      deadlockRiskCount += 1;
    }
    totalBlockedWaiters += Math.max(0, Math.trunc(b.blockedWaitersCount));
    if (b.maxWaitDurationMs > maxWaitDurationMs) maxWaitDurationMs = b.maxWaitDurationMs;
  }

  return {
    totalBlockers: blockers.length,
    deadlockRiskCount,
    totalBlockedWaiters,
    maxWaitDurationMs: Math.round(maxWaitDurationMs),
  };
}

export interface ComputedGreenopsCarbonIntensitySummary {
  readonly totalRegions: number;
  readonly lowCarbonRegions: number;
  readonly avgGramsCo2PerKwh: number;
  readonly totalEstimatedKgCo2Saved: number;
}

export function computeGreenopsCarbonIntensitySummary(
  regions: GreenopsCarbonIntensityCardWidgetProps['regions'],
): ComputedGreenopsCarbonIntensitySummary {
  let lowCarbonRegions = 0;
  let sumIntensity = 0;
  let totalEstimatedKgCo2Saved = 0;

  for (const reg of regions) {
    if (reg.band === 'low-carbon' || reg.gramsCo2PerKwh <= 150) {
      lowCarbonRegions += 1;
    }
    sumIntensity += Math.max(0, reg.gramsCo2PerKwh);
    totalEstimatedKgCo2Saved += Math.max(0, reg.estimatedKgCo2Saved);
  }

  return {
    totalRegions: regions.length,
    lowCarbonRegions,
    avgGramsCo2PerKwh:
      regions.length > 0 ? Number((sumIntensity / regions.length).toFixed(1)) : 0,
    totalEstimatedKgCo2Saved: Number(totalEstimatedKgCo2Saved.toFixed(1)),
  };
}

export const egressFlagLockCarbonWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'egress-allowlist-audit-card',
    dataKind: 'none',
    propsSchema: egressAllowlistAuditCardPropsSchema,
    description:
      'Zero-trust outbound egress firewall & SSRF domain allowlist audit card displaying destination patterns, protocol/port bindings, TLS 1.3 pin flags, allowed requests vs denied SSRF probes, $param rule selection, and actionParam strict egress lockdown trigger.',
    examples: [
      {
        title: 'Outbound Egress Firewall & SSRF Allowlist Audit',
        param: '$selectedEgressRuleId',
        actionLabel: 'Lock Egress Policy',
        actionParam: '$lockEgressPolicyAction',
        rules: [
          {
            id: 'egr-payment-gw',
            destinationPattern: 'api.settlement-gateway.example',
            protocolPort: 'HTTPS:443',
            tls13Required: true,
            allowedRequestsCount: 48200,
            deniedSsrfAttempts: 0,
            verdict: 'enforced',
          },
          {
            id: 'egr-webhook-relay',
            destinationPattern: '*.partner-webhooks.example',
            protocolPort: 'HTTPS:443',
            tls13Required: false,
            allowedRequestsCount: 9120,
            deniedSsrfAttempts: 17,
            verdict: 'ssrf-blocked',
          },
        ],
      },
    ],
  },
  {
    type: 'feature-flag-blast-radius-card',
    dataKind: 'none',
    propsSchema: featureFlagBlastRadiusCardPropsSchema,
    description:
      'Progressive feature-flag rollout blast-radius & emergency kill-switch readiness card displaying flag keys, owner teams, exposed/total tenant ratios, downstream dependent services, error-rate delta (bps), $param flag selection, and actionParam instant kill-switch trigger.',
    examples: [
      {
        title: 'Feature-Flag Blast Radius & Kill-Switch Governance',
        param: '$selectedBlastFlagId',
        actionLabel: 'Trigger Kill Switch',
        actionParam: '$triggerKillSwitchAction',
        flags: [
          {
            id: 'flg-async-settlement',
            flagKey: 'ledger.parallel_batch_commit_v3',
            ownerTeam: 'core-ledger',
            exposedTenants: 140,
            totalTenants: 500,
            downstreamServicesCount: 7,
            errorDeltaBps: 84,
            posture: 'kill-switch-ready',
          },
          {
            id: 'flg-compact-toolbar',
            flagKey: 'console.dense_query_filter_v2',
            ownerTeam: 'platform-ux',
            exposedTenants: 500,
            totalTenants: 500,
            downstreamServicesCount: 1,
            errorDeltaBps: -4,
            posture: 'contained',
          },
        ],
      },
    ],
  },
  {
    type: 'db-lock-contention-card',
    dataKind: 'none',
    propsSchema: dbLockContentionCardPropsSchema,
    description:
      'Relational database row, DDL & advisory lock-wait chain contention card displaying blocker backend PIDs, target relations, PostgreSQL lock modes (AccessExclusive/RowExclusive/ShareUpdateExclusive/AdvisoryXact), blocked waiter counts, max wait latency (ms), $param blocker selection, and actionParam safe blocker termination trigger.',
    examples: [
      {
        title: 'PostgreSQL Lock-Wait Chain & Deadlock Contention Triage',
        param: '$selectedLockBlockerId',
        actionLabel: 'Terminate Blocker PID',
        actionParam: '$terminateBlockerAction',
        blockers: [
          {
            id: 'lck-ddl-mig',
            blockerPid: 48219,
            relationName: 'public.tenant_invoices',
            lockMode: 'AccessExclusive',
            blockedWaitersCount: 23,
            maxWaitDurationMs: 8420,
            severity: 'deadlock-risk',
          },
          {
            id: 'lck-batch-upd',
            blockerPid: 51904,
            relationName: 'public.quota_counters',
            lockMode: 'RowExclusive',
            blockedWaitersCount: 2,
            maxWaitDurationMs: 310,
            severity: 'queueing',
          },
        ],
      },
    ],
  },
  {
    type: 'greenops-carbon-intensity-card',
    dataKind: 'none',
    propsSchema: greenopsCarbonIntensityCardPropsSchema,
    description:
      'Cloud & AI batch compute GreenOps grid carbon-intensity (gCO2eq/kWh) & workload region-shifting card displaying datacenter regions, grid carbon intensity, renewable power %, deferrable batch kWh, estimated kgCO2eq savings, $param region selection, and actionParam carbon-aware batch shift trigger.',
    examples: [
      {
        title: 'GreenOps Grid Carbon Intensity & Batch Compute Shifting',
        param: '$selectedCarbonRegionId',
        actionLabel: 'Shift Batch to Low-Carbon',
        actionParam: '$shiftGreenopsBatchAction',
        regions: [
          {
            id: 'reg-nordics',
            regionLabel: 'eu-north-stockholm',
            gramsCo2PerKwh: 28,
            renewablePercent: 94,
            deferrableBatchKwh: 640,
            estimatedKgCo2Saved: 218.5,
            band: 'low-carbon',
          },
          {
            id: 'reg-central',
            regionLabel: 'ap-east-peak-grid',
            gramsCo2PerKwh: 465,
            renewablePercent: 24,
            deferrableBatchKwh: 420,
            estimatedKgCo2Saved: 0,
            band: 'high-carbon-defer',
          },
        ],
      },
    ],
  },
];
