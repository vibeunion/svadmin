/**
 * `@svadmin/surface` — 路线 B：受控 `SurfaceSpec` IR 到纯 Rust GPUI 源码的 AOT 编译器。
 *
 * 与直接把任意 `.svelte` 编译成 Rust 不同，这里仅以通过白名单与策略校验的封闭
 * `SurfaceSpec` 中间表示为输入，确定性生成零 JS 运行时的 Rust Edition 2024 Crate 骨架：
 * - `Cargo.toml`（`gpui = "0.3"`、`serde`、`serde_json`）
 * - `src/surface_view.rs`（强类型数据记录、受控 `SurfaceParamsState`、纯 Rust `visibleWhen` 与 `impl Render`）
 * - `src/main.rs`（`Application::new().run(...)` 原生窗口入口）
 */
import { computeCodegenSha256 } from './codegen-hash.js';
import type {
  JsonObject,
  SurfaceDataSource,
  SurfaceSpec,
  SurfaceVisibilityCondition,
  SurfaceWidget,
} from './types.js';

export interface CompiledRustGpuiFile {
  readonly path: string;
  readonly content: string;
  readonly sha256: string;
}

export interface CompileSurfaceToRustGpuiOptions {
  /** 生成的 Rust 视图结构体名（PascalCase，不含 `View` 后缀也可自动补全）。 */
  readonly structName?: string;
  /** 生成的 Cargo crate 名称（snake_case 或 kebab-case）。 */
  readonly crateName?: string;
  /** 生成的 `gpui` crate 版本约束，默认 `"0.3"`。 */
  readonly gpuiVersion?: string;
  /** 是否在源文件顶部写入来源注释，默认 `true`。 */
  readonly includeBanner?: boolean;
}

export interface CompiledSurfaceRustGpuiArtifact {
  readonly crateName: string;
  readonly structName: string;
  readonly edition: '2024';
  readonly files: readonly CompiledRustGpuiFile[];
  readonly requiredCrates: readonly string[];
  readonly widgetCount: number;
}

const RUST_NON_RAW_KEYWORDS = new Set<string>([
  'self',
  'super',
  'crate',
  'Self',
]);

const RUST_RAWABLE_KEYWORDS = new Set<string>([
  'as', 'async', 'await', 'break', 'const', 'continue', 'dyn', 'else', 'enum',
  'extern', 'false', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop', 'match',
  'mod', 'move', 'mut', 'pub', 'ref', 'return', 'static', 'struct', 'trait',
  'true', 'type', 'unsafe', 'use', 'where', 'while', 'abstract', 'become',
  'box', 'do', 'final', 'macro', 'override', 'priv', 'try', 'typeof', 'unsized',
  'virtual', 'yield', 'gen',
]);

function escapeRustString(raw: string): string {
  let out = '';
  for (const ch of raw) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === '\\') out += '\\\\';
    else if (ch === '"') out += '\\"';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (code < 0x20) out += `\\u{${code.toString(16)}}`;
    else out += ch;
  }
  return `"${out}"`;
}

function toRustSnakeIdent(raw: string, fallback: string): string {
  const normalized = raw
    .replace(/([a-z0-9])([A-Z])/gu, '$1_$2')
    .replace(/[^A-Za-z0-9]+/gu, '_')
    .toLowerCase()
    .replace(/^_+|_+$/gu, '');
  let ident = normalized || fallback;
  if (/^[0-9]/u.test(ident)) ident = `${fallback}_${ident}`;
  if (RUST_NON_RAW_KEYWORDS.has(ident)) return `${ident}_field`;
  if (RUST_RAWABLE_KEYWORDS.has(ident)) return `r#${ident}`;
  return ident;
}

function toRustFnSuffix(raw: string, fallback: string): string {
  const normalized = raw
    .replace(/([a-z0-9])([A-Z])/gu, '$1_$2')
    .replace(/[^A-Za-z0-9]+/gu, '_')
    .toLowerCase()
    .replace(/^_+|_+$/gu, '');
  const ident = normalized || fallback;
  return /^[0-9]/u.test(ident) ? `${fallback}_${ident}` : ident;
}

