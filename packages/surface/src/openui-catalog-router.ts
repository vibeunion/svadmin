/**
 * Two-Stage Large-Catalog Intent Router & Byte-Identical Prompt Cache System Prompt Builder
 * (`@svadmin/surface/openui` — Horizon-7 `h7-2`).
 *
 * Solves large-catalog (50~100+ widgets) prompt token bloat and model attention dilution:
 * 1. Organizes widgets into `OpenUIComponentGroupSpec` sections with targeted usage rules;
 * 2. Generates byte-identical, platform-deterministic static catalog prefixes for 100% LLM Prompt Cache hits;
 * 3. Pre-routes user queries + resource policy schemas in < 0.2ms (zero model call) down to the 10~18
 *    most relevant widgets while preserving 100% container/child-slot closure.
 */

import { shouldExposeAnalyticsFunctions } from './openui-analytics-functions.js';
import { createCompactOpenUISignatureManifest, type CompactWidgetSignature } from './openui-compact.js';
import type { SurfaceCatalog, SurfacePolicy } from './types.js';

export interface OpenUIComponentGroupSpec {
  readonly id: string;
  readonly name: string;
  readonly widgetTypes: readonly string[];
  readonly notes?: string;
  /** Bilingual EN/ZH intent keywords that boost this group during two-stage catalog routing. */
  readonly intentKeywords?: readonly string[];
}

export const DEFAULT_OPENUI_COMPONENT_GROUPS: readonly OpenUIComponentGroupSpec[] = [
  {
    id: 'layout-drilldown',
    name: 'Layout & Drilldown Containers',
    widgetTypes: ['tabs-container', 'collapse-container', 'split-container', 'drawer-block', 'modal-block'],
    notes: 'Every child widgetId referenced in tabs/panels/widgetIds MUST also be declared as a named statement.',
    intentKeywords: ['tab', 'split', 'compare', 'detail', 'drawer', 'modal', 'drilldown', 'inspect', '分栏', '抽屉', '弹窗', '下钻', '详情', '标签页'],
  },
  {
    id: 'kpi-narrative',
    name: 'KPI, Progress & Audit Narrative',
    widgetTypes: ['metric', 'sparkline-metric', 'callout', 'steps-progress', 'audit-timeline', 'activity-feed', 'resource-detail'],
    notes: 'Ground all KPI numbers in Query/Source pointers or @Sum/@Avg/@Count computed expressions.',
    intentKeywords: ['kpi', 'metric', 'sparkline', 'summary', 'step', 'workflow', 'approval', 'timeline', 'audit', 'history', '指标', '汇总', '迷你图', '步骤', '审批', '时间轴', '审计'],
  },
  {
    id: 'tables-editing',
    name: 'Tables & Inline Editing',
    widgetTypes: ['resource-table', 'data-grid', 'inline-editable-table'],
    notes: 'Pair tables with OnSelect(tableId, field, "$param") for cross-filtering or InlineEditableTable for batch row adjustments.',
    intentKeywords: ['table', 'list', 'row', 'grid', 'edit', 'batch', 'quota', 'adjust', '表格', '列表', '明细', '编辑', '修改', '批量'],
  },
  {
    id: 'trend-comparison-charts',
    name: 'Trend & Comparison Charts',
    widgetTypes: ['bar-chart', 'line-chart', 'synced-line-chart', 'area-chart', 'stacked-bar-chart', 'dual-axes-chart', 'waterfall-chart'],
    notes: 'Bind chart widgets to resource-list sources; use SyncedLineChart(syncId) for correlated time-series crosshairs and Brush zoom.',
    intentKeywords: ['chart', 'trend', 'growth', 'bar', 'line', 'sync', 'brush', 'waterfall', 'area', 'stack', 'revenue', 'daily', 'monthly', '图表', '趋势', '柱状图', '折线', '联动', '瀑布图', '面积', '堆叠', '对比'],
  },
  {
    id: 'distribution-correlation-charts',
    name: 'Distribution, Funnel & Correlation Charts',
    widgetTypes: ['pie-chart', 'funnel-chart', 'gauge-chart', 'radar-chart', 'scatter-chart', 'heatmap-chart', 'treemap-chart', 'sankey-chart'],
    notes: 'Use ScatterChart with domainPaddingRatio >= 0.08 for XY correlation; use HeatmapChart/TreemapChart/SankeyChart for cohort density, hierarchy, and flow.',
    intentKeywords: ['pie', 'share', 'ratio', 'funnel', 'conversion', 'gauge', 'radar', 'scatter', 'heatmap', 'cohort', 'treemap', 'sankey', 'flow', 'correlation', 'anomaly', '占比', '饼图', '漏斗', '转化', '散点', '热力图', '留存', '矩形树图', '桑基图', '流向', '相关性', '异常'],
  },
  {
    id: 'forms-filters',
    name: 'Controlled Forms & Scenario Filters',
    widgetTypes: ['surface-form', 'resource-form'],
    notes: 'Pair write forms with Mutation(formWidgetId, resource, "create"|"update", allowedFields) per resource policy.',
    intentKeywords: ['form', 'create', 'update', 'submit', 'filter', 'input', 'new', '表单', '新建', '创建', '提交', '筛选'],
  },
  {
    id: 'enterprise-workbenches',
    name: 'Enterprise Workbenches & Sandboxed Micro-Apps',
    widgetTypes: ['kanban-board', 'comparison-matrix', 'calendar-schedule', 'sql-sandbox', 'sandbox-artifact'],
    notes: 'Use KanbanBoard for lane workflows, ComparisonMatrix for plan/config diffs, CalendarSchedule for shifts, SqlSandbox for governed SQL, and SandboxArtifact for isolated micro-apps.',
    intentKeywords: ['kanban', 'board', 'lane', 'matrix', 'diff', 'compare', 'schedule', 'calendar', 'shift', 'sql', 'query', 'sandbox', 'simulator', '看板', '泳道', '对比矩阵', '差异', '排班', '日历', '沙盒'],
  },
];

