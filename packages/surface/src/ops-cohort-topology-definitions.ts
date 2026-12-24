/**
 * Horizon-27: Pure-Tailwind Generative In-Canvas FilterChipBar, CohortHeatmapCard,
 * DependencyGraphCard, and AnomalyAlertCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const filterChipItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 80 }),
    value: Type.String({ minLength: 1, maxLength: 120 }),
  },
  { additionalProperties: false },
);

export const filterChipBarPropsSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    param: paramRefSchema,
    chips: Type.Array(filterChipItemSchema, { minItems: 1, maxItems: 24 }),
    clearLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
    clearValue: Type.Optional(Type.String({ maxLength: 64 })),
    allowClearAll: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const cohortHeatmapRowSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 80 }),
    values: Type.Array(Type.Number(), { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);

export const cohortHeatmapCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    subtitle: Type.Optional(Type.String({ maxLength: 180 })),
    columns: Type.Array(Type.String({ minLength: 1, maxLength: 32 }), {
      minItems: 1,
      maxItems: 16,
    }),
    rows: Type.Array(cohortHeatmapRowSchema, { minItems: 1, maxItems: 20 }),
    unit: Type.Optional(Type.String({ maxLength: 16 })),
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    param: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export const dependencyNodeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    tier: Type.Union([
      Type.Literal('upstream'),
      Type.Literal('target'),
      Type.Literal('downstream'),
    ]),
    status: Type.Union([
      Type.Literal('healthy'),
      Type.Literal('degraded'),
      Type.Literal('down'),
    ]),
    latencyMs: Type.Optional(Type.Number({ minimum: 0 })),
    rps: Type.Optional(Type.Number({ minimum: 0 })),
  },
  { additionalProperties: false },
);

export const dependencyGraphCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    targetService: Type.Optional(Type.String({ maxLength: 80 })),
    nodes: Type.Array(dependencyNodeItemSchema, { minItems: 1, maxItems: 24 }),
    param: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export const anomalyAlertCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    metric: Type.String({ minLength: 1, maxLength: 80 }),
    observed: Type.Number(),
    expected: Type.Number(),
    lowerBound: Type.Number(),
    upperBound: Type.Number(),
    unit: Type.Optional(Type.String({ maxLength: 24 })),
    dimensions: Type.Optional(
      Type.Array(Type.String({ minLength: 1, maxLength: 64 }), { maxItems: 8 }),
    ),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    actionParam: Type.Optional(paramRefSchema),
    actionValue: Type.Optional(
      Type.Union([Type.String({ maxLength: 120 }), Type.Number(), Type.Boolean()]),
    ),
  },
  { additionalProperties: false },
);

export type FilterChipBarWidgetProps = Static<typeof filterChipBarPropsSchema>;
export type CohortHeatmapCardWidgetProps = Static<typeof cohortHeatmapCardPropsSchema>;
export type DependencyGraphCardWidgetProps = Static<typeof dependencyGraphCardPropsSchema>;
export type AnomalyAlertCardWidgetProps = Static<typeof anomalyAlertCardPropsSchema>;

export interface ComputedCohortCell {
  readonly colIndex: number;
  readonly colLabel: string;
  readonly value: number;
  readonly intensityTier: 0 | 1 | 2 | 3 | 4;
}

export interface ComputedCohortRow {
  readonly id: string;
  readonly label: string;
  readonly cells: readonly ComputedCohortCell[];
}

export interface ComputedCohortHeatmapSummary {
  readonly minVal: number;
  readonly maxVal: number;
  readonly meanVal: number;
  readonly rows: readonly ComputedCohortRow[];
}

export function computeCohortHeatmapCells(
  props: Pick<CohortHeatmapCardWidgetProps, 'columns' | 'rows' | 'min' | 'max'>,
): ComputedCohortHeatmapSummary {
  const allNums: number[] = [];
  for (const r of props.rows) {
    for (let i = 0; i < props.columns.length; i += 1) {
      const v = r.values[i];
      if (typeof v === 'number' && Number.isFinite(v)) allNums.push(v);
    }
  }
  const derivedMin = allNums.length > 0 ? Math.min(...allNums) : 0;
  const derivedMax = allNums.length > 0 ? Math.max(...allNums) : 100;
  const minVal = typeof props.min === 'number' && Number.isFinite(props.min) ? props.min : derivedMin;
  const maxVal = typeof props.max === 'number' && Number.isFinite(props.max) ? props.max : derivedMax;
  const span = maxVal > minVal ? maxVal - minVal : 1;
  const meanVal =
    allNums.length > 0
      ? Number((allNums.reduce((a, b) => a + b, 0) / allNums.length).toFixed(2))
      : 0;

  const rows: ComputedCohortRow[] = props.rows.map((r) => ({
    id: r.id,
    label: r.label,
    cells: props.columns.map((colLabel, colIndex) => {
      const raw = r.values[colIndex];
      const value = typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
      const ratio = Math.max(0, Math.min(1, (value - minVal) / span));
      const intensityTier: 0 | 1 | 2 | 3 | 4 =
        ratio >= 0.8 ? 4 : ratio >= 0.6 ? 3 : ratio >= 0.4 ? 2 : ratio >= 0.2 ? 1 : 0;
      return { colIndex, colLabel, value, intensityTier };
    }),
  }));

  return { minVal, maxVal, meanVal, rows };
}

export interface ComputedDependencyImpactSummary {
  readonly total: number;
  readonly healthy: number;
  readonly degraded: number;
  readonly down: number;
  readonly impactedDownstream: number;
  readonly overallHealth: 'healthy' | 'degraded' | 'down';
}

export function computeDependencyImpactSummary(
  nodes: DependencyGraphCardWidgetProps['nodes'],
): ComputedDependencyImpactSummary {
  let healthy = 0;
  let degraded = 0;
  let down = 0;
  let impactedDownstream = 0;

  for (const n of nodes) {
    if (n.status === 'healthy') healthy += 1;
    else if (n.status === 'degraded') {
      degraded += 1;
      if (n.tier === 'downstream') impactedDownstream += 1;
    } else if (n.status === 'down') {
      down += 1;
      if (n.tier === 'downstream') impactedDownstream += 1;
    }
  }

  const overallHealth: 'healthy' | 'degraded' | 'down' =
    down > 0 ? 'down' : degraded > 0 ? 'degraded' : 'healthy';

  return {
    total: nodes.length,
    healthy,
    degraded,
    down,
    impactedDownstream,
    overallHealth,
  };
}

export interface ComputedAnomalyDeviation {
  readonly deviationPercent: number;
  readonly direction: 'spike' | 'drop' | 'within_band';
  readonly severity: 'normal' | 'warning' | 'critical';
}

export function computeAnomalyDeviation(
  props: Pick<AnomalyAlertCardWidgetProps, 'observed' | 'expected' | 'lowerBound' | 'upperBound'>,
): ComputedAnomalyDeviation {
  const obs = Number.isFinite(props.observed) ? props.observed : 0;
  const exp = Number.isFinite(props.expected) ? props.expected : 0;
  const low = Math.min(props.lowerBound, props.upperBound);
  const high = Math.max(props.lowerBound, props.upperBound);
  const denom = Math.abs(exp) > 1e-9 ? Math.abs(exp) : 1;
  const deviationPercent = Number((((obs - exp) / denom) * 100).toFixed(1));

  if (obs > high) {
    const bandHalf = Math.max(1e-6, high - exp);
    const excessRatio = (obs - high) / bandHalf;
    return {
      deviationPercent,
      direction: 'spike',
      severity: excessRatio >= 1 ? 'critical' : 'warning',
    };
  }
  if (obs < low) {
    const bandHalf = Math.max(1e-6, exp - low);
    const excessRatio = (low - obs) / bandHalf;
    return {
      deviationPercent,
      direction: 'drop',
      severity: excessRatio >= 1 ? 'critical' : 'warning',
    };
  }
  return { deviationPercent, direction: 'within_band', severity: 'normal' };
}

export const opsCohortTopologyWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'filter-chip-bar',
    dataKind: 'none',
    propsSchema: filterChipBarPropsSchema,
    description:
      'Active applied filter tags strip supporting per-chip dismiss and one-click clear-all synchronized directly to a reactive $param.',
    examples: [
      {
        label: 'Active Filters',
        param: '$appliedFilters',
        allowClearAll: true,
        chips: [
          { key: 'region', label: 'Region: AP East', value: 'ap-east' },
          { key: 'status', label: 'Status: Degraded', value: 'degraded' },
        ],
      },
    ],
  },
  {
    type: 'cohort-heatmap-card',
    dataKind: 'none',
    propsSchema: cohortHeatmapCardPropsSchema,
    description:
      'Zero-canvas cohort retention, latency, or error-density matrix card with 5-tier semantic intensity cells and click-to-drilldown $param.',
    examples: [
      {
        title: 'Weekly Tenant Retention Cohort',
        unit: '%',
        param: '$selectedCohortCell',
        columns: ['W0', 'W1', 'W2', 'W3'],
        rows: [
          { id: '2026-w48', label: '2026-W48', values: [100, 86, 79, 74] },
          { id: '2026-w49', label: '2026-W49', values: [100, 91, 85, 82] },
        ],
      },
    ],
  },
  {
    type: 'dependency-graph-card',
    dataKind: 'none',
    propsSchema: dependencyGraphCardPropsSchema,
    description:
      'Zero-canvas upstream, target, and downstream service topology & blast-radius inspector with health status pills, latency/RPS badges, and $param selection.',
    examples: [
      {
        title: 'Payment Gateway Blast Radius',
        targetService: 'payment-router',
        param: '$inspectedService',
        nodes: [
          { id: 'auth-svc', label: 'Auth Token Service', tier: 'upstream', status: 'healthy', latencyMs: 8 },
          { id: 'payment-router', label: 'Payment Router', tier: 'target', status: 'degraded', latencyMs: 185, rps: 1240 },
          { id: 'ledger-worker', label: 'Ledger Settlement', tier: 'downstream', status: 'degraded', latencyMs: 310 },
        ],
      },
    ],
  },
  {
    type: 'anomaly-alert-card',
    dataKind: 'none',
    propsSchema: anomalyAlertCardPropsSchema,
    description:
      'Quantitative metric anomaly detection card comparing observed value against expected baseline band [lowerBound..upperBound] with root-cause dimension pills and $param action.',
    examples: [
      {
        title: 'P99 Inference Latency Spike',
        metric: 'p99_ttft_ms',
        observed: 1420,
        expected: 480,
        lowerBound: 360,
        upperBound: 650,
        unit: 'ms',
        dimensions: ['region=ap-east-1', 'model=reasoning-v2'],
        actionLabel: 'Isolate Upstream Pool',
        actionParam: '$mitigateTarget',
        actionValue: 'ap-east-1',
      },
    ],
  },
];
