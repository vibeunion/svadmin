/**
 * Polymorphic Acyclic Nested Container Definitions (`stack-container`, `accordion-container`,
 * `steps-container`, `carousel-container`), `LeafUnion` vs `ContainerUnion` Tier Classifier,
 * O(V+E) 3-Color DFS Cycle Detector, and OpenUI Ref-to-WidgetId Container Prop Normalizer
 * (`@svadmin/surface` — Horizon-10 `h10-1`).
 */

import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';
import { isOpenUIRefToken } from './openui-controlled-ast.js';
import {
  SURFACE_LIMITS,
  type JsonObject,
  type JsonValue,
  type SurfaceCatalog,
  type SurfaceWidget,
  type SurfaceWidgetDefinition,
} from './types.js';

const widgetIdListSchema = Type.Array(
  Type.String({ minLength: 1, maxLength: 80 }),
  { maxItems: SURFACE_LIMITS.maxWidgets },
);

export const stackContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 120 })),
    direction: Type.Optional(Type.Union([Type.Literal('row'), Type.Literal('column')])),
    wrap: Type.Optional(Type.Boolean()),
    /** Minimum child width in pixels; when set on a row stack, renders an auto-fit CSS grid (`minmax(min(100%, Npx), 1fr)`). */
    minChildWidth: Type.Optional(Type.Integer({ minimum: 80, maximum: 960 })),
    gap: Type.Optional(Type.Union([Type.Literal('sm'), Type.Literal('md'), Type.Literal('lg')])),
    align: Type.Optional(
      Type.Union([
        Type.Literal('stretch'),
        Type.Literal('start'),
        Type.Literal('center'),
        Type.Literal('end'),
      ]),
    ),
    widgetIds: widgetIdListSchema,
  },
  { additionalProperties: false },
);
export type StackContainerWidgetProps = Static<typeof stackContainerPropsSchema>;

export const accordionItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 120 }),
    subtitle: Type.Optional(Type.String({ maxLength: 240 })),
    defaultOpen: Type.Optional(Type.Boolean()),
    widgetIds: Type.Optional(widgetIdListSchema),
  },
  { additionalProperties: false },
);

export const accordionContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 120 })),
    multiple: Type.Optional(Type.Boolean()),
    items: Type.Array(accordionItemSchema, { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);
export type AccordionContainerWidgetProps = Static<typeof accordionContainerPropsSchema>;

export const stepContainerItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.String({ minLength: 1, maxLength: 120 }),
    description: Type.Optional(Type.String({ maxLength: 240 })),
    widgetIds: Type.Optional(widgetIdListSchema),
  },
  { additionalProperties: false },
);

export const stepsContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 120 })),
    initialStep: Type.Optional(Type.Integer({ minimum: 0, maximum: 15 })),
    steps: Type.Array(stepContainerItemSchema, { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);
export type StepsContainerWidgetProps = Static<typeof stepsContainerPropsSchema>;

export const carouselSlideSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 120 })),
    caption: Type.Optional(Type.String({ maxLength: 240 })),
    widgetIds: widgetIdListSchema,
  },
  { additionalProperties: false },
);