function toRustPascalIdent(raw: string, fallback: string): string {
  const parts = raw
    .split(/[^A-Za-z0-9]+/u)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  const joined = parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  if (!joined) return fallback;
  return /^[0-9]/u.test(joined) ? `${fallback}${joined}` : joined;
}

function toCrateName(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/gu, '-')
    .replace(/^[^a-z]+/u, '')
    .replace(/[-_]+$/gu, '');
  return slug || 'svadmin_gpui_surface';
}

function readPropString(props: JsonObject, key: string, fallback = ''): string {
  const value = props[key];
  return typeof value === 'string' ? value : fallback;
}

function extractKeyLabelList(
  props: JsonObject,
  propName: 'columns' | 'fields',
): readonly { key: string; label: string }[] {
  const raw = props[propName];
  if (!Array.isArray(raw)) return [];
  const items: { key: string; label: string }[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      items.push({ key: item, label: item });
    } else if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
      const key = typeof item['key'] === 'string' ? item['key'] : item['field'];
      const label = item['label'];
      if (typeof key === 'string') {
        items.push({ key, label: typeof label === 'string' ? label : key });
      }
    }
  }
  return items;
}

function escapeTomlString(raw: string): string {
  let out = '';
  for (const ch of raw) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === '\\') out += '\\\\';
    else if (ch === '"') out += '\\"';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (code < 0x20 || code === 0x7f) out += `\\u${code.toString(16).padStart(4, '0')}`;
    else out += ch;
  }
  return `"${out}"`;
}

function allocUniqueIdent(base: string, used: Set<string>): string {
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  const stem = base.startsWith('r#') ? base.slice(2) : base;
  let suffix = 2;
  while (used.has(`${stem}_${suffix}`)) {
    suffix += 1;
  }
  const candidate = `${stem}_${suffix}`;
  used.add(candidate);
  return candidate;
}

function toFiniteF64Literal(val: unknown): string | null {
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  const formatted = Number.isInteger(num) ? `${num}.0` : String(num);
  return `${formatted}_f64`;
}

function extractStackChildIds(props: JsonObject): readonly string[] {
  const raw = Array.isArray(props['widgetIds']) ? props['widgetIds'] : props['children'];
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string');
}

function collectParamTypes(
  spec: SurfaceSpec,
): Map<string, 'bool' | 'f64' | 'String'> {
  const usage = new Map<string, { usesBool: boolean; usesNum: boolean; usesStr: boolean }>();
  for (const widget of spec.widgets) {
    const cond = widget.visibleWhen;
    if (!cond) continue;
    const entry = usage.get(cond.param) ?? { usesBool: false, usesNum: false, usesStr: false };
    if (cond.operator === 'truthy' || cond.operator === 'falsy') {
      // truthy/falsy can apply cleanly to bool, f64, or String
      usage.set(cond.param, entry);
      continue;
    }
    if (typeof cond.value === 'boolean') {
      entry.usesBool = true;
    } else if (
      cond.operator === 'gt' ||
      cond.operator === 'gte' ||
      cond.operator === 'lt' ||
      cond.operator === 'lte' ||
      typeof cond.value === 'number'
    ) {
      entry.usesNum = true;
    } else if (Array.isArray(cond.value)) {
      if (cond.value.every((v) => typeof v === 'boolean') && cond.value.length > 0) entry.usesBool = true;
      else if (cond.value.every((v) => typeof v === 'number') && cond.value.length > 0) entry.usesNum = true;
      else entry.usesStr = true;
    } else {
      entry.usesStr = true;
    }
    usage.set(cond.param, entry);
  }
  const paramTypes = new Map<string, 'bool' | 'f64' | 'String'>();
  for (const [param, info] of usage) {
    if (info.usesBool && !info.usesNum && !info.usesStr) {
      paramTypes.set(param, 'bool');
    } else if (info.usesNum && !info.usesBool && !info.usesStr) {
      paramTypes.set(param, 'f64');
    } else if (!info.usesBool && !info.usesNum && !info.usesStr) {
      paramTypes.set(param, 'bool');
    } else {
      paramTypes.set(param, 'String');
    }
  }
  return paramTypes;
}

