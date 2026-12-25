/**
 * `@svadmin/surface/codegen` 组件级无损标记与数据源响应式代码发射辅助模块。
 *
 * 完整覆盖 `SurfaceCatalog` 全部 16+ 组件（含 `resource-detail`、`activity-feed`、`svar-data-grid`、
 * 7 类统计图表完整字段映射、W3C Open UI 原生互斥 `<details name>` 折叠组、受控表单字段类型与 DataProvider Mutation）。
 */
import type { SurfaceMutationBinding } from './mutations.js';
import type { SurfaceParamBindingsSpec } from './reactive-params.js';
import { renderFinOpsTraceWidgetMarkup } from './codegen-finops-widgets.js';
import { renderGanttTransferDiffPermissionWidgetMarkup } from './codegen-gantt-transfer-widgets.js';
import { renderIncidentGovernanceWidgetMarkup } from './codegen-incident-widgets.js';
import { renderRolloutSchemaCostBreadcrumbWidgetMarkup } from './codegen-rollout-schema-widgets.js';
import { renderTimelineAuditRateLimitEnvWidgetMarkup } from './codegen-timeline-audit-widgets.js';
import { renderKanbanPostmortemFlagApiWidgetMarkup } from './codegen-kanban-postmortem-widgets.js';
import { renderWebhookSecretQueueComplianceWidgetMarkup } from './codegen-webhook-queue-widgets.js';
import { renderCertCronMigrationRiskWidgetMarkup } from './codegen-cert-cron-widgets.js';
import { renderTenantBackupDnsAbTestWidgetMarkup } from './codegen-tenant-backup-widgets.js';
import { renderSsoPoolReplicaFinOpsWidgetMarkup } from './codegen-sso-pool-widgets.js';
import { renderK8sCdnLineageRlsWidgetMarkup } from './codegen-k8s-cdn-widgets.js';
import { renderOpsCohortTopologyWidgetMarkup } from './codegen-ops-cohort-widgets.js';
import { renderPivotCheckCascaderSlaWidgetMarkup } from './codegen-pivot-check-widgets.js';
import type {
  JsonObject,
  SurfaceDataSource,
  SurfaceVisibilityCondition,
  SurfaceWidget,
} from './types.js';

export const CHART_WIDGET_TYPES = new Set([
  'bar-chart',
  'line-chart',
  'pie-chart',
  'funnel-chart',
  'radar-chart',
  'gauge-chart',
  'dual-axes-chart',
]);

export function escapeSvelteText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderVisibilityExpr(cond: SurfaceVisibilityCondition): string {
  const paramAccess = `params[${JSON.stringify(cond.param)}]`;
  switch (cond.operator) {
    case 'truthy':
      return `Boolean(${paramAccess})`;
    case 'falsy':
      return `!${paramAccess}`;
    case 'eq':
      return `${paramAccess} === ${JSON.stringify(cond.value ?? null)}`;
    case 'neq':
      return `${paramAccess} !== ${JSON.stringify(cond.value ?? null)}`;
    case 'gt':
      return `Number(${paramAccess}) > ${JSON.stringify(cond.value ?? 0)}`;
    case 'gte':
      return `Number(${paramAccess}) >= ${JSON.stringify(cond.value ?? 0)}`;
    case 'lt':
      return `Number(${paramAccess}) < ${JSON.stringify(cond.value ?? 0)}`;
    case 'lte':
      return `Number(${paramAccess}) <= ${JSON.stringify(cond.value ?? 0)}`;
    case 'in':
      return `${JSON.stringify(Array.isArray(cond.value) ? cond.value : [])}.includes(${paramAccess})`;
    case 'notIn':
      return `!${JSON.stringify(Array.isArray(cond.value) ? cond.value : [])}.includes(${paramAccess})`;
  }
}

export function buildSourceDeclarations(
  dataSources: readonly SurfaceDataSource[],
  sourceVars: ReadonlyMap<string, { varName: string; source: SurfaceDataSource }>,
  paramBindings: SurfaceParamBindingsSpec | undefined,
): string[] {
  const lines: string[] = [];
  for (const src of dataSources) {
    const varName = sourceVars.get(src.id)?.varName ?? 'sourceData';
    if (src.type !== 'resource-list') {
      lines.push(
        `  const ${varName} = useOne({ resource: ${JSON.stringify(src.resource)}, id: ${JSON.stringify(src.recordId)} });`,
      );
      continue;
    }

    const reactiveFilters = (paramBindings?.filters ?? []).filter((f) => f.sourceId === src.id);
    const reactiveSort = (paramBindings?.sorts ?? []).find((s) => s.sourceId === src.id);
    const reactivePageSize = (paramBindings?.pageSizes ?? []).find((p) => p.sourceId === src.id);
    const staticFilters = src.filters ?? [];
    const staticSorters = src.sorters ?? [];
    const hasReactive =
      reactiveFilters.length > 0 || reactiveSort !== undefined || reactivePageSize !== undefined;

    if (!hasReactive && staticFilters.length === 0 && staticSorters.length === 0) {
      lines.push(
        `  const ${varName} = useList({ resource: ${JSON.stringify(src.resource)}, pagination: { pageSize: ${src.pageSize ?? 20} } });`,
      );
      continue;
    }

    if (!hasReactive) {
      const optionParts = [
        `resource: ${JSON.stringify(src.resource)}`,
        `pagination: { pageSize: ${src.pageSize ?? 20} }`,
      ];
      if (staticFilters.length > 0) {
        optionParts.push(`filters: ${JSON.stringify(staticFilters)}`);
      }
      if (staticSorters.length > 0) {
        optionParts.push(`sorters: ${JSON.stringify(staticSorters)}`);
      }
      lines.push(`  const ${varName} = useList({ ${optionParts.join(', ')} });`);
      continue;
    }

    const queryVar = `${varName}Query`;
    lines.push(`  const ${queryVar} = $derived.by(() => {`);
    lines.push(
      `    const dynamicFilters: Array<{ field: string; operator: string; value: unknown }> = ${JSON.stringify(staticFilters)};`,
    );
    for (const rf of reactiveFilters) {
      const pExpr = `params[${JSON.stringify(rf.paramName)}]`;
      const omitEmpty = rf.omitWhenEmpty ?? true;
      if (omitEmpty) {
        lines.push(
          `    if (${pExpr} !== null && ${pExpr} !== undefined && ${pExpr} !== '') dynamicFilters.push({ field: ${JSON.stringify(rf.field)}, operator: ${JSON.stringify(rf.operator)}, value: ${pExpr} });`,
        );
      } else {
        lines.push(
          `    dynamicFilters.push({ field: ${JSON.stringify(rf.field)}, operator: ${JSON.stringify(rf.operator)}, value: ${pExpr} });`,
        );
      }
    }
    const pageSizeExpr = reactivePageSize
      ? `Number(params[${JSON.stringify(reactivePageSize.paramName)}] ?? ${src.pageSize ?? 20})`
      : String(src.pageSize ?? 20);
    const sortersExpr = reactiveSort
      ? `[{ field: String(${reactiveSort.fieldParam ? `params[${JSON.stringify(reactiveSort.fieldParam)}] ?? ` : ''}${JSON.stringify(reactiveSort.defaultField)}), order: (${reactiveSort.orderParam ? `params[${JSON.stringify(reactiveSort.orderParam)}] === 'desc' ? 'desc' : 'asc'` : JSON.stringify(reactiveSort.defaultOrder ?? 'asc')}) as 'asc' | 'desc' }]`
      : staticSorters.length > 0
        ? JSON.stringify(staticSorters)
        : undefined;

    lines.push(
      `    return { resource: ${JSON.stringify(src.resource)}, pagination: { pageSize: ${pageSizeExpr} }, filters: dynamicFilters${sortersExpr ? `, sorters: ${sortersExpr}` : ''} };`,
    );
    lines.push('  });');
    lines.push(`  const ${varName} = useList(() => ${queryVar});`);
  }
  return lines;
}