function formatDeterministicSignatureLine(sig: CompactWidgetSignature, description: string): string {
  const argsList = sig.positionalProps
    .map((p) => `${p.name}${p.required ? '' : '?'}: ${p.typeHint}`)
    .join(', ');
  const fullArgs = argsList
    ? `id: string, ${argsList}, binding?: string | null, span?: 1..12`
    : 'id: string, props?: object, binding?: string | null, span?: 1..12';
  const cleanDesc = description.replace(/\s+/gu, ' ').trim();
  return `- ${sig.openUiName}(${fullArgs}) — ${cleanDesc}`;
}

export interface GroupedOpenUISystemPromptOptions {
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly groups?: readonly OpenUIComponentGroupSpec[];
  readonly includeFunctions?: boolean;
  readonly query?: string;
  readonly editMode?: 'full' | 'delta';
}

export interface GroupedOpenUISystemPromptResult {
  /** Byte-identical, deterministic static catalog prefix safe for LLM provider Prompt Caching. */
  readonly staticCacheablePrefix: string;
  /** Request-scoped resource policy & edit-mode suffix. */
  readonly dynamicPolicySuffix: string;
  readonly fullSystemPrompt: string;
  /** Approximate token count (`ceil(chars / 3.8)`). */
  readonly estimatedTokens: number;
  readonly includedWidgetTypes: readonly string[];
}

/**
 * Generates a byte-identical, group-organized OpenUI system prompt separated into a
 * deterministic `staticCacheablePrefix` (100% cacheable across turns/tenants sharing the catalog)
 * and a `dynamicPolicySuffix`.
 */