function renderRustVisibilityPredicate(
  cond: SurfaceVisibilityCondition,
  paramTypes: ReadonlyMap<string, 'bool' | 'f64' | 'String'>,
  paramFieldByRaw: ReadonlyMap<string, string>,
): string {
  const field = `params.${paramFieldByRaw.get(cond.param) ?? toRustSnakeIdent(cond.param, 'param')}`;
  const kind = paramTypes.get(cond.param) ?? 'String';
  switch (cond.operator) {
    case 'truthy':
      if (kind === 'bool') return field;
      if (kind === 'f64') return `${field} != 0.0`;
      return `!${field}.is_empty()`;
    case 'falsy':
      if (kind === 'bool') return `!${field}`;
      if (kind === 'f64') return `${field} == 0.0`;
      return `${field}.is_empty()`;
    case 'eq':
      if (kind === 'bool') return `${field} == ${Boolean(cond.value)}`;
      if (kind === 'f64') {
        const lit = toFiniteF64Literal(cond.value);
        return lit ? `(${field} - ${lit}).abs() < f64::EPSILON` : 'false';
      }
      return `${field} == ${escapeRustString(String(cond.value ?? ''))}`;
    case 'neq':
      if (kind === 'bool') return `${field} != ${Boolean(cond.value)}`;
      if (kind === 'f64') {
        const lit = toFiniteF64Literal(cond.value);
        return lit ? `(${field} - ${lit}).abs() >= f64::EPSILON` : 'true';
      }
      return `${field} != ${escapeRustString(String(cond.value ?? ''))}`;
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const lit = toFiniteF64Literal(cond.value);
      if (!lit) return 'false';
      const op = cond.operator === 'gt' ? '>' : cond.operator === 'gte' ? '>=' : cond.operator === 'lt' ? '<' : '<=';
      if (kind === 'f64') return `${field} ${op} ${lit}`;
      return `${field}.parse::<f64>().is_ok_and(|v| v ${op} ${lit})`;
    }
    case 'in': {
      const values = Array.isArray(cond.value) ? cond.value : [];
      if (values.length === 0) return 'false';
      const checks = values.map((v) => {
        if (kind === 'bool') return `${field} == ${Boolean(v)}`;
        if (kind === 'f64') {
          const lit = toFiniteF64Literal(v);
          return lit ? `(${field} - ${lit}).abs() < f64::EPSILON` : 'false';
        }
        return `${field} == ${escapeRustString(String(v ?? ''))}`;
      });
      return `(${checks.join(' || ')})`;
    }
    case 'notIn': {
      const values = Array.isArray(cond.value) ? cond.value : [];
      if (values.length === 0) return 'true';
      const checks = values.map((v) => {
        if (kind === 'bool') return `${field} != ${Boolean(v)}`;
        if (kind === 'f64') {
          const lit = toFiniteF64Literal(v);
          return lit ? `(${field} - ${lit}).abs() >= f64::EPSILON` : 'true';
        }
        return `${field} != ${escapeRustString(String(v ?? ''))}`;
      });
      return `(${checks.join(' && ')})`;
    }
    default:
      return 'false';
  }
}

function collectSourceFields(
  source: SurfaceDataSource,
  spec: SurfaceSpec,
): readonly string[] {
  const fields = new Set<string>(['id']);
  for (const widget of spec.widgets) {
    if (widget.binding?.sourceId !== source.id) continue;
    for (const col of extractKeyLabelList(widget.props, 'columns')) {
      fields.add(col.key);
    }
    for (const f of extractKeyLabelList(widget.props, 'fields')) {
      fields.add(f.key);
    }
  }
  return [...fields];
}

