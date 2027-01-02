/**
 * `@svadmin/surface` — GPUI-safe Svelte 5 反向固化编译器（路线 A 静态代码生成）。
 *
 * 将 `SurfaceSpec` 编译为可同时运行于 `gpuix-svelte` 原生桌面窗口与 Web 浏览器的
 * 精简 Svelte 5 页面组件：
 * - 零 Tailwind 类名、零 `<table>` / `<select>`、零 `bind:value`；
 * - 全部布局采用 Flexbox + 显式 `px` / `%` 单位 + `var(--sv-gpui-*)` 令牌；
 * - 全部边框声明均显式包含 `border-width` / `border-style` / `border-color`；
 * - 不引入任何新版 `@svadmin/core` 独有运行时符号，保持对 `>=0.82.0 <0.97.0` 兼容。
 */
import type { SurfaceMutationBinding } from './mutations.js';
import type { SurfaceParamBindingsSpec } from './reactive-params.js';
import type {
  JsonObject,
  SurfaceDataSource,
  SurfaceSpec,
  SurfaceVisibilityCondition,
  SurfaceWidget,
} from './types.js';

export interface CompileSurfaceToGpuiOptions {
  /** 生成的组件类名（PascalCase），默认根据 `spec.surfaceId` 推导。 */
  readonly componentName?: string;
  /** 可选 `$params` 受控筛选参数定义。 */
  readonly paramBindings?: SurfaceParamBindingsSpec;
  /** 可选受控写回绑定（`widgetId -> SurfaceMutationBinding`）。 */
  readonly mutations?: Readonly<Record<string, SurfaceMutationBinding>>;
  /** 是否在顶部生成来源注释头，默认 `true`。 */
  readonly includeBanner?: boolean;
}

export interface CompiledSurfaceGpuiArtifact {
  readonly componentName: string;
  readonly fileName: string;
  readonly svelteCode: string;
  readonly requiredPackages: readonly string[];
  readonly widgetCount: number;
}

function toPascalCase(raw: string): string {
  const parts = raw
    .split(/[^A-Za-z0-9]+/u)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) return 'GeneratedGpuiSurface';
  const joined = parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return /^[0-9]/u.test(joined) ? `Surface${joined}` : joined;
}

function toSafeIdent(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_]+/gu, '_').replace(/^_+|_+$/gu, '');
  if (!cleaned) return prefix;
  return /^[0-9]/u.test(cleaned) ? `${prefix}_${cleaned}` : cleaned;
}

function escapeSvelteText(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

function readPropString(props: JsonObject, key: string, fallback = ''): string {
  const value = props[key];
  return typeof value === 'string' ? value : fallback;
}

function escapeInlineScriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/<\/script/giu, '<\\/script');
}

function sanitizeBannerText(raw: string): string {
  return raw.replace(/[\r\n]+/gu, ' ').replace(/<\/script/giu, '<\\/script');
}

function buildPointerExpr(rootExpr: string, pointer: string | undefined): string {
  if (!pointer || pointer === '') return rootExpr;
  if (!pointer.startsWith('/')) return 'undefined';
  const segments = pointer
    .slice(1)
    .split('/')
    .map((s) => s.replaceAll('~1', '/').replaceAll('~0', '~'));
  let expr = rootExpr;
  for (const seg of segments) {
    if (seg === '__proto__' || seg === 'prototype' || seg === 'constructor') {
      return 'undefined';
    }
    if (/^\d+$/u.test(seg)) {
      expr = `(${expr})?.[${seg}]`;
    } else if (/^[A-Za-z_$][A-Za-z0-9_$]*$/u.test(seg)) {
      expr = `(${expr})?.${seg}`;
    } else {
      expr = `(${expr})?.[${JSON.stringify(seg)}]`;
    }
  }
  return expr;
}

