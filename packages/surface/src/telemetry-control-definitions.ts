/**
 * Horizon-24 `h24-7`: Pure-Tailwind Generative In-Canvas SelectFilter, LogStream,
 * ScoreGauge, and PropertyCard Surface Widgets.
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

const logLevelSchema = Type.Union([
  Type.Literal('debug'),
  Type.Literal('info'),
  Type.Literal('warn'),
  Type.Literal('error'),
]);

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const selectFilterOptionSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    value: Type.Union([Type.String({ maxLength: 120 }), Type.Number()]),
    count: Type.Optional(Type.Integer({ minimum: 0 })),
  },
  { additionalProperties: false },
);

export const selectFilterPropsSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 100 }),
    param: paramRefSchema,
    options: Type.Array(selectFilterOptionSchema, { minItems: 1, maxItems: 32 }),
    defaultValue: Type.Optional(Type.Union([Type.String({ maxLength: 120 }), Type.Number()])),
    description: Type.Optional(Type.String({ maxLength: 160 })),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const logStreamEntrySchema = Type.Object(
  {
    timestamp: Type.String({ minLength: 1, maxLength: 40 }),
    level: logLevelSchema,
    message: Type.String({ minLength: 1, maxLength: 400 }),
    source: Type.Optional(Type.String({ maxLength: 48 })),
  },
  { additionalProperties: false },
);

export const logStreamPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    entries: Type.Array(logStreamEntrySchema, { minItems: 1, maxItems: 40 }),
    filterable: Type.Optional(Type.Boolean()),
    param: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export const scoreGaugeBreakdownSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 64 }),
    value: Type.String({ minLength: 1, maxLength: 48 }),
    tone: Type.Optional(toneSchema),
  },
  { additionalProperties: false },
);

export const scoreGaugePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    value: Type.Number(),
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    target: Type.Optional(Type.Number()),
    unit: Type.Optional(Type.String({ maxLength: 16 })),
    subtitle: Type.Optional(Type.String({ maxLength: 160 })),
    tone: Type.Optional(toneSchema),
    breakdown: Type.Optional(Type.Array(scoreGaugeBreakdownSchema, { maxItems: 6 })),
  },
  { additionalProperties: false },
);

export const propertyCardFieldSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 64 }),
    value: Type.String({ maxLength: 160 }),
    mono: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const propertyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    eyebrow: Type.Optional(Type.String({ maxLength: 48 })),
    subtitle: Type.Optional(Type.String({ maxLength: 160 })),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
    tone: Type.Optional(toneSchema),
    primaryLabel: Type.Optional(Type.String({ maxLength: 64 })),
    primaryValue: Type.Optional(Type.String({ maxLength: 64 })),
    fields: Type.Array(propertyCardFieldSchema, { minItems: 1, maxItems: 12 }),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    actionParam: Type.Optional(paramRefSchema),
    actionValue: Type.Optional(
      Type.Union([Type.String({ maxLength: 120 }), Type.Number(), Type.Boolean()]),
    ),
  },
  { additionalProperties: false },
);

export type SelectFilterWidgetProps = Static<typeof selectFilterPropsSchema>;
export type LogStreamWidgetProps = Static<typeof logStreamPropsSchema>;
export type ScoreGaugeWidgetProps = Static<typeof scoreGaugePropsSchema>;
export type PropertyCardWidgetProps = Static<typeof propertyCardPropsSchema>;

export interface LogStreamLevelSummary {
  readonly total: number;
  readonly debug: number;
  readonly info: number;
  readonly warn: number;
  readonly error: number;
}

export function summarizeLogStreamCounts(
  entries: LogStreamWidgetProps['entries'],
): LogStreamLevelSummary {
  let debug = 0;
  let info = 0;
  let warn = 0;
  let error = 0;
  for (const entry of entries) {
    if (entry.level === 'debug') debug += 1;
    else if (entry.level === 'info') info += 1;
    else if (entry.level === 'warn') warn += 1;
    else if (entry.level === 'error') error += 1;
  }
  return { total: entries.length, debug, info, warn, error };
}

export interface NormalizedScoreGaugeMetrics {
  readonly percent: number;
  readonly targetPercent: number | null;
  readonly resolvedTone: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}

export function normalizeScoreGaugePercent(
  props: Pick<ScoreGaugeWidgetProps, 'value' | 'min' | 'max' | 'target' | 'tone'>,
): NormalizedScoreGaugeMetrics {
  const min = typeof props.min === 'number' && Number.isFinite(props.min) ? props.min : 0;
  const rawMax = typeof props.max === 'number' && Number.isFinite(props.max) ? props.max : 100;
  const span = rawMax > min ? rawMax - min : 100;
  const rawPct = ((props.value - min) / span) * 100;
  const percent = Number(Math.max(0, Math.min(100, Number.isFinite(rawPct) ? rawPct : 0)).toFixed(1));
  const targetPercent =
    typeof props.target === 'number' && Number.isFinite(props.target)
      ? Number(Math.max(0, Math.min(100, ((props.target - min) / span) * 100)).toFixed(1))
      : null;
  const resolvedTone =
    props.tone ?? (percent >= 80 ? 'success' : percent >= 50 ? 'warning' : 'danger');
  return { percent, targetPercent, resolvedTone };
}

export const telemetryControlWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'select-filter',
    dataKind: 'none',
    propsSchema: selectFilterPropsSchema,
    description:
      'Compact flat fill-2 in-canvas dropdown filter bound directly to a reactive $param (works in chat surfaces without surface-form) with optional option counts.',
    examples: [
      {
        label: 'Environment',
        param: '$env',
        defaultValue: 'prod',
        badge: 'Live',
        options: [
          { label: 'Production', value: 'prod', count: 42 },
          { label: 'Staging', value: 'staging', count: 12 },
        ],
      },
    ],
  },
  {
    type: 'log-stream',
    dataKind: 'none',
    propsSchema: logStreamPropsSchema,
    description:
      'Structured operational log & event stream inspector card with debug/info/warn/error severity pills, inline level filter tabs, and optional $param selection.',
    examples: [
      {
        title: 'Gateway Event Tail',
        filterable: true,
        entries: [
          { timestamp: '12:04:01.210', level: 'info', source: 'edge-gw', message: 'TLS handshake pool ready' },
          { timestamp: '12:04:03.884', level: 'error', source: 'auth-db', message: 'Connection timeout on replica-2' },
        ],
      },
    ],
  },
  {
    type: 'score-gauge',
    dataKind: 'none',
    propsSchema: scoreGaugePropsSchema,
    description:
      'Zero-canvas readiness, SLA, or compliance score ring and threshold progress card with auto-derived semantic tone and sub-metric breakdown pills.',
    examples: [
      {
        title: 'Release Readiness Score',
        value: 94,
        target: 90,
        unit: '%',
        subtitle: 'All canary SLO checks passing',
        breakdown: [
          { label: 'Error Budget', value: '99.95%', tone: 'success' },
          { label: 'P99 Latency', value: '118ms', tone: 'info' },
        ],
      },
    ],
  },
  {
    type: 'property-card',
    dataKind: 'none',
    propsSchema: propertyCardPropsSchema,
    description:
      'Compact entity summary card with status badge, primary headline metric, 2-column attribute rows, and optional in-canvas $param action button.',
    examples: [
      {
        eyebrow: 'PostgreSQL Cluster',
        title: 'prod-ap-northeast-1',
        badge: 'Primary',
        tone: 'success',
        primaryLabel: 'Active Connections',
        primaryValue: '184 / 400',
        fields: [
          { label: 'Version', value: '17.2', mono: true },
          { label: 'Replication Lag', value: '4 ms', mono: true },
        ],
      },
    ],
  },
];