function renderRustWidgetExpr(
  widget: SurfaceWidget,
  indent: string,
  depth: number,
  visited: readonly string[],
  widgetsById: ReadonlyMap<string, SurfaceWidget>,
  visFnByWidgetId: ReadonlyMap<string, string>,
): string {
  if (depth > 6 || visited.includes(widget.id)) {
    return `${indent}div()`;
  }
  const span = Math.max(1, Math.min(12, widget.placement?.columnSpan ?? 12));
  const widthPct = Math.round((span / 12) * 1000) / 1000;
  const headerLines = [
    `${indent}div()`,
    `${indent}    .flex()`,
    `${indent}    .flex_col()`,
    `${indent}    .gap_2()`,
    `${indent}    .p_3()`,
    `${indent}    .w(relative(${widthPct.toFixed(3)}_f32))`,
    `${indent}    .bg(rgb(0xFFFFFF))`,
    `${indent}    .border_1()`,
    `${indent}    .border_color(rgb(0xE2E8F0))`,
    `${indent}    .rounded(px(6.0))`,
  ];

  if (widget.type === 'stack-container') {
    const dir = readPropString(widget.props, 'direction', 'column') === 'row' ? '.flex_row()' : '.flex_col()';
    const title = readPropString(widget.props, 'title');
    const rawChildren = extractStackChildIds(widget.props);
    const childBlocks: string[] = [];
    if (title) {
      childBlocks.push(`${indent}    .child(div().text_sm().child(${escapeRustString(title)}))`);
    }
    for (const childId of rawChildren) {
      const child = widgetsById.get(childId);
      if (!child) continue;
      const childExpr = renderRustWidgetExpr(
        child,
        `${indent}        `,
        depth + 1,
        [...visited, widget.id],
        widgetsById,
        visFnByWidgetId,
      );
      if (child.visibleWhen) {
        const fnName = visFnByWidgetId.get(child.id) ?? `eval_visibility_${toRustFnSuffix(child.id, 'widget')}`;
        childBlocks.push(
          `${indent}    .when(${fnName}(&self.params), |el| {\n${indent}        el.child(\n${childExpr}\n${indent}        )\n${indent}    })`,
        );
      } else {
        childBlocks.push(`${indent}    .child(\n${childExpr}\n${indent}    )`);
      }
    }
    return [...headerLines, `${indent}    ${dir}`, ...childBlocks].join('\n');
  }

  if (widget.type === 'metric') {
    const label = readPropString(widget.props, 'label', readPropString(widget.props, 'title', widget.id));
    const fallback = widget.props['value'];
    const valueText = fallback === undefined || fallback === null ? '—' : String(fallback);
    return [
      ...headerLines,
      `${indent}    .child(div().text_xs().text_color(rgb(0x64748B)).child(${escapeRustString(label)}))`,
      `${indent}    .child(div().text_xl().text_color(rgb(0x0F172A)).child(${escapeRustString(valueText)}))`,
    ].join('\n');
  }

  if (widget.type === 'data-table' || widget.type === 'resource-table') {
    const title = readPropString(widget.props, 'title', widget.id);
    const cols = extractKeyLabelList(widget.props, 'columns');
    const colChildren = (cols.length > 0 ? cols : [{ key: 'id', label: 'ID' }])
      .map((c) => `${indent}            .child(div().flex_1().text_xs().text_color(rgb(0x64748B)).child(${escapeRustString(c.label)}))`);
    return [
      ...headerLines,
      `${indent}    .child(div().text_sm().text_color(rgb(0x0F172A)).child(${escapeRustString(title)}))`,
      `${indent}    .child(`,
      `${indent}        div()`,
      `${indent}            .flex()`,
      `${indent}            .flex_row()`,
      `${indent}            .pb_1()`,
      `${indent}            .border_b_1()`,
      `${indent}            .border_color(rgb(0xE2E8F0))`,
      ...colChildren,
      `${indent}    )`,
      `${indent}    .child(div().text_xs().text_color(rgb(0x64748B)).child("Bind typed DataProvider rows in view state"))`,
    ].join('\n');
  }

  if (widget.type === 'key-value' || widget.type === 'resource-detail') {
    const title = readPropString(widget.props, 'title', widget.id);
    const fields = extractKeyLabelList(widget.props, 'fields');
    const kvRows = fields.map(
      (f) =>
        `${indent}    .child(div().flex().flex_row().gap_2().child(div().w(px(140.0)).text_xs().text_color(rgb(0x64748B)).child(${escapeRustString(f.label)})).child(div().flex_1().text_sm().child("—")))`,
    );
    return [
      ...headerLines,
      `${indent}    .child(div().text_sm().text_color(rgb(0x0F172A)).child(${escapeRustString(title)}))`,
      ...kvRows,
    ].join('\n');
  }

  if (widget.type === 'callout' || widget.type === 'text') {
    const title = readPropString(widget.props, 'title');
    const content = readPropString(widget.props, 'content') || readPropString(widget.props, 'text');
    return [
      ...headerLines,
      `${indent}    .bg(rgb(0xEEF2FF))`,
      ...(title ? [`${indent}    .child(div().text_sm().text_color(rgb(0x312E81)).child(${escapeRustString(title)}))`] : []),
      `${indent}    .child(div().text_sm().text_color(rgb(0x1E293B)).child(${escapeRustString(content)}))`,
    ].join('\n');
  }

  return [
    ...headerLines,
    `${indent}    .child(div().text_sm().child(${escapeRustString(readPropString(widget.props, 'title', widget.type))}))`,
    `${indent}    .child(div().text_xs().text_color(rgb(0x64748B)).child(${escapeRustString(`Widget: ${widget.type}`)}))`,
  ].join('\n');
}

