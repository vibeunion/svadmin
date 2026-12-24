/**
 * Horizon-30: Pure-Tailwind Generative In-Canvas BreadcrumbBar, SchemaFieldTable,
 * ReleaseRolloutCard, and CostBreakdownCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const breadcrumbBarItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 80 }),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
    disabled: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const breadcrumbBarPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ maxLength: 120 })),
    param: paramRefSchema,
    separator: Type.Optional(Type.String({ minLength: 1, maxLength: 4 })),
    activeKey: Type.Optional(Type.String({ maxLength: 64 })),
    items: Type.Array(breadcrumbBarItemSchema, { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const schemaFieldItemSchema = Type.Object(
  {
    name: Type.String({ minLength: 1, maxLength: 80 }),
    type: Type.String({ minLength: 1, maxLength: 48 }),
    required: Type.Optional(Type.Boolean()),
    nullable: Type.Optional(Type.Boolean()),
    primaryKey: Type.Optional(Type.Boolean()),
    deprecated: Type.Optional(Type.Boolean()),
    defaultValue: Type.Optional(Type.String({ maxLength: 64 })),
    description: Type.Optional(Type.String({ maxLength: 180 })),
  },
  { additionalProperties: false },
);

export const schemaFieldTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    entityName: Type.Optional(Type.String({ maxLength: 64 })),
    format: Type.Optional(
      Type.Union([
        Type.Literal('json-schema'),
        Type.Literal('sql-ddl'),
        Type.Literal('openapi'),
        Type.Literal('mcp-tool'),
      ]),
    ),
    param: Type.Optional(paramRefSchema),
    fields: Type.Array(schemaFieldItemSchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export const rolloutWaveStatusSchema = Type.Union([
  Type.Literal('completed'),
  Type.Literal('active'),
  Type.Literal('paused'),
  Type.Literal('rolled-back'),
  Type.Literal('pending'),
]);

export const rolloutWaveItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 80 }),
    weightPercent: Type.Number({ minimum: 0, maximum: 100 }),
    status: rolloutWaveStatusSchema,
    errorRatePercent: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
    p95LatencyMs: Type.Optional(Type.Number({ minimum: 0 })),
  },
  { additionalProperties: false },
);

export const releaseRolloutCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    version: Type.String({ minLength: 1, maxLength: 48 }),
    baselineVersion: Type.Optional(Type.String({ maxLength: 48 })),
    strategy: Type.Optional(
      Type.Union([
        Type.Literal('canary'),
        Type.Literal('blue-green'),
        Type.Literal('ring'),
      ]),
    ),
    maxErrorRatePercent: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    param: Type.Optional(paramRefSchema),
    waves: Type.Array(rolloutWaveItemSchema, { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const costBreakdownItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 80 }),
    amount: Type.Number({ minimum: 0 }),
    deltaPercent: Type.Optional(Type.Number()),
    tone: Type.Optional(
      Type.Union([
        Type.Literal('primary'),
        Type.Literal('info'),
        Type.Literal('success'),
        Type.Literal('warning'),
        Type.Literal('danger'),
      ]),
    ),
  },
  { additionalProperties: false },
);

export const costBreakdownCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    currency: Type.Optional(Type.String({ maxLength: 8 })),
    periodLabel: Type.Optional(Type.String({ maxLength: 48 })),
    budgetCap: Type.Optional(Type.Number({ minimum: 0 })),
    param: Type.Optional(paramRefSchema),
    items: Type.Array(costBreakdownItemSchema, { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);

export type BreadcrumbBarWidgetProps = Static<typeof breadcrumbBarPropsSchema>;
export type SchemaFieldTableWidgetProps = Static<typeof schemaFieldTablePropsSchema>;
export type ReleaseRolloutCardWidgetProps = Static<typeof releaseRolloutCardPropsSchema>;
export type CostBreakdownCardWidgetProps = Static<typeof costBreakdownCardPropsSchema>;

export interface ComputedSchemaFieldSummary {
  readonly totalFields: number;
  readonly requiredCount: number;
  readonly primaryKeyCount: number;
  readonly deprecatedCount: number;
}

export function computeSchemaFieldSummary(
  fields: SchemaFieldTableWidgetProps['fields'],
): ComputedSchemaFieldSummary {
  let requiredCount = 0;
  let primaryKeyCount = 0;
  let deprecatedCount = 0;
  for (const f of fields) {
    if (f.required) requiredCount += 1;
    if (f.primaryKey) primaryKeyCount += 1;
    if (f.deprecated) deprecatedCount += 1;
  }
  return {
    totalFields: fields.length,
    requiredCount,
    primaryKeyCount,
    deprecatedCount,
  };
}

export interface ComputedReleaseRolloutSummary {
  readonly activeTrafficPercent: number;
  readonly completedWaves: number;
  readonly totalWaves: number;
  readonly breachedErrorGate: boolean;
  readonly overallStatus: 'healthy' | 'paused' | 'degraded';
}

export function computeReleaseRolloutSummary(
  props: Pick<ReleaseRolloutCardWidgetProps, 'maxErrorRatePercent' | 'waves'>,
): ComputedReleaseRolloutSummary {
  const maxErr =
    typeof props.maxErrorRatePercent === 'number' && Number.isFinite(props.maxErrorRatePercent)
      ? props.maxErrorRatePercent
      : 1;
  let activeTrafficPercent = 0;
  let completedWaves = 0;
  let breachedErrorGate = false;
  let hasPaused = false;
  let hasRolledBack = false;

  for (const w of props.waves) {
    const weight = Math.max(0, Math.min(100, Number.isFinite(w.weightPercent) ? w.weightPercent : 0));
    if (w.status === 'active' || w.status === 'completed') {
      if (weight > activeTrafficPercent) activeTrafficPercent = weight;
    }
    if (w.status === 'completed') completedWaves += 1;
    if (w.status === 'paused') hasPaused = true;
    if (w.status === 'rolled-back') hasRolledBack = true;
    if (typeof w.errorRatePercent === 'number' && w.errorRatePercent > maxErr) {
      breachedErrorGate = true;
    }
  }

  const overallStatus =
    breachedErrorGate || hasRolledBack ? 'degraded' : hasPaused ? 'paused' : 'healthy';

  return {
    activeTrafficPercent: Number(activeTrafficPercent.toFixed(1)),
    completedWaves,
    totalWaves: props.waves.length,
    breachedErrorGate,
    overallStatus,
  };
}

export interface ComputedCostBreakdownShare {
  readonly key: string;
  readonly label: string;
  readonly amount: number;
  readonly sharePercent: number;
  readonly deltaPercent?: number;
  readonly tone: 'primary' | 'info' | 'success' | 'warning' | 'danger';
}

export interface ComputedCostBreakdownSummary {
  readonly totalAmount: number;
  readonly budgetUtilizationPercent: number | null;
  readonly overBudget: boolean;
  readonly shares: readonly ComputedCostBreakdownShare[];
}

const DEFAULT_COST_TONES = ['primary', 'info', 'success', 'warning', 'danger'] as const;

export function computeCostBreakdownSummary(
  props: Pick<CostBreakdownCardWidgetProps, 'budgetCap' | 'items'>,
): ComputedCostBreakdownSummary {
  let total = 0;
  for (const it of props.items) {
    const amt = typeof it.amount === 'number' && Number.isFinite(it.amount) ? Math.max(0, it.amount) : 0;
    total += amt;
  }
  const totalAmount = Number(total.toFixed(2));
  const hasBudget = typeof props.budgetCap === 'number' && props.budgetCap > 0;
  const budgetUtilizationPercent = hasBudget
    ? Number(((totalAmount / (props.budgetCap as number)) * 100).toFixed(1))
    : null;
  const overBudget = hasBudget ? totalAmount > (props.budgetCap as number) : false;

  const shares: ComputedCostBreakdownShare[] = props.items.map((it, idx) => {
    const amt = typeof it.amount === 'number' && Number.isFinite(it.amount) ? Math.max(0, it.amount) : 0;
    const sharePercent = totalAmount > 0 ? Number(((amt / totalAmount) * 100).toFixed(1)) : 0;
    const tone = it.tone ?? DEFAULT_COST_TONES[idx % DEFAULT_COST_TONES.length] ?? 'primary';
    return {
      key: it.key,
      label: it.label,
      amount: Number(amt.toFixed(2)),
      sharePercent,
      ...(typeof it.deltaPercent === 'number' && Number.isFinite(it.deltaPercent)
        ? { deltaPercent: Number(it.deltaPercent.toFixed(1)) }
        : {}),
      tone,
    };
  });

  return {
    totalAmount,
    budgetUtilizationPercent,
    overBudget,
    shares,
  };
}

export const rolloutSchemaCostBreadcrumbWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'breadcrumb-bar',
    dataKind: 'none',
    propsSchema: breadcrumbBarPropsSchema,
    description:
      'Interactive hierarchical breadcrumb navigation bar allowing 1-click ancestor scope jumps bound directly to a reactive $param.',
    examples: [
      {
        title: 'Cluster Scope',
        param: '$activeScope',
        activeKey: 'payments-api',
        items: [
          { key: 'global', label: 'Global Fleet' },
          { key: 'ap-northeast-1', label: 'Tokyo Prod', badge: 'AZ-1' },
          { key: 'payments-api', label: 'payments-api', badge: 'v2.14' },
        ],
      },
    ],
  },
  {
    type: 'schema-field-table',
    dataKind: 'none',
    propsSchema: schemaFieldTablePropsSchema,
    description:
      'Structured JSON-Schema, OpenAPI, SQL DDL, or MCP tool parameter contract table with PK/required/nullable/deprecated badges and $param field selection.',
    examples: [
      {
        title: 'Invoice Payload Contract',
        entityName: 'InvoiceRecord',
        format: 'openapi',
        param: '$selectedField',
        fields: [
          { name: 'invoice_id', type: 'uuid', required: true, primaryKey: true, description: 'Immutable primary identifier' },
          { name: 'amount_cents', type: 'int64', required: true, defaultValue: '0', description: 'Total billed amount in minor units' },
          { name: 'legacy_tax_code', type: 'string', nullable: true, deprecated: true, description: 'Superseded by tax_jurisdiction' },
        ],
      },
    ],
  },
  {
    type: 'release-rollout-card',
    dataKind: 'none',
    propsSchema: releaseRolloutCardPropsSchema,
    description:
      'Progressive canary, blue-green, or ring release rollout card displaying traffic weight waves, error-rate/p95 gates, and $param wave/promotion triggers.',
    examples: [
      {
        title: 'Edge Gateway Canary Rollout',
        version: 'v3.8.0',
        baselineVersion: 'v3.7.4',
        strategy: 'canary',
        maxErrorRatePercent: 0.5,
        actionLabel: 'Promote 100%',
        actionParam: '$rolloutDecision',
        param: '$selectedWave',
        waves: [
          { id: 'w1', label: 'Ring 1 (5%)', weightPercent: 5, status: 'completed', errorRatePercent: 0.04, p95LatencyMs: 38 },
          { id: 'w2', label: 'Ring 2 (25%)', weightPercent: 25, status: 'active', errorRatePercent: 0.11, p95LatencyMs: 42 },
          { id: 'w3', label: 'GA (100%)', weightPercent: 100, status: 'pending' },
        ],
      },
    ],
  },
  {
    type: 'cost-breakdown-card',
    dataKind: 'none',
    propsSchema: costBreakdownCardPropsSchema,
    description:
      'Multi-category FinOps and billing stacked cost attribution card with proportional bar segments, share %, period delta %, budget cap warning, and $param category drilldown.',
    examples: [
      {
        title: 'Monthly Cloud & Inference Spend',
        currency: '$',
        periodLabel: '2026-12 MTD',
        budgetCap: 15000,
        param: '$selectedCostCategory',
        items: [
          { key: 'gpu', label: 'LLM GPU Inference', amount: 6800, deltaPercent: 12.4, tone: 'primary' },
          { key: 'db', label: 'Distributed Postgres', amount: 3400, deltaPercent: -3.2, tone: 'info' },
          { key: 'egress', label: 'CDN & Egress', amount: 1800, deltaPercent: 4.1, tone: 'warning' },
        ],
      },
    ],
  },
];
