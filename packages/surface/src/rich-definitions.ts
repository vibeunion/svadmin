import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';
import { styledSurfaceDefinitions } from './builtin-definitions.js';
import { surfaceDesignContract } from './design-contract.js';
import { enterpriseB2bWidgetDefinitions } from './enterprise-b2b-definitions.js';
import { enterpriseDrilldownWidgetDefinitions } from './enterprise-drilldown-definitions.js';
import type { JsonObject, SurfaceCatalog, SurfaceWidgetDefinition } from './types.js';

const fieldKeySchema = Type.String({
  minLength: 1,
  maxLength: 64,
  pattern: '^[A-Za-z][A-Za-z0-9_-]*$',
});

const toneSchema = Type.Union(
  surfaceDesignContract.metric.tone.map((value) => Type.Literal(value)),
);

export const calloutPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    body: Type.String({ minLength: 1, maxLength: 400 }),
    tone: Type.Optional(toneSchema),
    badge: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
  },
  { additionalProperties: false },
);

export const tabsContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    defaultTab: Type.Optional(fieldKeySchema),
    tabs: Type.Array(
      Type.Object(
        {
          key: fieldKeySchema,
          label: Type.String({ minLength: 1, maxLength: 48 }),
          summary: Type.Optional(Type.String({ minLength: 1, maxLength: 320 })),
          badge: Type.Optional(Type.String({ minLength: 1, maxLength: 24 })),
          widgetIds: Type.Optional(Type.Array(fieldKeySchema, { maxItems: 12 })),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 8 },
    ),
  },
  { additionalProperties: false },
);

export const collapseContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    accordion: Type.Optional(Type.Boolean()),
    defaultOpenKeys: Type.Optional(Type.Array(fieldKeySchema, { maxItems: 12 })),
    panels: Type.Array(
      Type.Object(
        {
          key: fieldKeySchema,
          title: Type.String({ minLength: 1, maxLength: 80 }),
          body: Type.Optional(Type.String({ minLength: 1, maxLength: 400 })),
          meta: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
          widgetIds: Type.Optional(Type.Array(fieldKeySchema, { maxItems: 12 })),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 12 },
    ),
  },
  { additionalProperties: false },
);

export const splitContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    ratio: Type.Optional(
      Type.Union([
        Type.Literal('1:1'),
        Type.Literal('1:2'),
        Type.Literal('2:1'),
        Type.Literal('1:3'),
        Type.Literal('3:1'),
      ]),
    ),
    leftTitle: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    rightTitle: Type.Optional(Type.String({ minLength: 1, maxLength: 48 })),
    leftWidgetIds: Type.Array(fieldKeySchema, { maxItems: 12 }),
    rightWidgetIds: Type.Array(fieldKeySchema, { maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const pieChartPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    labelField: fieldKeySchema,
    valueField: fieldKeySchema,
    donut: Type.Optional(Type.Boolean()),
    showLegend: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const surfaceFormFieldOptionSchema = Type.Object(
  {
    label: Type.String({ minLength: 1, maxLength: 60 }),
    value: Type.Union([
      Type.String({ maxLength: 120 }),
      Type.Number(),
    ]),
  },
  { additionalProperties: false },
);

export const surfaceFormFieldSchema = Type.Object(
  {
    name: fieldKeySchema,
    label: Type.String({ minLength: 1, maxLength: 60 }),
    kind: Type.Union([
      Type.Literal('text'),
      Type.Literal('number'),
      Type.Literal('boolean'),
      Type.Literal('select'),
      Type.Literal('textarea'),
      Type.Literal('date'),
      Type.Literal('segmented'),
      Type.Literal('slider'),
    ]),
    required: Type.Optional(Type.Boolean()),
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    step: Type.Optional(Type.Number()),
    placeholder: Type.Optional(Type.String({ maxLength: 80 })),
    defaultValue: Type.Optional(
      Type.Union([
        Type.String({ maxLength: 120 }),
        Type.Number(),
        Type.Boolean(),
      ]),
    ),
    options: Type.Optional(Type.Array(surfaceFormFieldOptionSchema, { minItems: 1, maxItems: 24 })),
  },
  { additionalProperties: false },
);

export const surfaceFormPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 80 }),
    description: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    submitLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    resetLabel: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
    liveSubmit: Type.Optional(Type.Boolean()),
    fields: Type.Array(surfaceFormFieldSchema, { minItems: 1, maxItems: 10 }),
  },
  { additionalProperties: false },
);

