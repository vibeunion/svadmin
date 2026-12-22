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

export interface ProFieldValueCodec {
  /** Pre-render inbound hydrator (e.g. combining backend `{ startAt, endAt }` or epoch ms into UI control state). */
  readonly convertValue?: (rawValue: unknown, rawRecord: Readonly<Record<string, unknown>>) => unknown;
  /**
   * Pre-submit outbound serializer:
   * - Returning a primitive/array/value with `{ unpackObjectTransform: false }` writes back to the same field key.
   * - Returning a plain object unpacks multiple keys into the submitted payload
   *   (e.g. `dateRange: ([start, end]) => ({ startDate: start, endDate: end })`) and omits the transient UI key.
   */
  readonly transform?: (
    formValue: unknown,
    allFormValues: Readonly<Record<string, unknown>>,
  ) => unknown;
  /** When true (default when `transform` returns a plain object with different keys), unpacks returned object keys into root payload. */
  readonly unpackObjectTransform?: boolean;
}

export type ProFieldTransformMap = Readonly<Record<string, ProFieldValueCodec>>;

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

/** 推导字段在未提供 defaultValue 时的默认初始值。 */
export function defaultFieldValueForType(field: FieldDefinition): unknown {
  if ((field.type as string) === 'editable-table') return [];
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
    if (v !== undefined && v !== null && !UNSAFE_KEYS.has(k)) {
      out[k] = v;
    }
  }
  return out;
}

/** Applies inbound `convertValue` codecs before hydrating initial form state. */
export function applyFormInboundConverters(
  rawRecord: Readonly<Record<string, unknown>>,
  codecs?: ProFieldTransformMap,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawRecord)) {
    if (!UNSAFE_KEYS.has(k)) out[k] = v;
  }
  if (!codecs) return out;
  for (const [fieldKey, codec] of Object.entries(codecs)) {
    if (UNSAFE_KEYS.has(fieldKey) || typeof codec.convertValue !== 'function') continue;
    out[fieldKey] = codec.convertValue(rawRecord[fieldKey], rawRecord);
  }
  return out;
}

/** Applies outbound `transform` codecs (including date-range tuple -> multi-field unpacking) before submit. */
export function applyFormSubmitTransforms(
  formValues: Readonly<Record<string, unknown>>,
  codecs?: ProFieldTransformMap,
  options: { readonly omitNil?: boolean } = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(formValues)) {
    if (UNSAFE_KEYS.has(k)) continue;
    const codec = codecs?.[k];
    if (!codec || typeof codec.transform !== 'function') {
      out[k] = v;
      continue;
    }
    const transformed = codec.transform(v, formValues);
    const isPlainObj =
      transformed !== null &&
      typeof transformed === 'object' &&
      !Array.isArray(transformed) &&
      Object.getPrototypeOf(transformed) === Object.prototype;
    const shouldUnpack =
      isPlainObj &&
      (codec.unpackObjectTransform ?? !Object.hasOwn(transformed as Record<string, unknown>, k));
    if (isPlainObj && shouldUnpack) {
      for (const [subKey, subVal] of Object.entries(transformed as Record<string, unknown>)) {
        if (!UNSAFE_KEYS.has(subKey)) {
          out[subKey] = subVal;
        }
      }
    } else {
      out[k] = transformed;
    }
  }
  return options.omitNil ? omitNilValues(out) : out;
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
