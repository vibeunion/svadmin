/**
 * 纯函数字段投影、格式化、输入转换与表单校验工具（零 DOM 依赖）。
 *
 * 为 `GpuiAutoTable`、`GpuiAutoForm` 与 `GpuiShowPanel` 提供统一的数据契约语义，
 * 并兼容仅提供 `ResourceContract` 而未显式声明 `fields` 的精简资源定义。
 */
import {
  inspectContractFields,
  type BaseRecord,
  type ContractInspectedField,
  type FieldDefinition,
  type Filter,
  type ResourceDefinition,
} from '@svadmin/core/kernel';

export interface GpuiFieldOption {
  readonly label: string;
  readonly value: string;
  readonly disabled: boolean;
}

const NUMERIC_FIELD_TYPES = new Set<FieldDefinition['type']>([
  'number',
  'currency',
  'money',
  'percent',
  'slider',
  'rate',
  'rating',
]);

const ARRAY_FIELD_TYPES = new Set<FieldDefinition['type']>(['tags', 'multiselect']);

const JSON_FIELD_TYPES = new Set<FieldDefinition['type']>(['json', 'jsonCode']);

const NON_SEARCHABLE_TYPES = new Set<FieldDefinition['type']>([
  'boolean',
  'password',
  'json',
  'jsonCode',
  'daterange',
  'dateTimeRange',
  'timeRange',
  'number',
  'currency',
  'money',
  'percent',
  'slider',
  'rate',
  'rating',
]);

const MULTILINE_FIELD_TYPES = new Set<FieldDefinition['type']>([
  'textarea',
  'json',
  'jsonCode',
  'markdown',
  'code',
  'richtext',
]);

function humanizeFieldKey(key: string): string {
  const spaced = key
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/([a-z0-9])([A-Z])/gu, '$1 $2')
    .trim();
  if (!spaced) return key;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function synthesizeField(key: string): FieldDefinition {
  return {
    key,
    label: humanizeFieldKey(key),
    type: 'text',
    sortable: true,
    searchable: true,
  };
}

function contractFieldToDefinition(field: ContractInspectedField): FieldDefinition {
  const baseType: FieldDefinition['type'] =
    field.kind === 'number' || field.kind === 'integer'
      ? 'number'
      : field.kind === 'boolean'
        ? 'boolean'
        : field.kind === 'enum'
          ? 'select'
          : field.kind === 'array'
            ? 'tags'
            : field.kind === 'object'
              ? 'json'
              : 'text';
  const isSearchable = !NON_SEARCHABLE_TYPES.has(baseType);
  return {
    key: field.key,
    label: humanizeFieldKey(field.key),
    type: baseType,
    required: field.required && !field.nullable,
    sortable: baseType !== 'json' && baseType !== 'tags',
    searchable: isSearchable,
    ...(field.enumValues && field.enumValues.length > 0
      ? {
        options: field.enumValues.map((value) => ({
          label: String(value),
          value,
        })),
      }
      : {}),
  };
}

/**
 * 解析列表视图列定义；若资源仅携带 `ResourceContract` 或空 `fields`，
 * 自动通过 `inspectContractFields` 从契约结构或首行记录推断强语义列定义。
 */
export function resolveListFields(
  resource: ResourceDefinition,
  sampleRecords: readonly BaseRecord[] = [],
): readonly FieldDefinition[] {
  if (resource.fields.length > 0) {
    return resource.fields.filter((field) => field.showInList !== false);
  }
  if (resource.contract) {
    const inspected = inspectContractFields(resource.contract, 'show');
    if (inspected.length > 0) {
      return inspected.map(contractFieldToDefinition);
    }
  }
  const first = sampleRecords[0];
  if (first) {
    return Object.keys(first).map(synthesizeField);
  }
  return [];
}

/**
 * 解析详情只读面板字段定义。
 */
