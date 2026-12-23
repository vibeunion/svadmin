/**
 * Horizon-22 `h22-7`: Pure-Tailwind Generative In-Canvas SearchBox, ToggleCard,
 * Unified CodeDiff, and Hierarchical TreeOutline Surface Widgets.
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

export const searchBoxPropsSchema = Type.Object(
  {
    param: paramRefSchema,
    label: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    placeholder: Type.Optional(Type.String({ maxLength: 120 })),
    defaultValue: Type.Optional(Type.String({ maxLength: 120 })),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const toggleCardPropsSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 100 }),
    param: paramRefSchema,
    description: Type.Optional(Type.String({ maxLength: 220 })),
    defaultChecked: Type.Optional(Type.Boolean()),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
  },
  { additionalProperties: false },
);

export const codeDiffPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    language: Type.Optional(Type.String({ maxLength: 32 })),
    before: Type.String({ maxLength: 4000 }),
    after: Type.String({ maxLength: 4000 }),
  },
  { additionalProperties: false },
);

export const treeOutlineChildSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    meta: Type.Optional(Type.String({ maxLength: 48 })),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
    tone: Type.Optional(toneSchema),
  },
  { additionalProperties: false },
);

export const treeOutlineNodeSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    meta: Type.Optional(Type.String({ maxLength: 48 })),
    badge: Type.Optional(Type.String({ maxLength: 24 })),
    tone: Type.Optional(toneSchema),
    defaultExpanded: Type.Optional(Type.Boolean()),
    children: Type.Optional(Type.Array(treeOutlineChildSchema, { maxItems: 24 })),
  },
  { additionalProperties: false },
);

export const treeOutlinePropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    nodes: Type.Array(treeOutlineNodeSchema, { minItems: 1, maxItems: 24 }),
  },
  { additionalProperties: false },
);

export type SearchBoxWidgetProps = Static<typeof searchBoxPropsSchema>;
export type ToggleCardWidgetProps = Static<typeof toggleCardPropsSchema>;
export type CodeDiffWidgetProps = Static<typeof codeDiffPropsSchema>;
export type TreeOutlineWidgetProps = Static<typeof treeOutlinePropsSchema>;

export interface UnifiedDiffLine {
  readonly kind: 'same' | 'add' | 'remove';
  readonly text: string;
  readonly lineNo: number;
}

export interface UnifiedDiffSummary {
  readonly lines: readonly UnifiedDiffLine[];
  readonly additions: number;
  readonly deletions: number;
}

export function computeUnifiedDiffLines(before: string, after: string): UnifiedDiffSummary {
  const beforeLines = before ? before.split('\n') : [];
  const afterLines = after ? after.split('\n') : [];
  const maxLen = Math.max(beforeLines.length, afterLines.length);
  const lines: UnifiedDiffLine[] = [];
  let additions = 0;
  let deletions = 0;
  let outNo = 1;

  for (let i = 0; i < maxLen; i += 1) {
    const b = beforeLines[i];
    const a = afterLines[i];
    if (b === a && b !== undefined) {
      lines.push({ kind: 'same', text: b, lineNo: outNo });
      outNo += 1;
    } else {
      if (b !== undefined) {
        lines.push({ kind: 'remove', text: b, lineNo: i + 1 });
        deletions += 1;
      }
      if (a !== undefined) {
        lines.push({ kind: 'add', text: a, lineNo: outNo });
        additions += 1;
        outNo += 1;
      }
    }
  }
  return { lines, additions, deletions };
}

export const controlInspectionWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'search-box',
    dataKind: 'none',
    propsSchema: searchBoxPropsSchema,
    description:
      'Flat 2px-radius fill-2 single-border live keyword search box updating a reactive $param in-canvas with zero round-trip.',
    examples: [
      {
        param: '$keyword',
        label: 'Filter Services',
        placeholder: 'Search cluster or shard…',
        badge: 'Live',
      },
    ],
  },
  {
    type: 'toggle-card',
    dataKind: 'none',
    propsSchema: toggleCardPropsSchema,
    description:
      'Flat in-canvas boolean toggle switch bound directly to a reactive $param with optional description and badge.',
    examples: [
      {
        label: 'Only Degraded Nodes',
        param: '$onlyDegraded',
        description: 'Hide replicas operating below 100ms lag',
        defaultChecked: false,
        badge: 'SLA',
      },
    ],
  },
  {
    type: 'code-diff',
    dataKind: 'none',
    propsSchema: codeDiffPropsSchema,
    description:
      'Unified line-by-line configuration and code diff inspector card with semantic addition/deletion highlighting and line counts.',
    examples: [
      {
        title: 'PgBouncer Pool Config Diff',
        language: 'ini',
        before: 'default_pool_size = 20\nmax_client_conn = 200',
        after: 'default_pool_size = 40\nmax_client_conn = 500',
      },
    ],
  },
  {
    type: 'tree-outline',
    dataKind: 'none',
    propsSchema: treeOutlinePropsSchema,
    description:
      'Collapsible hierarchical resource or topology outline card with optional node-selection $param binding.',
    examples: [
      {
        title: 'Cluster Topology',
        param: '$selectedNode',
        nodes: [
          {
            key: 'ap-northeast-1',
            label: 'Tokyo Region',
            badge: 'Primary',
            tone: 'info',
            defaultExpanded: true,
            children: [
              { key: 'pg-primary-01', label: 'pg-primary-01', meta: '0ms', tone: 'success' },
              { key: 'pg-ro-02', label: 'pg-ro-02', meta: '18ms', tone: 'neutral' },
            ],
          },
        ],
      },
    ],
  },
];
