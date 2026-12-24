/**
 * Horizon-31: Pure-Tailwind Generative In-Canvas TimelineFeed, AuditDiffCard,
 * RateLimitGauge, and EnvironmentMatrix Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const timelineFeedToneSchema = Type.Union([
  Type.Literal('info'),
  Type.Literal('success'),
  Type.Literal('warning'),
  Type.Literal('danger'),
]);

export const timelineFeedEventSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 140 }),
    timestamp: Type.String({ minLength: 1, maxLength: 48 }),
    actor: Type.Optional(Type.String({ maxLength: 64 })),
    tone: Type.Optional(timelineFeedToneSchema),
    tag: Type.Optional(Type.String({ maxLength: 32 })),
    detail: Type.Optional(Type.String({ maxLength: 240 })),
  },
  { additionalProperties: false },
);

export const timelineFeedPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    defaultToneFilter: Type.Optional(
      Type.Union([Type.Literal('all'), timelineFeedToneSchema]),
    ),
    param: Type.Optional(paramRefSchema),
    events: Type.Array(timelineFeedEventSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const auditDiffChangeKindSchema = Type.Union([
  Type.Literal('added'),
  Type.Literal('modified'),
  Type.Literal('removed'),
  Type.Literal('unchanged'),
]);

export const auditDiffFieldSchema = Type.Object(
  {
    field: Type.String({ minLength: 1, maxLength: 80 }),
    kind: auditDiffChangeKindSchema,
    before: Type.Optional(Type.String({ maxLength: 160 })),
    after: Type.Optional(Type.String({ maxLength: 160 })),
    sensitive: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const auditDiffCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    actor: Type.Optional(Type.String({ maxLength: 64 })),
    revision: Type.Optional(Type.String({ maxLength: 48 })),
    param: Type.Optional(paramRefSchema),
    changes: Type.Array(auditDiffFieldSchema, { minItems: 1, maxItems: 32 }),
  },
  { additionalProperties: false },
);

export const rateLimitGaugePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    metricLabel: Type.Optional(Type.String({ maxLength: 48 })),
    used: Type.Number({ minimum: 0 }),
    limit: Type.Number({ minimum: 1 }),
    burstLimit: Type.Optional(Type.Number({ minimum: 1 })),
    unit: Type.Optional(Type.String({ maxLength: 24 })),
    windowLabel: Type.Optional(Type.String({ maxLength: 32 })),
    resetSeconds: Type.Optional(Type.Number({ minimum: 0 })),
    throttledCount: Type.Optional(Type.Number({ minimum: 0 })),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export const envCellStatusSchema = Type.Union([
  Type.Literal('healthy'),
  Type.Literal('syncing'),
  Type.Literal('drifted'),
  Type.Literal('degraded'),
]);

export const envMatrixCellSchema = Type.Object(
  {
    env: Type.String({ minLength: 1, maxLength: 32 }),
    version: Type.String({ minLength: 1, maxLength: 48 }),
    status: envCellStatusSchema,
  },
  { additionalProperties: false },
);

export const envMatrixServiceRowSchema = Type.Object(
  {
    serviceId: Type.String({ minLength: 1, maxLength: 64 }),
    serviceLabel: Type.String({ minLength: 1, maxLength: 80 }),
    goldenVersion: Type.Optional(Type.String({ maxLength: 48 })),
    cells: Type.Array(envMatrixCellSchema, { minItems: 1, maxItems: 8 }),
  },
  { additionalProperties: false },
);

export const environmentMatrixPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    environments: Type.Array(Type.String({ minLength: 1, maxLength: 32 }), {
      minItems: 1,
      maxItems: 8,
    }),
    param: Type.Optional(paramRefSchema),
    rows: Type.Array(envMatrixServiceRowSchema, { minItems: 1, maxItems: 20 }),
  },
  { additionalProperties: false },
);

export type TimelineFeedWidgetProps = Static<typeof timelineFeedPropsSchema>;
export type AuditDiffCardWidgetProps = Static<typeof auditDiffCardPropsSchema>;
export type RateLimitGaugeWidgetProps = Static<typeof rateLimitGaugePropsSchema>;
export type EnvironmentMatrixWidgetProps = Static<typeof environmentMatrixPropsSchema>;

export interface ComputedTimelineFeedSummary {
  readonly totalEvents: number;
  readonly infoCount: number;
  readonly successCount: number;
  readonly warningCount: number;
  readonly dangerCount: number;
}

export function computeTimelineFeedSummary(
  events: TimelineFeedWidgetProps['events'],
): ComputedTimelineFeedSummary {
  let infoCount = 0;
  let successCount = 0;
  let warningCount = 0;
  let dangerCount = 0;
  for (const ev of events) {
    const t = ev.tone ?? 'info';
    if (t === 'success') successCount += 1;
    else if (t === 'warning') warningCount += 1;
    else if (t === 'danger') dangerCount += 1;
    else infoCount += 1;
  }
  return {
    totalEvents: events.length,
    infoCount,
    successCount,
    warningCount,
    dangerCount,
  };
}

export interface ComputedAuditDiffSummary {
  readonly addedCount: number;
  readonly modifiedCount: number;
  readonly removedCount: number;
  readonly unchangedCount: number;
  readonly sensitiveChangedCount: number;
}

export function computeAuditDiffSummary(
  changes: AuditDiffCardWidgetProps['changes'],
): ComputedAuditDiffSummary {
  let addedCount = 0;
  let modifiedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;
  let sensitiveChangedCount = 0;
  for (const c of changes) {
    if (c.kind === 'added') addedCount += 1;
    else if (c.kind === 'modified') modifiedCount += 1;
    else if (c.kind === 'removed') removedCount += 1;
    else unchangedCount += 1;
    if (c.sensitive && c.kind !== 'unchanged') sensitiveChangedCount += 1;
  }
  return {
    addedCount,
    modifiedCount,
    removedCount,
    unchangedCount,
    sensitiveChangedCount,
  };
}

export interface ComputedRateLimitSummary {
  readonly utilizationPercent: number;
  readonly remaining: number;
  readonly burstHeadroom: number;
  readonly state: 'healthy' | 'near-limit' | 'throttled';
}

export function computeRateLimitSummary(
  props: Pick<RateLimitGaugeWidgetProps, 'used' | 'limit' | 'burstLimit' | 'throttledCount'>,
): ComputedRateLimitSummary {
  const limit = Math.max(1, Number.isFinite(props.limit) ? props.limit : 1);
  const used = Math.max(0, Number.isFinite(props.used) ? props.used : 0);
  const utilizationPercent = Number(Math.min(100, (used / limit) * 100).toFixed(1));
  const remaining = Math.max(0, Number((limit - used).toFixed(2)));
  const burstCap =
    typeof props.burstLimit === 'number' && props.burstLimit > limit ? props.burstLimit : limit;
  const burstHeadroom = Math.max(0, Number((burstCap - used).toFixed(2)));
  const throttled = (props.throttledCount ?? 0) > 0 || used >= limit;
  const state = throttled ? 'throttled' : utilizationPercent >= 80 ? 'near-limit' : 'healthy';

  return {
    utilizationPercent,
    remaining,
    burstHeadroom,
    state,
  };
}

export interface ComputedEnvironmentMatrixSummary {
  readonly totalCells: number;
  readonly healthyCells: number;
  readonly driftedCells: number;
  readonly degradedCells: number;
}

export function computeEnvironmentMatrixSummary(
  rows: EnvironmentMatrixWidgetProps['rows'],
): ComputedEnvironmentMatrixSummary {
  let totalCells = 0;
  let healthyCells = 0;
  let driftedCells = 0;
  let degradedCells = 0;
  for (const row of rows) {
    for (const cell of row.cells) {
      totalCells += 1;
      const versionDrifted =
        Boolean(row.goldenVersion) && cell.version !== row.goldenVersion;
      if (cell.status === 'degraded') degradedCells += 1;
      else if (cell.status === 'drifted' || versionDrifted) driftedCells += 1;
      else if (cell.status === 'healthy') healthyCells += 1;
    }
  }
  return {
    totalCells,
    healthyCells,
    driftedCells,
    degradedCells,
  };
}

export const timelineAuditRateLimitEnvWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'timeline-feed',
    dataKind: 'none',
    propsSchema: timelineFeedPropsSchema,
    description:
      'Filterable chronological audit and incident activity timeline feed with actor pills, severity filter tabs, and $param event drilldown.',
    examples: [
      {
        title: 'Cluster Change Timeline',
        param: '$selectedEventId',
        events: [
          { id: 'ev1', title: 'Rotated JWT signing key', timestamp: '10:42 UTC', actor: 'sec-bot', tone: 'success', tag: 'KMS' },
          { id: 'ev2', title: 'Elevated p99 latency on eu-central-1', timestamp: '10:49 UTC', actor: 'alertmanager', tone: 'warning', tag: 'SLO' },
        ],
      },
    ],
  },
  {
    type: 'audit-diff-card',
    dataKind: 'none',
    propsSchema: auditDiffCardPropsSchema,
    description:
      'Structured field-level before/after configuration or record audit diff card with added/modified/removed badges, sensitive-field masking indicators, and $param field selection.',
    examples: [
      {
        title: 'Tenant Policy Audit Diff',
        actor: 'ops-lead',
        revision: 'rev-142',
        param: '$selectedAuditField',
        changes: [
          { field: 'rate_limit_rpm', kind: 'modified', before: '1200', after: '2400' },
          { field: 'webhook_secret', kind: 'modified', before: '***8f1a', after: '***9c4e', sensitive: true },
          { field: 'ip_allowlist', kind: 'added', after: '10.24.0.0/16' },
        ],
      },
    ],
  },
  {
    type: 'rate-limit-gauge',
    dataKind: 'none',
    propsSchema: rateLimitGaugePropsSchema,
    description:
      'API gateway and LLM token sliding-window rate-limit gauge showing utilization %, remaining quota, burst headroom, reset countdown, throttled requests, and $param action trigger.',
    examples: [
      {
        title: 'LLM Token Rate Governor',
        metricLabel: 'Tokens / min',
        used: 172000,
        limit: 200000,
        burstLimit: 240000,
        unit: 'TPM',
        windowLabel: '1m sliding',
        resetSeconds: 18,
        throttledCount: 0,
        actionLabel: 'Request Burst',
        actionParam: '$rateLimitAction',
      },
    ],
  },
  {
    type: 'environment-matrix',
    dataKind: 'none',
    propsSchema: environmentMatrixPropsSchema,
    description:
      'Service-by-environment deployment version and drift matrix highlighting golden-version alignment, syncing/drifted/degraded stages, and $param cell selection.',
    examples: [
      {
        title: 'Release Fleet Matrix',
        environments: ['staging', 'eu-prod', 'apac-prod'],
        param: '$selectedEnvCell',
        rows: [
          {
            serviceId: 'gateway',
            serviceLabel: 'Edge Gateway',
            goldenVersion: 'v3.8.0',
            cells: [
              { env: 'staging', version: 'v3.8.0', status: 'healthy' },
              { env: 'eu-prod', version: 'v3.8.0', status: 'healthy' },
              { env: 'apac-prod', version: 'v3.7.4', status: 'drifted' },
            ],
          },
        ],
      },
    ],
  },
];
