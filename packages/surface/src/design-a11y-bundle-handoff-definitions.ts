/**
 * Horizon-38: Pure-Tailwind Generative In-Canvas DesignTokenAuditCard, A11yContrastMatrixTable,
 * CssBundleBudgetCard, and AgentHandoffTopologyCard Surface Widgets
 * (reaching 115 Rich / 127 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const tokenAuditStatusSchema = Type.Union([
  Type.Literal('compliant'),
  Type.Literal('migrating'),
  Type.Literal('violation'),
]);

export const designTokenAuditItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    packageName: Type.String({ minLength: 1, maxLength: 120 }),
    totalComponents: Type.Integer({ minimum: 0 }),
    zeroStyleComponents: Type.Integer({ minimum: 0 }),
    hardcodedLiterals: Type.Integer({ minimum: 0 }),
    legacyVarCount: Type.Integer({ minimum: 0 }),
    status: tokenAuditStatusSchema,
  },
  { additionalProperties: false },
);

export const designTokenAuditCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    packages: Type.Array(designTokenAuditItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const contrastGradeStatusSchema = Type.Union([
  Type.Literal('aaa'),
  Type.Literal('aa'),
  Type.Literal('fail'),
]);

export const a11yContrastPairItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    pairName: Type.String({ minLength: 1, maxLength: 120 }),
    foregroundToken: Type.String({ minLength: 1, maxLength: 80 }),
    backgroundToken: Type.String({ minLength: 1, maxLength: 80 }),
    contrastRatio: Type.Number({ minimum: 1, maximum: 21 }),
    apcaLc: Type.Number({ minimum: -120, maximum: 120 }),
    requiredRatio: Type.Number({ minimum: 1, maximum: 21 }),
    status: contrastGradeStatusSchema,
  },
  { additionalProperties: false },
);

export const a11yContrastMatrixTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    pairs: Type.Array(a11yContrastPairItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const bundleBudgetStatusSchema = Type.Union([
  Type.Literal('within-budget'),
  Type.Literal('near-limit'),
  Type.Literal('over-budget'),
]);

export const cssBundleBudgetItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    entryName: Type.String({ minLength: 1, maxLength: 120 }),
    rawKb: Type.Number({ minimum: 0 }),
    brotliKb: Type.Number({ minimum: 0 }),
    budgetKb: Type.Number({ minimum: 0.1 }),
    unlayeredRules: Type.Integer({ minimum: 0 }),
    status: bundleBudgetStatusSchema,
  },
  { additionalProperties: false },
);

export const cssBundleBudgetCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    bundles: Type.Array(cssBundleBudgetItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const handoffProtocolSchema = Type.Union([
  Type.Literal('a2a'),
  Type.Literal('mcp'),
  Type.Literal('swarm'),
]);

export const handoffStatusSchema = Type.Union([
  Type.Literal('completed'),
  Type.Literal('active'),
  Type.Literal('gated'),
  Type.Literal('rejected'),
]);

export const agentHandoffItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    fromAgent: Type.String({ minLength: 1, maxLength: 80 }),
    toAgent: Type.String({ minLength: 1, maxLength: 80 }),
    protocol: handoffProtocolSchema,
    transferredTokens: Type.Integer({ minimum: 0 }),
    redactedKeys: Type.Integer({ minimum: 0 }),
    latencyMs: Type.Number({ minimum: 0 }),
    status: handoffStatusSchema,
  },
  { additionalProperties: false },
);

export const agentHandoffTopologyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    handoffs: Type.Array(agentHandoffItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type DesignTokenAuditCardWidgetProps = Static<typeof designTokenAuditCardPropsSchema>;
export type A11yContrastMatrixTableWidgetProps = Static<typeof a11yContrastMatrixTablePropsSchema>;
export type CssBundleBudgetCardWidgetProps = Static<typeof cssBundleBudgetCardPropsSchema>;
export type AgentHandoffTopologyCardWidgetProps = Static<typeof agentHandoffTopologyCardPropsSchema>;

export interface DesignTokenAuditSummary {
  readonly totalPackages: number;
  readonly compliantCount: number;
  readonly violationCount: number;
  readonly totalComponents: number;
  readonly totalZeroStyleComponents: number;
  readonly zeroStyleCoveragePercent: number;
  readonly totalHardcodedLiterals: number;
  readonly totalLegacyVars: number;
}

export function computeDesignTokenAuditSummary(
  packages: DesignTokenAuditCardWidgetProps['packages'],
): DesignTokenAuditSummary {
  let compliantCount = 0;
  let violationCount = 0;
  let totalComponents = 0;
  let totalZeroStyleComponents = 0;
  let totalHardcodedLiterals = 0;
  let totalLegacyVars = 0;

  for (const pkg of packages) {
    if (pkg.status === 'compliant') compliantCount += 1;
    if (pkg.status === 'violation') violationCount += 1;
    totalComponents += Math.max(0, pkg.totalComponents);
    totalZeroStyleComponents += Math.max(0, Math.min(pkg.totalComponents, pkg.zeroStyleComponents));
    totalHardcodedLiterals += Math.max(0, pkg.hardcodedLiterals);
    totalLegacyVars += Math.max(0, pkg.legacyVarCount);
  }

  const zeroStyleCoveragePercent =
    totalComponents > 0 ? Number(((totalZeroStyleComponents / totalComponents) * 100).toFixed(1)) : 100;

  return {
    totalPackages: packages.length,
    compliantCount,
    violationCount,
    totalComponents,
    totalZeroStyleComponents,
    zeroStyleCoveragePercent,
    totalHardcodedLiterals,
    totalLegacyVars,
  };
}

export interface A11yContrastSummary {
  readonly totalPairs: number;
  readonly aaaCount: number;
  readonly aaCount: number;
  readonly failCount: number;
  readonly passRatePercent: number;
  readonly minContrastRatio: number;
}

export function computeA11yContrastSummary(
  pairs: A11yContrastMatrixTableWidgetProps['pairs'],
): A11yContrastSummary {
  let aaaCount = 0;
  let aaCount = 0;
  let failCount = 0;
  let minContrastRatio = pairs.length > 0 ? Number.POSITIVE_INFINITY : 0;

  for (const pair of pairs) {
    if (pair.status === 'aaa') aaaCount += 1;
    else if (pair.status === 'aa') aaCount += 1;
    else failCount += 1;
    minContrastRatio = Math.min(minContrastRatio, pair.contrastRatio);
  }

  const passed = aaaCount + aaCount;
  const passRatePercent =
    pairs.length > 0 ? Number(((passed / pairs.length) * 100).toFixed(1)) : 100;

  return {
    totalPairs: pairs.length,
    aaaCount,
    aaCount,
    failCount,
    passRatePercent,
    minContrastRatio: Number.isFinite(minContrastRatio) ? Number(minContrastRatio.toFixed(2)) : 0,
  };
}

export interface CssBundleBudgetSummary {
  readonly totalBundles: number;
  readonly withinBudgetCount: number;
  readonly overBudgetCount: number;
  readonly totalBrotliKb: number;
  readonly totalBudgetKb: number;
  readonly totalUnlayeredRules: number;
  readonly budgetUtilizationPercent: number;
}

export function computeCssBundleBudgetSummary(
  bundles: CssBundleBudgetCardWidgetProps['bundles'],
): CssBundleBudgetSummary {
  let withinBudgetCount = 0;
  let overBudgetCount = 0;
  let totalBrotliKb = 0;
  let totalBudgetKb = 0;
  let totalUnlayeredRules = 0;

  for (const bundle of bundles) {
    if (bundle.status === 'within-budget') withinBudgetCount += 1;
    if (bundle.status === 'over-budget') overBudgetCount += 1;
    totalBrotliKb += Math.max(0, bundle.brotliKb);
    totalBudgetKb += Math.max(0, bundle.budgetKb);
    totalUnlayeredRules += Math.max(0, bundle.unlayeredRules);
  }

  const budgetUtilizationPercent =
    totalBudgetKb > 0 ? Number(((totalBrotliKb / totalBudgetKb) * 100).toFixed(1)) : 0;

  return {
    totalBundles: bundles.length,
    withinBudgetCount,
    overBudgetCount,
    totalBrotliKb: Number(totalBrotliKb.toFixed(2)),
    totalBudgetKb: Number(totalBudgetKb.toFixed(2)),
    totalUnlayeredRules,
    budgetUtilizationPercent,
  };
}

export interface AgentHandoffSummary {
  readonly totalHandoffs: number;
  readonly completedCount: number;
  readonly gatedCount: number;
  readonly rejectedCount: number;
  readonly totalTransferredTokens: number;
  readonly totalRedactedKeys: number;
  readonly maxLatencyMs: number;
}

export function computeAgentHandoffSummary(
  handoffs: AgentHandoffTopologyCardWidgetProps['handoffs'],
): AgentHandoffSummary {
  let completedCount = 0;
  let gatedCount = 0;
  let rejectedCount = 0;
  let totalTransferredTokens = 0;
  let totalRedactedKeys = 0;
  let maxLatencyMs = 0;

  for (const hop of handoffs) {
    if (hop.status === 'completed') completedCount += 1;
    if (hop.status === 'gated') gatedCount += 1;
    if (hop.status === 'rejected') rejectedCount += 1;
    totalTransferredTokens += Math.max(0, hop.transferredTokens);
    totalRedactedKeys += Math.max(0, hop.redactedKeys);
    maxLatencyMs = Math.max(maxLatencyMs, hop.latencyMs);
  }

  return {
    totalHandoffs: handoffs.length,
    completedCount,
    gatedCount,
    rejectedCount,
    totalTransferredTokens,
    totalRedactedKeys,
    maxLatencyMs,
  };
}

export const designA11yBundleHandoffWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'design-token-audit-card',
    dataKind: 'none',
    propsSchema: designTokenAuditCardPropsSchema,
    description:
      'Pure-Tailwind in-canvas semantic token & zero-<style> migration audit card with $param package selection and actionParam remediation trigger.',
    examples: [
      {
        title: 'Semantic Token Compliance',
        param: '$selectedPackage',
        actionLabel: 'Audit Tokens',
        actionParam: '$tokenAuditAction',
        packages: [
          {
            id: 'pkg-ui',
            packageName: '@svadmin/ui',
            totalComponents: 720,
            zeroStyleComponents: 719,
            hardcodedLiterals: 0,
            legacyVarCount: 0,
            status: 'compliant',
          },
        ],
      },
    ],
  },
  {
    type: 'a11y-contrast-matrix-table',
    dataKind: 'none',
    propsSchema: a11yContrastMatrixTablePropsSchema,
    description:
      'Pure-Tailwind WCAG 2.2 AA/AAA & APCA semantic color pair contrast audit table with $param row selection.',
    examples: [
      {
        title: 'WCAG Contrast Matrix',
        param: '$selectedPair',
        pairs: [
          {
            id: 'pair-fg-bg',
            pairName: 'Body Text / Canvas',
            foregroundToken: '--foreground',
            backgroundToken: '--background',
            contrastRatio: 15.2,
            apcaLc: 94,
            requiredRatio: 4.5,
            status: 'aaa',
          },
        ],
      },
    ],
  },
  {
    type: 'css-bundle-budget-card',
    dataKind: 'none',
    propsSchema: cssBundleBudgetCardPropsSchema,
    description:
      'Pure-Tailwind Tailwind CSS v4 bundle budget and unlayered rule monitor card with actionParam budget verification.',
    examples: [
      {
        title: 'CSS Bundle Budgets',
        actionLabel: 'Recheck Budgets',
        actionParam: '$budgetAction',
        bundles: [
          {
            id: 'bundle-ui',
            entryName: '@svadmin/ui/tailwind.css',
            rawKb: 142,
            brotliKb: 22.4,
            budgetKb: 35,
            unlayeredRules: 0,
            status: 'within-budget',
          },
        ],
      },
    ],
  },
  {
    type: 'agent-handoff-topology-card',
    dataKind: 'none',
    propsSchema: agentHandoffTopologyCardPropsSchema,
    description:
      'Pure-Tailwind A2A/MCP multi-agent delegation & context handoff topology card with token transfer, redaction counts, and $param selection.',
    examples: [
      {
        title: 'Multi-Agent Handoffs',
        param: '$selectedHandoff',
        handoffs: [
          {
            id: 'hop-1',
            fromAgent: 'planner',
            toAgent: 'auditor',
            protocol: 'a2a',
            transferredTokens: 3200,
            redactedKeys: 2,
            latencyMs: 145,
            status: 'completed',
          },
        ],
      },
    ],
  },
];