export const carouselContainerPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 120 })),
    initialSlide: Type.Optional(Type.Integer({ minimum: 0, maximum: 15 })),
    slides: Type.Array(carouselSlideSchema, { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);
export type CarouselContainerWidgetProps = Static<typeof carouselContainerPropsSchema>;

export const polymorphicNestedContainerDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'stack-container',
    dataKind: 'none',
    propsSchema: stackContainerPropsSchema,
    description:
      'Flexible row/column Stack container supporting responsive wrap, minChildWidth auto-grid, and arbitrary nested child widgetIds.',
    examples: [
      {
        direction: 'row',
        wrap: true,
        minChildWidth: 240,
        gap: 'md',
        widgetIds: ['kpi_rev', 'kpi_orders'],
      },
    ],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(stackContainerPropsSchema, props);
      return decoded.widgetIds;
    },
  },
  {
    type: 'accordion-container',
    dataKind: 'none',
    propsSchema: accordionContainerPropsSchema,
    description:
      'Accessible multi-section Accordion container rendering arbitrary nested child widgetIds inside expandable sections.',
    examples: [
      {
        title: 'Diagnostics',
        multiple: false,
        items: [{ key: 'net', title: 'Network Latency', defaultOpen: true, widgetIds: ['lat_chart'] }],
      },
    ],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(accordionContainerPropsSchema, props);
      return decoded.items.flatMap((item) => item.widgetIds ?? []);
    },
  },
  {
    type: 'steps-container',
    dataKind: 'none',
    propsSchema: stepsContainerPropsSchema,
    description:
      'Interactive multi-step workflow container rendering nested child widgetIds for the active step.',
    examples: [
      {
        title: 'Onboarding Flow',
        initialStep: 0,
        steps: [{ key: 's1', title: 'Verify Identity', widgetIds: ['id_form'] }],
      },
    ],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(stepsContainerPropsSchema, props);
      return decoded.steps.flatMap((step) => step.widgetIds ?? []);
    },
  },
  {
    type: 'carousel-container',
    dataKind: 'none',
    propsSchema: carouselContainerPropsSchema,
    description:
      'Keyboard-navigable Carousel deck cycling across slides of nested child widgetIds.',
    examples: [
      {
        title: 'Regional Spotlights',
        slides: [{ key: 'apac', title: 'APAC Metrics', widgetIds: ['apac_kpi'] }],
      },
    ],
    getChildWidgetIds: (props: JsonObject) => {
      const decoded = Value.Decode(carouselContainerPropsSchema, props);
      return decoded.slides.flatMap((slide) => slide.widgetIds);
    },
  },
];

export interface PolymorphicContainerUnionTiers {
  readonly leafWidgetTypes: readonly string[];
  readonly containerWidgetTypes: readonly string[];
  readonly maxNestingDepth: number;
}

/**
 * Splits a `SurfaceCatalog` into distinct `LeafWidgetUnion` and `ContainerWidgetUnion` tiers
 * so prompt schemas and validators prevent unbounded self-referential schema cycles.
 */
export function buildAcyclicContainerUnionTiers(
  catalog: SurfaceCatalog,
  maxNestingDepth: number = SURFACE_LIMITS.maxContainerDepth,
): PolymorphicContainerUnionTiers {
  const leafWidgetTypes: string[] = [];
  const containerWidgetTypes: string[] = [];
  for (const w of catalog.widgets) {
    if (typeof w.getChildWidgetIds === 'function') {
      containerWidgetTypes.push(w.type);
    } else {
      leafWidgetTypes.push(w.type);
    }
  }
  return {
    leafWidgetTypes,
    containerWidgetTypes,
    maxNestingDepth: Math.max(1, Math.min(SURFACE_LIMITS.maxContainerDepth, maxNestingDepth)),
  };
}

export interface ContainerNestingAuditResult {
  readonly ok: boolean;
  readonly maxObservedDepth: number;
  readonly cyclePath?: readonly string[];
  readonly depthExceededWidgetId?: string;
}

/**
 * O(V+E) 3-color DFS verifying zero container reference cycles (`A -> B -> A`) and enforcing
 * `maxDepth <= SURFACE_LIMITS.maxContainerDepth` (default `6`).
 */
