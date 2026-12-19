import { defineSurfaceCatalog, styledSurfaceCatalog, type SurfaceRenderCatalog } from './catalog.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import CalloutWidget from './components/CalloutWidget.svelte';
import TabsContainerWidget from './components/TabsContainerWidget.svelte';
import CollapseContainerWidget from './components/CollapseContainerWidget.svelte';
import PieChartWidget from './components/PieChartWidget.svelte';
import SurfaceFormWidget from './components/SurfaceFormWidget.svelte';

export {
  calloutPropsSchema,
  tabsContainerPropsSchema,
  collapseContainerPropsSchema,
  pieChartPropsSchema,
  surfaceFormPropsSchema,
  richSurfaceWidgetDefinitions,
  createRichSurfaceDefinitions,
  type CalloutWidgetProps,
  type TabsContainerWidgetProps,
  type CollapseContainerWidgetProps,
  type PieChartWidgetProps,
  type SurfaceFormWidgetProps,
} from './rich-definitions.js';

/**
 * 组装支持容器（Tabs/Collapse/Callout）、饼图/环形图（PieChart）与受控参数表单（SurfaceForm）的渲染目录。
 */
export function createRichSurfaceCatalog(
  base: SurfaceRenderCatalog = styledSurfaceCatalog,
): SurfaceRenderCatalog {
  const definitions = createRichSurfaceDefinitions(base);
  const components = new Map(base.widgets.map((widget) => [widget.type, widget.component]));
  components.set('callout', CalloutWidget);
  components.set('tabs-container', TabsContainerWidget);
  components.set('collapse-container', CollapseContainerWidget);
  components.set('pie-chart', PieChartWidget);
  components.set('surface-form', SurfaceFormWidget);

  return defineSurfaceCatalog({
    ...definitions,
    widgets: definitions.widgets.map((widget) => {
      const component = components.get(widget.type);
      if (!component) throw new Error(`Missing renderer for ${widget.type}`);
      return { ...widget, component };
    }),
  });
}
