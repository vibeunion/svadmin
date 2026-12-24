/**
 * Horizon-32: Pure-Tailwind Generative In-Canvas KanbanSwimlane, IncidentPostmortemCard,
 * FeatureFlagTable, and ApiEndpointCatalog Surface Widgets (reaching 91 Rich / 103 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const kanbanCardPrioritySchema = Type.Union([
  Type.Literal('p0'),
  Type.Literal('p1'),
  Type.Literal('p2'),
  Type.Literal('p3'),
]);

export const kanbanSwimlaneCardSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 140 }),
    owner: Type.Optional(Type.String({ maxLength: 64 })),
    priority: Type.Optional(kanbanCardPrioritySchema),
    blocked: Type.Optional(Type.Boolean()),
    points: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
  },
  { additionalProperties: false },
);

export const kanbanSwimlaneColumnSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 64 }),
    wipLimit: Type.Optional(Type.Number({ minimum: 1, maximum: 100 })),
    cards: Type.Array(kanbanSwimlaneCardSchema, { minItems: 0, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const kanbanSwimlanePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    lanes: Type.Array(kanbanSwimlaneColumnSchema, { minItems: 1, maxItems: 8 }),
  },
  { additionalProperties: false },
);

export const postmortemSeveritySchema = Type.Union([
  Type.Literal('sev1'),
  Type.Literal('sev2'),
  Type.Literal('sev3'),
]);

export const postmortemActionStatusSchema = Type.Union([
  Type.Literal('done'),
  Type.Literal('in-progress'),
  Type.Literal('open'),
]);

export const postmortemActionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 160 }),
    owner: Type.Optional(Type.String({ maxLength: 64 })),
    status: postmortemActionStatusSchema,
    dueDate: Type.Optional(Type.String({ maxLength: 32 })),
  },
  { additionalProperties: false },
);

export const incidentPostmortemCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    incidentId: Type.String({ minLength: 1, maxLength: 48 }),
    severity: postmortemSeveritySchema,
    durationMinutes: Type.Number({ minimum: 0 }),
    rootCause: Type.String({ minLength: 1, maxLength: 320 }),
    impactSummary: Type.Optional(Type.String({ maxLength: 240 })),
    actionLabel: Type.Optional(Type.String({ maxLength: 32 })),
    actionParam: Type.Optional(paramRefSchema),
    actionItems: Type.Array(postmortemActionItemSchema, { minItems: 1, maxItems: 20 }),
  },
  { additionalProperties: false },
);

export const featureFlagEntrySchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 80 }),
    label: Type.String({ minLength: 1, maxLength: 120 }),
    enabled: Type.Boolean(),
    rolloutPercent: Type.Number({ minimum: 0, maximum: 100 }),
    targetingRule: Type.Optional(Type.String({ maxLength: 120 })),
    stale: Type.Optional(Type.Boolean()),
    owner: Type.Optional(Type.String({ maxLength: 64 })),
  },
  { additionalProperties: false },
);

export const featureFlagTablePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    environment: Type.Optional(Type.String({ maxLength: 32 })),
    param: Type.Optional(paramRefSchema),
    flags: Type.Array(featureFlagEntrySchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const apiHttpMethodSchema = Type.Union([
  Type.Literal('GET'),
  Type.Literal('POST'),
  Type.Literal('PUT'),
  Type.Literal('PATCH'),
  Type.Literal('DELETE'),
]);

export const apiEndpointEntrySchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    method: apiHttpMethodSchema,
    path: Type.String({ minLength: 1, maxLength: 160 }),
    summary: Type.Optional(Type.String({ maxLength: 180 })),
    authScope: Type.Optional(Type.String({ maxLength: 64 })),
    p95LatencyMs: Type.Optional(Type.Number({ minimum: 0 })),
    deprecated: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const apiEndpointCatalogPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    serviceVersion: Type.Optional(Type.String({ maxLength: 32 })),
    param: Type.Optional(paramRefSchema),
    endpoints: Type.Array(apiEndpointEntrySchema, { minItems: 1, maxItems: 40 }),
  },
  { additionalProperties: false },
);

export type KanbanSwimlaneWidgetProps = Static<typeof kanbanSwimlanePropsSchema>;
export type IncidentPostmortemCardWidgetProps = Static<typeof incidentPostmortemCardPropsSchema>;
export type FeatureFlagTableWidgetProps = Static<typeof featureFlagTablePropsSchema>;
export type ApiEndpointCatalogWidgetProps = Static<typeof apiEndpointCatalogPropsSchema>;

export interface ComputedKanbanSwimlaneSummary {
  readonly totalCards: number;
  readonly blockedCards: number;
  readonly overWipLaneIds: readonly string[];
  readonly totalPoints: number;
}

export function computeKanbanSwimlaneSummary(
  lanes: KanbanSwimlaneWidgetProps['lanes'],
): ComputedKanbanSwimlaneSummary {
  let totalCards = 0;
  let blockedCards = 0;
  let totalPoints = 0;
  const overWipLaneIds: string[] = [];

  for (const lane of lanes) {
    totalCards += lane.cards.length;
    if (typeof lane.wipLimit === 'number' && lane.cards.length > lane.wipLimit) {
      overWipLaneIds.push(lane.id);
    }
    for (const card of lane.cards) {
      if (card.blocked) blockedCards += 1;
      if (typeof card.points === 'number' && Number.isFinite(card.points)) {
        totalPoints += card.points;
      }
    }
  }

  return {
    totalCards,
    blockedCards,
    overWipLaneIds,
    totalPoints,
  };
}

export interface ComputedIncidentPostmortemSummary {
  readonly totalActions: number;
  readonly completedActions: number;
  readonly openActions: number;
  readonly completionPercent: number;
}

export function computeIncidentPostmortemSummary(
  actionItems: IncidentPostmortemCardWidgetProps['actionItems'],
): ComputedIncidentPostmortemSummary {
  const totalActions = actionItems.length;
  if (totalActions === 0) {
    return { totalActions: 0, completedActions: 0, openActions: 0, completionPercent: 0 };
  }
  let completedActions = 0;
  let openActions = 0;
  for (const item of actionItems) {
    if (item.status === 'done') completedActions += 1;
    else openActions += 1;
  }
  const completionPercent = Math.round((completedActions / totalActions) * 100);
  return {
    totalActions,
    completedActions,
    openActions,
    completionPercent,
  };
}

export interface ComputedFeatureFlagSummary {
  readonly totalFlags: number;
  readonly enabledCount: number;
  readonly canaryCount: number;
  readonly staleCount: number;
}

export function computeFeatureFlagSummary(
  flags: FeatureFlagTableWidgetProps['flags'],
): ComputedFeatureFlagSummary {
  let enabledCount = 0;
  let canaryCount = 0;
  let staleCount = 0;
  for (const f of flags) {
    if (f.enabled) {
      enabledCount += 1;
      if (f.rolloutPercent > 0 && f.rolloutPercent < 100) {
        canaryCount += 1;
      }
    }
    if (f.stale) staleCount += 1;
  }
  return {
    totalFlags: flags.length,
    enabledCount,
    canaryCount,
    staleCount,
  };
}

export interface ComputedApiEndpointSummary {
  readonly totalEndpoints: number;
  readonly mutationCount: number;
  readonly deprecatedCount: number;
  readonly maxP95LatencyMs: number;
}

export function computeApiEndpointSummary(
  endpoints: ApiEndpointCatalogWidgetProps['endpoints'],
): ComputedApiEndpointSummary {
  let mutationCount = 0;
  let deprecatedCount = 0;
  let maxP95LatencyMs = 0;
  for (const ep of endpoints) {
    if (ep.method !== 'GET') mutationCount += 1;
    if (ep.deprecated) deprecatedCount += 1;
    if (typeof ep.p95LatencyMs === 'number' && ep.p95LatencyMs > maxP95LatencyMs) {
      maxP95LatencyMs = ep.p95LatencyMs;
    }
  }
  return {
    totalEndpoints: endpoints.length,
    mutationCount,
    deprecatedCount,
    maxP95LatencyMs,
  };
}

export const kanbanPostmortemFlagApiWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'kanban-swimlane',
    dataKind: 'none',
    propsSchema: kanbanSwimlanePropsSchema,
    description:
      'WIP-governed multi-column Kanban swimlane board highlighting over-WIP columns, blocked cards, story points, priority badges, and $param card drilldown.',
    examples: [
      {
        title: 'Sprint Delivery Swimlanes',
        param: '$selectedCardId',
        lanes: [
          {
            id: 'in-progress',
            label: 'In Progress',
            wipLimit: 2,
            cards: [
              { id: 'c-101', title: 'Migrate charts LiquidChart to @theme keyframes', owner: 'ui-core', priority: 'p1', points: 3 },
              { id: 'c-102', title: 'Harden OpenUI URI & SemVer stdlib', owner: 'surface', priority: 'p0', blocked: true, points: 5 },
            ],
          },
          {
            id: 'verify',
            label: 'Verification',
            wipLimit: 3,
            cards: [
              { id: 'c-103', title: 'Zero-style docs & example audit', owner: 'dx', priority: 'p2', points: 2 },
            ],
          },
        ],
      },
    ],
  },
  {
    type: 'incident-postmortem-card',
    dataKind: 'none',
    propsSchema: incidentPostmortemCardPropsSchema,
    description:
      'Structured SRE incident postmortem & RCA summary card displaying severity, duration, root cause, customer impact, remediation action completion %, and $param sign-off trigger.',
    examples: [
      {
        title: 'Payment Webhook Retry Storm RCA',
        incidentId: 'INC-2026-418',
        severity: 'sev2',
        durationMinutes: 34,
        rootCause: 'Unbounded exponential backoff jitter collapse after upstream TLS rotation.',
        impactSummary: '1.4% of webhook deliveries delayed > 120s in ap-southeast-1.',
        actionLabel: 'Export RCA',
        actionParam: '$postmortemAction',
        actionItems: [
          { id: 'ai-1', title: 'Cap retry queue concurrency per tenant', owner: 'sre-edge', status: 'done' },
          { id: 'ai-2', title: 'Add circuit-breaker burn alert at 3x', owner: 'obs-team', status: 'in-progress', dueDate: '2026-12-28' },
        ],
      },
    ],
  },
  {
    type: 'feature-flag-table',
    dataKind: 'none',
    propsSchema: featureFlagTablePropsSchema,
    description:
      'Progressive delivery feature-flag & canary rollout governance table showing enabled state, rollout %, targeting rules, stale-flag debt alerts, and $param flag selection.',
    examples: [
      {
        title: 'Production Feature Flags',
        environment: 'prod-global',
        param: '$selectedFlagKey',
        flags: [
          { key: 'ff.tailwind_v4_charts', label: 'Pure Tailwind v4 Charts', enabled: true, rolloutPercent: 100, owner: 'design-sys' },
          { key: 'ff.multi_model_hedge', label: 'Hedged LLM Fallback Router', enabled: true, rolloutPercent: 25, targetingRule: 'tier == enterprise', owner: 'ai-platform' },
          { key: 'ff.legacy_css_shim', label: 'Legacy CSS Compatibility Shim', enabled: false, rolloutPercent: 0, stale: true, owner: 'core' },
        ],
      },
    ],
  },
  {
    type: 'api-endpoint-catalog',
    dataKind: 'none',
    propsSchema: apiEndpointCatalogPropsSchema,
    description:
      'REST/RPC service endpoint inventory catalog with HTTP method badges, route paths, RBAC auth scopes, p95 latency telemetry, deprecation markers, and $param route selection & method filtering.',
    examples: [
      {
        title: 'Orders Service OpenAPI Inventory',
        serviceVersion: 'v2.4.0',
        param: '$selectedEndpointId',
        endpoints: [
          { id: 'ep-list', method: 'GET', path: '/api/v2/orders', summary: 'List tenant orders', authScope: 'orders:read', p95LatencyMs: 28 },
          { id: 'ep-create', method: 'POST', path: '/api/v2/orders', summary: 'Submit validated order', authScope: 'orders:write', p95LatencyMs: 64 },
          { id: 'ep-v1', method: 'DELETE', path: '/api/v1/orders/{id}', summary: 'Legacy hard delete', authScope: 'orders:admin', p95LatencyMs: 112, deprecated: true },
        ],
      },
    ],
  },
];