export function resolveShowFields(
  resource: ResourceDefinition,
  record?: BaseRecord | null,
): readonly FieldDefinition[] {
  if (resource.fields.length > 0) {
    return resource.fields.filter((field) => field.showInShow !== false);
  }
  if (resource.contract) {
    const inspected = inspectContractFields(resource.contract, 'show');
    if (inspected.length > 0) {
      return inspected.map(contractFieldToDefinition);
    }
  }
  if (record) {
    return Object.keys(record).map(synthesizeField);
  }
  return [];
}

/**
 * 解析新建或编辑表单字段定义；新建模式下默认隐藏 `id` 字段（除非显式开启 `showInCreate`）。
 */
export function resolveFormFields(
  resource: ResourceDefinition,
  mode: 'create' | 'edit',
): readonly FieldDefinition[] {
  if (resource.fields.length > 0) {
    return resource.fields.filter((field) => {
      if (field.showInForm === false) return false;
      if (mode === 'create') {
        if (field.key === 'id' && field.showInCreate !== true) return false;
        return field.showInCreate !== false;
      }
      return field.showInEdit !== false;
    });
  }
  if (resource.contract) {
    return inspectContractFields(resource.contract, mode === 'create' ? 'create' : 'edit')
      .map(contractFieldToDefinition);
  }
  return [];
}

/**
 * 归一化字段的静态枚举选项（兼容 `options` 与 `valueEnum`）。
 */
export function resolveFieldOptions(field: FieldDefinition): readonly GpuiFieldOption[] {
  if (field.options && field.options.length > 0) {
    return field.options.map((opt) => ({
      label: opt.label,
      value: String(opt.value),
      disabled: opt.disabled === true,
    }));
  }
  if (field.valueEnum) {
    return Object.entries(field.valueEnum).map(([key, entry]) => {
      if (typeof entry === 'string') {
        return { label: entry, value: key, disabled: false };
      }
      return {
        label: entry.text,
        value: key,
        disabled: entry.disabled === true,
      };
    });
  }
  return [];
}

export function isMultilineGpuiField(field: FieldDefinition): boolean {
  return MULTILINE_FIELD_TYPES.has(field.type);
}

/**
 * 将记录字段值格式化为适用于 GPUI 文本节点的安全显示字符串。
 */
export function formatGpuiCellValue(value: unknown, field?: FieldDefinition): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';

  if (field) {
    const options = resolveFieldOptions(field);
    if (options.length > 0) {
      if (Array.isArray(value)) {
        return value
          .map((item) => {
            const found = options.find((opt) => opt.value === String(item));
            return found ? found.label : String(item);
          })
          .join(', ');
      }
      const found = options.find((opt) => opt.value === String(value));
      if (found) return found.label;
    }

    if ((field.type === 'currency' || field.type === 'money') && typeof value === 'number') {
      const currency = field.currency ?? 'USD';
      try {
        return new Intl.NumberFormat(field.locale ?? 'en-US', {
          style: 'currency',
          currency,
        }).format(value);
      } catch {
        return `${currency} ${value.toFixed(field.precision ?? 2)}`;
      }
    }

    if (field.type === 'percent' && typeof value === 'number') {
      const pct = field.scale === '1' ? value * 100 : value;
      return `${pct.toFixed(field.precision ?? 0)}%`;
    }

    if (JSON_FIELD_TYPES.has(field.type) && typeof value === 'object') {
      try {
        return JSON.stringify(value);
      } catch {
        return String(value);
      }
    }
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(', ');
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return '[Object]';
    }
  }
  return String(value);
}

/**
 * 将记录初始值转为受控表单草稿值（string | boolean）。
 */
export function toGpuiDraftValue(
  value: unknown,
  field: FieldDefinition,
): string | boolean {
  if (field.type === 'boolean') {
    return Boolean(value ?? field.defaultValue ?? false);
  }
  const resolved = value !== undefined ? value : field.defaultValue;
  if (resolved === null || resolved === undefined) return '';
  if (Array.isArray(resolved)) {
    return resolved.map((item) => String(item)).join(', ');
  }
  if (JSON_FIELD_TYPES.has(field.type) && typeof resolved === 'object') {
    try {
      return JSON.stringify(resolved, null, 2);
    } catch {
      return '';
    }
  }
  return String(resolved);
}