export type CalloutWidgetProps = Static<typeof calloutPropsSchema>;
export type TabsContainerWidgetProps = Static<typeof tabsContainerPropsSchema>;
export type CollapseContainerWidgetProps = Static<typeof collapseContainerPropsSchema>;
export type SplitContainerWidgetProps = Static<typeof splitContainerPropsSchema>;
export type PieChartWidgetProps = Static<typeof pieChartPropsSchema>;
export type SurfaceFormWidgetProps = Static<typeof surfaceFormPropsSchema>;

export const richSurfaceWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'callout',
    dataKind: 'none',
    propsSchema: calloutPropsSchema,
    description: 'Display a semantic insight, policy notice, or anomaly summary banner without raw HTML or CSS.',
    examples: [{ title: 'SLA Notice', body: 'Asia-Pacific latency improved by 18%.', tone: 'info' }],
  },
  {
    type: 'tabs-container',
    dataKind: 'none',
    propsSchema: tabsContainerPropsSchema,
    description: 'Interactive tabbed container supporting nested child widgetIds and reactive $params drill-down.',
    examples: [{
      title: 'Regional Views',
      defaultTab: 'apac',
      tabs: [
        { key: 'apac', label: 'APAC', summary: 'Tokyo and Singapore clusters healthy.' },
        { key: 'eu', label: 'EU', summary: 'Frankfurt failover standby ready.' },
      ],
    }],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(tabsContainerPropsSchema, props);
      return decoded.tabs.flatMap((tab) => tab.widgetIds ?? []);
    },
  },
  {
    type: 'collapse-container',
    dataKind: 'none',
    propsSchema: collapseContainerPropsSchema,
    description: 'Collapsible disclosure panels supporting nested child widgetIds for runbooks and grouped views.',
    examples: [{
      title: 'Runbook Steps',
      accordion: true,
      panels: [{ key: 'step1', title: 'Verify quota', body: 'Check tenant rate-limit headroom.' }],
    }],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(collapseContainerPropsSchema, props);
      return decoded.panels.flatMap((panel) => panel.widgetIds ?? []);
    },
  },
  {
    type: 'split-container',
    dataKind: 'none',
    propsSchema: splitContainerPropsSchema,
    description: 'Two-column master-detail split layout container nesting leftWidgetIds and rightWidgetIds.',
    examples: [{
      title: 'Master-Detail View',
      ratio: '1:2',
      leftWidgetIds: [],
      rightWidgetIds: [],
    }],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(splitContainerPropsSchema, props);
      return [...decoded.leftWidgetIds, ...decoded.rightWidgetIds];
    },
  },
  {
    type: 'pie-chart',
    dataKind: 'items',
    propsSchema: pieChartPropsSchema,
    description: 'Proportional pie or donut chart bound to /items; clicking a slice can filter sibling widgets via $params.',
    examples: [{ title: 'Share by Status', labelField: 'status', valueField: 'amount', donut: true }],
    getReferencedFields: (props: JsonObject) => {
      const decoded = Value.Decode(pieChartPropsSchema, props);
      return [decoded.labelField, decoded.valueField];
    },
  },
  {
    type: 'surface-form',
    dataKind: 'none',
    propsSchema: surfaceFormPropsSchema,
    description: 'Controlled parameter and filter submission form; emits validated scalar values without direct database writes.',
    examples: [{
      title: 'Scenario Filter',
      submitLabel: 'Apply',
      fields: [{ name: 'region', label: 'Region', kind: 'text', defaultValue: 'APAC' }],
    }],
  },
];

/**
 * 在现有目录基础上组合注册容器（Tabs/Collapse/Split/Callout）、饼图与受控表单组件定义。
 */
export function createRichSurfaceDefinitions(base: SurfaceCatalog = styledSurfaceDefinitions): SurfaceCatalog {
  const additions = [
    ...richSurfaceWidgetDefinitions,
    ...enterpriseDrilldownWidgetDefinitions,
    ...enterpriseB2bWidgetDefinitions,
  ];
  const reserved = new Set(additions.map((widget) => widget.type));
  if (base.widgets.some((widget) => reserved.has(widget.type))) {
    throw new Error('Rich surface widget type is already registered');
  }
  return {
    version: `${base.version}+rich/v1`,
    widgets: [...base.widgets, ...additions],
  };
}
