/**
 * Horizon-19 `h19-6` & `h19-7`: Pure-Tailwind In-Canvas Interactive Filter Controls,
 * Top-N Ranked Leaderboard, and Hollow-Dot Status Timeline Widgets.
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

export const segmentedFilterOptionSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 48 }),
    value: Type.Union([Type.String({ maxLength: 80 }), Type.Number()]),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const segmentedFilterPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    param: paramRefSchema,
    defaultValue: Type.Optional(Type.Union([Type.String({ maxLength: 80 }), Type.Number()])),
    options: Type.Array(segmentedFilterOptionSchema, { minItems: 2, maxItems: 10 }),
  },
  { additionalProperties: false },
);

export const filterPillOptionSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 48 }),
    value: Type.Union([Type.String({ maxLength: 80 }), Type.Number()]),
    count: Type.Optional(Type.Number({ minimum: 0 })),
  },
  { additionalProperties: false },
);

export const filterPillsPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    param: paramRefSchema,
    defaultValue: Type.Optional(Type.Union([Type.String({ maxLength: 80 }), Type.Number()])),
    allowClear: Type.Optional(Type.Boolean()),
    options: Type.Array(filterPillOptionSchema, { minItems: 1, maxItems: 20 }),
  },
  { additionalProperties: false },
);

export const rankedListItemSchema = Type.Object(
  {
    key: Type.Optional(Type.String({ maxLength: 64 })),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    value: Type.Number(),
    formattedValue: Type.Optional(Type.String({ maxLength: 48 })),
    delta: Type.Optional(Type.String({ maxLength: 32 })),
    subtitle: Type.Optional(Type.String({ maxLength: 120 })),
    tone: Type.Optional(toneSchema),
  },
  { additionalProperties: false },
);

export const rankedListPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    param: Type.Optional(paramRefSchema),
    unit: Type.Optional(Type.String({ maxLength: 16 })),
    items: Type.Array(rankedListItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export const statusTimelineItemSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    time: Type.Optional(Type.String({ maxLength: 48 })),
    description: Type.Optional(Type.String({ maxLength: 280 })),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
    tone: Type.Optional(toneSchema),
    active: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const statusTimelinePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    dotType: Type.Optional(Type.Union([Type.Literal('hollow'), Type.Literal('solid')])),
    items: Type.Array(statusTimelineItemSchema, { minItems: 1, maxItems: 24 }),
  },
  { additionalProperties: false },
);

export type SegmentedFilterWidgetProps = Static<typeof segmentedFilterPropsSchema>;
export type FilterPillsWidgetProps = Static<typeof filterPillsPropsSchema>;
export type RankedListWidgetProps = Static<typeof rankedListPropsSchema>;
export type StatusTimelineWidgetProps = Static<typeof statusTimelinePropsSchema>;

export interface ComputedRankedListItem {
  readonly rank: number;
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly widthPercent: number;
  readonly formattedValue?: string;
  readonly delta?: string;
  readonly subtitle?: string;
  readonly tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}

export function computeRankedListMetrics(
  items: readonly Static<typeof rankedListItemSchema>[],
): readonly ComputedRankedListItem[] {
  if (items.length === 0) return [];
  const maxVal = Math.max(
    1,
    ...items.map((it) => (Number.isFinite(it.value) && it.value > 0 ? it.value : 0)),
  );
  return items.map((it, idx) => {
    const safeVal = Number.isFinite(it.value) ? it.value : 0;
    const widthPercent =
      safeVal <= 0 ? 4 : Math.max(6, Math.min(100, Number(((safeVal / maxVal) * 100).toFixed(1))));
    return {
      rank: idx + 1,
      key: it.key ?? it.label,
      label: it.label,
      value: safeVal,
      widthPercent,
      tone: it.tone ?? 'info',
      ...(it.formattedValue ? { formattedValue: it.formattedValue } : {}),
      ...(it.delta ? { delta: it.delta } : {}),
      ...(it.subtitle ? { subtitle: it.subtitle } : {}),
    };
  });
}

export const interactiveFilterWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'segmented-filter',
    dataKind: 'none',
    propsSchema: segmentedFilterPropsSchema,
    description: 'In-canvas flat segmented control bound directly to a reactive $param with zero round-trip.',
    examples: [{
      title: 'Time Window',
      param: '$period',
      defaultValue: '30d',
      options: [
        { label: '7 Days', value: '7d' },
        { label: '30 Days', value: '30d', badge: 'Default' },
        { label: '90 Days', value: '90d' },
      ],
    }],
  },
  {
    type: 'filter-pills',
    dataKind: 'none',
    propsSchema: filterPillsPropsSchema,
    description: 'Borderless checkable tag filter strip bound directly to a reactive $param with optional counts and reset.',
    examples: [{
      title: 'Region Filter',
      param: '$region',
      defaultValue: 'APAC',
      allowClear: true,
      options: [
        { label: 'APAC', value: 'APAC', count: 42 },
        { label: 'EMEA', value: 'EMEA', count: 29 },
      ],
    }],
  },
  {
    type: 'ranked-list',
    dataKind: 'none',
    propsSchema: rankedListPropsSchema,
    description: 'Top-N ranked leaderboard with medal badges, proportional bars, deltas, and optional click-to-filter $param.',
    examples: [{
      title: 'Top Enterprise Accounts',
      param: '$account',
      unit: 'k',
      items: [
        { key: 'acme', label: 'Acme Cloud', value: 420, formattedValue: '$420k', delta: '+18%', tone: 'success' },
        { key: 'orbit', label: 'Orbit FinTech', value: 310, formattedValue: '$310k', delta: '+9%', tone: 'info' },
      ],
    }],
  },
  {
    type: 'status-timeline',
    dataKind: 'none',
    propsSchema: statusTimelinePropsSchema,
    description: 'Pure-Tailwind milestone and incident timeline with hollow micro-pixel ring dots, timestamps, and status badges.',
    examples: [{
      title: 'Release Rollout Timeline',
      dotType: 'hollow',
      items: [
        { title: 'Canary 10% Healthy', time: '14:10', badge: 'Passed', tone: 'success' },
        { title: 'Global Traffic Shift', time: '14:25', description: 'Zero 5xx regressions.', tone: 'info', active: true },
      ],
    }],
  },
];
