/**
 * Horizon-28: Pure-Tailwind Generative In-Canvas CheckCardGroup, PivotCrossTab,
 * CascaderPathBar, and SlaCountdownCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const checkCardOptionSchema = Type.Object(
  {
    value: Type.String({ minLength: 1, maxLength: 80 }),
    title: Type.String({ minLength: 1, maxLength: 100 }),
    description: Type.Optional(Type.String({ maxLength: 200 })),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
    metric: Type.Optional(Type.String({ maxLength: 40 })),
    disabled: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const checkCardGroupPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: paramRefSchema,
    multiple: Type.Optional(Type.Boolean()),
    defaultValue: Type.Optional(Type.String({ maxLength: 160 })),
    columns: Type.Optional(
      Type.Union([Type.Literal(1), Type.Literal(2), Type.Literal(3)]),
    ),
    options: Type.Array(checkCardOptionSchema, { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const pivotCrossTabRowSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 80 }),
    values: Type.Array(Type.Number(), { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const pivotCrossTabPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    rowDimensionLabel: Type.Optional(Type.String({ maxLength: 48 })),
    columns: Type.Array(Type.String({ minLength: 1, maxLength: 32 }), {
      minItems: 1,
      maxItems: 12,
    }),
    rows: Type.Array(pivotCrossTabRowSchema, { minItems: 1, maxItems: 20 }),
    unit: Type.Optional(Type.String({ maxLength: 16 })),
    showTotals: Type.Optional(Type.Boolean()),
    param: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export const cascaderChildOptionSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 80 }),
    count: Type.Optional(Type.Number({ minimum: 0 })),
  },
  { additionalProperties: false },
);

export const cascaderPathBarPropsSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    param: paramRefSchema,
    path: Type.Array(
      Type.Object(
        {
          key: Type.String({ minLength: 1, maxLength: 64 }),
          label: Type.String({ minLength: 1, maxLength: 80 }),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 8 },
    ),
    childrenOptions: Type.Optional(
      Type.Array(cascaderChildOptionSchema, { maxItems: 16 }),
    ),
    separator: Type.Optional(Type.String({ minLength: 1, maxLength: 4 })),
  },
  { additionalProperties: false },
);

export const slaCountdownCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    targetName: Type.Optional(Type.String({ maxLength: 80 })),
    remainingMinutes: Type.Number(),
    budgetMinutes: Type.Number({ minimum: 1 }),
    warningThresholdMinutes: Type.Optional(Type.Number({ minimum: 0 })),
    owner: Type.Optional(Type.String({ maxLength: 64 })),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    actionParam: Type.Optional(paramRefSchema),
    actionValue: Type.Optional(
      Type.Union([Type.String({ maxLength: 120 }), Type.Number(), Type.Boolean()]),
    ),
  },
  { additionalProperties: false },
);

export type CheckCardGroupWidgetProps = Static<typeof checkCardGroupPropsSchema>;
export type PivotCrossTabWidgetProps = Static<typeof pivotCrossTabPropsSchema>;
export type CascaderPathBarWidgetProps = Static<typeof cascaderPathBarPropsSchema>;
export type SlaCountdownCardWidgetProps = Static<typeof slaCountdownCardPropsSchema>;

export interface ComputedPivotCrossTabRow {
  readonly id: string;
  readonly label: string;
  readonly values: readonly number[];
  readonly rowTotal: number;
}

export interface ComputedPivotCrossTabSummary {
  readonly rows: readonly ComputedPivotCrossTabRow[];
  readonly columnTotals: readonly number[];
  readonly grandTotal: number;
}

export function computePivotCrossTabSummary(
  props: Pick<PivotCrossTabWidgetProps, 'columns' | 'rows'>,
): ComputedPivotCrossTabSummary {
  const colTotals = props.columns.map(() => 0);
  let grandTotal = 0;

  const rows: ComputedPivotCrossTabRow[] = props.rows.map((r) => {
    let rowTotal = 0;
    const normalizedValues = props.columns.map((_, idx) => {
      const raw = r.values[idx];
      const v = typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
      const rounded = Number(v.toFixed(2));
      rowTotal += rounded;
      colTotals[idx] = Number(((colTotals[idx] ?? 0) + rounded).toFixed(2));
      return rounded;
    });
    const fixedRowTotal = Number(rowTotal.toFixed(2));
    grandTotal = Number((grandTotal + fixedRowTotal).toFixed(2));
    return {
      id: r.id,
      label: r.label,
      values: normalizedValues,
      rowTotal: fixedRowTotal,
    };
  });

  return {
    rows,
    columnTotals: colTotals,
    grandTotal,
  };
}

export interface ComputedSlaCountdownState {
  readonly status: 'healthy' | 'warning' | 'breached';
  readonly consumedPercent: number;
  readonly formattedRemaining: string;
}

export function formatCompactSlaMinutes(minutesRaw: number): string {
  const m = Number.isFinite(minutesRaw) ? Math.trunc(minutesRaw) : 0;
  const abs = Math.abs(m);
  const days = Math.floor(abs / 1440);
  const hours = Math.floor((abs % 1440) / 60);
  const mins = abs % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0 || parts.length === 0) parts.push(`${mins}m`);
  return m < 0 ? `-${parts.join(' ')} overdue` : parts.join(' ');
}

export function computeSlaCountdownState(
  props: Pick<
    SlaCountdownCardWidgetProps,
    'remainingMinutes' | 'budgetMinutes' | 'warningThresholdMinutes'
  >,
): ComputedSlaCountdownState {
  const rem = Number.isFinite(props.remainingMinutes) ? props.remainingMinutes : 0;
  const budget =
    Number.isFinite(props.budgetMinutes) && props.budgetMinutes > 0
      ? props.budgetMinutes
      : 60;
  const warnCut =
    typeof props.warningThresholdMinutes === 'number' &&
    Number.isFinite(props.warningThresholdMinutes)
      ? Math.max(0, props.warningThresholdMinutes)
      : Number((budget * 0.25).toFixed(2));

  const status: 'healthy' | 'warning' | 'breached' =
    rem <= 0 ? 'breached' : rem <= warnCut ? 'warning' : 'healthy';

  const elapsed = budget - rem;
  const consumedPercent = Number(
    Math.max(0, Math.min(100, (elapsed / budget) * 100)).toFixed(1),
  );

  return {
    status,
    consumedPercent,
    formattedRemaining: formatCompactSlaMinutes(rem),
  };
}

export const pivotCheckCascaderSlaWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'check-card-group',
    dataKind: 'none',
    propsSchema: checkCardGroupPropsSchema,
    description:
      'Rich selectable radio or multi-check option cards with title, badge, metric, and description synchronized directly to a reactive $param.',
    examples: [
      {
        title: 'Deployment Tier Strategy',
        param: '$selectedTier',
        defaultValue: 'multi-az',
        columns: 2,
        options: [
          {
            value: 'single-az',
            title: 'Single-AZ Standard',
            badge: '99.9%',
            metric: '$180/mo',
            description: 'Low-cost non-critical workloads.',
          },
          {
            value: 'multi-az',
            title: 'Multi-AZ Enterprise',
            badge: '99.99%',
            metric: '$460/mo',
            description: 'Zero-downtime automatic failover.',
          },
        ],
      },
    ],
  },
  {
    type: 'pivot-cross-tab',
    dataKind: 'none',
    propsSchema: pivotCrossTabPropsSchema,
    description:
      'Enterprise row × column cross-tabulation pivot table with automatic row totals, column totals, grand total, and cell click $param drilldown.',
    examples: [
      {
        title: 'Revenue by Region & Tier ($k)',
        rowDimensionLabel: 'Region',
        unit: 'k',
        showTotals: true,
        param: '$selectedPivotCell',
        columns: ['Starter', 'Pro', 'Enterprise'],
        rows: [
          { id: 'apac', label: 'APAC', values: [42, 118, 310] },
          { id: 'emea', label: 'EMEA', values: [35, 96, 240] },
        ],
      },
    ],
  },
  {
    type: 'cascader-path-bar',
    dataKind: 'none',
    propsSchema: cascaderPathBarPropsSchema,
    description:
      'Hierarchical drilldown breadcrumb and next-level child selector bar (e.g. Region -> Cluster -> Namespace) synchronized directly to a reactive $param.',
    examples: [
      {
        label: 'Topology Scope',
        param: '$scopePath',
        path: [
          { key: 'apac', label: 'APAC' },
          { key: 'tokyo-prod', label: 'Tokyo Prod' },
        ],
        childrenOptions: [
          { key: 'payments-ns', label: 'payments-ns', count: 18 },
          { key: 'inference-ns', label: 'inference-ns', count: 24 },
        ],
      },
    ],
  },
  {
    type: 'sla-countdown-card',
    dataKind: 'none',
    propsSchema: slaCountdownCardPropsSchema,
    description:
      'Enterprise SLA response/resolution timer card comparing remaining minutes against budget and warning threshold with healthy/warning/breached badge and $param escalation.',
    examples: [
      {
        title: 'P1 Incident Resolution SLA',
        targetName: 'INC-2026-884',
        remainingMinutes: 18,
        budgetMinutes: 120,
        warningThresholdMinutes: 30,
        owner: 'SRE On-Call',
        actionLabel: 'Escalate to Commander',
        actionParam: '$escalateIncident',
        actionValue: 'INC-2026-884',
      },
    ],
  },
];
