import type { Snippet } from 'svelte';
import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';
import { formatAdminCurrency, formatAdminDate, formatAdminPercent, resolveValueEnumEntry, type FieldDefinition, type ValueEnumMap } from '@svadmin/core';
import { normalizeValueType } from './fieldComponentMap.js';

export type ProDescriptionFieldType =
  | NonNullable<FieldDefinition['type']>
  | 'tag'
  | 'badge'
  | 'avatar'
  | 'image'
  | 'progress'
  | 'fromNow'
  | 'password'
  | 'rate'
  | 'color'
  | 'daterange'
  | 'dateRange'
  | 'dateTime'
  | 'treeSelect'
  | 'digitRange'
  | 'jsonCode'
  | 'second'
  | 'switch'
  | 'checkbox';

export interface ProDescriptionsEditableConfig {
  editableKeys?: readonly string[] | undefined;
  /** 单行互斥编辑锁：开启后同一时刻仅允许激活一个字段编辑器 */
  onlyOneLineEditor?: boolean | undefined;
  onMutexBlocked?: ((attemptedKey: string, activeKey: string) => void) | undefined;
  onChange?: ((editableKeys: string[], editableRows: Record<string, unknown>) => void) | undefined;
  onSave?: ((key: string, record: Record<string, unknown>, originRow: Record<string, unknown>, value: unknown) => unknown | Promise<unknown>) | undefined;
  onCancel?: ((key: string, record: Record<string, unknown>, originRow: Record<string, unknown>) => void | Promise<void>) | undefined;
  actionRender?: Snippet<[{
    key: string;
    item: ProDescriptionItem;
    save: () => Promise<void>;
    cancel: () => void;
    isSaving: boolean;
    value: unknown;
  }]> | undefined;
}

export interface ProDescriptionItem {
  key: string;
  label: string;
  dataIndex?: string | string[] | undefined;
  value?: unknown;
  span?: number | 'filled';
  editable?: boolean;
  copyable?: boolean;
  ellipsis?: boolean;
  tooltip?: string | undefined;
  currency?: string;
  scale?: '100' | '1' | 'points' | 'ratio' | undefined;
  dict?: string | undefined;
  valueEnum?: ValueEnumMap;
  options?: Array<{ label: string; value: string | number; disabled?: boolean }>;
  type?: ProDescriptionFieldType;
  valueType?: ProDescriptionFieldType;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  render?: Snippet<[{ value: unknown; item: ProDescriptionItem; record: Record<string, unknown> }]> | undefined;
  renderText?: ((value: unknown, item: ProDescriptionItem, record: Record<string, unknown>) => string) | undefined;
}

export interface ProDescriptionsBreakpoints {
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
}

export interface ProDescriptionsProps {
  /** Title of the descriptions card */
  title?: string | Snippet;
  /** Optional resource + id binding to auto-fetch and save edits via DataProvider */
  resource?: string;
  id?: string | number;
  /** Optional standalone request loader */
  request?: (params?: Record<string, unknown>) => Promise<{ data?: Record<string, unknown>; items?: ProDescriptionItem[] } | Record<string, unknown> | ProDescriptionItem[]>;
  /** Reactive parameters forwarded to request */
  params?: Record<string, unknown> | undefined;
  /** Imperative action handle callback */
  actionRef?: (actions: { reload: () => Promise<void> }) => void;
  /** Explicit locale override */
  locale?: string | undefined;
  /** Empty placeholder label when no items */
  emptyText?: string;
  /** Whether to display a border around the container and between cells (default: true) */
  bordered?: boolean;
  /** Number of columns in a row (>= 1 / breakpoints) OR items array (ProDescriptions columns prop) */
  columns?: number | ProDescriptionsBreakpoints | ProDescriptionItem[];
  column?: number | ProDescriptionsBreakpoints;
  /** Density / size of the cells: 'mini' | 'small' | 'default' | 'large' (default: 'default') */
  size?: 'mini' | 'small' | 'default' | 'large';
  /** Layout direction of label and value: 'horizontal' | 'vertical' (default: 'horizontal') */
  layout?: 'horizontal' | 'vertical';
  /** List of description items to render */
  items?: ProDescriptionItem[];
  data?: ProDescriptionItem[];
  /** Optional record object for dataIndex lookup */
  record?: Record<string, unknown> | undefined;
  dataSource?: Record<string, unknown> | undefined;
  /** Whether to show a colon after the label in horizontal layout */
  colon?: boolean;
  /** Whether inline editing is enabled globally */
  editable?: boolean | ProDescriptionsEditableConfig;
  /** Optional validator before saving inline edit */
  validateEdit?: ((key: string, value: unknown) => string | undefined | Promise<string | undefined>) | undefined;
  /** Callback triggered when a field value is saved */
  onedit?: (key: string, value: unknown) => void | Promise<void>;
  /** Extra actions slot on the top right */
  extra?: Snippet;
  /** Children slot */
  children?: Snippet;
  /** Additional CSS classes */
  class?: string;
  style?: string | undefined;
  classNames?: SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>> | undefined;
  styles?: SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>> | undefined;
}