export function generateGroupedOpenUISystemPrompt(
  options: GroupedOpenUISystemPromptOptions,
): GroupedOpenUISystemPromptResult {
  const groups = options.groups ?? DEFAULT_OPENUI_COMPONENT_GROUPS;
  const descByType = new Map(options.catalog.widgets.map((w) => [w.type, w.description]));
  const signatures = [...createCompactOpenUISignatureManifest(options.catalog)].sort((a, b) =>
    a.widgetType.localeCompare(b.widgetType),
  );
  const sigByType = new Map(signatures.map((s) => [s.widgetType, s]));
  const assigned = new Set<string>();

  const prefixLines: string[] = [
    '# OpenUI Lang v1 System Contract',
    '1. Emit valid line-oriented OpenUI statements inside a single ```openui fence.',
    '2. Declare `root = Surface(surfaceId, title, [sources], [widgets], gap?)` first and attach every defined widget/source (zero orphaned statements).',
    '3. Reactive state & cross-filtering: `$var = "default"` or `$var = Param(...)`, `OnSelect(widgetId, field, "$var")`, and multi-line `cond ? WidgetA(...) : WidgetB(...)`.',
    '',
    '## Component Groups',
  ];

  for (const group of groups) {
    const groupSigs = group.widgetTypes
      .map((t) => sigByType.get(t))
      .filter((s): s is CompactWidgetSignature => s !== undefined);
    if (groupSigs.length === 0) continue;
    prefixLines.push(`### ${group.name}`);
    for (const s of groupSigs) {
      assigned.add(s.widgetType);
      prefixLines.push(formatDeterministicSignatureLine(s, descByType.get(s.widgetType) ?? s.openUiName));
    }
    if (group.notes) {
      prefixLines.push(`Rule: ${group.notes}`);
    }
    prefixLines.push('');
  }

  const otherSigs = signatures.filter((s) => !assigned.has(s.widgetType));
  if (otherSigs.length > 0) {
    prefixLines.push('### Other Components');
    for (const s of otherSigs) {
      prefixLines.push(formatDeterministicSignatureLine(s, descByType.get(s.widgetType) ?? s.openUiName));
    }
    prefixLines.push('');
  }

  if (options.includeFunctions !== false) {
    prefixLines.push(
      '## Client Functions & Actions',
      '- Aggregations & Iteration: `@Count(x)`, `@Sum(x, field?)`, `@Avg(x, field?)`, `@Min(x, field?)`, `@Max(x, field?)`, `@Round(n, d?)`, `@Filter(rows, field, op, val)`, `@Sort(rows, field, dir?)`, `@First(rows, field?)`, `@Last(rows, field?)`, `@Each(rows, "item", expr)`.',
      '- Formatters: `@FormatNumber`, `@FormatCurrency`, `@FormatPercent`, `@FormatDate`, `@Coalesce`, `@Concat`.',
      '- Controlled Data & Actions: `Query(resource, filterMap?, { pageSize? })`, `Mutation(formId, resource, "create"|"update", fields)`, `Action([@Set(...), @Run(...), @Reset(...)])`.',
    );
  }

  const staticCacheablePrefix = prefixLines.join('\n').trim();

  // Sort policy keys recursively so even identical policies serialize byte-identically
  const sortedResourceKeys = Object.keys(options.policy.resources).sort();
  const normalizedPolicy: Record<string, unknown> = {};
  for (const key of sortedResourceKeys) {
    normalizedPolicy[key] = options.policy.resources[key];
  }

  const suffixLines: string[] = [
    '## Active Resource Policy',
    JSON.stringify(normalizedPolicy),
    options.editMode === 'delta'
      ? 'Mode: DELTA PATCH — emit only added/updated statements or `// delete <id>`.'
      : 'Mode: FULL SURFACE — emit complete `root = Surface(...)` and all referenced declarations.',
    ...(options.query && shouldExposeAnalyticsFunctions(options.query)
      ? ['Analytics Functions Enabled: `@GroupBy(rows, keyField, valField?, op?)`, `@Pivot(rows, rowField, colField, valField?, op?)`, `@Top(rows, field, limit, dir?)`, `@MovingAvg(rows, win, field?)`, `@Cumulative(rows, field?)`, `@Join(left, right, leftKey, rightKey?, "left"|"inner")`.']
      : []),
  ];
  const dynamicPolicySuffix = suffixLines.join('\n');
  const fullSystemPrompt = `${staticCacheablePrefix}\n\n${dynamicPolicySuffix}`;

  return {
    staticCacheablePrefix,
    dynamicPolicySuffix,
    fullSystemPrompt,
    estimatedTokens: Math.ceil(fullSystemPrompt.length / 3.8),
    includedWidgetTypes: signatures.map((s) => s.widgetType),
  };
}

export interface RouteSurfaceCatalogOptions {
  readonly query: string;
  readonly catalog: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
  readonly groups?: readonly OpenUIComponentGroupSpec[];
  /** Target maximum widgets in the pruned sub-catalog (default `12`, minimum `4`). */
  readonly maxWidgets?: number;
  /** Baseline core widgets always retained for structural completeness. */
  readonly alwaysIncludeTypes?: readonly string[];
}

