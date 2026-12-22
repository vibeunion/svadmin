import { defineSurfaceCatalog, styledSurfaceCatalog, type SurfaceRenderCatalog } from './catalog.js';
import { enterpriseB2bWidgetDefinitions } from './enterprise-b2b-definitions.js';
import { enterpriseDrilldownWidgetDefinitions } from './enterprise-drilldown-definitions.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import CalloutWidget from './components/CalloutWidget.svelte';
import TabsContainerWidget from './components/TabsContainerWidget.svelte';
import CollapseContainerWidget from './components/CollapseContainerWidget.svelte';
import SplitContainerWidget from './components/SplitContainerWidget.svelte';
import PieChartWidget from './components/PieChartWidget.svelte';
import SurfaceFormWidget from './components/SurfaceFormWidget.svelte';
import EnterpriseDrilldownWidget from './components/EnterpriseDrilldownWidget.svelte';
import EnterpriseB2bWidget from './components/EnterpriseB2bWidget.svelte';
import SurfacePolymorphicContainerWidget from './components/SurfacePolymorphicContainerWidget.svelte';
import { polymorphicNestedContainerDefinitions } from './openui-nested-containers.js';

export {
  calloutPropsSchema,
  tabsContainerPropsSchema,
  collapseContainerPropsSchema,
  splitContainerPropsSchema,
  pieChartPropsSchema,
  surfaceFormPropsSchema,
  richSurfaceWidgetDefinitions,
  createRichSurfaceDefinitions,
  type CalloutWidgetProps,
  type TabsContainerWidgetProps,
  type CollapseContainerWidgetProps,
  type SplitContainerWidgetProps,
  type PieChartWidgetProps,
  type SurfaceFormWidgetProps,
} from './rich-definitions.js';

export {
  areaChartPropsSchema,
  auditTimelinePropsSchema,
  drawerBlockPropsSchema,
  enterpriseDrilldownWidgetDefinitions,
  inlineEditableTablePropsSchema,
  modalBlockPropsSchema,
  scatterChartPropsSchema,
  stackedBarChartPropsSchema,
  stepsProgressPropsSchema,
  type AreaChartWidgetProps,
  type AuditTimelineWidgetProps,
  type DrawerBlockWidgetProps,
  type InlineEditableTableWidgetProps,
  type ModalBlockWidgetProps,
  type ScatterChartWidgetProps,
  type StackedBarChartWidgetProps,
  type StepsProgressWidgetProps,
} from './enterprise-drilldown-definitions.js';

export {
  STRICT_SANDBOX_ARTIFACT_CSP,
  buildStrictSandboxArtifactSrcDoc,
  calendarSchedulePropsSchema,
  comparisonMatrixPropsSchema,
  enterpriseB2bWidgetDefinitions,
  kanbanBoardPropsSchema,
  parseSandboxArtifactRpcMessage,
  sandboxArtifactPropsSchema,
  sqlSandboxPropsSchema,
  type CalendarScheduleWidgetProps,
  type ComparisonMatrixWidgetProps,
  type KanbanBoardWidgetProps,
  type ParsedSandboxRpcMessage,
  type SandboxArtifactWidgetProps,
  type SqlSandboxWidgetProps,
} from './enterprise-b2b-definitions.js';

/**
 * 组装支持递归容器（Tabs/Collapse/Split/DrawerBlock/ModalBlock/Callout）、进阶图表（Pie/Area/StackedBar/Scatter）、
 * 流程时间轴（StepsProgress/AuditTimeline）、行内编辑表（InlineEditableTable）、企业业务工作台
 * （KanbanBoard/ComparisonMatrix/CalendarSchedule/SqlSandbox/SandboxArtifact）与受控参数表单（SurfaceForm）的渲染目录。
 */
export function createRichSurfaceCatalog(
  base: SurfaceRenderCatalog = styledSurfaceCatalog,
): SurfaceRenderCatalog {
  const definitions = createRichSurfaceDefinitions(base);
  const components = new Map(base.widgets.map((widget) => [widget.type, widget.component]));
  components.set('callout', CalloutWidget);
  components.set('tabs-container', TabsContainerWidget);
  components.set('collapse-container', CollapseContainerWidget);
  components.set('split-container', SplitContainerWidget);
  components.set('pie-chart', PieChartWidget);
  components.set('surface-form', SurfaceFormWidget);
  for (const nested of polymorphicNestedContainerDefinitions) {
    components.set(nested.type, SurfacePolymorphicContainerWidget);
  }
  for (const ent of enterpriseDrilldownWidgetDefinitions) {
    components.set(ent.type, EnterpriseDrilldownWidget);
  }
  for (const b2b of enterpriseB2bWidgetDefinitions) {
    components.set(b2b.type, EnterpriseB2bWidget);
  }

  return defineSurfaceCatalog({
    ...definitions,
    widgets: definitions.widgets.map((widget) => {
      const component = components.get(widget.type);
      if (!component) throw new Error(`Missing renderer for ${widget.type}`);
      return { ...widget, component };
    }),
  });
}
