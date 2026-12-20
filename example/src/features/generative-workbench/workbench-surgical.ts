import {
  buildSurgicalWidgetContext,
  extractWidgetMentions,
  formatSurfaceDsl,
  type SurfaceCatalog,
  type SurfaceDataSource,
  type SurfacePolicy,
  type SurfaceSpec,
  type SurfaceSurgicalWidgetPatch,
  type SurfaceWidget,
} from '@svadmin/surface';
import { evaluateDslLinesUpTo } from './workbench-model.js';
import type { DevtoolsCollector } from '@svadmin/devtools';

export const WORKBENCH_SURGICAL_CHAT_SCOPE = 'generative-workbench-surgical';

export function dispatchWorkbenchSurgicalDraft(query: string, autoSend = false): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('svadmin:ask-ai', {
      detail: {
        scope: WORKBENCH_SURGICAL_CHAT_SCOPE,
        query,
        autoSend,
      },
    }),
  );
}

export function buildSurgicalDraftForWidget(
  widgetId: string,
  widgetType: string,
  isZh: boolean,
): string {
  if (widgetType.includes('chart')) {
    return isZh
      ? `@widget:${widgetId} 升级为折线趋势图并展示数据节点`
      : `@widget:${widgetId} Upgrade to LineChart with data dots`;
  }
  if (widgetType === 'metric') {
    return isZh
      ? `@widget:${widgetId} 更新指标审计摘要说明`
      : `@widget:${widgetId} Highlight metric with audit description`;
  }
  return isZh
    ? `@widget:${widgetId} 更新组件标题并突出重点审计信息`
    : `@widget:${widgetId} Refine widget title for audit highlight`;
}

export interface InferredSurgicalPatchPlan {
  readonly targetWidgetId: string;
  readonly patch: SurfaceSurgicalWidgetPatch;
  readonly summaryZh: string;
  readonly summaryEn: string;
}

function findWidgetById(
  widgets: readonly SurfaceWidget[],
  targetId: string,
): SurfaceWidget | undefined {
  return widgets.find((w) => w.id === targetId);
}