export const RESOURCE_DIRECT_TYPES = new Set([
  'currency', 'money', 'percent', 'boolean', 'date', 'datetime', 'dateTime',
  'daterange', 'dateRange', 'dateTimeRange', 'time', 'timeRange',
  'dateWeek', 'dateMonth', 'dateQuarter', 'dateYear',
  'url', 'email', 'code', 'json', 'jsonCode', 'number', 'digit',
  'avatar', 'image', 'progress', 'rate', 'rating', 'color', 'fromNow',
  'tags', 'select', 'radio', 'radioButton', 'digitRange', 'second', 'password', 'switch', 'checkbox',
]);

export function resolveNestedDataIndex(
  source: Record<string, unknown> | undefined,
  key: string,
  dataIndex?: string | string[],
): unknown {
  if (!source) return undefined;
  if (Array.isArray(dataIndex)) {
    let cur: unknown = source;
    for (const seg of dataIndex) {
      if (cur === null || typeof cur !== 'object') return undefined;
      cur = (cur as Record<string, unknown>)[seg];
    }
    return cur;
  }
  const pathKey = dataIndex ?? key;
  if (Object.prototype.hasOwnProperty.call(source, pathKey)) return source[pathKey];
  if (pathKey.includes('.')) {
    let cur: unknown = source;
    for (const seg of pathKey.split('.')) {
      if (cur === null || typeof cur !== 'object') return undefined;
      cur = (cur as Record<string, unknown>)[seg];
    }
    return cur;
  }
  return undefined;
}

export function resolveProDescriptionItemType(item: ProDescriptionItem): string | undefined {
  const raw = item.valueType ?? item.type;
  if (!raw) return undefined;
  if (raw === 'rating') return 'rate';
  return normalizeValueType(raw);
}

export function resolveProDescriptionEffectiveColumns(
  rawColumnSpec: number | ProDescriptionsBreakpoints | undefined,
): number {
  if (typeof rawColumnSpec === 'object' && rawColumnSpec !== null) {
    const top =
      rawColumnSpec.xl ??
      rawColumnSpec.lg ??
      rawColumnSpec.md ??
      rawColumnSpec.sm ??
      rawColumnSpec.xs ??
      3;
    return Math.max(1, Math.round(top));
  }
  if (typeof rawColumnSpec === 'number' && Number.isFinite(rawColumnSpec)) {
    return Math.max(1, Math.round(rawColumnSpec));
  }
  return 3;
}

