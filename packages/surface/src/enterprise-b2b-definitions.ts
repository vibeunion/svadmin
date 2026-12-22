/**
 * Horizon-8 Enterprise B2B Generative OpenUI Widgets & Strict-CSP Sandboxed Micro-App Definitions
 * (`@svadmin/surface/rich` — Horizon-8 `h8-4`).
 *
 * Bridges high-frequency B2B workflows into the generative OpenUI catalog:
 * - `kanban-board`: Swimlane status columns with keyboard-accessible card selection & lane move patch
 * - `comparison-matrix`: Side-by-side vendor/plan/record diff matrix highlighting differing rows
 * - `calendar-schedule`: Shift/milestone date-grouped schedule grid with accessible event triggers
 * - `sql-sandbox`: Governed read-only query inspector with explain summary & controlled run intent
 * - `sandbox-artifact`: Isolated `<iframe sandbox="allow-scripts">` micro-app container with locked CSP
 *   and JSON-RPC 2.0 `postMessage` approval bridge
 */

import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';
import type { JsonObject, SurfaceWidgetDefinition } from './types.js';

const idTokenSchema = Type.String({
  minLength: 1,
  maxLength: 64,
  pattern: '^[A-Za-z][A-Za-z0-9_-]*$',
});

export const kanbanBoardPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    statusField: idTokenSchema,
    titleField: idTokenSchema,
    rowKeyField: Type.Optional(idTokenSchema),
    assigneeField: Type.Optional(idTokenSchema),
    priorityField: Type.Optional(idTokenSchema),
    columns: Type.Array(
      Type.Object(
        {
          key: Type.String({ minLength: 1, maxLength: 48 }),
          label: Type.String({ minLength: 1, maxLength: 48 }),
          wipLimit: Type.Optional(Type.Number({ minimum: 1, maximum: 500 })),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 10 },
    ),
  },
  { additionalProperties: false },
);

export const comparisonMatrixPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    highlightDifferences: Type.Optional(Type.Boolean()),
    entities: Type.Array(
      Type.Object(
        {
          key: idTokenSchema,
          label: Type.String({ minLength: 1, maxLength: 64 }),
          badge: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
        },
        { additionalProperties: false },
      ),
      { minItems: 2, maxItems: 6 },
    ),
    rows: Type.Array(
      Type.Object(
        {
          attribute: Type.String({ minLength: 1, maxLength: 80 }),
          values: Type.Record(
            Type.String(),
            Type.Union([Type.String(), Type.Number(), Type.Boolean(), Type.Null()]),
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 50 },
    ),
  },
  { additionalProperties: false },
);

export const calendarSchedulePropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    dateField: Type.Optional(idTokenSchema),
    titleField: Type.Optional(idTokenSchema),
    assigneeField: Type.Optional(idTokenSchema),
    events: Type.Optional(
      Type.Array(
        Type.Object(
          {
            id: Type.String({ minLength: 1, maxLength: 48 }),
            date: Type.String({ minLength: 1, maxLength: 32 }),
            title: Type.String({ minLength: 1, maxLength: 120 }),
            timeRange: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
            assignee: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
            tone: Type.Optional(
              Type.Union([
                Type.Literal('neutral'),
                Type.Literal('positive'),
                Type.Literal('warning'),
                Type.Literal('danger'),
              ]),
            ),
          },
          { additionalProperties: false },
        ),
        { maxItems: 60 },
      ),
    ),
  },
  { additionalProperties: false },
);

