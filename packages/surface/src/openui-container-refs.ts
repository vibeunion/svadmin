/**
 * Pure OpenUI Container Reference & Tier Analysis Helpers (`@svadmin/surface` — zero Svelte/TypeBox dependency).
 */

import { isOpenUIRefToken } from './openui-controlled-ast.js';
import {
  SURFACE_LIMITS,
  type JsonObject,
  type JsonValue,
  type SurfaceCatalog,
  type SurfaceWidget,
  type SurfaceWidgetDefinition,
} from './types.js';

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

/**
 * Recursively resolves OpenUI variable reference tokens (`{ __ref: "kpiVar" }`) inside container
 * `widgetIds` arrays or nested `tabs`/`items`/`steps`/`slides` objects to the target widget's `.id`.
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
