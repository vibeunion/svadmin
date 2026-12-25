/**
 * Horizon-39: Pure-Tailwind Generative In-Canvas SloBurnRateCard, SbomVulnerabilityTable,
 * ChaosExperimentCard, and QuotaEntitlementTable Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const sloAlertStateSchema = Type.Union([
  Type.Literal('healthy'),
  Type.Literal('warning'),
  Type.Literal('page-critical'),
  Type.Literal('exhausted'),
]);

export const sloObjectiveItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    service: Type.String({ minLength: 1, maxLength: 100 }),
    sloName: Type.String({ minLength: 1, maxLength: 120 }),
    targetPercent: Type.Number({ minimum: 50, maximum: 99.9999 }),
    currentPercent: Type.Number({ minimum: 0, maximum: 100 }),
    budgetRemainingPercent: Type.Number({ minimum: 0, maximum: 100 }),
    fastBurn1h: Type.Number({ minimum: 0 }),
    slowBurn6h: Type.Number({ minimum: 0 }),
    windowDays: Type.Integer({ minimum: 1, maximum: 90 }),
    alertState: sloAlertStateSchema,
  },
  { additionalProperties: false },
);

export const sloBurnRateCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    objectives: Type.Array(sloObjectiveItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const sbomEcosystemSchema = Type.Union([
  Type.Literal('npm'),
  Type.Literal('cargo'),
  Type.Literal('pypi'),
  Type.Literal('golang'),
  Type.Literal('maven'),
  Type.Literal('oci'),
]);

export const sbomVexStatusSchema = Type.Union([
  Type.Literal('affected'),
  Type.Literal('not-affected'),
  Type.Literal('fixed'),
  Type.Literal('under-investigation'),
]);

export const sbomVulnerabilityItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    packageName: Type.String({ minLength: 1, maxLength: 140 }),
    version: Type.String({ minLength: 1, maxLength: 64 }),
    ecosystem: sbomEcosystemSchema,
    cveId: Type.String({ minLength: 3, maxLength: 40 }),
    cvssScore: Type.Number({ minimum: 0, maximum: 10 }),
    epssPercent: Type.Number({ minimum: 0, maximum: 100 }),
    vexStatus: sbomVexStatusSchema,
    fixVersion: Type.Optional(Type.String({ maxLength: 64 })),
    licenseSpdx: Type.String({ minLength: 1, maxLength: 48 }),
  },
  { additionalProperties: false },
);

export const sbomVulnerabilityTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    packages: Type.Array(sbomVulnerabilityItemSchema, { minItems: 1, maxItems: 50 }),
  },
  { additionalProperties: false },
);

export const chaosFaultTypeSchema = Type.Union([
  Type.Literal('network-latency'),
  Type.Literal('pod-kill'),
  Type.Literal('az-blackhole'),
  Type.Literal('cpu-stress'),
  Type.Literal('dns-failover'),
  Type.Literal('db-failover'),
]);

export const chaosExperimentStatusSchema = Type.Union([
  Type.Literal('scheduled'),
  Type.Literal('injecting'),
  Type.Literal('verifying'),
  Type.Literal('passed'),
  Type.Literal('halted'),
]);

export const chaosExperimentItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 140 }),
    targetService: Type.String({ minLength: 1, maxLength: 100 }),
    faultType: chaosFaultTypeSchema,
    blastRadiusPercent: Type.Number({ minimum: 0, maximum: 100 }),
    steadyStatePassed: Type.Boolean(),
    recoverySeconds: Type.Number({ minimum: 0 }),
    mttrTargetSeconds: Type.Number({ minimum: 1 }),
    autoAborted: Type.Boolean(),
    status: chaosExperimentStatusSchema,
  },
  { additionalProperties: false },
);

export const chaosExperimentCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    experiments: Type.Array(chaosExperimentItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const entitlementPlanTierSchema = Type.Union([
  Type.Literal('free'),
  Type.Literal('pro'),
  Type.Literal('enterprise'),
  Type.Literal('dedicated'),
]);

export const entitlementEnforcementSchema = Type.Union([
  Type.Literal('hard-block'),
  Type.Literal('soft-overage'),
  Type.Literal('throttle'),
  Type.Literal('audit-only'),
]);

export const entitlementResetCadenceSchema = Type.Union([
  Type.Literal('hourly'),
  Type.Literal('daily'),
  Type.Literal('monthly'),
  Type.Literal('annual'),
]);

export const quotaEntitlementItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    featureKey: Type.String({ minLength: 1, maxLength: 100 }),
    featureLabel: Type.String({ minLength: 1, maxLength: 120 }),
    planTier: entitlementPlanTierSchema,
    usedUnits: Type.Number({ minimum: 0 }),
    limitUnits: Type.Number({ minimum: 1 }),
    unit: Type.String({ minLength: 1, maxLength: 32 }),
    enforcement: entitlementEnforcementSchema,
    resetCadence: entitlementResetCadenceSchema,
  },
  { additionalProperties: false },
);

export const quotaEntitlementTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    entitlements: Type.Array(quotaEntitlementItemSchema, { minItems: 1, maxItems: 50 }),
  },
  { additionalProperties: false },
);

export type SloBurnRateCardWidgetProps = Static<typeof sloBurnRateCardPropsSchema>;
export type SbomVulnerabilityTableWidgetProps = Static<typeof sbomVulnerabilityTablePropsSchema>;
export type ChaosExperimentCardWidgetProps = Static<typeof chaosExperimentCardPropsSchema>;
export type QuotaEntitlementTableWidgetProps = Static<typeof quotaEntitlementTablePropsSchema>;

export interface ComputedSloBurnRateSummary {
  readonly totalObjectives: number;
  readonly healthyCount: number;
  readonly warningCount: number;
  readonly pagingOrExhaustedCount: number;
  readonly minBudgetRemainingPercent: number;
  readonly maxFastBurn1h: number;
}

export function computeSloBurnRateSummary(
  objectives: SloBurnRateCardWidgetProps['objectives'],
): ComputedSloBurnRateSummary {
  let healthyCount = 0;
  let warningCount = 0;
  let pagingOrExhaustedCount = 0;
  let minBudget = objectives.length > 0 ? Number.POSITIVE_INFINITY : 100;
  let maxFastBurn1h = 0;

  for (const obj of objectives) {
    if (obj.alertState === 'healthy') healthyCount += 1;
    else if (obj.alertState === 'warning') warningCount += 1;
    else pagingOrExhaustedCount += 1;

    if (obj.budgetRemainingPercent < minBudget) minBudget = obj.budgetRemainingPercent;
    if (obj.fastBurn1h > maxFastBurn1h) maxFastBurn1h = obj.fastBurn1h;
  }

  return {
    totalObjectives: objectives.length,
    healthyCount,
    warningCount,
    pagingOrExhaustedCount,
    minBudgetRemainingPercent: Number.isFinite(minBudget) ? Number(minBudget.toFixed(1)) : 100,
    maxFastBurn1h: Number(maxFastBurn1h.toFixed(2)),
  };
}

export interface ComputedSbomVulnerabilitySummary {
  readonly totalFindings: number;
  readonly criticalAffectedCount: number;
  readonly actionableAffectedCount: number;
  readonly fixedOrNotAffectedCount: number;
  readonly maxCvssScore: number;
  readonly maxEpssPercent: number;
}

export function computeSbomVulnerabilitySummary(
  packages: SbomVulnerabilityTableWidgetProps['packages'],
): ComputedSbomVulnerabilitySummary {
  let criticalAffectedCount = 0;
  let actionableAffectedCount = 0;
  let fixedOrNotAffectedCount = 0;
  let maxCvssScore = 0;
  let maxEpssPercent = 0;

  for (const pkg of packages) {
    const isExempt = pkg.vexStatus === 'fixed' || pkg.vexStatus === 'not-affected';
    if (isExempt) {
      fixedOrNotAffectedCount += 1;
    } else {
      actionableAffectedCount += 1;
      if (pkg.cvssScore >= 9.0) criticalAffectedCount += 1;
    }
    if (pkg.cvssScore > maxCvssScore) maxCvssScore = pkg.cvssScore;
    if (pkg.epssPercent > maxEpssPercent) maxEpssPercent = pkg.epssPercent;
  }

  return {
    totalFindings: packages.length,
    criticalAffectedCount,
    actionableAffectedCount,
    fixedOrNotAffectedCount,
    maxCvssScore: Number(maxCvssScore.toFixed(1)),
    maxEpssPercent: Number(maxEpssPercent.toFixed(2)),
  };
}

export interface ComputedChaosExperimentSummary {
  readonly totalExperiments: number;
  readonly passedCount: number;
  readonly haltedOrAbortedCount: number;
  readonly activeCount: number;
  readonly mttrBreachCount: number;
  readonly avgRecoverySeconds: number;
}

export function computeChaosExperimentSummary(
  experiments: ChaosExperimentCardWidgetProps['experiments'],
): ComputedChaosExperimentSummary {
  let passedCount = 0;
  let haltedOrAbortedCount = 0;
  let activeCount = 0;
  let mttrBreachCount = 0;
  let sumRecovery = 0;

  for (const exp of experiments) {
    if (exp.status === 'passed' && exp.steadyStatePassed && !exp.autoAborted) passedCount += 1;
    else if (exp.status === 'halted' || exp.autoAborted || !exp.steadyStatePassed) {
      haltedOrAbortedCount += 1;
    } else {
      activeCount += 1;
    }
    if (exp.recoverySeconds > exp.mttrTargetSeconds) mttrBreachCount += 1;
    sumRecovery += exp.recoverySeconds;
  }

  return {
    totalExperiments: experiments.length,
    passedCount,
    haltedOrAbortedCount,
    activeCount,
    mttrBreachCount,
    avgRecoverySeconds:
      experiments.length > 0 ? Number((sumRecovery / experiments.length).toFixed(1)) : 0,
  };
}

export interface ComputedQuotaEntitlementSummary {
  readonly totalEntitlements: number;
  readonly overLimitCount: number;
  readonly nearLimitCount: number;
  readonly healthyCount: number;
  readonly maxUtilizationPercent: number;
}

export function computeQuotaEntitlementSummary(
  entitlements: QuotaEntitlementTableWidgetProps['entitlements'],
): ComputedQuotaEntitlementSummary {
  let overLimitCount = 0;
  let nearLimitCount = 0;
  let healthyCount = 0;
  let maxUtilizationPercent = 0;

  for (const ent of entitlements) {
    const pct = ent.limitUnits > 0 ? (ent.usedUnits / ent.limitUnits) * 100 : 0;
    if (pct > maxUtilizationPercent) maxUtilizationPercent = pct;
    if (pct >= 100) overLimitCount += 1;
    else if (pct >= 80) nearLimitCount += 1;
    else healthyCount += 1;
  }

  return {
    totalEntitlements: entitlements.length,
    overLimitCount,
    nearLimitCount,
    healthyCount,
    maxUtilizationPercent: Number(maxUtilizationPercent.toFixed(1)),
  };
}

export const sloSbomChaosEntitlementWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'slo-burn-rate-card',
    dataKind: 'none',
    propsSchema: sloBurnRateCardPropsSchema,
    description:
      'Google SRE multi-window multi-burn-rate SLO & error-budget card displaying service objectives, target vs current availability %, remaining error budget %, 1h fast-burn and 6h slow-burn multipliers, alert state, $param objective selection, and actionParam release-freeze trigger.',
    examples: [
      {
        title: 'Multi-Window SRE SLO & Error Budget Burn',
        param: '$selectedSloId',
        actionLabel: 'Enforce Release Freeze',
        actionParam: '$sloFreezeAction',
        objectives: [
          {
            id: 'slo-checkout-avail',
            service: 'checkout-orchestrator',
            sloName: '99.95% Payment Availability',
            targetPercent: 99.95,
            currentPercent: 99.89,
            budgetRemainingPercent: 14.2,
            fastBurn1h: 14.8,
            slowBurn6h: 6.4,
            windowDays: 30,
            alertState: 'page-critical',
          },
          {
            id: 'slo-search-lat',
            service: 'vector-search-api',
            sloName: '99.9% P99 < 250ms',
            targetPercent: 99.9,
            currentPercent: 99.96,
            budgetRemainingPercent: 60.0,
            fastBurn1h: 0.7,
            slowBurn6h: 0.8,
            windowDays: 30,
            alertState: 'healthy',
          },
        ],
      },
    ],
  },
  {
    type: 'sbom-vulnerability-table',
    dataKind: 'none',
    propsSchema: sbomVulnerabilityTablePropsSchema,
    description:
      'Software supply-chain SBOM vulnerability, CVSS, EPSS exploit probability & OpenVEX status matrix displaying package coordinates, ecosystems (npm/cargo/pypi/golang/maven/oci), CVE IDs, fix versions, SPDX licenses, and $param finding selection.',
    examples: [
      {
        title: 'Production SBOM CVE, EPSS & OpenVEX Triage',
        param: '$selectedSbomCveId',
        packages: [
          {
            id: 'sbom-openssl',
            packageName: 'openssl-libcrypto',
            version: '3.2.0-r1',
            ecosystem: 'oci',
            cveId: 'CVE-2026-4102',
            cvssScore: 9.4,
            epssPercent: 34.5,
            vexStatus: 'affected',
            fixVersion: '3.2.2-r0',
            licenseSpdx: 'Apache-2.0',
          },
          {
            id: 'sbom-tokio',
            packageName: 'tokio',
            version: '1.55.0',
            ecosystem: 'cargo',
            cveId: 'CVE-2026-1988',
            cvssScore: 7.5,
            epssPercent: 0.4,
            vexStatus: 'not-affected',
            licenseSpdx: 'MIT',
          },
        ],
      },
    ],
  },
  {
    type: 'chaos-experiment-card',
    dataKind: 'none',
    propsSchema: chaosExperimentCardPropsSchema,
    description:
      'Resilience engineering & GameDay chaos fault-injection card displaying fault types (network-latency/pod-kill/az-blackhole/cpu-stress/dns-failover/db-failover), blast radius %, steady-state hypothesis verdict, recovery seconds vs MTTR target, auto-abort guardrails, and actionParam kill-switch trigger.',
    examples: [
      {
        title: 'GameDay Chaos Fault-Injection & MTTR Verification',
        actionLabel: 'Halt Active Faults',
        actionParam: '$chaosHaltAction',
        experiments: [
          {
            id: 'chaos-az-failover',
            title: 'ap-northeast-1a AZ Blackhole Failover',
            targetService: 'pg-primary-cluster',
            faultType: 'az-blackhole',
            blastRadiusPercent: 33.3,
            steadyStatePassed: true,
            recoverySeconds: 18.4,
            mttrTargetSeconds: 30,
            autoAborted: false,
            status: 'passed',
          },
          {
            id: 'chaos-redis-lat',
            title: 'Session Cache 250ms Jitter Injection',
            targetService: 'auth-session-edge',
            faultType: 'network-latency',
            blastRadiusPercent: 25.0,
            steadyStatePassed: false,
            recoverySeconds: 47.0,
            mttrTargetSeconds: 20,
            autoAborted: true,
            status: 'halted',
          },
        ],
      },
    ],
  },
  {
    type: 'quota-entitlement-table',
    dataKind: 'none',
    propsSchema: quotaEntitlementTablePropsSchema,
    description:
      'Enterprise SaaS plan entitlement, usage quota & hard/soft overage policy matrix displaying feature keys, plan tiers (free/pro/enterprise/dedicated), consumed vs entitled units, enforcement modes (hard-block/soft-overage/throttle/audit-only), reset cadences, and $param feature inspection.',
    examples: [
      {
        title: 'Tenant SaaS Entitlements & Rate-Quota Governance',
        param: '$selectedEntitlementId',
        entitlements: [
          {
            id: 'ent-ai-tokens',
            featureKey: 'ai.monthly_tokens_m',
            featureLabel: 'Monthly AI Inference Tokens',
            planTier: 'enterprise',
            usedUnits: 485,
            limitUnits: 500,
            unit: 'M tok',
            enforcement: 'soft-overage',
            resetCadence: 'monthly',
          },
          {
            id: 'ent-audit-seats',
            featureKey: 'iam.sso_admin_seats',
            featureLabel: 'SCIM Provisioned Admin Seats',
            planTier: 'enterprise',
            usedUnits: 54,
            limitUnits: 50,
            unit: 'seats',
            enforcement: 'hard-block',
            resetCadence: 'annual',
          },
        ],
      },
    ],
  },
];
