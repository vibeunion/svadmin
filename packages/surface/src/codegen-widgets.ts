/**
 * `@svadmin/surface/codegen` 组件级无损标记与数据源响应式代码发射辅助模块。
 *
 * 完整覆盖 `SurfaceCatalog` 全部 16+ 组件（含 `resource-detail`、`activity-feed`、`svar-data-grid`、
 * 7 类统计图表完整字段映射、W3C Open UI 原生互斥 `<details name>` 折叠组、受控表单字段类型与 DataProvider Mutation）。
 */
import type { SurfaceMutationBinding } from './mutations.js';
import type { SurfaceParamBindingsSpec } from './reactive-params.js';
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

export function renderSurfaceWidgetMarkup(
  widget: SurfaceWidget,
  indent: string,
  depth: number,
  ctx: RenderWidgetContext,
): string {
  if (depth > 3) return '';
  const span = widget.placement?.columnSpan ?? 12;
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
    `${innerIndent}<div class="surface-cell surface-span-${span}" data-widget-id=${JSON.stringify(widget.id)}>`,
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
    lines.push(`${innerIndent}    <div class="surface-tabs-bar" role="tablist">`);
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
      lines.push(`${innerIndent}      <div class="surface-grid">`);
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
    lines.push(`${innerIndent}  <div class="surface-split"${ratioAttr}>`);
    lines.push(`${innerIndent}    <div class="surface-grid">`);
    if (typeof p['leftTitle'] === 'string') {
      lines.push(`${innerIndent}      <h4 class="surface-pane-title">${escapeSvelteText(p['leftTitle'])}</h4>`);
    }
    for (const cid of leftIds) {
      const cw = ctx.widgetsById.get(cid);
      if (cw) lines.push(renderSurfaceWidgetMarkup(cw, `${innerIndent}      `, depth + 1, ctx));
    }
    lines.push(`${innerIndent}    </div>`);
    lines.push(`${innerIndent}    <div class="surface-grid">`);
    if (typeof p['rightTitle'] === 'string') {
      lines.push(`${innerIndent}      <h4 class="surface-pane-title">${escapeSvelteText(p['rightTitle'])}</h4>`);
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
        `${innerIndent}    <details class="surface-collapse-details"${groupNameAttr}${openAttr}><summary>${escapeSvelteText(pTitle)}</summary><div class="surface-grid">`,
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
        lines.push(`${innerIndent}      <label class="surface-form-row"><span>${escapeSvelteText(fLabel)}</span>`);
        lines.push(
          `${innerIndent}        <select${reqAttr} value={String((formDrafts[${JSON.stringify(widget.id)}] ?? {})[${JSON.stringify(fName)}] ?? '')} onchange={(ev) => { formDrafts = { ...formDrafts, [${JSON.stringify(widget.id)}]: { ...(formDrafts[${JSON.stringify(widget.id)}] ?? {}), [${JSON.stringify(fName)}]: (ev.currentTarget as HTMLSelectElement).value } }; }}>`,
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
          `${innerIndent}      <label class="surface-form-row surface-form-row--inline"><input type="checkbox" checked={Boolean((formDrafts[${JSON.stringify(widget.id)}] ?? {})[${JSON.stringify(fName)}])} onchange={(ev) => { formDrafts = { ...formDrafts, [${JSON.stringify(widget.id)}]: { ...(formDrafts[${JSON.stringify(widget.id)}] ?? {}), [${JSON.stringify(fName)}]: (ev.currentTarget as HTMLInputElement).checked } }; }} /><span>${escapeSvelteText(fLabel)}</span></label>`,
        );
      } else {
        const inputTypeAttr = fKind === 'number' ? ' type="number"' : '';
        lines.push(
          `${innerIndent}      <label class="surface-form-row"><span>${escapeSvelteText(fLabel)}</span><Input${inputTypeAttr}${reqAttr}${placeholderAttr} value={String((formDrafts[${JSON.stringify(widget.id)}] ?? {})[${JSON.stringify(fName)}] ?? '')} oninput={(ev) => { formDrafts = { ...formDrafts, [${JSON.stringify(widget.id)}]: { ...(formDrafts[${JSON.stringify(widget.id)}] ?? {}), [${JSON.stringify(fName)}]: ${fKind === 'number' ? 'Number((ev.currentTarget as HTMLInputElement).value)' : '(ev.currentTarget as HTMLInputElement).value'} } }; }} /></label>`,
        );
      }
    }
    lines.push(`${innerIndent}      <Button type="submit">${escapeSvelteText(submitLabel)}</Button>`);
    lines.push(`${innerIndent}    </form>`);
    lines.push(`${innerIndent}  </Card.Content></Card.Root>`);
  } else {
    lines.push(
      `${innerIndent}  <Card.Root><Card.Header><Card.Title>${escapeSvelteText(title)}</Card.Title></Card.Header></Card.Root>`,
    );
  }

  lines.push(`${innerIndent}</div>`);
  if (widget.visibleWhen) {
    lines.push(`${indent}{/if}`);
  }
  return lines.filter(Boolean).join('\n');
}