export function resolveSurgicalPatchFromPrompt(
  spec: SurfaceSpec,
  promptText: string,
  fallbackWidgetId?: string | null,
  catalog?: SurfaceCatalog,
): InferredSurgicalPatchPlan | null {
  const mentions = extractWidgetMentions(promptText);
  const candidateId =
    mentions.widgetIds[0] ??
    fallbackWidgetId ??
    spec.widgets.find((w) => w.type.includes('chart'))?.id ??
    spec.widgets[0]?.id;
  if (!candidateId) return null;

  const targetWidget = findWidgetById(spec.widgets, candidateId);
  if (!targetWidget) return null;

  const lower = promptText.toLowerCase();
  const prevProps = targetWidget.props;
  const rawTitle =
    typeof prevProps['title'] === 'string'
      ? prevProps['title']
      : typeof prevProps['label'] === 'string'
        ? prevProps['label']
        : targetWidget.id;
  const cleanTitle = rawTitle.replace(/\s*\((?:Line Trend|Area Trend|Donut Share|Bar Compare|Surgical Patch)\)$/u, '');

  const catField =
    typeof prevProps['labelField'] === 'string'
      ? prevProps['labelField']
      : typeof prevProps['xField'] === 'string'
        ? prevProps['xField']
        : 'name';
  const valField =
    typeof prevProps['valueField'] === 'string'
      ? prevProps['valueField']
      : typeof prevProps['yField'] === 'string'
        ? prevProps['yField']
        : 'stock';

  const supportsPieChart = catalog?.widgets.some((w) => w.type === 'pie-chart') ?? false;
  const supportsMetricTone =
    (catalog !== undefined && catalog.version !== 'svadmin/v1') || 'tone' in prevProps;

  // 1. 故意触发越权字段探测（验证 applySurfaceSurgicalPatch Fail-Closed RBAC 门禁）
  if (lower.includes('越权') || lower.includes('unauthorized') || lower.includes('email')) {
    return {
      targetWidgetId: targetWidget.id,
      patch: {
        targetWidgetId: targetWidget.id,
        nextType: 'resource-table',
        binding: { sourceId: 'users_forbidden', pointer: '/items' },
        props: {
          title: 'Unauthorized PII Probe',
          columns: [{ field: 'email', label: 'Restricted Email' }],
        },
      },
      summaryZh: `尝试向 @widget:${targetWidget.id} 注入未授权数据源/PII 字段`,
      summaryEn: `Probing unauthorized dataSource / PII field on @widget:${targetWidget.id}`,
    };
  }

  // 2. 环形占比饼图切换（若当前 Catalog 未注册 pie-chart 则回退为填充面积折线趋势图）
  if (lower.includes('饼图') || lower.includes('环形') || lower.includes('占比') || lower.includes('donut') || lower.includes('pie')) {
    if (supportsPieChart) {
      return {
        targetWidgetId: targetWidget.id,
        patch: {
          targetWidgetId: targetWidget.id,
          nextType: 'pie-chart',
          props: {
            title: `${cleanTitle} (Donut Share)`,
            labelField: catField,
            valueField: valField,
            donut: true,
            showLegend: true,
          },
        },
        summaryZh: `已将 @widget:${targetWidget.id} 局部升级为环形占比图 (pie-chart, donut=true)，其余节点零重绘`,
        summaryEn: `Surgically upgraded @widget:${targetWidget.id} to Donut PieChart without re-mounting sibling widgets`,
      };
    }
    return {
      targetWidgetId: targetWidget.id,
      patch: {
        targetWidgetId: targetWidget.id,
        nextType: 'line-chart',
        props: {
          title: `${cleanTitle} (Area Trend)`,
          labelField: catField,
          valueField: valField,
          showDots: true,
          fill: true,
        },
      },
      summaryZh: `已将 @widget:${targetWidget.id} 局部升级为填充面积趋势图 (line-chart, fill=true)`,
      summaryEn: `Surgically upgraded @widget:${targetWidget.id} to filled LineChart trend`,
    };
  }

  // 3. 折线趋势图切换（严格遵循 builtin-schemas.ts lineChartPropsSchema: labelField + valueField + showDots + fill）
  if (lower.includes('折线') || lower.includes('趋势') || lower.includes('line') || lower.includes('trend') || lower.includes('area')) {
    return {
      targetWidgetId: targetWidget.id,
      patch: {
        targetWidgetId: targetWidget.id,
        nextType: 'line-chart',
        props: {
          title: `${cleanTitle} (Line Trend)`,
          labelField: catField,
          valueField: valField,
          showDots: true,
          fill: true,
        },
      },
      summaryZh: `已将 @widget:${targetWidget.id} 局部升级为折线趋势图 (line-chart, labelField=${catField}, valueField=${valField})`,
      summaryEn: `Surgically upgraded @widget:${targetWidget.id} to LineChart (labelField=${catField}, valueField=${valField})`,
    };
  }

  // 4. 柱状图恢复/切换
  if (lower.includes('柱状') || lower.includes('条形') || lower.includes('bar')) {
    return {
      targetWidgetId: targetWidget.id,
      patch: {
        targetWidgetId: targetWidget.id,
        nextType: 'bar-chart',
        props: {
          title: `${cleanTitle} (Bar Compare)`,
          labelField: catField,
          valueField: valField,
          showValues: true,
        },
      },
      summaryZh: `已将 @widget:${targetWidget.id} 局部切换为柱状对比图 (bar-chart)`,
      summaryEn: `Surgically switched @widget:${targetWidget.id} to BarChart`,
    };
  }

  // 5. KPI 指标卡局部增强（仅在 Catalog 支持 tone 时写入 tone，保持 additionalProperties: false 严格通过）
  if (targetWidget.type === 'metric' || lower.includes('告警') || lower.includes('warning') || lower.includes('danger') || lower.includes('success')) {
    const tone = lower.includes('danger') ? 'danger' : lower.includes('success') ? 'success' : 'warning';
    return {
      targetWidgetId: targetWidget.id,
      patch: {
        targetWidgetId: targetWidget.id,
        nextType: 'metric',
        props: {
          ...prevProps,
          label: `${cleanTitle}`,
          ...(supportsMetricTone ? { tone } : {}),
          description: 'Updated via @widget Point-and-Ask',
        },
      },
      summaryZh: `已对指标卡 @widget:${targetWidget.id} 应用局部审计摘要更新`,
      summaryEn: `Surgically updated metric @widget:${targetWidget.id} audit description`,
    };
  }

  // 6. 通用标题局部增量更新
  const titleKey = 'label' in prevProps && !('title' in prevProps) ? 'label' : 'title';
  return {
    targetWidgetId: targetWidget.id,
    patch: {
      targetWidgetId: targetWidget.id,
      props: {
        ...prevProps,
        [titleKey]: `${cleanTitle} (Surgical Patch)`,
      },
    },
    summaryZh: `已对 @widget:${targetWidget.id} 应用局部属性增量更新`,
    summaryEn: `Applied surgical prop patch to @widget:${targetWidget.id}`,
  };
}

export function buildSingleWidgetMiniSurfaceDsl(
  spec: SurfaceSpec,
  targetWidgetId: string,
  catalog: SurfaceCatalog,
): string {
  const widget = findWidgetById(spec.widgets, targetWidgetId);
  if (!widget) return '';
  const sourceId = widget.binding?.sourceId;
  const matchedSources: SurfaceDataSource[] = sourceId
    ? spec.dataSources.filter((src) => src.id === sourceId)
    : [];
  const miniSpec: SurfaceSpec = {
    schemaVersion: 'surface/v1',
    catalogVersion: spec.catalogVersion,
    surfaceId: `mini-${targetWidgetId}`,
    title: `Mini Preview: @widget:${targetWidgetId}`,
    layout: { type: 'grid', columns: 12, gap: 'sm' },
    dataSources: matchedSources,
    widgets: [
      {
        ...widget,
        placement: { columnSpan: 12 },
      },
    ],
  };
  try {
    return formatSurfaceDsl(miniSpec, catalog);
  } catch {
    return '';
  }
}

export function parseInlineMiniSurfaceDsl(
  dsl: string,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
  collector: DevtoolsCollector,
): SurfaceSpec | null {
  const lines = dsl
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;
  const evaluated = evaluateDslLinesUpTo({
    lines,
    count: lines.length,
    catalog,
    policy,
    collector,
  });
  return evaluated.errorMessage ? null : evaluated.preview;
}

export { buildSurgicalWidgetContext };
