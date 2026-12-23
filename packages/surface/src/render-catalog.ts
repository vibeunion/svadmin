import type { Component, Snippet } from 'svelte';
import { Value } from 'typebox/value';
import type { JsonObject, JsonValue, SurfaceCatalog, SurfaceWidgetDataState, SurfaceWidgetDefinition } from './types.js';
import type { SurfaceMessages } from './localization.js';

export interface SurfaceWidgetRendererProps {
  readonly widgetId: string;
  readonly widgetType?: string;
  readonly props: JsonObject;
  readonly data: SurfaceWidgetDataState;
  readonly locale?: string;
  readonly messages?: SurfaceMessages;
  /** 宿主注册后，组件才渲染可选择行；组件自行按声明列投影记录。 */
  readonly onSelectRecord?: (record: JsonObject) => void;
  /** 宿主注册后，组件才提供提交入口；值由渲染器重新校验后再交给宿主。 */
  readonly onSubmitValues?: (values: JsonObject) => void;
  /** 递归容器部件用于渲染其嵌套子部件网格的受控渲染回调。 */
  readonly renderChildWidgets?: Snippet<[readonly string[]]>;
  /** 已持久化或宿主恢复的表单初始值（用于双向草稿注水）。 */
  readonly initialFormValues?: Readonly<Record<string, JsonValue>>;
  /** 表单实时编辑回调，用于外部 @ToAssistant 动作携带最新 formValues/dirtyFields。 */
  readonly onFormValuesChange?: (
    values: Record<string, JsonValue>,
    dirtyFields: readonly string[],
  ) => void;
}

export interface SurfaceWidgetRegistration extends SurfaceWidgetDefinition {
  readonly presentation?: 'surface-appearance/v1';
  readonly component: Component<SurfaceWidgetRendererProps>;
}

export interface SurfaceRenderCatalog extends SurfaceCatalog {
  readonly widgets: readonly SurfaceWidgetRegistration[];
}

export function defineSurfaceCatalog<const TCatalog extends SurfaceRenderCatalog>(catalog: TCatalog): TCatalog {
  if (catalog.version.length === 0) throw new Error('Surface catalog version must not be empty');
  const widgetTypes = new Set<string>();
  for (const widget of catalog.widgets) {
    if (widgetTypes.has(widget.type)) throw new Error(`Duplicate surface widget type "${widget.type}"`);
    widgetTypes.add(widget.type);
    if ((widget.examples?.length ?? 0) > 3) throw new Error('Catalog examples are limited to three per widget');
    for (const example of widget.examples ?? []) {
      if (!Value.Check(widget.propsSchema, example)) throw new Error('Invalid catalog example for ' + widget.type);
    }
  }
  return catalog;
}

export {
  extendSurfaceCatalog,
  extendSurfaceCatalog as extendSurfaceDefinitions,
  type ExtendSurfaceCatalogOptions,
  type ExtendedSurfaceCatalog,
} from './openui-v1-envelope.js';
