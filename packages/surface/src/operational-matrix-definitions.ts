/**
 * Horizon-23 `h23-7`: Pure-Tailwind Generative In-Canvas RangeFilter, KeyValueGrid,
 * StatusMatrix, and CommandSnippet Surface Widgets.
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

export const rangeFilterPropsSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 100 }),
    param: paramRefSchema,
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    step: Type.Optional(Type.Number({ exclusiveMinimum: 0 })),
    defaultValue: Type.Optional(Type.Number()),
    unit: Type.Optional(Type.String({ maxLength: 16 })),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const keyValueGridItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 80 }),
    value: Type.String({ maxLength: 240 }),
    mono: Type.Optional(Type.Boolean()),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
    tone: Type.Optional(toneSchema),
  },
  { additionalProperties: false },
);

export const keyValueGridPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    columns: Type.Optional(Type.Integer({ minimum: 1, maximum: 4 })),
    items: Type.Array(keyValueGridItemSchema, { minItems: 1, maxItems: 24 }),
  },
  { additionalProperties: false },
);

export const statusMatrixCellSchema = Type.Object(
  {
    text: Type.String({ minLength: 1, maxLength: 48 }),
    tone: Type.Optional(toneSchema),
  },
  { additionalProperties: false },
);

export const statusMatrixRowSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 80 }),
    cells: Type.Array(statusMatrixCellSchema, { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const statusMatrixPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    columns: Type.Array(Type.String({ minLength: 1, maxLength: 48 }), { minItems: 1, maxItems: 12 }),
    rows: Type.Array(statusMatrixRowSchema, { minItems: 1, maxItems: 24 }),
  },
  { additionalProperties: false },
);

export const commandSnippetPropsSchema = Type.Object(
  {
    command: Type.String({ minLength: 1, maxLength: 2000 }),
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 120 })),
    shell: Type.Optional(Type.String({ maxLength: 24 })),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
    warning: Type.Optional(Type.String({ maxLength: 240 })),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    actionParam: Type.Optional(paramRefSchema),
    actionValue: Type.Optional(
      Type.Union([Type.String({ maxLength: 120 }), Type.Number(), Type.Boolean()]),
    ),
  },
  { additionalProperties: false },
);

export type RangeFilterWidgetProps = Static<typeof rangeFilterPropsSchema>;
export type KeyValueGridWidgetProps = Static<typeof keyValueGridPropsSchema>;
export type StatusMatrixWidgetProps = Static<typeof statusMatrixPropsSchema>;
export type CommandSnippetWidgetProps = Static<typeof commandSnippetPropsSchema>;

export interface StatusMatrixToneSummary {
  readonly total: number;
  readonly healthy: number;
  readonly warning: number;
  readonly danger: number;
  readonly info: number;
  readonly neutral: number;
}

export function summarizeStatusMatrixCounts(
  rows: StatusMatrixWidgetProps['rows'],
): StatusMatrixToneSummary {
  let total = 0;
  let healthy = 0;
  let warning = 0;
  let danger = 0;
  let info = 0;
  let neutral = 0;

  for (const row of rows) {
    for (const cell of row.cells) {
      total += 1;
      if (cell.tone === 'success') healthy += 1;
      else if (cell.tone === 'warning') warning += 1;
      else if (cell.tone === 'danger') danger += 1;
      else if (cell.tone === 'info') info += 1;
      else neutral += 1;
    }
  }
  return { total, healthy, warning, danger, info, neutral };
}

export const operationalMatrixWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'range-filter',
    dataKind: 'none',
    propsSchema: rangeFilterPropsSchema,
    description:
      'In-canvas numeric threshold or window slider bound directly to a reactive $param with live formatted readout and zero round-trip.',
    examples: [
      {
        label: 'Max P95 Latency',
        param: '$maxLatencyMs',
        min: 10,
        max: 500,
        step: 10,
        defaultValue: 120,
        unit: 'ms',
        badge: 'SLO',
      },
    ],
  },
  {
    type: 'key-value-grid',
    dataKind: 'none',
    propsSchema: keyValueGridPropsSchema,
    description:
      'Compact 1..4 column flat fill-1 attribute metadata grid supporting monospace values and semantic tone badges.',
    examples: [
      {
        title: 'Cluster Runtime Metadata',
        columns: 2,
        items: [
          { key: 'Engine', value: 'PostgreSQL 17.2', mono: true, badge: 'TLS', tone: 'success' },
          { key: 'Pool Mode', value: 'Transaction (PgBouncer)', tone: 'info' },
        ],
      },
    ],
  },
  {
    type: 'status-matrix',
    dataKind: 'none',
    propsSchema: statusMatrixPropsSchema,
    description:
      'Discrete service-by-zone or tenant-by-check operational health matrix with semantic cell pills and aggregate summary counts.',
    examples: [
      {
        title: 'Regional Service Health',
        columns: ['ap-east', 'eu-central', 'us-west'],
        rows: [
          {
            label: 'Auth Gateway',
            cells: [
              { text: 'OK', tone: 'success' },
              { text: 'OK', tone: 'success' },
              { text: '142ms', tone: 'warning' },
            ],
          },
        ],
      },
    ],
  },
  {
    type: 'command-snippet',
    dataKind: 'none',
    propsSchema: commandSnippetPropsSchema,
    description:
      'Copyable operational CLI, SQL, or cURL runbook snippet card with optional safety warning and in-canvas $param trigger button.',
    examples: [
      {
        title: 'Inspect Active Locks',
        shell: 'psql',
        command: 'SELECT pid, mode, granted FROM pg_locks WHERE NOT granted;',
        badge: 'Read-only',
      },
    ],
  },
];