function buildVisibilityExpr(condition: SurfaceVisibilityCondition | undefined): string | null {
  if (!condition) return null;
  const target = `params[${JSON.stringify(condition.param)}]`;
  const val = JSON.stringify(condition.value ?? null);
  switch (condition.operator) {
    case 'truthy':
      return `Boolean(${target})`;
    case 'falsy':
      return `!${target}`;
    case 'eq':
      return `${target} === ${val}`;
    case 'neq':
      return `${target} !== ${val}`;
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const num = Number(condition.value);
      if (!Number.isFinite(num)) return 'false';
      const op = condition.operator === 'gt' ? '>' : condition.operator === 'gte' ? '>=' : condition.operator === 'lt' ? '<' : '<=';
      return `typeof ${target} === 'number' && ${target} ${op} ${num}`;
    }
    case 'in':
      return `Array.isArray(${val}) && ${val}.includes(${target})`;
    case 'notIn':
      return `!Array.isArray(${val}) || !${val}.includes(${target})`;
    default:
      return 'false';
  }
}

function spanWidthStyle(widget: SurfaceWidget): string {
  const span = widget.placement?.columnSpan ?? 12;
  const clamped = Math.max(1, Math.min(12, span));
  if (clamped >= 12) return 'width: 100%;';
  return `width: ${Math.round((clamped / 12) * 1000) / 10}%;`;
}

function extractStackChildIds(props: JsonObject): readonly string[] {
  const raw = Array.isArray(props['widgetIds']) ? props['widgetIds'] : props['children'];
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string');
}

function collectClaimedChildIds(spec: SurfaceSpec): Set<string> {
  const claimed = new Set<string>();
  for (const widget of spec.widgets) {
    if (widget.type === 'stack-container') {
      for (const id of extractStackChildIds(widget.props)) {
        claimed.add(id);
      }
    }
  }
  return claimed;
}

function extractColumns(props: JsonObject): readonly { key: string; label: string }[] {
  const raw = props['columns'];
  if (!Array.isArray(raw)) return [];
  const cols: { key: string; label: string }[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      cols.push({ key: item, label: item });
    } else if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
      const key = typeof item['key'] === 'string' ? item['key'] : item['field'];
      const label = item['label'];
      if (typeof key === 'string') {
        cols.push({ key, label: typeof label === 'string' ? label : key });
      }
    }
  }
  return cols;
}

function extractFields(props: JsonObject): readonly { key: string; label: string }[] {
  const raw = props['fields'];
  if (!Array.isArray(raw)) return [];
  const fields: { key: string; label: string }[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      fields.push({ key: item, label: item });
    } else if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
      const key = item['key'];
      const label = item['label'];
      if (typeof key === 'string') {
        fields.push({ key, label: typeof label === 'string' ? label : key });
      }
    }
  }
  return fields;
}

function buildSourceDecl(source: SurfaceDataSource, varName: string): string {
  if (source.type === 'resource-list') {
    const parts = [
      `resource: ${JSON.stringify(source.resource)}`,
      `pagination: { current: 1, pageSize: ${source.pageSize ?? 20} }`,
    ];
    if (source.sorters && source.sorters.length > 0) {
      parts.push(`sorters: ${JSON.stringify(source.sorters)}`);
    }
    if (source.filters && source.filters.length > 0) {
      parts.push(`filters: ${JSON.stringify(source.filters)}`);
    }
    return `  const ${varName} = useList({ ${parts.join(', ')} });`;
  }
  return `  const ${varName} = useOne({ resource: ${JSON.stringify(source.resource)}, id: ${JSON.stringify(source.recordId)} });`;
}

type GpuiSourceVarEntry = { readonly varName: string; readonly source: SurfaceDataSource };