export function buildResponsiveGridVarsStyle(bp: ProDescriptionsBreakpoints): string {
  const xs = Math.max(1, Math.round(bp.xs ?? 1));
  const sm = Math.max(1, Math.round(bp.sm ?? xs));
  const md = Math.max(1, Math.round(bp.md ?? sm));
  const lg = Math.max(1, Math.round(bp.lg ?? md));
  const xl = Math.max(1, Math.round(bp.xl ?? lg));
  return [
    `--svadmin-desc-cols-xs: ${xs}`,
    `--svadmin-desc-cols-sm: ${sm}`,
    `--svadmin-desc-cols-md: ${md}`,
    `--svadmin-desc-cols-lg: ${lg}`,
    `--svadmin-desc-cols-xl: ${xl}`,
  ].join('; ');
}

/** 计算每一项的列跨度，支持 `span="filled"` 自动填满当前行剩余列。 */
export function computeDescriptionItemSpans(
  items: readonly ProDescriptionItem[],
  totalColumns: number,
): number[] {
  const cols = Math.max(1, Math.round(totalColumns));
  let colOffset = 0;
  return items.map((item) => {
    const posInRow = colOffset % cols;
    if (item.span === 'filled') {
      const remaining = cols - posInRow;
      colOffset += remaining;
      return remaining;
    }
    const rawSpan = Math.max(1, Math.min(cols, Math.round(item.span ?? 1)));
    if (posInRow > 0 && posInRow + rawSpan > cols) {
      colOffset = (Math.floor(colOffset / cols) + 1) * cols + rawSpan;
    } else {
      colOffset += rawSpan;
    }
    return rawSpan;
  });
}

export function formatProDescriptionItemValue(
  item: ProDescriptionItem,
  activeRecord: Record<string, unknown>,
  locale: string,
  emptyValueText: string,
  yesLabel: string,
  noLabel: string,
): string {
  if (item.renderText) {
    return item.renderText(item.value, item, activeRecord);
  }
  const val = item.value;
  if (val === undefined || val === null || val === '') return emptyValueText;
  const enumEntry = resolveValueEnumEntry(item.valueEnum, val);
  if (enumEntry) return enumEntry.text;
  const matchedOpt = item.options?.find((o) => String(o.value) === String(val));
  if (matchedOpt) return matchedOpt.label;
  if (item.type === 'date' || item.type === 'datetime') {
    const normalized = val instanceof Date || typeof val === 'string' || typeof val === 'number' ? val : String(val);
    return formatAdminDate(normalized, {
      locale,
      dateStyle: 'medium',
      ...(item.type === 'datetime' ? { timeStyle: 'short' } : {}),
    }) || String(val);
  }
  if (item.type === 'currency' || item.type === 'money') {
    const numeric = typeof val === 'number' ? val : (typeof val === 'string' && val.trim() !== '' ? Number(val) : NaN);
    if (Number.isFinite(numeric)) {
      return formatAdminCurrency(numeric, { locale, currency: item.currency ?? 'USD' });
    }
  }
  if (item.type === 'percent' && typeof val === 'number') {
    const pctScale = item.scale === '1' || item.scale === 'ratio' ? 'ratio' : 'points';
    return formatAdminPercent(val, { locale, scale: pctScale });
  }
  if (item.type === 'boolean') {
    return val ? yesLabel : noLabel;
  }
  if (item.type === 'json') {
    return typeof val === 'string' ? val : JSON.stringify(val);
  }
  return String(val);
}

export function getDescriptionPaddingClass(size: 'mini' | 'small' | 'default' | 'large'): string {
  switch (size) {
    case 'mini':
      return 'px-2.5 py-1 text-xs';
    case 'small':
      return 'px-3 py-1.5 text-xs';
    case 'large':
      return 'px-5 py-3.5 text-sm';
    case 'default':
    default:
      return 'px-4 py-2.5 text-xs';
  }
}

export function getDescriptionTagToneClasses(tone?: ProDescriptionItem['tone']): string {
  switch (tone) {
    case 'success':
      return 'bg-success/10 text-success border-success/30';
    case 'warning':
      return 'bg-warning/10 text-warning border-warning/30';
    case 'danger':
      return 'bg-destructive/10 text-destructive border-destructive/30';
    case 'primary':
      return 'bg-primary/10 text-primary border-primary/30';
    case 'neutral':
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}
