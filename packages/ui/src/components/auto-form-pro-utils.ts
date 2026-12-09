import type { FieldDefinition } from '@svadmin/core';
import type { BreakpointMap } from '../breakpoint.svelte.js';

export interface ProFormColProps {
  span?: number | undefined;
  xs?: number | undefined;
  sm?: number | undefined;
  md?: number | undefined;
  lg?: number | undefined;
  xl?: number | undefined;
  xxl?: number | undefined;
}

export interface ProFormRowProps {
  gutter?: number | [number, number] | undefined;
}

/** 推导字段在未提供 defaultValue 时的默认初始值。 */
export function defaultFieldValueForType(field: FieldDefinition): unknown {
  switch (field.type) {
    case 'text': case 'textarea': case 'richtext': case 'image': return '';
    case 'number': return 0;
    case 'boolean': return false;
    case 'tags': case 'images': case 'multiselect': return [];
    case 'select': return field.options?.[0]?.value ?? '';
    case 'relation': return field.multiple ? [] : null;
    case 'json': return {};
    case 'file': return undefined;
    default: return '';
  }
}

/** 递归/浅层过滤值为 undefined 或 null 的字段，对齐 ProForm omitNil 行为。 */
export function omitNilValues(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) {
    if (v !== undefined && v !== null) {
      out[k] = v;
    }
  }
  return out;
}

export function resolveResponsiveColSpan(
  colProps?: ProFormColProps,
  breakpoints?: Partial<BreakpointMap>,
): number | undefined {
  if (!colProps) return undefined;
  if (breakpoints) {
    if (breakpoints.xxl && colProps.xxl !== undefined) return colProps.xxl;
    if (breakpoints.xl && colProps.xl !== undefined) return colProps.xl;
    if (breakpoints.lg && colProps.lg !== undefined) return colProps.lg;
    if (breakpoints.md && colProps.md !== undefined) return colProps.md;
    if (breakpoints.sm && colProps.sm !== undefined) return colProps.sm;
    if (breakpoints.xs && colProps.xs !== undefined) return colProps.xs;
    return colProps.span;
  }
  return colProps.xxl ?? colProps.xl ?? colProps.lg ?? colProps.md ?? colProps.sm ?? colProps.xs ?? colProps.span;
}

/** 根据 24 栅格属性生成响应式 CSS 变量与 span 样式，未传 span 时回退全宽（24 列）。 */
export function gridColStyle(colProps?: ProFormColProps, breakpoints?: Partial<BreakpointMap>): string | undefined {
  if (!colProps) return undefined;
  const vars: string[] = [];
  if (colProps.span !== undefined) vars.push(`--svadmin-col-span:${colProps.span}`);
  if (colProps.xs !== undefined) vars.push(`--svadmin-col-xs:${colProps.xs}`);
  if (colProps.sm !== undefined) vars.push(`--svadmin-col-sm:${colProps.sm}`);
  if (colProps.md !== undefined) vars.push(`--svadmin-col-md:${colProps.md}`);
  if (colProps.lg !== undefined) vars.push(`--svadmin-col-lg:${colProps.lg}`);
  if (colProps.xl !== undefined) vars.push(`--svadmin-col-xl:${colProps.xl}`);
  if (colProps.xxl !== undefined) vars.push(`--svadmin-col-xxl:${colProps.xxl}`);
  const span = resolveResponsiveColSpan(colProps, breakpoints);
  if (!span || !Number.isFinite(span)) return vars.length > 0 ? vars.join(';') : undefined;
  const clamped = Math.max(1, Math.min(24, Math.round(span)));
  vars.push(`grid-column: span ${clamped} / span ${clamped}`);
  return `${vars.join(';')};`;
}

/** 根据 Row gutter 配置生成 CSS gap。 */
export function gridRowStyle(rowProps?: ProFormRowProps): string | undefined {
  if (!rowProps?.gutter) return undefined;
  const [hx, vy] = Array.isArray(rowProps.gutter)
    ? [rowProps.gutter[0], rowProps.gutter[1]]
    : [rowProps.gutter, rowProps.gutter];
  return `column-gap: ${hx}px; row-gap: ${vy}px;`;
}

/** 从 URL query 中读取白名单字段初值（syncToUrl 支持）。 */
export function readUrlFormValues(fields: readonly FieldDefinition[]): Record<string, unknown> {
  if (typeof window === 'undefined') return {};
  const rawQuery = window.location.search || (window.location.hash.includes('?') ? `?${window.location.hash.split('?')[1]}` : '');
  if (!rawQuery) return {};
  const searchParams = new URLSearchParams(rawQuery);
  const result: Record<string, unknown> = {};
  for (const field of fields) {
    const raw = searchParams.get(field.key);
    if (raw === null) continue;
    if (field.type === 'number' || field.type === 'currency' || field.type === 'percent' || field.type === 'slider' || field.type === 'rate' || field.type === 'rating') {
      const n = Number(raw);
      if (Number.isFinite(n)) result[field.key] = n;
    } else if (field.type === 'boolean') {
      result[field.key] = raw === 'true' || raw === '1';
    } else {
      result[field.key] = raw;
    }
  }
  return result;
}

/** 将当前表单值同步写回 URL query 参数（不刷新页面）。 */
export function writeUrlFormValues(values: Record<string, unknown>): void {
  if (typeof window === 'undefined' || typeof window.history?.replaceState !== 'function') return;
  const url = new URL(window.location.href);
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === null || v === '') url.searchParams.delete(k);
    else if (typeof v === 'object') url.searchParams.set(k, JSON.stringify(v));
    else url.searchParams.set(k, String(v));
  }
  window.history.replaceState(null, '', url.toString());
}