function buildGpuiSourceBindingAccess(
  widget: SurfaceWidget,
  sourceVars: ReadonlyMap<string, GpuiSourceVarEntry>,
): string | undefined {
  if (!widget.binding) return undefined;
  const entry = sourceVars.get(widget.binding.sourceId);
  if (!entry) return undefined;
  const ptr = widget.binding.pointer?.trim() ?? '';
  if (entry.source.type === 'resource-list') {
    const envelope = `{ items: ${entry.varName}.data ?? [], data: ${entry.varName}.data ?? [], total: ${entry.varName}.total ?? 0 }`;
    if (!ptr || ptr === '/') return envelope;
    if (ptr === '/items' || ptr === '/data') return `(${entry.varName}.data ?? [])`;
    if (ptr === '/total') return `(${entry.varName}.total ?? 0)`;
    return buildPointerExpr(envelope, ptr);
  }
  if (!ptr || ptr === '/' || ptr === '/data') return `${entry.varName}.data`;
  return buildPointerExpr(`${entry.varName}.data`, ptr);
}

function renderGpuiWidget(
  widget: SurfaceWidget,
  indent: string,
  depth: number,
  visited: readonly string[],
  widgetsById: ReadonlyMap<string, SurfaceWidget>,
  sourceVars: ReadonlyMap<string, GpuiSourceVarEntry>,
): string {
  if (depth > 6 || visited.includes(widget.id)) return '';
  const visExpr = buildVisibilityExpr(widget.visibleWhen);
  const innerIndent = visExpr ? `${indent}  ` : indent;
  const boundExpr = buildGpuiSourceBindingAccess(widget, sourceVars);
  const widthAttr = `style=${JSON.stringify(spanWidthStyle(widget))}`;

  let body: string;
  if (widget.type === 'stack-container') {
    const dir = readPropString(widget.props, 'direction', 'column') === 'row' ? 'row' : 'column';
    const title = readPropString(widget.props, 'title');
    const childLines = extractStackChildIds(widget.props)
      .map((id) => widgetsById.get(id))
      .filter((child): child is SurfaceWidget => child !== undefined)
      .map((child) =>
        renderGpuiWidget(child, `${innerIndent}  `, depth + 1, [...visited, widget.id], widgetsById, sourceVars),
      )
      .filter((chunk) => chunk.length > 0);
    body = [
      `${innerIndent}<div class="gpui-card ${dir === 'row' ? 'gpui-stack-row' : 'gpui-stack-col'}" ${widthAttr} data-svadmin-component="SurfaceStack" data-testid=${JSON.stringify(`gpui-surface-${widget.id}`)}>`,
      ...(title ? [`${innerIndent}  <div class="gpui-card-title">${escapeSvelteText(title)}</div>`] : []),
      ...childLines,
      `${innerIndent}</div>`,
    ].join('\n');
  } else if (widget.type === 'metric') {
    const label = readPropString(widget.props, 'label', readPropString(widget.props, 'title', widget.id));
    const fallbackVal = widget.props['value'];
    const valExpr = boundExpr
      ? `String(${boundExpr} ?? '—')`
      : JSON.stringify(fallbackVal === undefined || fallbackVal === null ? '—' : String(fallbackVal));
    body = [
      `${innerIndent}<div class="gpui-card gpui-metric" ${widthAttr} data-svadmin-component="SurfaceMetric" data-testid=${JSON.stringify(`gpui-surface-${widget.id}`)}>`,
      `${innerIndent}  <div class="gpui-metric-label">${escapeSvelteText(label)}</div>`,
      `${innerIndent}  <div class="gpui-metric-value">{${valExpr}}</div>`,
      `${innerIndent}</div>`,
    ].join('\n');
  } else if (widget.type === 'data-table' || widget.type === 'resource-table') {
    const title = readPropString(widget.props, 'title', widget.id);
    const cols = extractColumns(widget.props);
    const rowsExpr = boundExpr ? `(Array.isArray(${boundExpr}) ? ${boundExpr} : (${boundExpr}?.data ?? []))` : '[]';
    const headerCells = cols.length > 0
      ? cols.map((col) => `${innerIndent}    <div class="gpui-cell gpui-head-text">${escapeSvelteText(col.label)}</div>`).join('\n')
      : `${innerIndent}    <div class="gpui-cell gpui-head-text">Record</div>`;
    const rowCells = cols.length > 0
      ? cols.map((col) => `${innerIndent}      <div class="gpui-cell gpui-body-text">{String(row?.[${JSON.stringify(col.key)}] ?? '—')}</div>`).join('\n')
      : `${innerIndent}      <div class="gpui-cell gpui-body-text">{JSON.stringify(row)}</div>`;
    body = [
      `${innerIndent}<div class="gpui-card" ${widthAttr} data-svadmin-component="SurfaceTable" data-testid=${JSON.stringify(`gpui-surface-${widget.id}`)}>`,
      `${innerIndent}  <div class="gpui-card-title">${escapeSvelteText(title)}</div>`,
      `${innerIndent}  <div class="gpui-grid-header">`,
      headerCells,
      `${innerIndent}  </div>`,
      `${innerIndent}  <div class="gpui-grid-body">`,
      `${innerIndent}    {#each ${rowsExpr} as row, rowIndex (row && typeof row === 'object' && 'id' in row ? \`id:\${String(row.id)}\` : \`idx:\${rowIndex}\`)}`,
      `${innerIndent}      <div class="gpui-grid-row">`,
      rowCells,
      `${innerIndent}      </div>`,
      `${innerIndent}    {/each}`,
      `${innerIndent}  </div>`,
      `${innerIndent}</div>`,
    ].join('\n');
  } else if (widget.type === 'key-value' || widget.type === 'resource-detail') {
    const title = readPropString(widget.props, 'title', widget.id);
    const fields = extractFields(widget.props);
    const recExpr = boundExpr ?? 'null';
    const rows = fields.map((field) => [
      `${innerIndent}  <div class="gpui-kv-row">`,
      `${innerIndent}    <div class="gpui-kv-label">${escapeSvelteText(field.label)}</div>`,
      `${innerIndent}    <div class="gpui-kv-value">{String((${recExpr})?.[${JSON.stringify(field.key)}] ?? '—')}</div>`,
      `${innerIndent}  </div>`,
    ].join('\n'));
    body = [
      `${innerIndent}<div class="gpui-card" ${widthAttr} data-svadmin-component="SurfaceDetail" data-testid=${JSON.stringify(`gpui-surface-${widget.id}`)}>`,
      `${innerIndent}  <div class="gpui-card-title">${escapeSvelteText(title)}</div>`,
      ...rows,
      `${innerIndent}</div>`,
    ].join('\n');
  } else if (widget.type === 'callout' || widget.type === 'text') {
    const title = readPropString(widget.props, 'title');
    const content = readPropString(widget.props, 'content') || readPropString(widget.props, 'text');
    body = [
      `${innerIndent}<div class="gpui-card gpui-callout" ${widthAttr} data-svadmin-component="SurfaceCallout" data-testid=${JSON.stringify(`gpui-surface-${widget.id}`)}>`,
      ...(title ? [`${innerIndent}  <div class="gpui-card-title">${escapeSvelteText(title)}</div>`] : []),
      `${innerIndent}  <div class="gpui-callout-text">${escapeSvelteText(content)}</div>`,
      `${innerIndent}</div>`,
    ].join('\n');
  } else {
    body = [
      `${innerIndent}<div class="gpui-card" ${widthAttr} data-svadmin-component="SurfaceFallback" data-testid=${JSON.stringify(`gpui-surface-${widget.id}`)}>`,
      `${innerIndent}  <div class="gpui-card-title">${escapeSvelteText(readPropString(widget.props, 'title', widget.type))}</div>`,
      `${innerIndent}  <div class="gpui-muted-text">Unsupported GPUI widget: ${escapeSvelteText(widget.type)}</div>`,
      `${innerIndent}</div>`,
    ].join('\n');
  }

  if (!visExpr) return body;
  return [`${indent}{#if ${visExpr}}`, body, `${indent}{/if}`].join('\n');
}

