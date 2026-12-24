/**
 * Horizon-26: Pure-Tailwind Generative In-Canvas FinOps QuotaUsageCard,
 * Distributed TraceSpanWaterfall, Weighted DecisionMatrixCard, and DatePresetBar Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const quotaUsageItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    used: Type.Number({ minimum: 0 }),
    limit: Type.Number({ minimum: 0 }),
    unit: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const quotaUsageCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    tenant: Type.Optional(Type.String({ maxLength: 80 })),
    plan: Type.Optional(Type.String({ maxLength: 48 })),
    resetWindow: Type.Optional(Type.String({ maxLength: 48 })),
    items: Type.Array(quotaUsageItemSchema, { minItems: 1, maxItems: 16 }),
    warningPercent: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
    criticalPercent: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    actionParam: Type.Optional(paramRefSchema),
    actionValue: Type.Optional(
      Type.Union([Type.String({ maxLength: 120 }), Type.Number(), Type.Boolean()]),
    ),
  },
  { additionalProperties: false },
);

export const traceSpanItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    name: Type.String({ minLength: 1, maxLength: 140 }),
    service: Type.Optional(Type.String({ maxLength: 64 })),
    startMs: Type.Number({ minimum: 0 }),
    durationMs: Type.Number({ minimum: 0 }),
    depth: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
    status: Type.Optional(
      Type.Union([Type.Literal('ok'), Type.Literal('warn'), Type.Literal('error')]),
    ),
  },
  { additionalProperties: false },
);

export const traceSpanWaterfallPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    traceId: Type.Optional(Type.String({ maxLength: 80 })),
    totalDurationMs: Type.Optional(Type.Number({ minimum: 0 })),
    spans: Type.Array(traceSpanItemSchema, { minItems: 1, maxItems: 32 }),
    param: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export const decisionCriterionSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 48, pattern: '^[A-Za-z_][A-Za-z0-9_-]*$' }),
    label: Type.String({ minLength: 1, maxLength: 80 }),
    weight: Type.Number({ minimum: 0 }),
  },
  { additionalProperties: false },
);

export const decisionOptionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    summary: Type.Optional(Type.String({ maxLength: 200 })),
    scores: Type.Record(Type.String(), Type.Number({ minimum: 0, maximum: 100 })),
  },
  { additionalProperties: false },
);

export const decisionMatrixCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    subtitle: Type.Optional(Type.String({ maxLength: 180 })),
    criteria: Type.Array(decisionCriterionSchema, { minItems: 1, maxItems: 10 }),
    options: Type.Array(decisionOptionSchema, { minItems: 2, maxItems: 12 }),
    param: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export const datePresetItemSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 40 }),
    value: Type.String({ minLength: 1, maxLength: 64 }),
    granularity: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const datePresetBarPropsSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    param: paramRefSchema,
    defaultValue: Type.Optional(Type.String({ maxLength: 64 })),
    timezone: Type.Optional(Type.String({ maxLength: 32 })),
    presets: Type.Array(datePresetItemSchema, { minItems: 2, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export type QuotaUsageCardWidgetProps = Static<typeof quotaUsageCardPropsSchema>;
export type TraceSpanWaterfallWidgetProps = Static<typeof traceSpanWaterfallPropsSchema>;
export type DecisionMatrixCardWidgetProps = Static<typeof decisionMatrixCardPropsSchema>;
export type DatePresetBarWidgetProps = Static<typeof datePresetBarPropsSchema>;

export type QuotaHealthStatus = 'healthy' | 'warning' | 'critical' | 'exceeded';

export interface ComputedQuotaItemMetric {
  readonly id: string;
  readonly label: string;
  readonly used: number;
  readonly limit: number;
  readonly unit?: string | undefined;
  readonly usagePercent: number;
  readonly barPercent: number;
  readonly status: QuotaHealthStatus;
}

export interface ComputedQuotaUsageSummary {
  readonly items: readonly ComputedQuotaItemMetric[];
  readonly peakPercent: number;
  readonly overallStatus: QuotaHealthStatus;
  readonly exceededCount: number;
  readonly criticalCount: number;
}

export function computeQuotaUsageSummary(
  props: Pick<QuotaUsageCardWidgetProps, 'items' | 'warningPercent' | 'criticalPercent'>,
): ComputedQuotaUsageSummary {
  const warnCut = typeof props.warningPercent === 'number' ? props.warningPercent : 75;
  const critCut = typeof props.criticalPercent === 'number' ? props.criticalPercent : 90;
  let peakPercent = 0;
  let exceededCount = 0;
  let criticalCount = 0;
  let hasWarning = false;

  const items: ComputedQuotaItemMetric[] = props.items.map((item) => {
    const used = Number.isFinite(item.used) ? Math.max(0, item.used) : 0;
    const limit = Number.isFinite(item.limit) ? Math.max(0, item.limit) : 0;
    const rawPct = limit > 0 ? (used / limit) * 100 : used > 0 ? 100 : 0;
    const usagePercent = Number(rawPct.toFixed(1));
    const barPercent = Number(Math.max(0, Math.min(100, rawPct)).toFixed(1));
    if (usagePercent > peakPercent) peakPercent = usagePercent;

    let status: QuotaHealthStatus = 'healthy';
    if (limit > 0 ? used > limit : used > 0) {
      status = 'exceeded';
      exceededCount += 1;
    } else if (usagePercent >= critCut) {
      status = 'critical';
      criticalCount += 1;
    } else if (usagePercent >= warnCut) {
      status = 'warning';
      hasWarning = true;
    }

    return {
      id: item.id,
      label: item.label,
      used,
      limit,
      ...(item.unit ? { unit: item.unit } : {}),
      usagePercent,
      barPercent,
      status,
    };
  });

  const overallStatus: QuotaHealthStatus =
    exceededCount > 0
      ? 'exceeded'
      : criticalCount > 0
        ? 'critical'
        : hasWarning
          ? 'warning'
          : 'healthy';

  return { items, peakPercent, overallStatus, exceededCount, criticalCount };
}

export interface ComputedTraceWaterfallSpan {
  readonly id: string;
  readonly name: string;
  readonly service?: string | undefined;
  readonly startMs: number;
  readonly durationMs: number;
  readonly depth: number;
  readonly status: 'ok' | 'warn' | 'error';
  readonly offsetPercent: number;
  readonly widthPercent: number;
}

export interface ComputedTraceWaterfallResult {
  readonly totalDurationMs: number;
  readonly errorCount: number;
  readonly spans: readonly ComputedTraceWaterfallSpan[];
}

export function computeTraceWaterfallSpans(
  props: Pick<TraceSpanWaterfallWidgetProps, 'spans' | 'totalDurationMs'>,
): ComputedTraceWaterfallResult {
  let derivedEnd = 0;
  let errorCount = 0;
  for (const s of props.spans) {
    const end = Math.max(0, s.startMs) + Math.max(0, s.durationMs);
    if (end > derivedEnd) derivedEnd = end;
    if (s.status === 'error') errorCount += 1;
  }
  const explicitTotal =
    typeof props.totalDurationMs === 'number' && props.totalDurationMs > 0
      ? props.totalDurationMs
      : 0;
  const totalDurationMs = Math.max(1, explicitTotal, derivedEnd);

  const spans: ComputedTraceWaterfallSpan[] = props.spans.map((s) => {
    const startMs = Math.max(0, s.startMs);
    const durationMs = Math.max(0, s.durationMs);
    const offsetPercent = Number(Math.min(98, (startMs / totalDurationMs) * 100).toFixed(2));
    const rawWidth = (durationMs / totalDurationMs) * 100;
    const widthPercent = Number(
      Math.max(2, Math.min(100 - offsetPercent, rawWidth)).toFixed(2),
    );
    return {
      id: s.id,
      name: s.name,
      ...(s.service ? { service: s.service } : {}),
      startMs,
      durationMs,
      depth: typeof s.depth === 'number' ? Math.max(0, Math.min(4, Math.trunc(s.depth))) : 0,
      status: s.status ?? 'ok',
      offsetPercent,
      widthPercent,
    };
  });

  return { totalDurationMs: Number(totalDurationMs.toFixed(1)), errorCount, spans };
}

export interface ScoredDecisionOption {
  readonly id: string;
  readonly label: string;
  readonly summary?: string | undefined;
  readonly weightedScore: number;
  readonly rank: number;
  readonly isWinner: boolean;
}

export function scoreDecisionMatrixOptions(
  props: Pick<DecisionMatrixCardWidgetProps, 'criteria' | 'options'>,
): readonly ScoredDecisionOption[] {
  const totalWeight = props.criteria.reduce(
    (acc, c) => acc + (Number.isFinite(c.weight) ? Math.max(0, c.weight) : 0),
    0,
  );
  const rawScored = props.options.map((opt) => {
    let weightedSum = 0;
    for (const crit of props.criteria) {
      const w = Number.isFinite(crit.weight) ? Math.max(0, crit.weight) : 0;
      const cell = Object.hasOwn(opt.scores, crit.key) ? opt.scores[crit.key] : 0;
      const clampedScore =
        typeof cell === 'number' && Number.isFinite(cell) ? Math.max(0, Math.min(100, cell)) : 0;
      weightedSum += clampedScore * w;
    }
    const weightedScore =
      totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(1)) : 0;
    return {
      id: opt.id,
      label: opt.label,
      ...(opt.summary ? { summary: opt.summary } : {}),
      weightedScore,
    };
  });

  const sorted = [...rawScored].sort(
    (a, b) => b.weightedScore - a.weightedScore || a.id.localeCompare(b.id),
  );
  return sorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    isWinner: idx === 0,
  }));
}

export const finopsTraceWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'quota-usage-card',
    dataKind: 'none',
    propsSchema: quotaUsageCardPropsSchema,
    description:
      'Multi-tier tenant quota, rate-limit, and FinOps token/budget consumption card with warning/critical/exceeded thresholds and optional $param action.',
    examples: [
      {
        title: 'Tenant FinOps & Rate Quotas',
        tenant: 'acme-prod',
        plan: 'Enterprise',
        resetWindow: 'Resets in 6d',
        items: [
          { id: 'tokens', label: 'Monthly LLM Tokens', used: 84, limit: 100, unit: 'M' },
          { id: 'rpm', label: 'Peak Gateway RPM', used: 4800, limit: 5000, unit: 'req/m' },
        ],
      },
    ],
  },
  {
    type: 'trace-span-waterfall',
    dataKind: 'none',
    propsSchema: traceSpanWaterfallPropsSchema,
    description:
      'Zero-canvas distributed request, RAG, and MCP tool latency span waterfall inspector with relative offset/duration bars, error badges, and click-to-inspect $param.',
    examples: [
      {
        title: 'RAG & Tool Execution Trace',
        traceId: 'tr_94f8a2',
        param: '$activeSpanId',
        spans: [
          { id: 'sp_root', name: 'POST /v1/chat/completions', service: 'gateway', startMs: 0, durationMs: 420, depth: 0, status: 'ok' },
          { id: 'sp_vec', name: 'hybrid_vector_search', service: 'pgvector', startMs: 18, durationMs: 95, depth: 1, status: 'ok' },
          { id: 'sp_mcp', name: 'mcp.orders.lookup', service: 'orders-mcp', startMs: 120, durationMs: 210, depth: 1, status: 'warn' },
        ],
      },
    ],
  },
  {
    type: 'decision-matrix-card',
    dataKind: 'none',
    propsSchema: decisionMatrixCardPropsSchema,
    description:
      'Weighted multi-criteria option evaluation and recommendation matrix ranking candidate plans 0..100 with winner badge and $param selection.',
    examples: [
      {
        title: 'Failover Architecture Recommendation',
        param: '$selectedOption',
        criteria: [
          { key: 'rto', label: 'Recovery Speed', weight: 0.5 },
          { key: 'cost', label: 'Cost Efficiency', weight: 0.3 },
          { key: 'ops', label: 'Operational Simplicity', weight: 0.2 },
        ],
        options: [
          { id: 'active_active', label: 'Multi-Region Active-Active', scores: { rto: 96, cost: 58, ops: 64 } },
          { id: 'warm_standby', label: 'Warm Standby Replica', scores: { rto: 84, cost: 88, ops: 90 } },
        ],
      },
    ],
  },
  {
    type: 'date-preset-bar',
    dataKind: 'none',
    propsSchema: datePresetBarPropsSchema,
    description:
      'Chat-safe quick time-window and granularity preset switcher bound directly to a reactive $param without desktop calendar popups.',
    examples: [
      {
        label: 'Time Window',
        param: '$window',
        defaultValue: '24h',
        timezone: 'UTC+8',
        presets: [
          { label: '15m', value: '15m', granularity: '10s' },
          { label: '1h', value: '1h', granularity: '1m' },
          { label: '24h', value: '24h', granularity: '15m' },
          { label: '7d', value: '7d', granularity: '1h' },
        ],
      },
    ],
  },
];
