/**
 * Horizon-18 `h18-6` & `h18-7`: Generative Executive Summary & Pure-Tailwind Data Display Widgets
 * (`description-list`, `stat-group`, `conversion-funnel`, `progress-list`).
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

export const descriptionListItemSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    value: Type.Union([Type.String({ maxLength: 400 }), Type.Number(), Type.Boolean()]),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
    tone: Type.Optional(toneSchema),
    copyable: Type.Optional(Type.Boolean()),
    span: Type.Optional(Type.Number({ minimum: 1, maximum: 3 })),
  },
  { additionalProperties: false },
);

export const descriptionListPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    columns: Type.Optional(Type.Number({ minimum: 1, maximum: 3 })),
    bordered: Type.Optional(Type.Boolean()),
    items: Type.Array(descriptionListItemSchema, { minItems: 1, maxItems: 32 }),
  },
  { additionalProperties: false },
);

export const statGroupItemSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    value: Type.Union([Type.String({ maxLength: 80 }), Type.Number()]),
    delta: Type.Optional(Type.String({ maxLength: 32 })),
    trend: Type.Optional(
      Type.Union([Type.Literal('up'), Type.Literal('down'), Type.Literal('flat')]),
    ),
    tone: Type.Optional(toneSchema),
    hint: Type.Optional(Type.String({ maxLength: 120 })),
  },
  { additionalProperties: false },
);

export const statGroupPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
    columns: Type.Optional(Type.Number({ minimum: 1, maximum: 4 })),
    items: Type.Array(statGroupItemSchema, { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const funnelStageItemSchema = Type.Object(
  {
    stage: Type.String({ minLength: 1, maxLength: 80 }),
    value: Type.Number({ minimum: 0 }),
    tone: Type.Optional(toneSchema),
    note: Type.Optional(Type.String({ maxLength: 120 })),
  },
  { additionalProperties: false },
);

export const conversionFunnelPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    showConversionRate: Type.Optional(Type.Boolean()),
    stages: Type.Array(funnelStageItemSchema, { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const progressListItemSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    value: Type.Number({ minimum: 0 }),
    max: Type.Optional(Type.Number({ exclusiveMinimum: 0 })),
    unit: Type.Optional(Type.String({ maxLength: 16 })),
    tone: Type.Optional(toneSchema),
    statusText: Type.Optional(Type.String({ maxLength: 48 })),
  },
  { additionalProperties: false },
);

export const progressListPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    items: Type.Array(progressListItemSchema, { minItems: 1, maxItems: 20 }),
  },
  { additionalProperties: false },
);

export type DescriptionListWidgetProps = Static<typeof descriptionListPropsSchema>;
export type StatGroupWidgetProps = Static<typeof statGroupPropsSchema>;
export type ConversionFunnelWidgetProps = Static<typeof conversionFunnelPropsSchema>;
export type ProgressListWidgetProps = Static<typeof progressListPropsSchema>;

export interface ComputedFunnelStageMetric {
  readonly stage: string;
  readonly value: number;
  readonly widthPercent: number;
  readonly overallRatePercent: number;
  readonly stepRatePercent: number | null;
  readonly tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  readonly note?: string;
}

export function computeFunnelStageMetrics(
  stages: readonly Static<typeof funnelStageItemSchema>[],
): readonly ComputedFunnelStageMetric[] {
  if (stages.length === 0) return [];
  const topVal = Math.max(1, ...stages.map((s) => (Number.isFinite(s.value) && s.value > 0 ? s.value : 0)));
  const firstVal = stages[0]?.value ?? 0;

  return stages.map((item, idx) => {
    const val = Number.isFinite(item.value) && item.value >= 0 ? item.value : 0;
    const widthPercent = Math.max(8, Math.min(100, Number(((val / topVal) * 100).toFixed(1))));
    const overallRatePercent = firstVal > 0 ? Number(((val / firstVal) * 100).toFixed(1)) : 0;
    const prevVal = idx > 0 ? (stages[idx - 1]?.value ?? 0) : 0;
    const stepRatePercent =
      idx === 0 ? null : prevVal > 0 ? Number(((val / prevVal) * 100).toFixed(1)) : 0;
    return {
      stage: item.stage,
      value: val,
      widthPercent,
      overallRatePercent,
      stepRatePercent,
      tone: item.tone ?? 'info',
      ...(item.note ? { note: item.note } : {}),
    };
  });
}

export const executiveSummaryWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'description-list',
    dataKind: 'none',
    propsSchema: descriptionListPropsSchema,
    description: 'Structured key-value description card with multi-column grid, status badges, and copyable fields.',
    examples: [{
      title: 'Order Detail',
      columns: 2,
      bordered: true,
      items: [
        { label: 'Order ID', value: 'ORD-2026-8841', copyable: true },
        { label: 'Settlement', value: '$48,200', badge: 'Settled', tone: 'success' },
      ],
    }],
  },
  {
    type: 'stat-group',
    dataKind: 'none',
    propsSchema: statGroupPropsSchema,
    description: 'Compact multi-KPI summary strip displaying 1..4 headline metrics with deltas and directional trends.',
    examples: [{
      title: 'Core Revenue KPIs',
      columns: 3,
      items: [
        { label: 'MRR', value: '$142.8k', delta: '+14.2%', trend: 'up', tone: 'success' },
        { label: 'Net Retention', value: '118%', delta: '+2.1%', trend: 'up', tone: 'info' },
        { label: 'Churn', value: '1.1%', delta: '-0.3%', trend: 'down', tone: 'success' },
      ],
    }],
  },
  {
    type: 'conversion-funnel',
    dataKind: 'none',
    propsSchema: conversionFunnelPropsSchema,
    description: 'Pure-Tailwind conversion funnel visualizing sequential stage counts, proportional bars, and step-over-step conversion rates.',
    examples: [{
      title: 'Activation Funnel',
      showConversionRate: true,
      stages: [
        { stage: 'Visited', value: 12000, tone: 'info' },
        { stage: 'Signed Up', value: 4200, tone: 'info' },
        { stage: 'Paid', value: 960, tone: 'success' },
      ],
    }],
  },
  {
    type: 'progress-list',
    dataKind: 'none',
    propsSchema: progressListPropsSchema,
    description: 'Quota, SLA, and capacity progress bar list with automatic percentage calculation and semantic thresholds.',
    examples: [{
      title: 'Cluster Resource Quotas',
      items: [
        { label: 'GPU Compute Pool', value: 84, max: 100, unit: '%', tone: 'warning', statusText: 'High load' },
        { label: 'Object Storage', value: 41, max: 100, unit: '%', tone: 'success', statusText: 'Healthy' },
      ],
    }],
  },
];