export const sqlSandboxPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    dialect: Type.Optional(
      Type.Union([
        Type.Literal('postgres'),
        Type.Literal('sqlite'),
        Type.Literal('clickhouse'),
        Type.Literal('ansi'),
      ]),
    ),
    query: Type.String({ minLength: 1, maxLength: 4000 }),
    explainSummary: Type.Optional(Type.String({ minLength: 1, maxLength: 320 })),
    allowRunAction: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const sandboxArtifactPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    html: Type.String({ minLength: 1, maxLength: 24000 }),
    css: Type.Optional(Type.String({ maxLength: 12000 })),
    heightPx: Type.Optional(Type.Number({ minimum: 120, maximum: 960 })),
    allowedIntents: Type.Optional(
      Type.Array(idTokenSchema, { maxItems: 16 }),
    ),
  },
  { additionalProperties: false },
);

export type KanbanBoardWidgetProps = Static<typeof kanbanBoardPropsSchema>;
export type ComparisonMatrixWidgetProps = Static<typeof comparisonMatrixPropsSchema>;
export type CalendarScheduleWidgetProps = Static<typeof calendarSchedulePropsSchema>;
export type SqlSandboxWidgetProps = Static<typeof sqlSandboxPropsSchema>;
export type SandboxArtifactWidgetProps = Static<typeof sandboxArtifactPropsSchema>;

export const STRICT_SANDBOX_ARTIFACT_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none';";

/**
 * Wraps untrusted generative micro-app HTML/CSS inside a locked CSP document with zero network
 * (`connect-src 'none'`), zero host origin/cookie access (`sandbox="allow-scripts"`), and a minimal
 * JSON-RPC 2.0 `window.svadminSendIntent(intent, payload)` helper + auto-height reporter.
 */