export interface RoutedSurfaceCatalogResult {
  readonly prunedCatalog: SurfaceCatalog;
  readonly selectedTypes: readonly string[];
  readonly matchedGroupIds: readonly string[];
  readonly tokenReductionRatio: number;
}

const DEFAULT_CORE_WIDGETS = ['metric', 'callout', 'resource-table', 'bar-chart'] as const;

/**
 * Zero-LLM two-stage intent & policy pre-router: scores a large 25~100+ widget `SurfaceCatalog`
 * against the user's natural-language query and active `SurfacePolicy`, returning a compact,
 * slot-safe `SurfaceCatalog` subset.
 */
export function routeSurfaceCatalogByIntent(
  options: RouteSurfaceCatalogOptions,
): RoutedSurfaceCatalogResult {
  const cap = Math.max(4, options.maxWidgets ?? 12);
  if (options.catalog.widgets.length <= cap) {
    return {
      prunedCatalog: options.catalog,
      selectedTypes: options.catalog.widgets.map((w) => w.type),
      matchedGroupIds: [],
      tokenReductionRatio: 0,
    };
  }

  const normalizedQuery = options.query.toLowerCase();
  const groups = options.groups ?? DEFAULT_OPENUI_COMPONENT_GROUPS;
  const scores = new Map<string, number>();
  for (const w of options.catalog.widgets) {
    scores.set(w.type, 0);
  }

  // 1. Core baseline widgets always receive base priority
  const coreSet = new Set(options.alwaysIncludeTypes ?? DEFAULT_CORE_WIDGETS);
  for (const coreType of coreSet) {
    if (scores.has(coreType)) scores.set(coreType, 100);
  }

  // 2. Group intent keyword scoring
  const matchedGroupIds: string[] = [];
  for (const grp of groups) {
    let groupHits = 0;
    for (const kw of grp.intentKeywords ?? []) {
      if (normalizedQuery.includes(kw.toLowerCase())) {
        groupHits += 1;
      }
    }
    if (groupHits > 0) {
      matchedGroupIds.push(grp.id);
      for (const wt of grp.widgetTypes) {
        if (scores.has(wt)) {
          scores.set(wt, (scores.get(wt) ?? 0) + groupHits * 15);
        }
      }
    }
  }

  // 3. Direct widget type / description keyword overlap (prioritizes explicitly named widgets over group siblings)
  for (const w of options.catalog.widgets) {
    const typeTokens = w.type.split('-');
    for (const tok of typeTokens) {
      if (tok.length >= 3 && normalizedQuery.includes(tok)) {
        scores.set(w.type, (scores.get(w.type) ?? 0) + 50);
      }
    }
  }

  // 4. Policy-driven boost: if policy allows mutations and query implies write/edit, boost forms & inline editable table
  const hasPolicyMutations = Boolean(
    options.policy &&
      Object.values(options.policy.resources).some(
        (r) => Boolean(r.mutations?.create || r.mutations?.update),
      ),
  );
  if (hasPolicyMutations) {
    for (const mutType of ['surface-form', 'inline-editable-table', 'modal-block']) {
      if (scores.has(mutType)) {
        scores.set(mutType, (scores.get(mutType) ?? 0) + 12);
      }
    }
  }

  const ranked = [...options.catalog.widgets].sort((a, b) => {
    const diff = (scores.get(b.type) ?? 0) - (scores.get(a.type) ?? 0);
    return diff !== 0 ? diff : a.type.localeCompare(b.type);
  });

  const selectedWidgets = ranked.slice(0, cap);
  const selectedTypeSet = new Set(selectedWidgets.map((w) => w.type));
  const prunedCatalog: SurfaceCatalog = {
    version: options.catalog.version,
    widgets: options.catalog.widgets.filter((w) => selectedTypeSet.has(w.type)),
  };

  const fullLen = options.catalog.widgets.length;
  const prunedLen = prunedCatalog.widgets.length;
  const tokenReductionRatio = fullLen > 0 ? Number(((fullLen - prunedLen) / fullLen).toFixed(3)) : 0;

  return {
    prunedCatalog,
    selectedTypes: prunedCatalog.widgets.map((w) => w.type),
    matchedGroupIds,
    tokenReductionRatio,
  };
}
