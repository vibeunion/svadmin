/**
 * Horizon-40: Pure-Tailwind Generative In-Canvas DoraMetricsScorecard, WafThreatRuleTable,
 * GpuClusterUtilizationCard, and ChangeFreezeCalendarCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const doraPerformanceBandSchema = Type.Union([
  Type.Literal('elite'),
  Type.Literal('high'),
  Type.Literal('medium'),
  Type.Literal('low'),
]);

export const doraTeamMetricItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    teamName: Type.String({ minLength: 1, maxLength: 100 }),
    deploymentFrequencyPerDay: Type.Number({ minimum: 0 }),
    leadTimeHours: Type.Number({ minimum: 0 }),
    changeFailureRatePercent: Type.Number({ minimum: 0, maximum: 100 }),
    mttrHours: Type.Number({ minimum: 0 }),
    band: doraPerformanceBandSchema,
  },
  { additionalProperties: false },
);

export const doraMetricsScorecardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    teams: Type.Array(doraTeamMetricItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const wafThreatCategorySchema = Type.Union([
  Type.Literal('sqli'),
  Type.Literal('xss'),
  Type.Literal('bot-credential-stuffing'),
  Type.Literal('l7-ddos'),
  Type.Literal('ssrf'),
  Type.Literal('prompt-injection'),
]);

export const wafMitigationActionSchema = Type.Union([
  Type.Literal('block'),
  Type.Literal('managed-challenge'),
  Type.Literal('rate-limit'),
  Type.Literal('log-only'),
]);

export const wafThreatRuleItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    ruleId: Type.String({ minLength: 1, maxLength: 64 }),
    ruleName: Type.String({ minLength: 1, maxLength: 120 }),
    category: wafThreatCategorySchema,
    action: wafMitigationActionSchema,
    matchedRequests: Type.Integer({ minimum: 0 }),
    blockedRequests: Type.Integer({ minimum: 0 }),
    falsePositivePercent: Type.Number({ minimum: 0, maximum: 100 }),
    latencyOverheadMs: Type.Number({ minimum: 0 }),
  },
  { additionalProperties: false },
);

export const wafThreatRuleTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    rules: Type.Array(wafThreatRuleItemSchema, { minItems: 1, maxItems: 50 }),
  },
  { additionalProperties: false },
);

export const gpuAcceleratorTypeSchema = Type.Union([
  Type.Literal('H100-80G'),
  Type.Literal('H200-141G'),
  Type.Literal('B200-192G'),
  Type.Literal('MI300X-192G'),
  Type.Literal('TPU-v6e'),
  Type.Literal('L40S-48G'),
]);

export const gpuPoolHealthStatusSchema = Type.Union([
  Type.Literal('optimal'),
  Type.Literal('underutilized'),
  Type.Literal('vram-bound'),
  Type.Literal('throttled'),
]);

export const gpuClusterPoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    poolName: Type.String({ minLength: 1, maxLength: 100 }),
    acceleratorType: gpuAcceleratorTypeSchema,
    allocatedGpus: Type.Integer({ minimum: 0 }),
    totalGpus: Type.Integer({ minimum: 1 }),
    smUtilizationPercent: Type.Number({ minimum: 0, maximum: 100 }),
    vramUsedGb: Type.Number({ minimum: 0 }),
    vramTotalGb: Type.Number({ minimum: 1 }),
    eccErrors: Type.Integer({ minimum: 0 }),
    status: gpuPoolHealthStatusSchema,
  },
  { additionalProperties: false },
);

export const gpuClusterUtilizationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(gpuClusterPoolItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const changeFreezeReasonSchema = Type.Union([
  Type.Literal('peak-traffic'),
  Type.Literal('quarter-close'),
  Type.Literal('security-incident'),
  Type.Literal('regulatory-audit'),
  Type.Literal('dr-failover'),
]);

export const changeFreezeEnforcementSchema = Type.Union([
  Type.Literal('strict-lock'),
  Type.Literal('canary-only'),
  Type.Literal('cab-approval'),
]);

export const changeFreezeWindowStateSchema = Type.Union([
  Type.Literal('active'),
  Type.Literal('upcoming'),
  Type.Literal('expired'),
]);

export const changeFreezeWindowItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    windowTitle: Type.String({ minLength: 1, maxLength: 120 }),
    scope: Type.String({ minLength: 1, maxLength: 100 }),
    reason: changeFreezeReasonSchema,
    enforcement: changeFreezeEnforcementSchema,
    remainingHours: Type.Number({ minimum: 0 }),
    breakGlassApprovals: Type.Integer({ minimum: 0 }),
    state: changeFreezeWindowStateSchema,
  },
  { additionalProperties: false },
);

export const changeFreezeCalendarCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    windows: Type.Array(changeFreezeWindowItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type DoraMetricsScorecardWidgetProps = Static<typeof doraMetricsScorecardPropsSchema>;
export type WafThreatRuleTableWidgetProps = Static<typeof wafThreatRuleTablePropsSchema>;
export type GpuClusterUtilizationCardWidgetProps = Static<typeof gpuClusterUtilizationCardPropsSchema>;
export type ChangeFreezeCalendarCardWidgetProps = Static<typeof changeFreezeCalendarCardPropsSchema>;

export interface ComputedDoraMetricsSummary {
  readonly totalTeams: number;
  readonly eliteCount: number;
  readonly highCount: number;
  readonly laggingCount: number;
  readonly avgChangeFailureRatePercent: number;
  readonly avgLeadTimeHours: number;
}

export function computeDoraMetricsSummary(
  teams: DoraMetricsScorecardWidgetProps['teams'],
): ComputedDoraMetricsSummary {
  let eliteCount = 0;
  let highCount = 0;
  let laggingCount = 0;
  let sumCfr = 0;
  let sumLead = 0;

  for (const team of teams) {
    if (team.band === 'elite') eliteCount += 1;
    else if (team.band === 'high') highCount += 1;
    else laggingCount += 1;
    sumCfr += team.changeFailureRatePercent;
    sumLead += team.leadTimeHours;
  }

  return {
    totalTeams: teams.length,
    eliteCount,
    highCount,
    laggingCount,
    avgChangeFailureRatePercent:
      teams.length > 0 ? Number((sumCfr / teams.length).toFixed(2)) : 0,
    avgLeadTimeHours: teams.length > 0 ? Number((sumLead / teams.length).toFixed(1)) : 0,
  };
}

export interface ComputedWafThreatRuleSummary {
  readonly totalRules: number;
  readonly enforcingBlockCount: number;
  readonly logOnlyCount: number;
  readonly highFalsePositiveCount: number;
  readonly totalMatchedRequests: number;
  readonly totalBlockedRequests: number;
}

export function computeWafThreatRuleSummary(
  rules: WafThreatRuleTableWidgetProps['rules'],
): ComputedWafThreatRuleSummary {
  let enforcingBlockCount = 0;
  let logOnlyCount = 0;
  let highFalsePositiveCount = 0;
  let totalMatchedRequests = 0;
  let totalBlockedRequests = 0;

  for (const rule of rules) {
    if (rule.action === 'block') enforcingBlockCount += 1;
    else if (rule.action === 'log-only') logOnlyCount += 1;
    if (rule.falsePositivePercent >= 2.0) highFalsePositiveCount += 1;
    totalMatchedRequests += rule.matchedRequests;
    totalBlockedRequests += rule.blockedRequests;
  }

  return {
    totalRules: rules.length,
    enforcingBlockCount,
    logOnlyCount,
    highFalsePositiveCount,
    totalMatchedRequests,
    totalBlockedRequests,
  };
}

export interface ComputedGpuClusterSummary {
  readonly totalPools: number;
  readonly allocatedGpus: number;
  readonly totalGpus: number;
  readonly constrainedPoolCount: number;
  readonly avgSmUtilizationPercent: number;
  readonly totalEccErrors: number;
}

export function computeGpuClusterSummary(
  pools: GpuClusterUtilizationCardWidgetProps['pools'],
): ComputedGpuClusterSummary {
  let allocatedGpus = 0;
  let totalGpus = 0;
  let constrainedPoolCount = 0;
  let sumSmUtil = 0;
  let totalEccErrors = 0;

  for (const pool of pools) {
    allocatedGpus += pool.allocatedGpus;
    totalGpus += pool.totalGpus;
    if (pool.status === 'vram-bound' || pool.status === 'throttled') constrainedPoolCount += 1;
    sumSmUtil += pool.smUtilizationPercent;
    totalEccErrors += pool.eccErrors;
  }

  return {
    totalPools: pools.length,
    allocatedGpus,
    totalGpus,
    constrainedPoolCount,
    avgSmUtilizationPercent:
      pools.length > 0 ? Number((sumSmUtil / pools.length).toFixed(1)) : 0,
    totalEccErrors,
  };
}

export interface ComputedChangeFreezeSummary {
  readonly totalWindows: number;
  readonly activeFreezeCount: number;
  readonly strictLockCount: number;
  readonly totalBreakGlassApprovals: number;
}

export function computeChangeFreezeSummary(
  windows: ChangeFreezeCalendarCardWidgetProps['windows'],
): ComputedChangeFreezeSummary {
  let activeFreezeCount = 0;
  let strictLockCount = 0;
  let totalBreakGlassApprovals = 0;

  for (const win of windows) {
    if (win.state === 'active') activeFreezeCount += 1;
    if (win.state === 'active' && win.enforcement === 'strict-lock') strictLockCount += 1;
    totalBreakGlassApprovals += win.breakGlassApprovals;
  }

  return {
    totalWindows: windows.length,
    activeFreezeCount,
    strictLockCount,
    totalBreakGlassApprovals,
  };
}

export const doraWafGpuFreezeWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'dora-metrics-scorecard',
    dataKind: 'none',
    propsSchema: doraMetricsScorecardPropsSchema,
    description:
      'Engineering delivery DORA four-key metrics scorecard displaying deployment frequency/day, lead time for changes (hours), change failure rate %, MTTR (hours), elite/high/medium/low performance bands, $param team selection, and actionParam release-gate trigger.',
    examples: [
      {
        title: 'Platform Engineering DORA Four-Key Scorecard',
        param: '$selectedDoraTeamId',
        actionLabel: 'Audit Lagging Streams',
        actionParam: '$doraReviewAction',
        teams: [
          {
            id: 'dora-core-api',
            teamName: 'Core Runtime & Edge',
            deploymentFrequencyPerDay: 6.4,
            leadTimeHours: 3.2,
            changeFailureRatePercent: 1.8,
            mttrHours: 0.4,
            band: 'elite',
          },
          {
            id: 'dora-billing',
            teamName: 'Ledger & Settlement',
            deploymentFrequencyPerDay: 0.8,
            leadTimeHours: 28.5,
            changeFailureRatePercent: 12.4,
            mttrHours: 3.6,
            band: 'medium',
          },
        ],
      },
    ],
  },
  {
    type: 'waf-threat-rule-table',
    dataKind: 'none',
    propsSchema: wafThreatRuleTablePropsSchema,
    description:
      'Edge WAF, L7 DDoS, bot credential-stuffing & LLM prompt-injection security rule matrix displaying rule IDs, threat categories, mitigation actions (block/managed-challenge/rate-limit/log-only), matched vs blocked requests, false-positive %, latency overhead, and $param rule inspection.',
    examples: [
      {
        title: 'Edge WAF & Prompt-Injection Mitigation Matrix',
        param: '$selectedWafRuleId',
        rules: [
          {
            id: 'waf-sqli-942100',
            ruleId: 'CRS-942100',
            ruleName: 'SQLi Union/Tautology Payload Block',
            category: 'sqli',
            action: 'block',
            matchedRequests: 14820,
            blockedRequests: 14820,
            falsePositivePercent: 0.12,
            latencyOverheadMs: 0.4,
          },
          {
            id: 'waf-ai-jailbreak',
            ruleId: 'AI-GUARD-401',
            ruleName: 'Indirect Prompt-Injection Delimiter Strip',
            category: 'prompt-injection',
            action: 'managed-challenge',
            matchedRequests: 930,
            blockedRequests: 884,
            falsePositivePercent: 2.4,
            latencyOverheadMs: 1.8,
          },
        ],
      },
    ],
  },
  {
    type: 'gpu-cluster-utilization-card',
    dataKind: 'none',
    propsSchema: gpuClusterUtilizationCardPropsSchema,
    description:
      'AI accelerator & GPU cluster utilization card displaying pool allocations (H100/H200/B200/MI300X/TPU-v6e/L40S), SM compute utilization %, HBM VRAM used vs total GB, ECC memory error counts, optimal/underutilized/vram-bound/throttled status, $param pool selection, and actionParam rebalance trigger.',
    examples: [
      {
        title: 'AI Training & Inference GPU Cluster Telemetry',
        param: '$selectedGpuPoolId',
        actionLabel: 'Rebalance Idle Shards',
        actionParam: '$gpuRebalanceAction',
        pools: [
          {
            id: 'gpu-h200-infer',
            poolName: 'prod-llm-prefill-tokyo',
            acceleratorType: 'H200-141G',
            allocatedGpus: 64,
            totalGpus: 64,
            smUtilizationPercent: 86.5,
            vramUsedGb: 132.4,
            vramTotalGb: 141,
            eccErrors: 0,
            status: 'vram-bound',
          },
          {
            id: 'gpu-h100-batch',
            poolName: 'offline-lora-finetune',
            acceleratorType: 'H100-80G',
            allocatedGpus: 24,
            totalGpus: 32,
            smUtilizationPercent: 91.2,
            vramUsedGb: 61.0,
            vramTotalGb: 80,
            eccErrors: 0,
            status: 'optimal',
          },
        ],
      },
    ],
  },
  {
    type: 'change-freeze-calendar-card',
    dataKind: 'none',
    propsSchema: changeFreezeCalendarCardPropsSchema,
    description:
      'Production deployment change-freeze, compliance blackout & CAB break-glass governance card displaying freeze windows, affected scopes, blackout reasons (peak-traffic/quarter-close/security-incident/regulatory-audit/dr-failover), enforcement modes (strict-lock/canary-only/cab-approval), remaining hours, break-glass counts, and $param window selection.',
    examples: [
      {
        title: 'Production Change-Freeze & Blackout Windows',
        param: '$selectedFreezeWindowId',
        windows: [
          {
            id: 'freeze-q4-close',
            windowTitle: 'FY2026 Q4 Financial Ledger Close',
            scope: 'billing-*, payment-gateway-*',
            reason: 'quarter-close',
            enforcement: 'strict-lock',
            remainingHours: 36.5,
            breakGlassApprovals: 1,
            state: 'active',
          },
          {
            id: 'freeze-soc2-audit',
            windowTitle: 'SOC2 Type II Evidence Snapshot Window',
            scope: 'iam-*, audit-pipeline-*',
            reason: 'regulatory-audit',
            enforcement: 'canary-only',
            remainingHours: 96.0,
            breakGlassApprovals: 0,
            state: 'upcoming',
          },
        ],
      },
    ],
  },
];
