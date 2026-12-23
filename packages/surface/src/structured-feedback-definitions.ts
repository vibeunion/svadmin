/**
 * Horizon-20 `h20-6` & `h20-7`: Pure-Tailwind Generative AlertBanner, TagGroup,
 * Interactive ChecklistCard, and EmptyPlaceholder Surface Widgets.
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

export const alertBannerPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    description: Type.Optional(Type.String({ maxLength: 320 })),
    tone: Type.Optional(toneSchema),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
    dismissible: Type.Optional(Type.Boolean()),
    actionLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    actionParam: Type.Optional(paramRefSchema),
    actionValue: Type.Optional(Type.Union([Type.String({ maxLength: 80 }), Type.Number(), Type.Boolean()])),
  },
  { additionalProperties: false },
);

export const tagGroupItemSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 64 }),
    value: Type.Optional(Type.Union([Type.String({ maxLength: 80 }), Type.Number()])),
    meta: Type.Optional(Type.String({ maxLength: 32 })),
    tone: Type.Optional(toneSchema),
  },
  { additionalProperties: false },
);

export const tagGroupPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
    param: Type.Optional(paramRefSchema),
    items: Type.Array(tagGroupItemSchema, { minItems: 1, maxItems: 32 }),
  },
  { additionalProperties: false },
);

export const checklistItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 140 }),
    description: Type.Optional(Type.String({ maxLength: 240 })),
    checked: Type.Optional(Type.Boolean()),
    required: Type.Optional(Type.Boolean()),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
  },
  { additionalProperties: false },
);

export const checklistCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    param: Type.Optional(paramRefSchema),
    items: Type.Array(checklistItemSchema, { minItems: 1, maxItems: 24 }),
  },
  { additionalProperties: false },
);

export const emptyPlaceholderPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    description: Type.Optional(Type.String({ maxLength: 280 })),
    variant: Type.Optional(Type.Union([Type.Literal('default'), Type.Literal('simple')])),
    resetLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    resetParam: Type.Optional(paramRefSchema),
    resetValue: Type.Optional(Type.Union([Type.String({ maxLength: 80 }), Type.Number(), Type.Boolean()])),
  },
  { additionalProperties: false },
);

export type AlertBannerWidgetProps = Static<typeof alertBannerPropsSchema>;
export type TagGroupWidgetProps = Static<typeof tagGroupPropsSchema>;
export type ChecklistCardWidgetProps = Static<typeof checklistCardPropsSchema>;
export type EmptyPlaceholderWidgetProps = Static<typeof emptyPlaceholderPropsSchema>;

export interface ChecklistProgressSummary {
  readonly total: number;
  readonly completed: number;
  readonly percent: number;
  readonly requiredPending: number;
}

export function computeChecklistProgress(
  items: readonly Static<typeof checklistItemSchema>[],
  checkedOverrides?: Readonly<Record<string, boolean>>,
): ChecklistProgressSummary {
  const total = items.length;
  if (total === 0) {
    return { total: 0, completed: 0, percent: 0, requiredPending: 0 };
  }
  let completed = 0;
  let requiredPending = 0;
  for (const item of items) {
    const isChecked =
      checkedOverrides && Object.hasOwn(checkedOverrides, item.key)
        ? Boolean(checkedOverrides[item.key])
        : Boolean(item.checked);
    if (isChecked) {
      completed += 1;
    } else if (item.required) {
      requiredPending += 1;
    }
  }
  const percent = Math.max(0, Math.min(100, Math.round((completed / total) * 100)));
  return { total, completed, percent, requiredPending };
}

export const structuredFeedbackWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'alert-banner',
    dataKind: 'none',
    propsSchema: alertBannerPropsSchema,
    description: 'Flat semantic inline status banner with optional dismiss toggle and zero-round-trip $param action trigger.',
    examples: [{
      title: 'Replica Lag Warning',
      description: 'Read replica us-east-2 lag is 420ms.',
      tone: 'warning',
      badge: 'Degraded',
      actionLabel: 'Focus East',
      actionParam: '$region',
      actionValue: 'us-east-2',
    }],
  },
  {
    type: 'tag-group',
    dataKind: 'none',
    propsSchema: tagGroupPropsSchema,
    description: 'Borderless 2px-radius semantic metadata tag cluster with optional click-to-filter $param binding.',
    examples: [{
      title: 'Active Capabilities',
      param: '$capability',
      items: [
        { label: 'Zero-Eval AST', value: 'ast', meta: 'v2', tone: 'success' },
        { label: 'SWR Live Query', value: 'swr', tone: 'info' },
      ],
    }],
  },
  {
    type: 'checklist-card',
    dataKind: 'none',
    propsSchema: checklistCardPropsSchema,
    description: 'Interactive operational runbook and pre-flight checklist card with live progress bar and optional $param sync.',
    examples: [{
      title: 'Release Pre-Flight',
      param: '$completedSteps',
      items: [
        { key: 'schema', label: 'Migration dry-run', checked: true, required: true, badge: 'DB' },
        { key: 'canary', label: 'Canary error budget check', checked: false, required: true },
      ],
    }],
  },
  {
    type: 'empty-placeholder',
    dataKind: 'none',
    propsSchema: emptyPlaceholderPropsSchema,
    description: 'Flat zero-data or filtered-out placeholder card with optional in-canvas $param reset action.',
    examples: [{
      title: 'No Matching Incidents',
      description: 'All clusters in the selected region are operating within SLA.',
      variant: 'simple',
      resetLabel: 'Show All Regions',
      resetParam: '$region',
      resetValue: 'ALL',
    }],
  },
];