export function buildStrictSandboxArtifactSrcDoc(props: SandboxArtifactWidgetProps): string {
  const safeTitle = props.title.replace(/[<>&"]/gu, '');
  const sanitizedHtml = props.html.replace(/<meta[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/giu, '');
  const cssBlock = props.css ? `<style>${props.css.replace(/<\/style>/giu, '')}</style>` : '';

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    `<meta http-equiv="Content-Security-Policy" content="${STRICT_SANDBOX_ARTIFACT_CSP}" />`,
    `<title>${safeTitle}</title>`,
    '<style>html,body{margin:0;padding:8px;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box;}</style>',
    cssBlock,
    '</head>',
    '<body>',
    sanitizedHtml,
    '<script>',
    '(function(){',
    '  window.svadminSendIntent = function(intent, params) {',
    '    parent.postMessage({ jsonrpc: "2.0", method: "ui/intent", params: { intent: String(intent || ""), payload: params || {} } }, "*");',
    '  };',
    '  function reportHeight() {',
    '    var h = Math.max(120, Math.min(960, document.documentElement.scrollHeight || 240));',
    '    parent.postMessage({ jsonrpc: "2.0", method: "ui/resize", params: { heightPx: h } }, "*");',
    '  }',
    '  window.addEventListener("load", reportHeight);',
    '  if (typeof ResizeObserver === "function") new ResizeObserver(reportHeight).observe(document.body);',
    '})();',
    '</script>',
    '</body>',
    '</html>',
  ].join('\n');
}

export interface ParsedSandboxRpcMessage {
  readonly kind: 'intent' | 'resize';
  readonly intent?: string;
  readonly payload?: JsonObject;
  readonly heightPx?: number;
}

export function parseSandboxArtifactRpcMessage(
  rawData: unknown,
  allowedIntents?: readonly string[],
): ParsedSandboxRpcMessage | null {
  if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) return null;
  const msg = rawData as Record<string, unknown>;
  if (msg['jsonrpc'] !== '2.0' || typeof msg['method'] !== 'string') return null;
  const params = msg['params'];
  if (!params || typeof params !== 'object' || Array.isArray(params)) return null;
  const pRec = params as Record<string, unknown>;

  if (msg['method'] === 'ui/resize') {
    const rawH = typeof pRec['heightPx'] === 'number' ? pRec['heightPx'] : NaN;
    if (!Number.isFinite(rawH)) return null;
    return { kind: 'resize', heightPx: Math.max(120, Math.min(960, Math.round(rawH))) };
  }

  if (msg['method'] === 'ui/intent') {
    const intent = typeof pRec['intent'] === 'string' ? pRec['intent'].trim() : '';
    if (!intent || !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/u.test(intent)) return null;
    if (allowedIntents && allowedIntents.length > 0 && !allowedIntents.includes(intent)) {
      return null;
    }
    const rawPayload = pRec['payload'];
    const payload: JsonObject =
      rawPayload && typeof rawPayload === 'object' && !Array.isArray(rawPayload)
        ? (rawPayload as JsonObject)
        : {};
    return { kind: 'intent', intent, payload };
  }

  return null;
}

export const enterpriseB2bWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'kanban-board',
    dataKind: 'items',
    propsSchema: kanbanBoardPropsSchema,
    description: 'Swimlane Kanban board grouping records by statusField with accessible lane transitions.',
    examples: [
      {
        title: 'Release Pipeline',
        statusField: 'status',
        titleField: 'title',
        columns: [
          { key: 'todo', label: 'Backlog' },
          { key: 'doing', label: 'In Progress', wipLimit: 5 },
          { key: 'done', label: 'Completed' },
        ],
      },
    ],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(kanbanBoardPropsSchema, props);
      return [
        decoded.statusField,
        decoded.titleField,
        ...(decoded.rowKeyField ? [decoded.rowKeyField] : []),
        ...(decoded.assigneeField ? [decoded.assigneeField] : []),
        ...(decoded.priorityField ? [decoded.priorityField] : []),
      ];
    },
  },
  {
    type: 'comparison-matrix',
    dataKind: 'none',
    propsSchema: comparisonMatrixPropsSchema,
    description: 'Side-by-side plan, vendor, or configuration diff matrix highlighting differing attributes.',
    examples: [
      {
        title: 'Tier Comparison',
        highlightDifferences: true,
        entities: [
          { key: 'standard', label: 'Standard' },
          { key: 'enterprise', label: 'Enterprise', badge: 'Recommended' },
        ],
        rows: [{ attribute: 'Audit Retention', values: { standard: '30 days', enterprise: '365 days' } }],
      },
    ],
  },
  {
    type: 'calendar-schedule',
    dataKind: 'none',
    propsSchema: calendarSchedulePropsSchema,
    description: 'Date-grouped shift, SLA, or milestone schedule grid with keyboard-accessible event buttons.',
    examples: [
      {
        title: 'On-Call Rotation',
        events: [{ id: 'ev1', date: '2026-12-22', title: 'Primary SRE Shift', timeRange: '09:00-18:00', tone: 'positive' }],
      },
    ],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(calendarSchedulePropsSchema, props);
      return [
        ...(decoded.dateField ? [decoded.dateField] : []),
        ...(decoded.titleField ? [decoded.titleField] : []),
        ...(decoded.assigneeField ? [decoded.assigneeField] : []),
      ];
    },
  },
  {
    type: 'sql-sandbox',
    dataKind: 'none',
    propsSchema: sqlSandboxPropsSchema,
    description: 'Read-only governed SQL query preview and execution inspector with optional result rows.',
    examples: [
      {
        title: 'Top Overdue Tenants Query',
        dialect: 'postgres',
        query: 'SELECT tenant_id, overdue_amount FROM billing_ledger WHERE overdue_days > 30 ORDER BY overdue_amount DESC LIMIT 20;',
        allowRunAction: true,
      },
    ],
  },
  {
    type: 'sandbox-artifact',
    dataKind: 'none',
    propsSchema: sandboxArtifactPropsSchema,
    description: 'Strict-CSP sandboxed micro-app iframe supporting auditable JSON-RPC intent messages.',
    examples: [
      {
        title: 'Margin Sensitivity Mini-Sim',
        html: '<div><strong>Interactive Scenario</strong></div>',
        heightPx: 260,
        allowedIntents: ['applyScenario'],
      },
    ],
  },
];
