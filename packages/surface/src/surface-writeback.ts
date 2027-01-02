/**
 * `@svadmin/surface` — 结构化 Surface IR 回写补丁原语（供 Visual Inspector、CLI 与 MCP 共享）。
 *
 * 保持纯函数不可变更新，避免通过脆弱的字符串替换修改生成代码。
 */
import type {
  JsonObject,
  JsonValue,
  SurfaceGridSpan,
  SurfaceSpec,
  SurfaceWidget,
} from './types.js';

export type SurfaceCompileTarget = 'svelte' | 'gpui-svelte' | 'rust-gpui';

export type SurfaceWritebackPatch =
  | { readonly op: 'updateSurfaceTitle'; readonly title: string }
  | {
      readonly op: 'updateWidgetProps';
      readonly widgetId: string;
      readonly props: JsonObject;
      readonly merge?: boolean;
    }
  | {
      readonly op: 'resizeWidgetSpan';
      readonly widgetId: string;
      readonly columnSpan: SurfaceGridSpan;
    }
  | { readonly op: 'reorderWidgets'; readonly widgetIds: readonly string[] }
  | { readonly op: 'removeWidget'; readonly widgetId: string }
  | {
      readonly op: 'hideTableColumn';
      readonly widgetId: string;
      readonly columnKey: string;
    }
  | {
      readonly op: 'reorderTableColumns';
      readonly widgetId: string;
      readonly columnKeys: readonly string[];
    };

function getColumnKey(entry: JsonValue): string | null {
  if (typeof entry === 'string') return entry;
  if (typeof entry === 'object' && entry !== null && !Array.isArray(entry)) {
    const obj = entry as JsonObject;
    const key = obj['key'];
    if (typeof key === 'string') return key;
    const field = obj['field'];
    return typeof field === 'string' ? field : null;
  }
  return null;
}

function applySinglePatch(spec: SurfaceSpec, patch: SurfaceWritebackPatch): SurfaceSpec {
  switch (patch.op) {
    case 'updateSurfaceTitle':
      return { ...spec, title: patch.title };

    case 'updateWidgetProps': {
      const idx = spec.widgets.findIndex((w) => w.id === patch.widgetId);
      if (idx < 0) throw new Error(`Surface widget not found: "${patch.widgetId}"`);
      const nextWidgets = spec.widgets.map((widget) => {
        if (widget.id !== patch.widgetId) return widget;
        return {
          ...widget,
          props: patch.merge === false ? { ...patch.props } : { ...widget.props, ...patch.props },
        };
      });
      return { ...spec, widgets: nextWidgets };
    }

    case 'resizeWidgetSpan': {
      if (!Number.isInteger(patch.columnSpan) || patch.columnSpan < 1 || patch.columnSpan > 12) {
        throw new Error(`Invalid columnSpan ${String(patch.columnSpan)}: expected integer in 1..12`);
      }
      const idx = spec.widgets.findIndex((w) => w.id === patch.widgetId);
      if (idx < 0) throw new Error(`Surface widget not found: "${patch.widgetId}"`);
      const nextWidgets = spec.widgets.map((widget) => {
        if (widget.id !== patch.widgetId) return widget;
        return {
          ...widget,
          placement: { ...widget.placement, columnSpan: patch.columnSpan },
        };
      });
      return { ...spec, widgets: nextWidgets };
    }

    case 'reorderWidgets': {
      const byId = new Map<string, SurfaceWidget>(spec.widgets.map((w) => [w.id, w]));
      const ordered: SurfaceWidget[] = [];
      const seen = new Set<string>();
      for (const id of patch.widgetIds) {
        const found = byId.get(id);
        if (found && !seen.has(id)) {
          ordered.push(found);
          seen.add(id);
        }
      }
      for (const widget of spec.widgets) {
        if (!seen.has(widget.id)) ordered.push(widget);
      }
      return { ...spec, widgets: ordered };
    }

    case 'removeWidget': {
      const nextWidgets = spec.widgets
        .filter((widget) => widget.id !== patch.widgetId)
        .map((widget) => {
          if (widget.type !== 'stack-container') return widget;
          let nextProps = widget.props;
          let changed = false;
          for (const propKey of ['widgetIds', 'children'] as const) {
            const rawIds = widget.props[propKey];
            if (!Array.isArray(rawIds)) continue;
            const filtered = rawIds.filter((id) => id !== patch.widgetId);
            if (filtered.length !== rawIds.length) {
              nextProps = { ...nextProps, [propKey]: filtered };
              changed = true;
            }
          }
          return changed ? { ...widget, props: nextProps } : widget;
        });
      return { ...spec, widgets: nextWidgets };
    }

    case 'hideTableColumn': {
      const idx = spec.widgets.findIndex((w) => w.id === patch.widgetId);
      if (idx < 0) throw new Error(`Surface widget not found: "${patch.widgetId}"`);
      const nextWidgets = spec.widgets.map((widget) => {
        if (widget.id !== patch.widgetId) return widget;
        const rawColumns = widget.props['columns'];
        if (!Array.isArray(rawColumns)) return widget;
        return {
          ...widget,
          props: {
            ...widget.props,
            columns: rawColumns.filter((col) => getColumnKey(col) !== patch.columnKey),
          },
        };
      });
      return { ...spec, widgets: nextWidgets };
    }

    case 'reorderTableColumns': {
      const idx = spec.widgets.findIndex((w) => w.id === patch.widgetId);
      if (idx < 0) throw new Error(`Surface widget not found: "${patch.widgetId}"`);
      const nextWidgets = spec.widgets.map((widget) => {
        if (widget.id !== patch.widgetId) return widget;
        const rawColumns = widget.props['columns'];
        if (!Array.isArray(rawColumns)) return widget;
        const buckets = new Map<string, JsonValue[]>();
        const unkeyed: JsonValue[] = [];
        for (const col of rawColumns) {
          const key = getColumnKey(col);
          if (key !== null) {
            const list = buckets.get(key);
            if (list) list.push(col);
            else buckets.set(key, [col]);
          } else {
            unkeyed.push(col);
          }
        }
        const reordered: JsonValue[] = [];
        const used = new Set<string>();
        for (const desired of patch.columnKeys) {
          const entries = buckets.get(desired);
          if (entries && !used.has(desired)) {
            reordered.push(...entries);
            used.add(desired);
          }
        }
        for (const [key, entries] of buckets) {
          if (!used.has(key)) reordered.push(...entries);
        }
        reordered.push(...unkeyed);
        return {
          ...widget,
          props: { ...widget.props, columns: reordered },
        };
      });
      return { ...spec, widgets: nextWidgets };
    }

    default: {
      const unexpected = patch as { readonly op?: unknown };
      throw new Error(`Unknown SurfaceWritebackPatch op: "${String(unexpected.op)}"`);
    }
  }
}

/**
 * 不可变地将一条或多条 `SurfaceWritebackPatch` 顺序应用到 `SurfaceSpec`。
 */
export function applySurfaceWritebackPatch(
  spec: SurfaceSpec,
  patchOrPatches: SurfaceWritebackPatch | readonly SurfaceWritebackPatch[],
): SurfaceSpec {
  const patches = Array.isArray(patchOrPatches)
    ? patchOrPatches
    : [patchOrPatches as SurfaceWritebackPatch];
  let current = spec;
  for (const patch of patches) {
    current = applySinglePatch(current, patch);
  }
  return current;
}