const CHART_PROP_KEYS = [
  'labelField',
  'categoryField',
  'xField',
  'valueField',
  'yField',
  'stageField',
  'indicatorField',
  'valueFields',
  'maxValue',
  'barField',
  'lineField',
  'barLabel',
  'lineLabel',
  'donut',
  'showValues',
  'showValue',
  'showDots',
  'fill',
  'showLegend',
  'min',
  'max',
  'unit',
  'target',
  'shape',
] as const;

export function buildChartPropsAttributes(props: JsonObject, boundExpr: string, widgetType: string): string {
  const attrs: string[] = [];
  if (widgetType === 'gauge-chart') {
    attrs.push(`value={Number(${boundExpr} ?? 0)}`);
  } else {
    attrs.push(`data={Array.isArray(${boundExpr}) ? ${boundExpr} : []}`);
  }
  for (const key of CHART_PROP_KEYS) {
    const val = props[key];
    if (val === undefined) continue;
    if (typeof val === 'string') {
      attrs.push(`${key}=${JSON.stringify(val)}`);
    } else {
      attrs.push(`${key}={${JSON.stringify(val)}}`);
    }
  }
  return attrs.join(' ');
}

export interface RenderWidgetContext {
  readonly widgetsById: ReadonlyMap<string, SurfaceWidget>;
  readonly sourceVars: ReadonlyMap<string, { varName: string; source: SurfaceDataSource }>;
  readonly mutations: Readonly<Record<string, SurfaceMutationBinding>>;
  readonly mutationVarNames: ReadonlyMap<string, string>;
  readonly buildSourceBindingAccess: (widget: SurfaceWidget) => string;
}

const CODEGEN_MD_SPAN_CLASSES: Readonly<Record<number, string>> = {
  1: 'md:col-span-1',
  2: 'md:col-span-2',
  3: 'md:col-span-3',
  4: 'md:col-span-4',
  5: 'md:col-span-5',
  6: 'md:col-span-6',
  7: 'md:col-span-7',
  8: 'md:col-span-8',
  9: 'md:col-span-9',
  10: 'md:col-span-10',
  11: 'md:col-span-11',
  12: 'md:col-span-12',
};

