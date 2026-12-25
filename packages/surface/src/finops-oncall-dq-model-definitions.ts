/**
 * Horizon-41: Pure-Tailwind Generative In-Canvas CostAllocationMatrix, IncidentOnCallScheduleCard,
 * DataQualityRuleTable, and ModelRegistryCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const costAllocationEnvironmentSchema = Type.Union([
  Type.Literal('production'),
  Type.Literal('staging'),
  Type.Literal('sandbox'),
  Type.Literal('shared-infra'),
]);

export const costAllocationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    businessUnit: Type.String({ minLength: 1, maxLength: 100 }),
    environment: costAllocationEnvironmentSchema,
    computeUsd: Type.Number({ minimum: 0 }),
    aiTokensUsd: Type.Number({ minimum: 0 }),
    storageUsd: Type.Number({ minimum: 0 }),
    budgetUsd: Type.Number({ minimum: 1 }),
    taggedCoveragePercent: Type.Number({ minimum: 0, maximum: 100 }),
  },
  { additionalProperties: false },
);

export const costAllocationMatrixPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    currency: Type.Optional(Type.String({ minLength: 1, maxLength: 8 })),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    allocations: Type.Array(costAllocationItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const oncallEscalationTierSchema = Type.Union([
  Type.Literal('L1-triage'),
  Type.Literal('L2-service-owner'),
  Type.Literal('L3-principal'),
]);

export const oncallCoverageStateSchema = Type.Union([
  Type.Literal('covered'),
  Type.Literal('handoff-due'),
  Type.Literal('gap-alert'),
]);

export const oncallRotationItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    rotationName: Type.String({ minLength: 1, maxLength: 100 }),
    primaryResponder: Type.String({ minLength: 1, maxLength: 80 }),
    secondaryResponder: Type.String({ minLength: 1, maxLength: 80 }),
    escalationTier: oncallEscalationTierSchema,
    handoffRemainingHours: Type.Number({ minimum: 0 }),
    activeIncidents: Type.Integer({ minimum: 0 }),
    coverageState: oncallCoverageStateSchema,
  },
  { additionalProperties: false },
);

export const incidentOnCallScheduleCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    rotations: Type.Array(oncallRotationItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const dataQualityDimensionSchema = Type.Union([
  Type.Literal('completeness'),
  Type.Literal('uniqueness'),
  Type.Literal('freshness'),
  Type.Literal('referential-integrity'),
  Type.Literal('distribution-drift'),
]);

export const dataQualitySeveritySchema = Type.Union([
  Type.Literal('blocking'),
  Type.Literal('warning'),
  Type.Literal('audit-only'),
]);

export const dataQualityRuleItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    datasetName: Type.String({ minLength: 1, maxLength: 100 }),
    ruleName: Type.String({ minLength: 1, maxLength: 120 }),
    dimension: dataQualityDimensionSchema,
    evaluatedRows: Type.Integer({ minimum: 1 }),
    failedRows: Type.Integer({ minimum: 0 }),
    thresholdPercent: Type.Number({ minimum: 0, maximum: 100 }),
    severity: dataQualitySeveritySchema,
  },
  { additionalProperties: false },
);

export const dataQualityRuleTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    rules: Type.Array(dataQualityRuleItemSchema, { minItems: 1, maxItems: 50 }),
  },
  { additionalProperties: false },
);

export const modelRegistryStageSchema = Type.Union([
  Type.Literal('champion'),
  Type.Literal('challenger-canary'),
  Type.Literal('shadow-eval'),
  Type.Literal('deprecated'),
]);

export const modelRegistryItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    modelName: Type.String({ minLength: 1, maxLength: 100 }),
    versionTag: Type.String({ minLength: 1, maxLength: 48 }),
    stage: modelRegistryStageSchema,
    trafficWeightPercent: Type.Number({ minimum: 0, maximum: 100 }),
    ttftP95Ms: Type.Number({ minimum: 0 }),
    evalPassPercent: Type.Number({ minimum: 0, maximum: 100 }),
  },
  { additionalProperties: false },
);

export const modelRegistryCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    models: Type.Array(modelRegistryItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type CostAllocationMatrixWidgetProps = Static<typeof costAllocationMatrixPropsSchema>;
export type IncidentOnCallScheduleCardWidgetProps = Static<typeof incidentOnCallScheduleCardPropsSchema>;
export type DataQualityRuleTableWidgetProps = Static<typeof dataQualityRuleTablePropsSchema>;
export type ModelRegistryCardWidgetProps = Static<typeof modelRegistryCardPropsSchema>;

export interface ComputedCostAllocationSummary {
  readonly totalUnits: number;
  readonly totalSpendUsd: number;
  readonly totalBudgetUsd: number;
  readonly overBudgetCount: number;
  readonly lowTagCoverageCount: number;
  readonly aiSpendSharePercent: number;
}

export function computeCostAllocationSummary(
  allocations: CostAllocationMatrixWidgetProps['allocations'],
): ComputedCostAllocationSummary {
  let totalSpendUsd = 0;
  let totalBudgetUsd = 0;
  let totalAiUsd = 0;
  let overBudgetCount = 0;
  let lowTagCoverageCount = 0;

  for (const item of allocations) {
    const unitTotal = item.computeUsd + item.aiTokensUsd + item.storageUsd;
    totalSpendUsd += unitTotal;
    totalBudgetUsd += item.budgetUsd;
    totalAiUsd += item.aiTokensUsd;
    if (unitTotal > item.budgetUsd) overBudgetCount += 1;
    if (item.taggedCoveragePercent < 90) lowTagCoverageCount += 1;
  }

  return {
    totalUnits: allocations.length,
    totalSpendUsd: Number(totalSpendUsd.toFixed(2)),
    totalBudgetUsd: Number(totalBudgetUsd.toFixed(2)),
    overBudgetCount,
    lowTagCoverageCount,
    aiSpendSharePercent:
      totalSpendUsd > 0 ? Number(((totalAiUsd / totalSpendUsd) * 100).toFixed(1)) : 0,
  };
}

export interface ComputedOnCallScheduleSummary {
  readonly totalRotations: number;
  readonly gapAlertCount: number;
  readonly handoffDueCount: number;
  readonly totalActiveIncidents: number;
}

export function computeOnCallScheduleSummary(
  rotations: IncidentOnCallScheduleCardWidgetProps['rotations'],
): ComputedOnCallScheduleSummary {
  let gapAlertCount = 0;
  let handoffDueCount = 0;
  let totalActiveIncidents = 0;

  for (const rot of rotations) {
    if (rot.coverageState === 'gap-alert') gapAlertCount += 1;
    else if (rot.coverageState === 'handoff-due') handoffDueCount += 1;
    totalActiveIncidents += rot.activeIncidents;
  }

  return {
    totalRotations: rotations.length,
    gapAlertCount,
    handoffDueCount,
    totalActiveIncidents,
  };
}

export interface ComputedDataQualitySummary {
  readonly totalRules: number;
  readonly breachedRuleCount: number;
  readonly blockingBreachCount: number;
  readonly overallPassPercent: number;
}

export function computeDataQualitySummary(
  rules: DataQualityRuleTableWidgetProps['rules'],
): ComputedDataQualitySummary {
  let breachedRuleCount = 0;
  let blockingBreachCount = 0;
  let totalEvaluated = 0;
  let totalFailed = 0;

  for (const rule of rules) {
    const safeEval = Math.max(1, rule.evaluatedRows);
    const clampedFail = Math.min(safeEval, Math.max(0, rule.failedRows));
    const passPct = ((safeEval - clampedFail) / safeEval) * 100;
    if (passPct < rule.thresholdPercent) {
      breachedRuleCount += 1;
      if (rule.severity === 'blocking') blockingBreachCount += 1;
    }
    totalEvaluated += safeEval;
    totalFailed += clampedFail;
  }

  return {
    totalRules: rules.length,
    breachedRuleCount,
    blockingBreachCount,
    overallPassPercent:
      totalEvaluated > 0
        ? Number((((totalEvaluated - totalFailed) / totalEvaluated) * 100).toFixed(2))
        : 100,
  };
}

export interface ComputedModelRegistrySummary {
  readonly totalModels: number;
  readonly championCount: number;
  readonly canaryCount: number;
  readonly totalTrafficPercent: number;
  readonly trafficBalanced: boolean;
  readonly avgEvalPassPercent: number;
}

export function computeModelRegistrySummary(
  models: ModelRegistryCardWidgetProps['models'],
): ComputedModelRegistrySummary {
  let championCount = 0;
  let canaryCount = 0;
  let totalTrafficPercent = 0;
  let sumEval = 0;

  for (const m of models) {
    if (m.stage === 'champion') championCount += 1;
    else if (m.stage === 'challenger-canary') canaryCount += 1;
    totalTrafficPercent += m.trafficWeightPercent;
    sumEval += m.evalPassPercent;
  }

  const roundedTraffic = Number(totalTrafficPercent.toFixed(1));
  return {
    totalModels: models.length,
    championCount,
    canaryCount,
    totalTrafficPercent: roundedTraffic,
    trafficBalanced: Math.abs(roundedTraffic - 100) <= 0.5,
    avgEvalPassPercent:
      models.length > 0 ? Number((sumEval / models.length).toFixed(1)) : 0,
  };
}

export const finopsOncallDqModelWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'cost-allocation-matrix',
    dataKind: 'none',
    propsSchema: costAllocationMatrixPropsSchema,
    description:
      'FinOps cloud & AI token chargeback cost-allocation matrix displaying business-unit compute, LLM token, and storage spend against monthly budget, resource tag coverage %, over-budget alerts, $param unit selection, and actionParam chargeback export trigger.',
    examples: [
      {
        title: 'Cloud & AI Token Chargeback Matrix',
        currency: '$',
        param: '$selectedBusinessUnitId',
        actionLabel: 'Export Showback Ledger',
        actionParam: '$chargebackExportAction',
        allocations: [
          {
            id: 'bu-copilot',
            businessUnit: 'Enterprise AI Copilot',
            environment: 'production',
            computeUsd: 18400,
            aiTokensUsd: 26800,
            storageUsd: 3100,
            budgetUsd: 45000,
            taggedCoveragePercent: 98.4,
          },
          {
            id: 'bu-data-platform',
            businessUnit: 'Realtime Analytics Lakehouse',
            environment: 'shared-infra',
            computeUsd: 22100,
            aiTokensUsd: 4200,
            storageUsd: 9600,
            budgetUsd: 40000,
            taggedCoveragePercent: 86.5,
          },
        ],
      },
    ],
  },
  {
    type: 'incident-oncall-schedule-card',
    dataKind: 'none',
    propsSchema: incidentOnCallScheduleCardPropsSchema,
    description:
      'SRE incident on-call rotation & escalation readiness card displaying primary/secondary responders, L1/L2/L3 escalation tiers, shift handoff countdown hours, active P1/P2 incident load, coverage gap alerts, $param rotation selection, and actionParam page-escalation trigger.',
    examples: [
      {
        title: 'Global SRE Follow-the-Sun On-Call Roster',
        param: '$selectedRotationId',
        actionLabel: 'Trigger Pager Drill',
        actionParam: '$oncallDrillAction',
        rotations: [
          {
            id: 'rot-core-apac',
            rotationName: 'APAC Core Runtime & Gateway',
            primaryResponder: 'lin.chen',
            secondaryResponder: 'mei.tan',
            escalationTier: 'L2-service-owner',
            handoffRemainingHours: 5.5,
            activeIncidents: 0,
            coverageState: 'covered',
          },
          {
            id: 'rot-ai-inference',
            rotationName: 'LLM Serving & GPU Cluster',
            primaryResponder: 'alex.wu',
            secondaryResponder: 'unassigned',
            escalationTier: 'L3-principal',
            handoffRemainingHours: 1.2,
            activeIncidents: 2,
            coverageState: 'gap-alert',
          },
        ],
      },
    ],
  },
  {
    type: 'data-quality-rule-table',
    dataKind: 'none',
    propsSchema: dataQualityRuleTablePropsSchema,
    description:
      'Lakehouse & warehouse data-quality assertion table displaying dataset SLA rules across completeness, uniqueness, freshness, referential-integrity, and distribution-drift dimensions, evaluated vs failed row counts, pass threshold %, blocking/warning severity, and $param rule inspection.',
    examples: [
      {
        title: 'Warehouse Data-Contract & Quality Assertions',
        param: '$selectedDqRuleId',
        rules: [
          {
            id: 'dq-orders-pk',
            datasetName: 'mart.fact_settlement_orders',
            ruleName: 'order_id + tenant_id composite uniqueness',
            dimension: 'uniqueness',
            evaluatedRows: 1250000,
            failedRows: 0,
            thresholdPercent: 100,
            severity: 'blocking',
          },
          {
            id: 'dq-events-drift',
            datasetName: 'raw.telemetry_inference_spans',
            ruleName: 'token_count PSI distribution drift',
            dimension: 'distribution-drift',
            evaluatedRows: 480000,
            failedRows: 19200,
            thresholdPercent: 98,
            severity: 'blocking',
          },
        ],
      },
    ],
  },
  {
    type: 'model-registry-card',
    dataKind: 'none',
    propsSchema: modelRegistryCardPropsSchema,
    description:
      'Enterprise AI/ML model registry & champion-challenger traffic router card displaying deployed model versions, champion/challenger-canary/shadow-eval/deprecated stages, live traffic split %, P95 TTFT latency (ms), golden eval pass %, $param version selection, and actionParam promotion trigger.',
    examples: [
      {
        title: 'Production Model Registry & Traffic Split',
        param: '$selectedModelRegistryId',
        actionLabel: 'Promote Challenger',
        actionParam: '$promoteModelAction',
        models: [
          {
            id: 'mdl-prod-v4',
            modelName: 'enterprise-reasoner-32b',
            versionTag: 'v4.2.0-int8',
            stage: 'champion',
            trafficWeightPercent: 85,
            ttftP95Ms: 310,
            evalPassPercent: 94.6,
          },
          {
            id: 'mdl-canary-v5',
            modelName: 'enterprise-reasoner-32b',
            versionTag: 'v4.3.0-dpo-rc1',
            stage: 'challenger-canary',
            trafficWeightPercent: 15,
            ttftP95Ms: 285,
            evalPassPercent: 96.2,
          },
        ],
      },
    ],
  },
];