/**
 * 将受控表单草稿值转换回强语义字段值；失败时返回可展示的错误提示。
 *
 * 在 `edit` 模式下清空非必填数值字段时返回 `null`，避免部分更新（PATCH）语义丢失清空操作。
 */
export function coerceGpuiFieldInput(
  raw: string | boolean,
  field: FieldDefinition,
  mode: 'create' | 'edit' = 'create',
): { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly error: string } {
  if (field.type === 'boolean') {
    return { ok: true, value: typeof raw === 'boolean' ? raw : raw === 'true' };
  }

  const text = typeof raw === 'boolean' ? (raw ? 'true' : 'false') : raw;
  const trimmed = text.trim();

  if (NUMERIC_FIELD_TYPES.has(field.type)) {
    if (trimmed === '') {
      if (mode === 'edit' && field.required !== true) {
        return { ok: true, value: null };
      }
      return { ok: true, value: undefined };
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      return { ok: false, error: `${field.label} must be a valid number` };
    }
    return { ok: true, value: parsed };
  }

  if (ARRAY_FIELD_TYPES.has(field.type)) {
    if (trimmed === '') return { ok: true, value: [] };
    const separator = field.separator ?? ',';
    return {
      ok: true,
      value: trimmed
        .split(separator)
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    };
  }

  if (JSON_FIELD_TYPES.has(field.type)) {
    if (trimmed === '') return { ok: true, value: null };
    try {
      return { ok: true, value: JSON.parse(trimmed) };
    } catch {
      return { ok: false, error: `${field.label} must be valid JSON` };
    }
  }

  const options = resolveFieldOptions(field);
  if (options.length > 0 && field.options) {
    const matched = field.options.find((opt) => String(opt.value) === text);
    if (matched) {
      return { ok: true, value: matched.value };
    }
  }

  return { ok: true, value: text };
}

/**
 * 校验表单字段的必填、数值边界与自定义校验规则。
 */
export function validateGpuiFormDraft(
  fields: readonly FieldDefinition[],
  values: Readonly<Record<string, unknown>>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const value = values[field.key];
    const isEmpty =
      value === undefined ||
      value === null ||
      (typeof value === 'string' && value.trim() === '') ||
      (Array.isArray(value) && value.length === 0);

    if (field.required === true && isEmpty) {
      errors[field.key] = `${field.label} is required`;
      continue;
    }

    if (!isEmpty && typeof value === 'number') {
      if (field.min !== undefined && value < field.min) {
        errors[field.key] = `${field.label} must be at least ${field.min}`;
        continue;
      }
      if (field.max !== undefined && value > field.max) {
        errors[field.key] = `${field.label} must be at most ${field.max}`;
        continue;
      }
    }

    if (field.validate) {
      const customError = field.validate(value, { ...values });
      if (customError) {
        errors[field.key] = customError;
      }
    }
  }
  return errors;
}

/**
 * 按搜索关键字构造 SVAdmin 标准 Filter，排除数值、密码、JSON、布尔与区间字段。
 */
export function buildSearchFilters(
  fields: readonly FieldDefinition[],
  query: string,
): Filter[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const candidates = fields.filter(
    (field) => field.searchable !== false && !NON_SEARCHABLE_TYPES.has(field.type),
  );
  if (candidates.length === 0) return [];
  if (candidates.length === 1) {
    const only = candidates[0];
    return only ? [{ field: only.key, operator: 'contains', value: trimmed }] : [];
  }
  return [
    {
      operator: 'or',
      value: candidates.map((field) => ({
        field: field.key,
        operator: 'contains' as const,
        value: trimmed,
      })),
    },
  ];
}

export function resolveRecordId(
  record: BaseRecord,
  primaryKey = 'id',
): string | number | undefined {
  const raw = record[primaryKey];
  if (typeof raw === 'string' || typeof raw === 'number') return raw;
  return undefined;
}
