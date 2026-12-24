/**
 * Horizon-25: Pure-Tailwind Generative In-Canvas MultiSelectFilter, ApprovalGate,
 * SloBurnCard, and RunbookStepList Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const multiSelectFilterOptionSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    value: Type.String({ minLength: 1, maxLength: 120 }),
    count: Type.Optional(Type.Integer({ minimum: 0 })),
  },
  { additionalProperties: false },
);

export const multiSelectFilterPropsSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 100 }),
    param: paramRefSchema,
    options: Type.Array(multiSelectFilterOptionSchema, { minItems: 1, maxItems: 32 }),
    defaultValues: Type.Optional(Type.Array(Type.String({ maxLength: 120 }), { maxItems: 32 })),
    delimiter: Type.Optional(Type.String({ minLength: 1, maxLength: 4 })),
    allowClear: Type.Optional(Type.Boolean()),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const approvalGateImpactSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 64 }),
    value: Type.String({ minLength: 1, maxLength: 160 }),
    mono: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const approvalGatePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    summary: Type.Optional(Type.String({ maxLength: 320 })),
    riskLevel: Type.Optional(
      Type.Union([Type.Literal('low'), Type.Literal('medium'), Type.Literal('high')]),
    ),
    requester: Type.Optional(Type.String({ maxLength: 64 })),
    scope: Type.Optional(Type.String({ maxLength: 80 })),
    impacts: Type.Optional(Type.Array(approvalGateImpactSchema, { maxItems: 8 })),
    param: paramRefSchema,
    approveLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    rejectLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    approveValue: Type.Optional(Type.String({ minLength: 1, maxLength: 64 })),
    rejectValue: Type.Optional(Type.String({ minLength: 1, maxLength: 64 })),
    defaultDecision: Type.Optional(
      Type.Union([Type.Literal('pending'), Type.Literal('approved'), Type.Literal('rejected')]),
    ),
  },
  { additionalProperties: false },
);

export const sloBurnCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    service: Type.Optional(Type.String({ maxLength: 80 })),
    sloTargetPercent: Type.Number({ minimum: 0, maximum: 100 }),
    budgetRemainingPercent: Type.Number(),
    burnRate1h: Type.Number({ minimum: 0 }),
    burnRate6h: Type.Number({ minimum: 0 }),
    windowLabel: Type.Optional(Type.String({ maxLength: 48 })),
    alertThreshold: Type.Optional(Type.Number({ minimum: 0 })),
    criticalThreshold: Type.Optional(Type.Number({ minimum: 0 })),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    actionParam: Type.Optional(paramRefSchema),
    actionValue: Type.Optional(
      Type.Union([Type.String({ maxLength: 120 }), Type.Number(), Type.Boolean()]),
    ),
  },
  { additionalProperties: false },
);

export const runbookStepItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 140 }),
    status: Type.Union([
      Type.Literal('pending'),
      Type.Literal('active'),
      Type.Literal('done'),
      Type.Literal('blocked'),
    ]),
    command: Type.Optional(Type.String({ maxLength: 240 })),
    owner: Type.Optional(Type.String({ maxLength: 48 })),
    eta: Type.Optional(Type.String({ maxLength: 32 })),
  },
  { additionalProperties: false },
);

export const runbookStepListPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    subtitle: Type.Optional(Type.String({ maxLength: 180 })),
    steps: Type.Array(runbookStepItemSchema, { minItems: 1, maxItems: 24 }),
    param: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export type MultiSelectFilterWidgetProps = Static<typeof multiSelectFilterPropsSchema>;
export type ApprovalGateWidgetProps = Static<typeof approvalGatePropsSchema>;
export type SloBurnCardWidgetProps = Static<typeof sloBurnCardPropsSchema>;
export type RunbookStepListWidgetProps = Static<typeof runbookStepListPropsSchema>;

export interface ComputedSloBurnSummary {
  readonly clampedBudgetPercent: number;
  readonly maxBurnRate: number;
  readonly status: 'healthy' | 'warning' | 'exhausting';
  readonly tone: 'success' | 'warning' | 'danger';
}

export function computeSloBurnSummary(
  props: Pick<
    SloBurnCardWidgetProps,
    'budgetRemainingPercent' | 'burnRate1h' | 'burnRate6h' | 'alertThreshold' | 'criticalThreshold'
  >,
): ComputedSloBurnSummary {
  const rawBudget = Number.isFinite(props.budgetRemainingPercent) ? props.budgetRemainingPercent : 0;
  const clampedBudgetPercent = Number(Math.max(0, Math.min(100, rawBudget)).toFixed(1));
  const b1 = Number.isFinite(props.burnRate1h) ? Math.max(0, props.burnRate1h) : 0;
  const b6 = Number.isFinite(props.burnRate6h) ? Math.max(0, props.burnRate6h) : 0;
  const maxBurnRate = Number(Math.max(b1, b6).toFixed(2));
  const warnCut = typeof props.alertThreshold === 'number' ? props.alertThreshold : 2;
  const critCut = typeof props.criticalThreshold === 'number' ? props.criticalThreshold : 10;

  if (clampedBudgetPercent <= 15 || maxBurnRate >= critCut) {
    return { clampedBudgetPercent, maxBurnRate, status: 'exhausting', tone: 'danger' };
  }
  if (clampedBudgetPercent <= 40 || maxBurnRate >= warnCut) {
    return { clampedBudgetPercent, maxBurnRate, status: 'warning', tone: 'warning' };
  }
  return { clampedBudgetPercent, maxBurnRate, status: 'healthy', tone: 'success' };
}

export const incidentGovernanceWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'multi-select-filter',
    dataKind: 'none',
    propsSchema: multiSelectFilterPropsSchema,
    description:
      'Chat-safe multi-value chip selector bound directly to a reactive string $param (joins selected option values with delimiter, default ",").',
    examples: [
      {
        label: 'Regions',
        param: '$regions',
        defaultValues: ['ap-east', 'eu-west'],
        allowClear: true,
        options: [
          { label: 'AP East', value: 'ap-east', count: 18 },
          { label: 'EU West', value: 'eu-west', count: 11 },
          { label: 'US Central', value: 'us-central', count: 9 },
        ],
      },
    ],
  },
  {
    type: 'approval-gate',
    dataKind: 'none',
    propsSchema: approvalGatePropsSchema,
    description:
      'In-canvas Human-in-the-Loop change approval gate card with risk tier, impact summary grid, and Approve/Reject $param state emission.',
    examples: [
      {
        title: 'Failover Primary Database',
        summary: 'Promote standby replica ap-southeast-1b and drain active write pool.',
        riskLevel: 'high',
        requester: 'sre-autopilot',
        scope: 'prod-orders-db',
        param: '$failoverDecision',
        impacts: [
          { label: 'Estimated Downtime', value: '< 8s', mono: true },
          { label: 'Affected Tenants', value: '142', mono: true },
        ],
      },
    ],
  },
  {
    type: 'slo-burn-card',
    dataKind: 'none',
    propsSchema: sloBurnCardPropsSchema,
    description:
      'Service-level objective error-budget remaining meter and 1h/6h multi-window burn-rate diagnostic card with threshold status classification.',
    examples: [
      {
        title: 'Checkout API Availability',
        service: 'checkout-gateway',
        sloTargetPercent: 99.95,
        budgetRemainingPercent: 32.4,
        burnRate1h: 4.8,
        burnRate6h: 2.1,
        windowLabel: '30d rolling',
      },
    ],
  },
  {
    type: 'runbook-step-list',
    dataKind: 'none',
    propsSchema: runbookStepListPropsSchema,
    description:
      'Ordered incident remediation SOP & runbook step tracker with status pills, inline shell command badges, owner/ETA metadata, and $param selection.',
    examples: [
      {
        title: 'Replica Lag Mitigation SOP',
        param: '$activeRunbookStep',
        steps: [
          { id: 's1', title: 'Throttle batch backfill workers', status: 'done', owner: 'ops-bot' },
          { id: 's2', title: 'Scale read replica pool to 6 nodes', status: 'active', command: 'kubectl scale deploy/read-pool --replicas=6', eta: '2m' },
        ],
      },
    ],
  },
];