export function auditPolymorphicContainerTree(
  widgets: readonly SurfaceWidget[],
  catalog: SurfaceCatalog,
  maxDepth: number = SURFACE_LIMITS.maxContainerDepth,
): ContainerNestingAuditResult {
  const defByType = new Map(catalog.widgets.map((w) => [w.type, w]));
  const widgetById = new Map(widgets.map((w) => [w.id, w]));
  const color = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const memoDepth = new Map<string, number>();
  const stack: string[] = [];

  function getChildren(widget: SurfaceWidget): readonly string[] {
    const def = defByType.get(widget.type);
    if (!def?.getChildWidgetIds) return [];
    try {
      return def.getChildWidgetIds(widget.props);
    } catch {
      return [];
    }
  }

  let cyclePath: string[] | undefined;
  let depthExceededWidgetId: string | undefined;
  let maxObservedDepth = 0;

  function dfs(id: string, currentDepth: number): number {
    if (currentDepth > maxObservedDepth) maxObservedDepth = currentDepth;
    if (currentDepth > maxDepth && !depthExceededWidgetId) {
      depthExceededWidgetId = id;
    }
    const state = color.get(id) ?? 0;
    if (state === 1) {
      const idx = stack.indexOf(id);
      cyclePath = [...stack.slice(idx >= 0 ? idx : 0), id];
      return currentDepth;
    }
    if (state === 2) {
      const sub = memoDepth.get(id) ?? 0;
      const total = currentDepth + sub;
      if (total > maxObservedDepth) maxObservedDepth = total;
      if (total > maxDepth && !depthExceededWidgetId) {
        depthExceededWidgetId = id;
      }
      return sub;
    }

    color.set(id, 1);
    stack.push(id);
    const widget = widgetById.get(id);
    let deepestSubtree = 0;
    if (widget) {
      for (const childId of getChildren(widget)) {
        if (!widgetById.has(childId)) continue;
        const childSub = dfs(childId, currentDepth + 1);
        if (cyclePath) break;
        if (childSub + 1 > deepestSubtree) deepestSubtree = childSub + 1;
      }
    }
    stack.pop();
    color.set(id, 2);
    memoDepth.set(id, deepestSubtree);
    return deepestSubtree;
  }

  const claimed = new Set<string>();
  for (const w of widgets) {
    for (const c of getChildren(w)) claimed.add(c);
  }
  const roots = widgets.filter((w) => !claimed.has(w.id));
  const startNodes = roots.length > 0 ? roots : widgets;

  for (const root of startNodes) {
    dfs(root.id, 0);
    if (cyclePath) {
      return { ok: false, maxObservedDepth, cyclePath };
    }
  }
  for (const w of widgets) {
    if ((color.get(w.id) ?? 0) === 0) {
      dfs(w.id, 0);
      if (cyclePath) {
        return { ok: false, maxObservedDepth, cyclePath };
      }
    }
  }

  if (depthExceededWidgetId) {
    return { ok: false, maxObservedDepth, depthExceededWidgetId };
  }
  return { ok: true, maxObservedDepth };
}

/**
 * Recursively resolves OpenUI variable reference tokens (`{ __ref: "kpiVar" }`) inside container
 * `widgetIds` arrays or nested `tabs`/`items`/`steps`/`slides` objects to the target widget's `.id`,
 * allowing LLMs to write natural polymorphic compositions like `Stack("s1", "row", true, 220, "md", [m1, m2])`.
 */
export function resolveOpenUIRefsInWidgetValue(
  value: unknown,
  widgetVarToId: ReadonlyMap<string, string>,
): unknown {
  if (isOpenUIRefToken(value)) {
    return widgetVarToId.get(value.__ref) ?? value.__ref;
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveOpenUIRefsInWidgetValue(item, widgetVarToId));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = resolveOpenUIRefsInWidgetValue(v, widgetVarToId) as JsonValue;
    }
    return out;
  }
  return value;
}

/**
 * Post-pass remapping top-down OpenUI variable names inside container `widgetIds` / `leftWidgetIds` /
 * `rightWidgetIds` arrays to the resolved widget `.id` once all widget declarations in the turn have been seen.
 */
export function remapContainerWidgetVarIds(
  widget: SurfaceWidget,
  def: SurfaceWidgetDefinition | undefined,
  widgetVarToId: ReadonlyMap<string, string>,
): SurfaceWidget {
  if (!def?.getChildWidgetIds || widgetVarToId.size === 0) return widget;
  const remapArray = (arr: readonly unknown[]): JsonValue[] =>
    arr.map((item) =>
      typeof item === 'string' && widgetVarToId.has(item)
        ? (widgetVarToId.get(item) ?? item)
        : (item as JsonValue),
    );
  const remapObj = (obj: JsonObject): JsonObject => {
    let mutated = false;
    const next: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (
        (k === 'widgetIds' || k === 'leftWidgetIds' || k === 'rightWidgetIds') &&
        Array.isArray(v)
      ) {
        const mapped = remapArray(v);
        if (mapped.some((val, i) => val !== v[i])) mutated = true;
        next[k] = mapped;
      } else if (Array.isArray(v)) {
        const mappedItems = v.map((el) =>
          el && typeof el === 'object' && !Array.isArray(el) ? remapObj(el as JsonObject) : el,
        );
        if (mappedItems.some((val, i) => val !== v[i])) mutated = true;
        next[k] = mappedItems;
      } else {
        next[k] = v;
      }
    }
    return mutated ? next : obj;
  };
  const nextProps = remapObj(widget.props);
  return nextProps === widget.props ? widget : { ...widget, props: nextProps };
}