export function renderSurfaceWidgetMarkup(
  widget: SurfaceWidget,
  indent: string,
  depth: number,
  ctx: RenderWidgetContext,
): string {
  if (depth > 3) return '';
  const span = widget.placement?.columnSpan ?? 12;
  const mdSpanClass = CODEGEN_MD_SPAN_CLASSES[span] ?? 'md:col-span-12';
  const p: JsonObject = widget.props;
  const title =
    typeof p['title'] === 'string'
      ? p['title']
      : typeof p['label'] === 'string'
        ? p['label']
        : widget.id;
  const boundExpr = ctx.buildSourceBindingAccess(widget);

  const lines: string[] = [];
  if (widget.visibleWhen) {
    lines.push(`${indent}{#if ${renderVisibilityExpr(widget.visibleWhen)}}`);
  }
  const innerIndent = widget.visibleWhen ? `${indent}  ` : indent;
  lines.push(
    `${innerIndent}<div class="surface-cell surface-span-${span} col-span-12 min-w-0 ${mdSpanClass}" data-widget-id=${JSON.stringify(widget.id)}>`,
  );

  if (widget.type === 'metric') {
    const toneAttr = typeof p['tone'] === 'string' ? ` tone=${JSON.stringify(p['tone'])}` : '';
    const formatAttr = typeof p['format'] === 'string' ? ` data-format=${JSON.stringify(p['format'])}` : '';
    const currencyAttr = typeof p['currency'] === 'string' ? ` data-currency=${JSON.stringify(p['currency'])}` : '';
    lines.push(
      `${innerIndent}  <MetricBlock label=${JSON.stringify(title)} value={String(${boundExpr} ?? '—')}${toneAttr}${formatAttr}${currencyAttr} />`,
    );
    if (typeof p['description'] === 'string' && p['description'].length > 0) {
      lines.push(`${innerIndent}  <p class="surface-metric-desc">${escapeSvelteText(p['description'])}</p>`);
    }
  } else if (widget.type === 'callout') {
    const bodyText = typeof p['body'] === 'string' ? p['body'] : '';
    const toneAttr = typeof p['tone'] === 'string' ? ` data-tone=${JSON.stringify(p['tone'])}` : '';
    const badgeMarkup =
      typeof p['badge'] === 'string' ? `<span class="surface-callout-badge">${escapeSvelteText(p['badge'])}</span>` : '';
    lines.push(
      `${innerIndent}  <Card.Root${toneAttr}><Card.Header><Card.Title>${escapeSvelteText(title)}${badgeMarkup}</Card.Title></Card.Header><Card.Content><p>${escapeSvelteText(bodyText)}</p></Card.Content></Card.Root>`,
    );
  } else if (widget.type === 'resource-detail') {
    const detailFields = Array.isArray(p['fields'])
      ? p['fields']
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item) => ({
            key: String(item['field'] ?? 'id'),
            title: String(item['label'] ?? item['field'] ?? 'Field'),
            dataIndex: String(item['field'] ?? 'id'),
            ...(typeof item['format'] === 'string' ? { valueType: item['format'] } : {}),
          }))
      : [];
    const toneAttr = typeof p['tone'] === 'string' ? ` data-tone=${JSON.stringify(p['tone'])}` : '';
    lines.push(
      `${innerIndent}  <Card.Root data-surface-business="resource-detail"${toneAttr}><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ProDescriptions column={2} dataSource={(${boundExpr} ?? {}) as Record<string, unknown>} columns={${JSON.stringify(detailFields)}} /></Card.Content></Card.Root>`,
    );
  } else if (widget.type === 'activity-feed') {
    const idF = typeof p['idField'] === 'string' ? p['idField'] : 'id';
    const actF = typeof p['actionField'] === 'string' ? p['actionField'] : 'action';
    const tsF = typeof p['timestampField'] === 'string' ? p['timestampField'] : 'timestamp';
    const actorF = typeof p['actorField'] === 'string' ? p['actorField'] : undefined;
    const targetF = typeof p['targetField'] === 'string' ? p['targetField'] : undefined;
    const commentF = typeof p['commentField'] === 'string' ? p['commentField'] : undefined;
    const statusF = typeof p['statusField'] === 'string' ? p['statusField'] : undefined;
    const mapExpr = `(Array.isArray(${boundExpr}) ? ${boundExpr} : []).map((row: Record<string, unknown>) => ({ id: String(row[${JSON.stringify(idF)}] ?? ''), action: String(row[${JSON.stringify(actF)}] ?? ''), timestamp: String(row[${JSON.stringify(tsF)}] ?? ''), actor: { name: String(${actorF ? `row[${JSON.stringify(actorF)}] ?? 'System'` : "'System'"}) }${targetF ? `, target: String(row[${JSON.stringify(targetF)}] ?? '')` : ''}${commentF ? `, comment: String(row[${JSON.stringify(commentF)}] ?? '')` : ''}${statusF ? `, status: String(row[${JSON.stringify(statusF)}] ?? '')` : ''} }))`;
    lines.push(
      `${innerIndent}  <ActivityFeed title=${JSON.stringify(title)} allowComment={false} activities={${mapExpr}} />`,
    );
  } else if (widget.type === 'svar-data-grid') {
    const cols = Array.isArray(p['columns'])
      ? p['columns']
          .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
          .map((c) => ({
            id: String(c['id'] ?? c['field'] ?? 'id'),
            header: String(c['header'] ?? c['label'] ?? c['field'] ?? 'ID'),
            ...(typeof c['width'] === 'number' ? { width: c['width'] } : {}),
            ...(typeof c['sortable'] === 'boolean' ? { sort: c['sortable'] } : {}),
          }))
      : [];
    lines.push(
      `${innerIndent}  <Card.Root data-surface-widget="svar-data-grid"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><SvarDataGrid columns={${JSON.stringify(cols)}} data={Array.isArray(${boundExpr}) ? ${boundExpr} : []} /></Card.Content></Card.Root>`,
    );
  } else if (widget.type === 'resource-table' || widget.type === 'table') {
    const srcResource = widget.binding
      ? (ctx.sourceVars.get(widget.binding.sourceId)?.source.resource ?? 'records')
      : 'records';
    const cols = Array.isArray(p['columns'])
      ? p['columns'].map((c) => {
          if (typeof c === 'string') return { key: c, label: c, type: 'text' };
          const obj = (c ?? {}) as Record<string, unknown>;
          return {
            key: String(obj['field'] ?? obj['key'] ?? 'id'),
            label: String(obj['label'] ?? obj['header'] ?? obj['field'] ?? 'ID'),
            type: String(obj['format'] ?? 'text'),
          };
        })
      : [];
    const emptyAttr = typeof p['emptyLabel'] === 'string' ? ` emptyTitle=${JSON.stringify(p['emptyLabel'])}` : '';
    lines.push(
      `${innerIndent}  <AutoTable resourceName=${JSON.stringify(srcResource)} syncWithLocation={false} fieldDefs={${JSON.stringify(cols)}} dataSource={Array.isArray(${boundExpr}) ? ${boundExpr} : []}${emptyAttr} />`,
    );
  } else if (CHART_WIDGET_TYPES.has(widget.type)) {
    const chartKind = widget.type.replace(/-chart$/u, '');
    const chartAttrs = buildChartPropsAttributes(p, boundExpr, widget.type);
    lines.push(
      `${innerIndent}  <Card.Root><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><Chart type=${JSON.stringify(chartKind)} ${chartAttrs} /></Card.Content></Card.Root>`,
    );
  } else if (widget.type === 'tabs-container' && Array.isArray(p['tabs'])) {
    lines.push(
      `${innerIndent}  <Card.Root><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content>`,
    );
    lines.push(`${innerIndent}    <div class="surface-tabs-bar mb-3 flex flex-wrap gap-2" role="tablist">`);
    for (const tab of p['tabs']) {
      if (!tab || typeof tab !== 'object') continue;
      const tObj = tab as Record<string, unknown>;
      const tKey = String(tObj['key'] ?? 'tab');
      const tLabel = String(tObj['label'] ?? tKey);
      lines.push(
        `${innerIndent}      <button type="button" role="tab" aria-selected={activeTabs[${JSON.stringify(widget.id)}] === ${JSON.stringify(tKey)}} onclick={() => { activeTabs[${JSON.stringify(widget.id)}] = ${JSON.stringify(tKey)}; }}>${escapeSvelteText(tLabel)}</button>`,
      );
    }
    lines.push(`${innerIndent}    </div>`);
    for (const tab of p['tabs']) {
      if (!tab || typeof tab !== 'object') continue;
      const tObj = tab as Record<string, unknown>;
      const tKey = String(tObj['key'] ?? 'tab');
      const childIds = Array.isArray(tObj['widgetIds'])
        ? (tObj['widgetIds'] as unknown[]).filter((x): x is string => typeof x === 'string')
        : [];
      lines.push(`${innerIndent}    {#if activeTabs[${JSON.stringify(widget.id)}] === ${JSON.stringify(tKey)}}`);
      if (typeof tObj['summary'] === 'string') {
        lines.push(`${innerIndent}      <p class="surface-tab-summary">${escapeSvelteText(tObj['summary'])}</p>`);
      }
      lines.push(`${innerIndent}      <div class="surface-grid grid grid-cols-12 gap-4">`);
      for (const cid of childIds) {
        const childWidget = ctx.widgetsById.get(cid);
        if (childWidget) {
          lines.push(renderSurfaceWidgetMarkup(childWidget, `${innerIndent}        `, depth + 1, ctx));
        }
      }
      lines.push(`${innerIndent}      </div>`);
      lines.push(`${innerIndent}    {/if}`);
    }
    lines.push(`${innerIndent}  </Card.Content></Card.Root>`);
  } else if (widget.type === 'split-container') {
    const leftIds = Array.isArray(p['leftWidgetIds'])
      ? (p['leftWidgetIds'] as unknown[]).filter((x): x is string => typeof x === 'string')
      : [];
    const rightIds = Array.isArray(p['rightWidgetIds'])
      ? (p['rightWidgetIds'] as unknown[]).filter((x): x is string => typeof x === 'string')
      : [];
    const ratioAttr = typeof p['ratio'] === 'string' ? ` data-split-ratio=${JSON.stringify(p['ratio'])}` : '';
    lines.push(`${innerIndent}  <div class="surface-split grid grid-cols-1 gap-4 md:grid-cols-2"${ratioAttr}>`);
    lines.push(`${innerIndent}    <div class="surface-grid grid grid-cols-12 gap-4">`);
    if (typeof p['leftTitle'] === 'string') {
      lines.push(`${innerIndent}      <h4 class="surface-pane-title col-span-12 m-0 text-sm font-semibold">${escapeSvelteText(p['leftTitle'])}</h4>`);
    }
    for (const cid of leftIds) {
      const cw = ctx.widgetsById.get(cid);
      if (cw) lines.push(renderSurfaceWidgetMarkup(cw, `${innerIndent}      `, depth + 1, ctx));
    }
    lines.push(`${innerIndent}    </div>`);
    lines.push(`${innerIndent}    <div class="surface-grid grid grid-cols-12 gap-4">`);
    if (typeof p['rightTitle'] === 'string') {
      lines.push(`${innerIndent}      <h4 class="surface-pane-title col-span-12 m-0 text-sm font-semibold">${escapeSvelteText(p['rightTitle'])}</h4>`);
    }
    for (const cid of rightIds) {
      const cw = ctx.widgetsById.get(cid);
      if (cw) lines.push(renderSurfaceWidgetMarkup(cw, `${innerIndent}      `, depth + 1, ctx));
    }
    lines.push(`${innerIndent}    </div>`);
    lines.push(`${innerIndent}  </div>`);
  } else if (widget.type === 'collapse-container' && Array.isArray(p['panels'])) {
    const isAccordion = p['accordion'] === true;
    const defaultOpenKeys = Array.isArray(p['defaultOpenKeys'])
      ? new Set((p['defaultOpenKeys'] as unknown[]).filter((x): x is string => typeof x === 'string'))
      : null;
    const groupNameAttr = isAccordion ? ` name=${JSON.stringify(`accordion-${widget.id}`)}` : '';
    lines.push(`${innerIndent}  <Card.Root><Card.Content>`);
    let panelIdx = 0;
    for (const pan of p['panels']) {
      if (!pan || typeof pan !== 'object') continue;
      const pObj = pan as Record<string, unknown>;
      const pKey = String(pObj['key'] ?? `panel-${panelIdx}`);
      const pTitle = String(pObj['title'] ?? pKey);
      const isOpen = defaultOpenKeys ? defaultOpenKeys.has(pKey) : isAccordion ? panelIdx === 0 : true;
      const openAttr = isOpen ? ' open' : '';
      const childIds = Array.isArray(pObj['widgetIds'])
        ? (pObj['widgetIds'] as unknown[]).filter((x): x is string => typeof x === 'string')
        : [];
      lines.push(
        `${innerIndent}    <details class="surface-collapse-details [&::details-content]:overflow-clip [&::details-content]:[transition:block-size_180ms_ease,content-visibility_180ms_allow-discrete]" style="interpolate-size: allow-keywords;"${groupNameAttr}${openAttr}><summary>${escapeSvelteText(pTitle)}</summary><div class="surface-grid grid grid-cols-12 gap-4">`,
      );
      if (typeof pObj['body'] === 'string') {
        lines.push(`${innerIndent}      <p class="surface-collapse-body">${escapeSvelteText(pObj['body'])}</p>`);
      }
      for (const cid of childIds) {
        const cw = ctx.widgetsById.get(cid);
        if (cw) lines.push(renderSurfaceWidgetMarkup(cw, `${innerIndent}      `, depth + 1, ctx));
      }
      lines.push(`${innerIndent}    </div></details>`);
      panelIdx += 1;
    }
    lines.push(`${innerIndent}  </Card.Content></Card.Root>`);
  } else if (widget.type === 'surface-form' || widget.type === 'resource-form') {
    const fields = Array.isArray(p['fields']) ? p['fields'] : [];
    const submitLabel = typeof p['submitLabel'] === 'string' ? p['submitLabel'] : 'Submit';
    const mutBinding = ctx.mutations[widget.id];
    const mutVar = ctx.mutationVarNames.get(widget.id);
    const submitActionParts = [
      'e.preventDefault();',
      `const payload = formDrafts[${JSON.stringify(widget.id)}] ?? {};`,
    ];
    if (mutBinding && mutVar) {
      if (mutBinding.operation === 'update') {
        submitActionParts.push(
          `${mutVar}.mutate({ id: ${JSON.stringify(mutBinding.recordId ?? '')}, values: payload });`,
        );
      } else {
        submitActionParts.push(`${mutVar}.mutate({ values: payload });`);
      }
    }
    submitActionParts.push(`onFormSubmit?.(${JSON.stringify(widget.id)}, payload);`);

    lines.push(
      `${innerIndent}  <Card.Root><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content>`,
    );
    lines.push(`${innerIndent}    <form onsubmit={(e) => { ${submitActionParts.join(' ')} }}>`);
    for (const f of fields) {
      if (!f || typeof f !== 'object') continue;
      const fObj = f as Record<string, unknown>;
      const fName = String(fObj['name'] ?? 'field');
      const fLabel = String(fObj['label'] ?? fName);
      const fKind = String(fObj['kind'] ?? 'text');
      const reqAttr = fObj['required'] === true ? ' required' : '';
      const placeholderAttr =
        typeof fObj['placeholder'] === 'string' ? ` placeholder=${JSON.stringify(fObj['placeholder'])}` : '';

      if (fKind === 'select' && Array.isArray(fObj['options'])) {
        lines.push(`${innerIndent}      <label class="surface-form-row mb-3 flex flex-col gap-1 text-xs"><span>${escapeSvelteText(fLabel)}</span>`);
        lines.push(
          `${innerIndent}        <select class="h-8 rounded-[2px] border border-border bg-card px-2 text-xs text-foreground"${reqAttr} value={String((formDrafts[${JSON.stringify(widget.id)}] ?? {})[${JSON.stringify(fName)}] ?? '')} onchange={(ev) => { formDrafts = { ...formDrafts, [${JSON.stringify(widget.id)}]: { ...(formDrafts[${JSON.stringify(widget.id)}] ?? {}), [${JSON.stringify(fName)}]: (ev.currentTarget as HTMLSelectElement).value } }; }}>`,
        );
        for (const opt of fObj['options']) {
          if (!opt || typeof opt !== 'object') continue;
          const oObj = opt as Record<string, unknown>;
          lines.push(
            `${innerIndent}          <option value=${JSON.stringify(String(oObj['value'] ?? ''))}>${escapeSvelteText(String(oObj['label'] ?? oObj['value'] ?? ''))}</option>`,
          );
        }
        lines.push(`${innerIndent}        </select></label>`);
      } else if (fKind === 'boolean') {
        lines.push(
          `${innerIndent}      <label class="surface-form-row surface-form-row--inline mb-3 flex flex-row items-center gap-2 text-xs"><input type="checkbox" checked={Boolean((formDrafts[${JSON.stringify(widget.id)}] ?? {})[${JSON.stringify(fName)}])} onchange={(ev) => { formDrafts = { ...formDrafts, [${JSON.stringify(widget.id)}]: { ...(formDrafts[${JSON.stringify(widget.id)}] ?? {}), [${JSON.stringify(fName)}]: (ev.currentTarget as HTMLInputElement).checked } }; }} /><span>${escapeSvelteText(fLabel)}</span></label>`,
        );
      } else {
        const inputTypeAttr = fKind === 'number' ? ' type="number"' : '';
        lines.push(
          `${innerIndent}      <label class="surface-form-row mb-3 flex flex-col gap-1 text-xs"><span>${escapeSvelteText(fLabel)}</span><Input${inputTypeAttr}${reqAttr}${placeholderAttr} value={String((formDrafts[${JSON.stringify(widget.id)}] ?? {})[${JSON.stringify(fName)}] ?? '')} oninput={(ev) => { formDrafts = { ...formDrafts, [${JSON.stringify(widget.id)}]: { ...(formDrafts[${JSON.stringify(widget.id)}] ?? {}), [${JSON.stringify(fName)}]: ${fKind === 'number' ? 'Number((ev.currentTarget as HTMLInputElement).value)' : '(ev.currentTarget as HTMLInputElement).value'} } }; }} /></label>`,
        );
      }
    }
    lines.push(`${innerIndent}      <Button type="submit">${escapeSvelteText(submitLabel)}</Button>`);
    lines.push(`${innerIndent}    </form>`);
    lines.push(`${innerIndent}  </Card.Content></Card.Root>`);
  } else if (widget.type === 'stack-container' && Array.isArray(p['widgetIds'])) {
    const childIds = (p['widgetIds'] as unknown[]).filter((x): x is string => typeof x === 'string');
    const dir = typeof p['direction'] === 'string' ? p['direction'] : 'column';
    lines.push(`${innerIndent}  <div class="surface-stack" data-direction=${JSON.stringify(dir)}>`);
    if (typeof p['title'] === 'string' && p['title'].length > 0) {
      lines.push(`${innerIndent}    <h4 class="surface-pane-title">${escapeSvelteText(p['title'])}</h4>`);
    }
    for (const cid of childIds) {
      const childW = ctx.widgetsById.get(cid);
      if (childW) lines.push(renderSurfaceWidgetMarkup(childW, `${innerIndent}    `, depth + 1, ctx));
    }
    lines.push(`${innerIndent}  </div>`);
  } else if (widget.type === 'carousel-deck') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="carousel-deck"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><div class="surface-carousel-deck" role="region" aria-label=${JSON.stringify(title)}>`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      const slideTitle = String(item['title'] ?? 'Slide');
      const badge = typeof item['badge'] === 'string' ? `<span class="surface-carousel-badge">${escapeSvelteText(item['badge'])}</span>` : '';
      const sub = typeof item['subtitle'] === 'string' ? `<p class="surface-carousel-sub">${escapeSvelteText(item['subtitle'])}</p>` : '';
      const meta = typeof item['meta'] === 'string' ? `<small class="surface-carousel-meta">${escapeSvelteText(item['meta'])}</small>` : '';
      lines.push(`${innerIndent}    <article class="surface-carousel-slide">${badge}<h5>${escapeSvelteText(slideTitle)}</h5>${sub}${meta}</article>`);
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
  } else if (widget.type === 'code-block') {
    const lang = typeof p['language'] === 'string' ? p['language'] : 'text';
    const rawCode = typeof p['code'] === 'string' ? p['code'] : '';
    const headerLabel = typeof p['filename'] === 'string' ? p['filename'] : typeof p['title'] === 'string' ? p['title'] : lang;
    const formattedCode = p['showLineNumbers'] === true ? rawCode.split(/\r?\n/u).map((line, i) => `${String(i + 1).padStart(2, ' ')} | ${line}`).join('\n') : rawCode;
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="code-block" data-language=${JSON.stringify(lang)}><Card.Header><Card.Title>${escapeSvelteText(headerLabel)}</Card.Title></Card.Header><Card.Content><pre class="surface-code-pre"><code>${escapeSvelteText(formattedCode)}</code></pre></Card.Content></Card.Root>`);
  } else if (widget.type === 'markdown-block') {
    const mdContent = typeof p['content'] === 'string' ? p['content'] : '';
    const paragraphs = mdContent.split(/\r?\n\r?\n/u).map((blk) => blk.trim()).filter(Boolean).map((blk) => `<p>${escapeSvelteText(blk)}</p>`).join('');
    const headerHtml = typeof p['title'] === 'string' && p['title'].length > 0 ? `<Card.Header><Card.Title>${escapeSvelteText(p['title'])}</Card.Title></Card.Header>` : '';
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="markdown-block">${headerHtml}<Card.Content><div class="surface-markdown-prose">${paragraphs}</div></Card.Content></Card.Root>`);
  } else if (widget.type === 'image-gallery') {
    const images = Array.isArray(p['images']) ? p['images'] : [];
    const headerHtml = typeof p['title'] === 'string' && p['title'].length > 0 ? `<Card.Header><Card.Title>${escapeSvelteText(p['title'])}</Card.Title></Card.Header>` : '';
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="image-gallery">${headerHtml}<Card.Content><div class="surface-image-gallery">`);
    for (const rawImg of images) {
      if (!rawImg || typeof rawImg !== 'object') continue;
      const img = rawImg as Record<string, unknown>;
      const alt = String(img['alt'] ?? 'Image');
      const rawSrc = typeof img['url'] === 'string' ? img['url'] : typeof img['src'] === 'string' ? img['src'] : typeof img['image'] === 'string' ? img['image'] : '';
      const safeSrc = /^https?:\/\/|^\//iu.test(rawSrc) ? rawSrc : '';
      const mediaTag = safeSrc ? `<img src=${JSON.stringify(safeSrc)} alt=${JSON.stringify(alt)} loading="lazy" />` : `<div class="surface-image-placeholder" role="img" aria-label=${JSON.stringify(alt)}>${escapeSvelteText(alt)}</div>`;
      const captionTag = typeof img['caption'] === 'string' ? `<figcaption>${escapeSvelteText(img['caption'])}</figcaption>` : '';
      lines.push(`${innerIndent}    <figure class="surface-gallery-item">${mediaTag}${captionTag}</figure>`);
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
  } else if (widget.type === 'description-list') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    const cols = typeof p['columns'] === 'number' ? Math.min(3, Math.max(1, Math.trunc(p['columns']))) : 2;
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="description-list"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><dl class="grid gap-3 sm:grid-cols-${cols}">`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      const lbl = escapeSvelteText(String(item['label'] ?? ''));
      const val = escapeSvelteText(String(item['value'] ?? '—'));
      const badge = typeof item['badge'] === 'string' ? ` <span class="surface-desc-badge">${escapeSvelteText(item['badge'])}</span>` : '';
      lines.push(`${innerIndent}    <div><dt class="text-xs text-muted-foreground">${lbl}</dt><dd class="text-sm font-medium">${val}${badge}</dd></div>`);
    }
    lines.push(`${innerIndent}  </dl></Card.Content></Card.Root>`);
  } else if (widget.type === 'stat-group') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="stat-group"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><div class="grid gap-3 sm:grid-cols-3">`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      const lbl = escapeSvelteText(String(item['label'] ?? ''));
      const val = escapeSvelteText(String(item['value'] ?? '—'));
      const delta = typeof item['delta'] === 'string' ? ` <small>${escapeSvelteText(item['delta'])}</small>` : '';
      lines.push(`${innerIndent}    <div class="flex flex-col"><span class="text-xs text-muted-foreground">${lbl}</span><strong class="text-lg tabular-nums">${val}${delta}</strong></div>`);
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
  } else if (widget.type === 'conversion-funnel') {
    const stages = Array.isArray(p['stages']) ? p['stages'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="conversion-funnel"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><div class="flex flex-col gap-2">`);
    for (const rawStage of stages) {
      if (!rawStage || typeof rawStage !== 'object') continue;
      const st = rawStage as Record<string, unknown>;
      lines.push(`${innerIndent}    <div class="flex items-center justify-between text-xs"><span>${escapeSvelteText(String(st['stage'] ?? ''))}</span><strong>${escapeSvelteText(String(st['value'] ?? 0))}</strong></div>`);
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
  } else if (widget.type === 'progress-list') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="progress-list"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><div class="flex flex-col gap-2">`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      const val = typeof item['value'] === 'number' ? item['value'] : 0;
      const max = typeof item['max'] === 'number' && item['max'] > 0 ? item['max'] : 100;
      const pct = Math.max(0, Math.min(100, Math.round((val / max) * 100)));
      lines.push(`${innerIndent}    <div class="flex items-center justify-between text-xs"><span>${escapeSvelteText(String(item['label'] ?? ''))}</span><span>${pct}%</span></div>`);
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
  } else if (widget.type === 'segmented-filter' || widget.type === 'filter-pills') {
    const opts = Array.isArray(p['options']) ? p['options'] : [];
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'filter';
    lines.push(`${innerIndent}  <Card.Root data-surface-widget=${JSON.stringify(widget.type)}><Card.Content><div class="flex flex-wrap items-center gap-1.5" role="group" aria-label=${JSON.stringify(title)}>`);
    for (const rawOpt of opts) {
      if (!rawOpt || typeof rawOpt !== 'object') continue;
      const opt = rawOpt as Record<string, unknown>;
      const val = typeof opt['value'] === 'number' ? opt['value'] : String(opt['value'] ?? '');
      lines.push(`${innerIndent}    <Button type="button" variant="outline" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(val)}; }}>${escapeSvelteText(String(opt['label'] ?? val))}</Button>`);
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
  } else if (widget.type === 'ranked-list') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="ranked-list"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ol class="flex flex-col gap-2">`);
    let rIdx = 1;
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      lines.push(`${innerIndent}    <li class="flex items-center justify-between text-xs"><span>#${rIdx} ${escapeSvelteText(String(item['label'] ?? ''))}</span><strong>${escapeSvelteText(String(item['formattedValue'] ?? item['value'] ?? 0))}</strong></li>`);
      rIdx += 1;
    }
    lines.push(`${innerIndent}  </ol></Card.Content></Card.Root>`);
  } else if (widget.type === 'status-timeline') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="status-timeline"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ol class="flex flex-col gap-2">`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      const tStr = typeof item['time'] === 'string' ? ` (${escapeSvelteText(item['time'])})` : '';
      lines.push(`${innerIndent}    <li class="text-xs"><strong>${escapeSvelteText(String(item['title'] ?? ''))}</strong>${tStr}</li>`);
    }
    lines.push(`${innerIndent}  </ol></Card.Content></Card.Root>`);
  } else if (widget.type === 'alert-banner') {
    const desc = typeof p['description'] === 'string' ? p['description'] : '';
    lines.push(`${innerIndent}  <div data-surface-widget="alert-banner" class="rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-xs"><strong>${escapeSvelteText(title)}</strong>${desc ? ` <span class="text-muted-foreground">${escapeSvelteText(desc)}</span>` : ''}</div>`);
  } else if (widget.type === 'tag-group') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="tag-group"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><div class="flex flex-wrap gap-1.5">`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      lines.push(`${innerIndent}    <span class="rounded-[2px] bg-muted px-2 py-0.5 text-xs">${escapeSvelteText(String(item['label'] ?? ''))}</span>`);
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
  } else if (widget.type === 'checklist-card') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="checklist-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1.5">`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      const mark = item['checked'] === true ? '[x]' : '[ ]';
      lines.push(`${innerIndent}    <li class="text-xs">${mark} ${escapeSvelteText(String(item['label'] ?? ''))}</li>`);
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
  } else if (widget.type === 'empty-placeholder') {
    const desc = typeof p['description'] === 'string' ? p['description'] : '';
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="empty-placeholder"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header>${desc ? `<Card.Content><p class="text-xs text-muted-foreground">${escapeSvelteText(desc)}</p></Card.Content>` : ''}</Card.Root>`);
  } else if (widget.type === 'action-bar') {
    const acts = Array.isArray(p['actions']) ? p['actions'] : [];
    lines.push(`${innerIndent}  <div data-surface-widget="action-bar" class="flex flex-wrap items-center gap-1.5 rounded-[4px] border border-border bg-card px-3.5 py-2.5">`);
    for (const rawAct of acts) {
      if (!rawAct || typeof rawAct !== 'object') continue;
      const act = rawAct as Record<string, unknown>;
      lines.push(`${innerIndent}    <button type="button" class="rounded-[2px] border border-border px-2.5 py-1 text-xs">${escapeSvelteText(String(act['label'] ?? ''))}</button>`);
    }
    lines.push(`${innerIndent}  </div>`);
  } else if (widget.type === 'metric-diff') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="metric-diff"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><div class="grid gap-2">`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      lines.push(`${innerIndent}    <div class="text-xs tabular-nums"><strong>${escapeSvelteText(String(item['label'] ?? ''))}</strong>: ${escapeSvelteText(String(item['before'] ?? ''))} -&gt; ${escapeSvelteText(String(item['after'] ?? ''))}</div>`);
    }
    lines.push(`${innerIndent}  </div></Card.Content></Card.Root>`);
  } else if (widget.type === 'step-tracker') {
    const steps = Array.isArray(p['steps']) ? p['steps'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="step-tracker"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ol class="flex flex-col gap-1.5">`);
    for (const rawStep of steps) {
      if (!rawStep || typeof rawStep !== 'object') continue;
      const st = rawStep as Record<string, unknown>;
      lines.push(`${innerIndent}    <li class="text-xs">${escapeSvelteText(String(st['label'] ?? ''))}</li>`);
    }
    lines.push(`${innerIndent}  </ol></Card.Content></Card.Root>`);
  } else if (widget.type === 'quote-callout') {
    const quote = typeof p['quote'] === 'string' ? p['quote'] : '';
    lines.push(`${innerIndent}  <figure data-surface-widget="quote-callout" class="rounded-[2px] border border-border border-s-2 border-s-primary px-3.5 py-2.5 text-xs"><blockquote>${escapeSvelteText(quote)}</blockquote></figure>`);
  } else if (widget.type === 'search-box') {
    const ph = typeof p['placeholder'] === 'string' ? p['placeholder'] : 'Search…';
    lines.push(`${innerIndent}  <div data-surface-widget="search-box" class="rounded-[2px] bg-muted px-2.5 py-1.5 text-xs"><input type="search" placeholder=${JSON.stringify(ph)} class="w-full bg-transparent outline-none" /></div>`);
  } else if (widget.type === 'toggle-card') {
    const lbl = typeof p['label'] === 'string' ? p['label'] : title;
    lines.push(`${innerIndent}  <div data-surface-widget="toggle-card" class="flex items-center justify-between rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-xs"><span>${escapeSvelteText(lbl)}</span></div>`);
  } else if (widget.type === 'code-diff') {
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="code-diff"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header></Card.Root>`);
  } else if (widget.type === 'tree-outline') {
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="tree-outline"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header></Card.Root>`);
  } else if (widget.type === 'range-filter') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'range';
    const minVal = typeof p['min'] === 'number' ? p['min'] : 0;
    const maxVal = typeof p['max'] === 'number' ? p['max'] : 100;
    lines.push(`${innerIndent}  <div data-surface-widget="range-filter" class="flex items-center justify-between gap-2 rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-xs"><span>${escapeSvelteText(title)}</span><input type="range" min={${minVal}} max={${maxVal}} oninput={(ev) => { params[${JSON.stringify(paramKey)}] = Number((ev.currentTarget as HTMLInputElement).value); }} /></div>`);
  } else if (widget.type === 'key-value-grid') {
    const items = Array.isArray(p['items']) ? p['items'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="key-value-grid"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><dl class="grid gap-2 sm:grid-cols-2">`);
    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      lines.push(`${innerIndent}    <div class="rounded-[2px] border border-border px-2.5 py-1.5 text-xs"><dt class="text-muted-foreground">${escapeSvelteText(String(item['key'] ?? ''))}</dt><dd class="font-medium">${escapeSvelteText(String(item['value'] ?? '—'))}</dd></div>`);
    }
    lines.push(`${innerIndent}  </dl></Card.Content></Card.Root>`);
  } else if (widget.type === 'status-matrix') {
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="status-matrix"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header></Card.Root>`);
  } else if (widget.type === 'command-snippet') {
    const cmd = typeof p['command'] === 'string' ? p['command'] : '';
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="command-snippet"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><pre class="rounded-[2px] bg-muted px-3 py-2 font-mono text-xs"><code>${escapeSvelteText(cmd)}</code></pre></Card.Content></Card.Root>`);
  } else if (widget.type === 'select-filter') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'filter';
    const opts = Array.isArray(p['options']) ? p['options'] : [];
    lines.push(`${innerIndent}  <label data-surface-widget="select-filter" class="flex flex-col gap-1.5 rounded-[4px] border border-border bg-card px-3.5 py-3 text-xs"><span class="font-semibold">${escapeSvelteText(title)}</span><select class="h-8 rounded-[2px] bg-muted px-2" onchange={(ev) => { params[${JSON.stringify(paramKey)}] = (ev.currentTarget as HTMLSelectElement).value; }}>`);
    for (const rawOpt of opts) {
      if (!rawOpt || typeof rawOpt !== 'object') continue;
      const opt = rawOpt as Record<string, unknown>;
      lines.push(`${innerIndent}    <option value=${JSON.stringify(String(opt['value'] ?? ''))}>${escapeSvelteText(String(opt['label'] ?? opt['value'] ?? ''))}</option>`);
    }
    lines.push(`${innerIndent}  </select></label>`);
  } else if (widget.type === 'log-stream') {
    const entries = Array.isArray(p['entries']) ? p['entries'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="log-stream"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`);
    for (const rawEntry of entries) {
      if (!rawEntry || typeof rawEntry !== 'object') continue;
      const en = rawEntry as Record<string, unknown>;
      lines.push(`${innerIndent}    <li>[${escapeSvelteText(String(en['level'] ?? 'info'))}] ${escapeSvelteText(String(en['timestamp'] ?? ''))} ${escapeSvelteText(String(en['message'] ?? ''))}</li>`);
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
  } else if (widget.type === 'score-gauge') {
    const val = typeof p['value'] === 'number' ? p['value'] : 0;
    const unit = typeof p['unit'] === 'string' ? p['unit'] : '';
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="score-gauge"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><strong class="text-lg font-bold tabular-nums">${escapeSvelteText(`${val}${unit}`)}</strong></Card.Content></Card.Root>`);
  } else if (widget.type === 'property-card') {
    const fields = Array.isArray(p['fields']) ? p['fields'] : [];
    lines.push(`${innerIndent}  <Card.Root data-surface-widget="property-card"><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header><Card.Content><dl class="grid gap-2 sm:grid-cols-2">`);
    for (const rawFld of fields) {
      if (!rawFld || typeof rawFld !== 'object') continue;
      const fld = rawFld as Record<string, unknown>;
      lines.push(`${innerIndent}    <div class="text-xs"><dt class="text-muted-foreground">${escapeSvelteText(String(fld['label'] ?? ''))}</dt><dd class="font-medium">${escapeSvelteText(String(fld['value'] ?? '—'))}</dd></div>`);
    }
    lines.push(`${innerIndent}  </dl></Card.Content></Card.Root>`);
  } else {
    const extraLines =
      renderIncidentGovernanceWidgetMarkup(widget, innerIndent, title) ??
      renderFinOpsTraceWidgetMarkup(widget, innerIndent, title) ??
      renderOpsCohortTopologyWidgetMarkup(widget, innerIndent, title) ??
      renderPivotCheckCascaderSlaWidgetMarkup(widget, innerIndent, title) ??
      renderGanttTransferDiffPermissionWidgetMarkup(widget, innerIndent, title) ??
      renderRolloutSchemaCostBreadcrumbWidgetMarkup(widget, innerIndent, title) ??
      renderTimelineAuditRateLimitEnvWidgetMarkup(widget, innerIndent, title) ??
      renderKanbanPostmortemFlagApiWidgetMarkup(widget, innerIndent, title) ??
      renderWebhookSecretQueueComplianceWidgetMarkup(widget, innerIndent, title) ??
      renderCertCronMigrationRiskWidgetMarkup(widget, innerIndent, title) ??
      renderTenantBackupDnsAbTestWidgetMarkup(widget, innerIndent, title) ??
      renderSsoPoolReplicaFinOpsWidgetMarkup(widget, innerIndent, title) ??
      renderK8sCdnLineageRlsWidgetMarkup(widget, innerIndent, title);
    if (extraLines) {
      lines.push(...extraLines);
    } else {
      lines.push(
        `${innerIndent}  <Card.Root><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header></Card.Root>`,
      );
    }
  }

  lines.push(`${innerIndent}</div>`);
  if (widget.visibleWhen) {
    lines.push(`${indent}{/if}`);
  }
  return lines.filter(Boolean).join('\n');
}
