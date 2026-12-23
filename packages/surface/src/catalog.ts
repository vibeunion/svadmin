import type { Component } from 'svelte';
import BarChartWidget from './components/BarChartWidget.svelte';
import LineChartWidget from './components/LineChartWidget.svelte';
import MetricWidget from './components/MetricWidget.svelte';
import ResourceTableWidget from './components/ResourceTableWidget.svelte';
import { defaultSurfaceDefinitions, styledSurfaceDefinitions } from './builtin-definitions.js';
import type { SurfaceCatalog } from './types.js';
import {
  defineSurfaceCatalog,
  type SurfaceRenderCatalog,
  type SurfaceWidgetRendererProps,
} from './render-catalog.js';

export { DEFAULT_SURFACE_CATALOG_VERSION, STYLED_SURFACE_CATALOG_VERSION } from './builtin-definitions.js';
export {
  defineSurfaceCatalog,
  extendSurfaceCatalog,
  extendSurfaceDefinitions,
  type ExtendSurfaceCatalogOptions,
  type ExtendedSurfaceCatalog,
  type SurfaceRenderCatalog,
  type SurfaceWidgetRegistration,
  type SurfaceWidgetRendererProps,
} from './render-catalog.js';

const components: Readonly<Record<string, Component<SurfaceWidgetRendererProps>>> = {
  metric: MetricWidget, 'resource-table': ResourceTableWidget, 'bar-chart': BarChartWidget, 'line-chart': LineChartWidget,
};
function rendered(definitions: SurfaceCatalog): SurfaceRenderCatalog {
  return defineSurfaceCatalog({ ...definitions, widgets: definitions.widgets.map((widget) => {
    const component = components[widget.type];
    if (!component) throw new Error(`Missing built-in component: ${widget.type}`);
    return { ...widget, component };
  }) });
}
export const defaultSurfaceCatalog = rendered(defaultSurfaceDefinitions);
export const styledSurfaceCatalog = rendered(styledSurfaceDefinitions);