/**
 * 将 `SurfaceSpec` 确定性编译为 GPUI 兼容的 Svelte 5 Runes 组件。
 */
export function compileSurfaceToGpuiSvelte(
  spec: SurfaceSpec,
  options: CompileSurfaceToGpuiOptions = {},
): CompiledSurfaceGpuiArtifact {
  const componentName = options.componentName
    ? toPascalCase(options.componentName)
    : `${toPascalCase(spec.surfaceId)}Gpui`;
  const fileName = `${componentName}.svelte`;
  const mutations = options.mutations ?? {};
  const hasList = spec.dataSources.some((s) => s.type === 'resource-list');
  const hasOne = spec.dataSources.some((s) => s.type === 'resource-one');
  const hasCreate = Object.values(mutations).some((m) => m.operation === 'create');
  const hasUpdate = Object.values(mutations).some((m) => m.operation === 'update');
  const coreImports: string[] = [];
  if (hasList) coreImports.push('useList');
  if (hasOne) coreImports.push('useOne');
  if (hasCreate) coreImports.push('useCreate');
  if (hasUpdate) coreImports.push('useUpdate');

  const paramDefs = options.paramBindings?.params ?? [];
  const visParams = spec.widgets
    .map((w) => w.visibleWhen?.param)
    .filter((name): name is string => typeof name === 'string' && name.length > 0);
  const needsParamsState = paramDefs.length > 0 || visParams.length > 0;
  const requiredPackages = ['@svadmin/core', '@svadmin/gpui'];

  const scriptLines: string[] = ['<script lang="ts">'];
  if (options.includeBanner !== false) {
    scriptLines.push(`  // Compiled from SurfaceSpec "${sanitizeBannerText(spec.surfaceId)}" (GPUI target)`);
  }
  if (coreImports.length > 0) {
    scriptLines.push(`  import { ${coreImports.join(', ')} } from '@svadmin/core';`);
  }
  if (needsParamsState && paramDefs.some((p) => p.kind !== 'boolean')) {
    scriptLines.push("  import { readGpuiInputValue } from '@svadmin/gpui/headless';");
  }

  if (needsParamsState) {
    const initEntries: Record<string, unknown> = {};
    for (const p of paramDefs) {
      initEntries[p.name] = p.defaultValue ?? (p.kind === 'boolean' ? false : '');
    }
    for (const vp of visParams) {
      if (!(vp in initEntries)) initEntries[vp] = '';
    }
    scriptLines.push(`  let params = $state<Record<string, unknown>>(${escapeInlineScriptJson(initEntries)});`);
  }

  const sourceVars = new Map<string, GpuiSourceVarEntry>();
  if (spec.dataSources.length > 0) {
    scriptLines.push('');
    for (const [idx, source] of spec.dataSources.entries()) {
      const varName = toSafeIdent(source.id, `source${idx}`);
      sourceVars.set(source.id, { varName, source });
      scriptLines.push(buildSourceDecl(source, varName).replace(/<\/script/giu, '<\\/script'));
    }
  }

  const mutationEntries = Object.entries(mutations);
  if (mutationEntries.length > 0) {
    scriptLines.push('');
    for (const [widgetId, binding] of mutationEntries) {
      const hookName = binding.operation === 'update' ? 'useUpdate' : 'useCreate';
      const varName = toSafeIdent(`mutate_${widgetId}`, 'mutateForm');
      scriptLines.push(`  const ${varName} = ${hookName}({ resource: ${escapeInlineScriptJson(binding.resource)} });`);
    }
  }
  scriptLines.push('</script>');

  const gapPx = spec.layout.gap === 'sm' ? '8px' : spec.layout.gap === 'lg' ? '20px' : '12px';
  const templateLines: string[] = [
    `<div class="gpui-surface-root" style="gap: ${gapPx};" data-svadmin-component="GpuiSurface" data-svadmin-surface=${JSON.stringify(spec.surfaceId)}>`,
    `  <div class="gpui-surface-title">${escapeSvelteText(spec.title)}</div>`,
  ];

  if (paramDefs.length > 0) {
    templateLines.push('  <div class="gpui-params-bar">');
    for (const p of paramDefs) {
      const label = p.label ?? p.name;
      if (p.kind === 'boolean') {
        templateLines.push(
          `    <button type="button" class={params[${JSON.stringify(p.name)}] ? 'gpui-param-btn gpui-param-btn-on' : 'gpui-param-btn'} onclick={() => { params = { ...params, [${JSON.stringify(p.name)}]: !params[${JSON.stringify(p.name)}] }; }}>${escapeSvelteText(label)}</button>`,
        );
      } else {
        templateLines.push(
          `    <div class="gpui-param-group"><div class="gpui-muted-text">${escapeSvelteText(label)}</div><input class="gpui-input" type="text" value={String(params[${JSON.stringify(p.name)}] ?? '')} oninput={(event) => { params = { ...params, [${JSON.stringify(p.name)}]: readGpuiInputValue(event) }; }} /></div>`,
        );
      }
    }
    templateLines.push('  </div>');
  }

  const widgetsById = new Map(spec.widgets.map((w) => [w.id, w]));
  const claimedIds = collectClaimedChildIds(spec);
  templateLines.push(`  <div class="gpui-grid" style="gap: ${gapPx};">`);
  for (const widget of spec.widgets) {
    if (claimedIds.has(widget.id)) continue;
    const chunk = renderGpuiWidget(widget, '    ', 0, [], widgetsById, sourceVars);
    if (chunk) templateLines.push(chunk);
  }
  templateLines.push('  </div>');
  templateLines.push('</div>');

  const styleBlock = `<style>
  .gpui-surface-root {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 16px;
    background-color: var(--sv-gpui-bg);
    color: var(--sv-gpui-ink);
  }

  .gpui-surface-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .gpui-params-bar {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 12px;
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .gpui-param-group {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }

  .gpui-input {
    width: 140px;
    padding: 4px 8px;
    font-size: 12px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-bg);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .gpui-param-btn {
    padding: 4px 10px;
    font-size: 12px;
    color: var(--sv-gpui-muted);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .gpui-param-btn-on {
    color: var(--sv-gpui-success);
    background-color: var(--sv-gpui-success-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-success);
  }

  .gpui-grid {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: stretch;
    width: 100%;
  }

  .gpui-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 6px;
  }

  .gpui-stack-row {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .gpui-stack-col {
    flex-direction: column;
  }

  .gpui-card-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .gpui-metric {
    gap: 4px;
  }

  .gpui-metric-label {
    font-size: 12px;
    color: var(--sv-gpui-muted);
  }

  .gpui-metric-value {
    font-size: 24px;
    font-weight: 700;
    color: var(--sv-gpui-ink);
  }

  .gpui-grid-header {
    display: flex;
    flex-direction: row;
    padding: 6px 8px;
    background-color: var(--sv-gpui-bg);
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .gpui-grid-body {
    display: flex;
    flex-direction: column;
  }

  .gpui-grid-row {
    display: flex;
    flex-direction: row;
    padding: 6px 8px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .gpui-cell {
    flex: 1;
    padding-left: 4px;
    padding-right: 4px;
    overflow: hidden;
  }

  .gpui-head-text {
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
  }

  .gpui-body-text {
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .gpui-kv-row {
    display: flex;
    flex-direction: row;
    gap: 12px;
    padding: 6px 0px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .gpui-kv-label {
    width: 140px;
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
  }

  .gpui-kv-value {
    flex: 1;
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .gpui-callout {
    background-color: var(--sv-gpui-accent-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border-strong);
  }

  .gpui-callout-text {
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .gpui-muted-text {
    font-size: 12px;
    color: var(--sv-gpui-muted);
  }
</style>`;

  return {
    componentName,
    fileName,
    svelteCode: `${scriptLines.join('\n')}\n\n${templateLines.join('\n')}\n\n${styleBlock}\n`,
    requiredPackages,
    widgetCount: spec.widgets.length,
  };
}