function makeFile(path: string, content: string): CompiledRustGpuiFile {
  return {
    path,
    content,
    sha256: computeCodegenSha256(content),
  };
}

/**
 * 将 `SurfaceSpec` 编译为纯 Rust Edition 2024 GPUI 桌面应用骨架（Route B）。
 */
export function compileSurfaceToRustGpui(
  spec: SurfaceSpec,
  options: CompileSurfaceToRustGpuiOptions = {},
): CompiledSurfaceRustGpuiArtifact {
  const baseStruct = options.structName
    ? toRustPascalIdent(options.structName, 'GeneratedSurface')
    : toRustPascalIdent(spec.surfaceId, 'GeneratedSurface');
  const structName = baseStruct.endsWith('View') ? baseStruct : `${baseStruct}View`;
  const crateName = toCrateName(options.crateName ?? spec.surfaceId);
  const gpuiVersion = options.gpuiVersion ?? '0.3';
  const paramTypes = collectParamTypes(spec);

  const usedParamFields = new Set<string>();
  const paramFieldByRaw = new Map<string, string>();
  for (const paramName of paramTypes.keys()) {
    paramFieldByRaw.set(paramName, allocUniqueIdent(toRustSnakeIdent(paramName, 'param'), usedParamFields));
  }

  const usedVisFns = new Set<string>();
  const visFnByWidgetId = new Map<string, string>();
  for (const widget of spec.widgets) {
    if (!widget.visibleWhen) continue;
    visFnByWidgetId.set(
      widget.id,
      allocUniqueIdent(`eval_visibility_${toRustFnSuffix(widget.id, 'widget')}`, usedVisFns),
    );
  }

  const usedSourceStructs = new Set<string>([structName, 'SurfaceParamsState']);
  const sourceStructByIdx: string[] = [];
  const usedSourceFields = new Set<string>(['title', 'params']);
  const sourceFieldByIdx: string[] = [];
  for (const [idx, source] of spec.dataSources.entries()) {
    sourceStructByIdx.push(allocUniqueIdent(`${toRustPascalIdent(source.id, `Source${idx}`)}Record`, usedSourceStructs));
    sourceFieldByIdx.push(allocUniqueIdent(toRustSnakeIdent(source.id, `source_${idx}`), usedSourceFields));
  }

  const cargoToml = [
    '[package]',
    `name = ${escapeTomlString(crateName)}`,
    'version = "0.1.0"',
    'edition = "2024"',
    '',
    '[dependencies]',
    `gpui = ${escapeTomlString(gpuiVersion)}`,
    'serde = { version = "1", features = ["derive"] }',
    'serde_json = "1"',
    '',
  ].join('\n');

  const viewLines: string[] = [];
  if (options.includeBanner !== false) {
    viewLines.push(`// Compiled from SurfaceSpec ${escapeRustString(spec.surfaceId)} (Route B pure Rust GPUI AOT)`);
  }
  viewLines.push('use gpui::{div, prelude::*, px, relative, rgb, Context, IntoElement, Render, Window};');
  viewLines.push('use serde::{Deserialize, Serialize};');
  viewLines.push('');

  for (const [idx, source] of spec.dataSources.entries()) {
    const recStruct = sourceStructByIdx[idx] ?? `Source${idx}Record`;
    const fields = collectSourceFields(source, spec);
    const usedRecFields = new Set<string>();
    viewLines.push('#[derive(Debug, Clone, Default, Serialize, Deserialize)]');
    viewLines.push(`pub struct ${recStruct} {`);
    for (const f of fields) {
      const ident = allocUniqueIdent(toRustSnakeIdent(f, 'field'), usedRecFields);
      viewLines.push(`    pub ${ident}: Option<serde_json::Value>,`);
    }
    viewLines.push('}');
    viewLines.push('');
  }

  viewLines.push('#[derive(Debug, Clone, Default, Serialize, Deserialize)]');
  viewLines.push('pub struct SurfaceParamsState {');
  for (const [paramName, paramType] of paramTypes) {
    const ident = paramFieldByRaw.get(paramName) ?? toRustSnakeIdent(paramName, 'param');
    viewLines.push(`    pub ${ident}: ${paramType},`);
  }
  viewLines.push('}');
  viewLines.push('');

  for (const widget of spec.widgets) {
    if (!widget.visibleWhen) continue;
    const fnName = visFnByWidgetId.get(widget.id) ?? `eval_visibility_${toRustFnSuffix(widget.id, 'widget')}`;
    const expr = renderRustVisibilityPredicate(widget.visibleWhen, paramTypes, paramFieldByRaw);
    viewLines.push(`pub fn ${fnName}(params: &SurfaceParamsState) -> bool {`);
    viewLines.push(`    ${expr}`);
    viewLines.push('}');
    viewLines.push('');
  }

  viewLines.push(`pub struct ${structName} {`);
  viewLines.push('    pub title: String,');
  viewLines.push('    pub params: SurfaceParamsState,');
  for (const [idx, source] of spec.dataSources.entries()) {
    const recStruct = sourceStructByIdx[idx] ?? `Source${idx}Record`;
    const fieldName = sourceFieldByIdx[idx] ?? `source_${idx}`;
    if (source.type === 'resource-list') {
      viewLines.push(`    pub ${fieldName}: Vec<${recStruct}>,`);
    } else {
      viewLines.push(`    pub ${fieldName}: Option<${recStruct}>,`);
    }
  }
  viewLines.push('}');
  viewLines.push('');
  viewLines.push(`impl ${structName} {`);
  viewLines.push('    pub fn new() -> Self {');
  viewLines.push('        Self {');
  viewLines.push(`            title: ${escapeRustString(spec.title)}.to_string(),`);
  viewLines.push('            params: SurfaceParamsState::default(),');
  for (const [idx, source] of spec.dataSources.entries()) {
    const fieldName = sourceFieldByIdx[idx] ?? `source_${idx}`;
    viewLines.push(source.type === 'resource-list' ? `            ${fieldName}: Vec::new(),` : `            ${fieldName}: None,`);
  }
  viewLines.push('        }');
  viewLines.push('    }');
  viewLines.push('}');
  viewLines.push('');
  viewLines.push(`impl Default for ${structName} {`);
  viewLines.push('    fn default() -> Self {');
  viewLines.push('        Self::new()');
  viewLines.push('    }');
  viewLines.push('}');
  viewLines.push('');

  const claimed = new Set<string>();
  for (const widget of spec.widgets) {
    if (widget.type === 'stack-container') {
      for (const childId of extractStackChildIds(widget.props)) {
        claimed.add(childId);
      }
    }
  }
  const widgetsById = new Map(spec.widgets.map((w) => [w.id, w]));

  viewLines.push(`impl Render for ${structName} {`);
  viewLines.push('    fn render(&mut self, _window: &mut Window, _cx: &mut Context<Self>) -> impl IntoElement {');
  viewLines.push('        div()');
  viewLines.push('            .flex()');
  viewLines.push('            .flex_col()');
  viewLines.push('            .size_full()');
  viewLines.push('            .gap_3()');
  viewLines.push('            .p_4()');
  viewLines.push('            .bg(rgb(0xF8FAFC))');
  viewLines.push('            .text_color(rgb(0x0F172A))');
  viewLines.push('            .child(div().text_lg().child(self.title.clone()))');
  viewLines.push('            .child(');
  viewLines.push('                div()');
  viewLines.push('                    .flex()');
  viewLines.push('                    .flex_row()');
  viewLines.push('                    .flex_wrap()');
  viewLines.push('                    .gap_3()');

  for (const widget of spec.widgets) {
    if (claimed.has(widget.id)) continue;
    const expr = renderRustWidgetExpr(widget, '                        ', 0, [], widgetsById, visFnByWidgetId);
    if (widget.visibleWhen) {
      const fnName = visFnByWidgetId.get(widget.id) ?? `eval_visibility_${toRustFnSuffix(widget.id, 'widget')}`;
      viewLines.push(`                    .when(${fnName}(&self.params), |el| {`);
      viewLines.push('                        el.child(');
      viewLines.push(expr);
      viewLines.push('                        )');
      viewLines.push('                    })');
    } else {
      viewLines.push('                    .child(');
      viewLines.push(expr);
      viewLines.push('                    )');
    }
  }

  viewLines.push('            )');
  viewLines.push('    }');
  viewLines.push('}');
  viewLines.push('');

  const mainLines: string[] = [];
  if (options.includeBanner !== false) {
    mainLines.push(`// Entrypoint for SurfaceSpec ${escapeRustString(spec.surfaceId)} (Route B pure Rust GPUI AOT)`);
  }
  mainLines.push('mod surface_view;');
  mainLines.push('');
  mainLines.push('use gpui::{px, size, App, AppContext, Application, Bounds, WindowBounds, WindowOptions};');
  mainLines.push(`use surface_view::${structName};`);
  mainLines.push('');
  mainLines.push('fn main() {');
  mainLines.push('    Application::new().run(|cx: &mut App| {');
  mainLines.push('        let bounds = Bounds::centered(None, size(px(1080.0), px(720.0)), cx);');
  mainLines.push('        cx.open_window(');
  mainLines.push('            WindowOptions {');
  mainLines.push('                window_bounds: Some(WindowBounds::Windowed(bounds)),');
  mainLines.push('                ..Default::default()');
  mainLines.push('            },');
  mainLines.push(`            |_, cx| cx.new(|_| ${structName}::new()),`);
  mainLines.push('        )');
  mainLines.push('        .expect("failed to open GPUI window");');
  mainLines.push('    });');
  mainLines.push('}');
  mainLines.push('');

  return {
    crateName,
    structName,
    edition: '2024',
    files: [
      makeFile('Cargo.toml', cargoToml),
      makeFile('src/surface_view.rs', viewLines.join('\n')),
      makeFile('src/main.rs', mainLines.join('\n')),
    ],
    requiredCrates: ['gpui', 'serde', 'serde_json'],
    widgetCount: spec.widgets.length,
  };
}
