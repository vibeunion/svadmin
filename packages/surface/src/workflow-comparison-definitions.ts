/**
 * Horizon-21 `h21-6` & `h21-7`: Pure-Tailwind Generative ActionBar, MetricDiff,
 * Interactive StepTracker, and QuoteCallout Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const toneSchema = Type.Union([
  Type.Literal('neutral'),
  Type.Literal('success'),
  Type.Literal('warning'),
  Type.Literal('danger'),
  Type.Literal('info'),
]);

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const actionBarItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 64 }),
    param: paramRefSchema,
    value: Type.Union([Type.String({ maxLength: 120 }), Type.Number(), Type.Boolean()]),
    variant: Type.Optional(
      Type.Union([Type.Literal('primary'), Type.Literal('secondary'), Type.Literal('danger')]),
    ),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const actionBarPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
    actions: Type.Array(actionBarItemSchema, { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const metricDiffItemSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    before: Type.Union([Type.String({ maxLength: 64 }), Type.Number()]),
    after: Type.Union([Type.String({ maxLength: 64 }), Type.Number()]),
    delta: Type.Optional(Type.String({ maxLength: 32 })),
    tone: Type.Optional(toneSchema),
  },
  { additionalProperties: false },
);

export const metricDiffPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    items: Type.Array(metricDiffItemSchema, { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);

export const stepTrackerItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    description: Type.Optional(Type.String({ maxLength: 220 })),
    status: Type.Optional(
      Type.Union([
        Type.Literal('completed'),
        Type.Literal('active'),
        Type.Literal('pending'),
        Type.Literal('error'),
      ]),
    ),
  },
  { additionalProperties: false },
);

export const stepTrackerPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    currentStep: Type.Optional(Type.Integer({ minimum: 0, maximum: 23 })),
    param: Type.Optional(paramRefSchema),
    steps: Type.Array(stepTrackerItemSchema, { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);

export const quoteCalloutPropsSchema = Type.Object(
  {
    quote: Type.String({ minLength: 1, maxLength: 480 }),
    author: Type.Optional(Type.String({ maxLength: 80 })),
    source: Type.Optional(Type.String({ maxLength: 120 })),
    timestamp: Type.Optional(Type.String({ maxLength: 48 })),
    tone: Type.Optional(toneSchema),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
  },
  { additionalProperties: false },
);

export type ActionBarWidgetProps = Static<typeof actionBarPropsSchema>;
export type MetricDiffWidgetProps = Static<typeof metricDiffPropsSchema>;
export type StepTrackerWidgetProps = Static<typeof stepTrackerPropsSchema>;
export type QuoteCalloutWidgetProps = Static<typeof quoteCalloutPropsSchema>;

export interface StepTrackerSummary {
  readonly total: number;
  readonly activeIndex: number;
  readonly completedCount: number;
  readonly hasError: boolean;
  readonly percent: number;
}

export function computeStepTrackerSummary(
  steps: readonly Static<typeof stepTrackerItemSchema>[],
  currentStepOverride?: number,
): StepTrackerSummary {
  const total = steps.length;
  if (total === 0) {
    return { total: 0, activeIndex: 0, completedCount: 0, hasError: false, percent: 0 };
  }
  const clampedActive =
    typeof currentStepOverride === 'number' && Number.isFinite(currentStepOverride)
      ? Math.max(0, Math.min(total - 1, Math.trunc(currentStepOverride)))
      : Math.max(
          0,
          steps.findIndex((s) => s.status === 'active'),
        );
  let completedCount = 0;
  let hasError = false;
  steps.forEach((step, index) => {
    if (step.status === 'error') hasError = true;
    if (step.status === 'completed' || (step.status === undefined && index < clampedActive)) {
      completedCount += 1;
    }
  });
  const percent = Math.max(0, Math.min(100, Math.round((completedCount / total) * 100)));
  return { total, activeIndex: clampedActive, completedCount, hasError, percent };
}

export const workflowComparisonWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'action-bar',
    dataKind: 'none',
    propsSchema: actionBarPropsSchema,
    description:
      'Flat 2px-radius horizontal operational action bar triggering zero-round-trip in-canvas $param updates.',
    examples: [
      {
        title: 'Traffic Controls',
        actions: [
          { id: 'canary', label: 'Shift 10% Canary', param: '$stage', value: 'canary', variant: 'primary', badge: 'Safe' },
          { id: 'drain', label: 'Drain Replica', param: '$stage', value: 'drain', variant: 'danger' },
        ],
      },
    ],
  },
  {
    type: 'metric-diff',
    dataKind: 'none',
    propsSchema: metricDiffPropsSchema,
    description:
      'Side-by-side baseline-vs-candidate comparison grid with tabular numerals and semantic delta badges.',
    examples: [
      {
        title: 'Canary vs Baseline Telemetry',
        items: [
          { label: 'P99 Latency', before: '240ms', after: '168ms', delta: '-30.0%', tone: 'success' },
          { label: 'Error Rate', before: '0.12%', after: '0.09%', delta: '-0.03%', tone: 'success' },
        ],
      },
    ],
  },
  {
    type: 'step-tracker',
    dataKind: 'none',
    propsSchema: stepTrackerPropsSchema,
    description:
      'Numbered horizontal/vertical stage progress tracker with optional interactive step selection bound to $param.',
    examples: [
      {
        title: 'Rollout Pipeline',
        currentStep: 1,
        param: '$activeStage',
        steps: [
          { key: 'build', label: 'Artifact Build', status: 'completed' },
          { key: 'canary', label: 'Canary 10%', description: 'Observing error budget', status: 'active' },
          { key: 'ga', label: 'Global Traffic', status: 'pending' },
        ],
      },
    ],
  },
  {
    type: 'quote-callout',
    dataKind: 'none',
    propsSchema: quoteCalloutPropsSchema,
    description:
      'Structured verbatim log, audit evidence, or executive excerpt card with 2px semantic left border and attribution.',
    examples: [
      {
        quote: 'Zero packet loss observed across ap-southeast-1 during peak failover rehearsal.',
        author: 'SRE Duty Lead',
        source: 'Post-Drill Audit #408',
        timestamp: '2026-12-23 08:15 UTC',
        tone: 'info',
        badge: 'Verified',
      },
    ],
  },
];
