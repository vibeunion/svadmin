import type { FieldDefinition, ValueEnumMap } from '@svadmin/core';
import type { JsonSchemaFormSchema } from './json-schema-form-state.js';
import type { SchemaFormIssue } from './enterprise/json-schema-form.js';
import type { ProFormColProps, ProFormRowProps } from './auto-form-pro-utils.js';
import { isPlainTransformRecord } from './auto-form-values.js';
import type { LightFilterItem } from './light-filter-types.js';
import type { RemoteFieldOption, RemoteOptionsRequest } from './fieldComponentMap.js';
import {
  deleteProFormPathValue,
  getProFormPathValue,
  hasProFormPathValue,
  normalizeProFormFieldName,
  setProFormPathValue,
  type ProFormFieldName,
} from './pro-form/pro-form-context.svelte.js';

export interface BetaSchemaRule {
  required?: boolean | undefined;
  message?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  pattern?: string | RegExp | undefined;
  validator?: ((value: unknown, values: Record<string, unknown>) => string | undefined | Promise<string | undefined>) | undefined;
}

export interface BetaSchemaColumn {
  title?: string | undefined;
  label?: string | undefined;
  name?: ProFormFieldName | readonly ProFormFieldName[] | undefined;
  dataIndex?: string | string[] | undefined;
  key?: string | undefined;
  valueType?: string | undefined;
  valueEnum?: ValueEnumMap | undefined;
  initialValue?: unknown | undefined;
  default?: unknown | undefined;
  description?: string | undefined;
  tooltip?: string | undefined;
  placeholder?: string | undefined;
  readonly?: boolean | undefined;
  hideInForm?: boolean | undefined;
  required?: boolean | undefined;
  min?: number | undefined;
  max?: number | undefined;
  minItems?: number | undefined;
  maxItems?: number | undefined;
  step?: number | undefined;
  precision?: number | undefined;
  scale?: '100' | '1' | undefined;
  currency?: string | undefined;
  resource?: string | undefined;
  optionLabel?: string | undefined;
  optionValue?: string | undefined;
  multiple?: boolean | undefined;
  accept?: string | undefined;
  maxSize?: number | undefined;
  otpLength?: number | undefined;
  debounceTime?: number | undefined;
  clearOnDependencyChange?: boolean | undefined;
  colSize?: number | undefined;
  draggable?: boolean | undefined;
  alwaysShowItemLabel?: boolean | undefined;
  creatorRecord?: Record<string, unknown> | (() => Record<string, unknown>) | undefined;
  creatorButtonProps?: { creatorButtonText?: string; position?: 'top' | 'bottom'; disabled?: boolean } | false | undefined;
  copyIconProps?: { tooltipText?: string; disabled?: boolean } | false | undefined;
  deleteIconProps?: { tooltipText?: string; disabled?: boolean } | false | undefined;
  options?: readonly RemoteFieldOption[] | undefined;
  treeOptions?: FieldDefinition['treeOptions'] | undefined;
  cascaderOptions?: FieldDefinition['cascaderOptions'] | undefined;
  transferData?: FieldDefinition['transferData'] | undefined;
  dateInput?: FieldDefinition['dateInput'] | undefined;
  fieldProps?: Record<string, unknown> | ((form: unknown, config: unknown) => Record<string, unknown>) | undefined;
  formItemProps?: {
    rules?: readonly BetaSchemaRule[] | undefined;
    required?: boolean | undefined;
    [key: string]: unknown;
  } | undefined;
  colProps?: ProFormColProps | undefined;
  rowProps?: ProFormRowProps | undefined;
  grid?: boolean | undefined;
  dependencies?: readonly ProFormFieldName[] | undefined;
  request?: RemoteOptionsRequest | undefined;
  params?: Record<string, unknown> | undefined;
  convertValue?: ((value: unknown, values: Record<string, unknown>) => unknown) | undefined;
  transform?: ((value: unknown, values: Record<string, unknown>, namePath?: readonly string[]) => unknown) | undefined;
  columns?: readonly BetaSchemaColumn[] | ((values: Record<string, unknown>) => readonly BetaSchemaColumn[]) | undefined;
}

export interface BetaSchemaStepConfig {
  title?: string | undefined;
  subTitle?: string | undefined;
  description?: string | undefined;
}

export interface BetaSchemaGroupMeta {
  key: string;
  title?: string | undefined;
  description?: string | undefined;
  grid?: boolean | undefined;
  rowProps?: ProFormRowProps | undefined;
  colProps?: ProFormColProps | undefined;
  fieldKeys: string[];
}

export interface BetaSchemaFormSetMeta {
  key: string;
  title?: string | undefined;
  columns: readonly BetaSchemaColumn[];
  colProps?: ProFormColProps | undefined;
}

export interface BetaSchemaMeta {
  groups: BetaSchemaGroupMeta[];
  dividerKeys: Set<string>;
  dividerTitles: Record<string, string | undefined>;
  formSets: Record<string, BetaSchemaFormSetMeta>;
  formListColumns: Record<string, readonly BetaSchemaColumn[]>;
  formListMetas: Record<string, BetaSchemaMeta>;
  columnMap: Record<string, BetaSchemaColumn>;
  colPropsMap: Record<string, ProFormColProps>;
  rulesMap: Record<string, readonly BetaSchemaRule[]>;
  fieldPropsMap: Record<string, BetaSchemaColumn['fieldProps']>;
  requestMap: Record<string, BetaSchemaColumn['request']>;
  paramsMap: Record<string, Record<string, unknown> | undefined>;
  dependenciesMap: Record<string, readonly string[] | undefined>;
  convertValueMap: Record<string, NonNullable<BetaSchemaColumn['convertValue']>>;
  transformMap: Record<string, NonNullable<BetaSchemaColumn['transform']>>;
  steps: BetaSchemaStepConfig[];
}

export function normalizeBetaDependencyNames(
  raw: ProFormFieldName | readonly ProFormFieldName[] | undefined,
  currentValues?: Record<string, unknown>,
): ProFormFieldName[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) return [raw as ProFormFieldName];
  if (raw.length === 0) return [];
  if (raw.some((item) => Array.isArray(item))) {
    return [...(raw as readonly ProFormFieldName[])];
  }
  const flat = raw as readonly (string | number)[];
  if (flat.some((item) => typeof item === 'number')) {
    return [flat];
  }
  if (flat.length > 1 && currentValues) {
    const first = String(flat[0] ?? '');
    const second = String(flat[1] ?? '');
    const firstVal = currentValues[first];
    if (
      firstVal !== null
      && typeof firstVal === 'object'
      && !Object.prototype.hasOwnProperty.call(currentValues, second)
    ) {
      return [flat];
    }
  }
  return flat.map(String);
}

export function extractColumnDependencyNames(
  col: BetaSchemaColumn,
  currentValues?: Record<string, unknown>,
): ProFormFieldName[] | undefined {
  if (col.name !== undefined) {
    return normalizeBetaDependencyNames(col.name, currentValues);
  }
  if (col.dependencies !== undefined) {
    return [...col.dependencies];
  }
  return undefined;
}

export function pickDependencyValues(
  currentValues: Record<string, unknown>,
  depNames: readonly ProFormFieldName[] | undefined,
): Record<string, unknown> {
  if (!depNames) return currentValues;
  let subset: Record<string, unknown> = {};
  for (const dep of depNames) {
    const val = getProFormPathValue(currentValues, dep);
    if (Array.isArray(dep)) {
      subset = setProFormPathValue(subset, dep, val);
    } else {
      const key = String(dep);
      subset[key] = val;
    }
  }
  return subset;
}

export function collectBetaDependencyFilter(
  columns: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[] | undefined,
  currentValues?: Record<string, unknown>,
): { watchAll: boolean; names: ProFormFieldName[] } {
  const names: ProFormFieldName[] = [];
  let watchAll = false;
  if (!columns || columns.length === 0) return { watchAll: false, names };

  const visit = (cols: readonly BetaSchemaColumn[]): void => {
    for (const col of cols) {
      if (!col || col.hideInForm) continue;
      if (col.valueType === 'dependency') {
        const depNames = extractColumnDependencyNames(col, currentValues);
        if (!depNames || depNames.length === 0) {
          watchAll = true;
        } else {
          names.push(...depNames);
        }
        continue;
      }
      if (col.valueType === 'group' && Array.isArray(col.columns)) {
        visit(col.columns);
      } else if (col.valueType === 'formList' && Array.isArray(col.columns)) {
        const listKey = Array.isArray(col.dataIndex) ? col.dataIndex.join('.') : (col.dataIndex ?? col.key);
        const hasDepChild = col.columns.some((child) => child?.valueType === 'dependency');
        if (hasDepChild) {
          if (listKey) names.push(listKey);
          else watchAll = true;
        }
      }
    }
  };

  if (Array.isArray(columns[0])) {
    for (const stepCols of columns as readonly (readonly BetaSchemaColumn[])[]) {
      visit(stepCols);
    }
  } else {
    visit(columns as readonly BetaSchemaColumn[]);
  }
  return { watchAll, names };
}

export function seedBetaColumnDefaults(
  columns: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[] | undefined,
  baseValues: Record<string, unknown>,
): Record<string, unknown> {
  const seeded: Record<string, unknown> = { ...baseValues };
  if (!columns || columns.length === 0) return seeded;
  const visit = (cols: readonly BetaSchemaColumn[]): void => {
    for (const col of cols) {
      if (!col || col.hideInForm) continue;
      if (col.valueType === 'group' && Array.isArray(col.columns)) {
        visit(col.columns);
        continue;
      }
      const key = Array.isArray(col.dataIndex) ? col.dataIndex.join('.') : (col.dataIndex ?? col.key);
      if (key && seeded[key] === undefined) {
        const defVal = col.initialValue !== undefined ? col.initialValue : col.default;
        if (defVal !== undefined) seeded[key] = defVal;
      }
    }
  };
  if (Array.isArray(columns[0])) {
    for (const stepCols of columns as readonly (readonly BetaSchemaColumn[])[]) visit(stepCols);
  } else {
    visit(columns as readonly BetaSchemaColumn[]);
  }
  return seeded;
}

export function hasDependencyValuesChanged(
  nextValues: Record<string, unknown>,
  prevValues: Record<string, unknown>,
  depNames: readonly ProFormFieldName[],
): boolean {
  for (const dep of depNames) {
    const a = getProFormPathValue(nextValues, dep);
    const b = getProFormPathValue(prevValues, dep);
    if (JSON.stringify(a) !== JSON.stringify(b)) return true;
  }
  return false;
}

export function normalizeBetaStringDeps(
  deps: readonly ProFormFieldName[] | undefined,
): readonly string[] | undefined {
  if (!deps || deps.length === 0) return undefined;
  return deps.map((d) => normalizeProFormFieldName(d) ?? '').filter(Boolean);
}

function checkSyncRule(
  key: string,
  val: unknown,
  rule: BetaSchemaRule,
): string | undefined {
  if (rule.required) {
    const empty = val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0);
    if (empty) return rule.message ?? `${key} is required`;
  }
  if (rule.min !== undefined) {
    if (typeof val === 'string' && val.length < rule.min) return rule.message ?? `Minimum length is ${rule.min}`;
    if (typeof val === 'number' && val < rule.min) return rule.message ?? `Minimum value is ${rule.min}`;
  }
  if (rule.max !== undefined) {
    if (typeof val === 'string' && val.length > rule.max) return rule.message ?? `Maximum length is ${rule.max}`;
    if (typeof val === 'number' && val > rule.max) return rule.message ?? `Maximum value is ${rule.max}`;
  }
  if (rule.pattern && typeof val === 'string' && val) {
    const re = typeof rule.pattern === 'string' ? new RegExp(rule.pattern) : rule.pattern;
    if (!re.test(val)) return rule.message ?? 'Invalid format';
  }
  return undefined;
}

export function validateBetaSchemaRules(
  rulesMap: Record<string, readonly BetaSchemaRule[]> | undefined,
  values: Record<string, unknown>,
  targetKeys?: ReadonlySet<string>,
  formListMetas?: Record<string, BetaSchemaMeta>,
): { issues: SchemaFormIssue[]; messages: Record<string, string> } | Promise<{ issues: SchemaFormIssue[]; messages: Record<string, string> }> {
  const issues: SchemaFormIssue[] = [];
  const messages: Record<string, string> = {};
  if (!rulesMap) return { issues, messages };

  const asyncTasks: Array<{ key: string; promise: Promise<string | undefined> }> = [];
  for (const [key, rules] of Object.entries(rulesMap)) {
    if (targetKeys && !targetKeys.has(key)) continue;
    const val = values[key];
    for (const rule of rules) {
      let failedMsg = checkSyncRule(key, val, rule);
      if (!failedMsg && rule.validator) {
        const res = rule.validator(val, values);
        if (res && typeof (res as PromiseLike<string | undefined>).then === 'function') {
          asyncTasks.push({ key, promise: res as Promise<string | undefined> });
          break;
        }
        if (typeof res === 'string' && res) failedMsg = res;
      }
      if (failedMsg) {
        const pointer = `/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
        issues.push({ path: pointer, code: 'invalid-value' });
        messages[pointer] = failedMsg;
        break;
      }
    }
  }
  if (formListMetas) {
    for (const [listKey, listMeta] of Object.entries(formListMetas)) {
      if (targetKeys && !targetKeys.has(listKey)) continue;
      const arr = values[listKey];
      if (!Array.isArray(arr)) continue;
      for (let idx = 0; idx < arr.length; idx += 1) {
        const row = arr[idx];
        if (!row || typeof row !== 'object') continue;
        const rowRec = row as Record<string, unknown>;
        for (const [itemKey, itemRules] of Object.entries(listMeta.rulesMap)) {
          const val = rowRec[itemKey];
          const ptr = `/${listKey.replaceAll('~', '~0').replaceAll('/', '~1')}/${idx}/${itemKey.replaceAll('~', '~0').replaceAll('/', '~1')}`;
          for (const rule of itemRules) {
            let failedMsg = checkSyncRule(itemKey, val, rule);
            if (!failedMsg && rule.validator) {
              const res = rule.validator(val, rowRec);
              if (res && typeof (res as PromiseLike<string | undefined>).then === 'function') {
                asyncTasks.push({ key: `${listKey}/${idx}/${itemKey}`, promise: res as Promise<string | undefined> });
                break;
              }
              if (typeof res === 'string' && res) failedMsg = res;
            }
            if (failedMsg) {
              issues.push({ path: ptr, code: 'invalid-value' });
              messages[ptr] = failedMsg;
              break;
            }
          }
        }
      }
    }
  }
  if (asyncTasks.length === 0) return { issues, messages };
  return Promise.all(asyncTasks.map(async (t) => ({ key: t.key, msg: await t.promise }))).then((resolved) => {
    for (const item of resolved) {
      if (typeof item.msg === 'string' && item.msg) {
        const pointer = item.key.includes('/')
          ? `/${item.key}`
          : `/${item.key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
        issues.push({ path: pointer, code: 'invalid-value' });
        messages[pointer] = item.msg;
      }
    }
    return { issues, messages };
  });
}

export function stripSyntheticSchemaValues(
  payload: Record<string, unknown>,
  meta: BetaSchemaMeta | undefined,
): Record<string, unknown> {
  if (!meta || meta.dividerKeys.size === 0) return payload;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (!meta.dividerKeys.has(k)) out[k] = v;
  }
  return out;
}

export function applyBetaConvertValues(
  raw: Record<string, unknown>,
  meta: BetaSchemaMeta | undefined,
): Record<string, unknown> {
  if (!meta) return raw;
  let next = { ...raw };
  for (const [key, fn] of Object.entries(meta.convertValueMap)) {
    if (!hasProFormPathValue(next, key)) continue;
    const cur = getProFormPathValue(next, key);
    next = setProFormPathValue(next, key, fn(cur, next));
  }
  for (const [listKey, listMeta] of Object.entries(meta.formListMetas)) {
    if (!hasProFormPathValue(next, listKey)) continue;
    const arr = getProFormPathValue(next, listKey);
    if (!Array.isArray(arr)) continue;
    const nextArr = arr.map((row) =>
      row && typeof row === 'object' && !Array.isArray(row)
        ? applyBetaConvertValues(row as Record<string, unknown>, listMeta)
        : row,
    );
    next = setProFormPathValue(next, listKey, nextArr);
  }
  return next;
}

export function applyBetaTransforms(
  raw: Record<string, unknown>,
  meta: BetaSchemaMeta | undefined,
  parentPath: readonly string[] = [],
): Record<string, unknown> {
  if (!meta) return raw;
  let next = { ...raw };
  for (const [key, fn] of Object.entries(meta.transformMap)) {
    if (!hasProFormPathValue(next, key)) continue;
    const cur = getProFormPathValue(next, key);
    const transformed = fn(cur, next, [...parentPath, key]);
    if (isPlainTransformRecord(transformed)) {
      next = deleteProFormPathValue(next, key);
      next = { ...next, ...transformed };
    } else {
      next = setProFormPathValue(next, key, transformed);
    }
  }
  for (const [listKey, listMeta] of Object.entries(meta.formListMetas)) {
    if (!hasProFormPathValue(next, listKey)) continue;
    const arr = getProFormPathValue(next, listKey);
    if (!Array.isArray(arr)) continue;
    const nextArr = arr.map((row, idx) =>
      row && typeof row === 'object' && !Array.isArray(row)
        ? applyBetaTransforms(row as Record<string, unknown>, listMeta, [...parentPath, listKey, String(idx)])
        : row,
    );
    next = setProFormPathValue(next, listKey, nextArr);
  }
  return next;
}

export function schemaPropertiesToLightFilterItems(
  properties: Record<string, JsonSchemaFormSchema> | undefined,
  meta: BetaSchemaMeta | undefined,
): LightFilterItem[] {
  if (!properties) return [];
  const items: LightFilterItem[] = [];
  for (const [key, node] of Object.entries(properties)) {
    if (meta?.dividerKeys.has(key) || node.valueType === 'divider') continue;
    const vt = node.valueType;
    const type: LightFilterItem['type'] =
      vt === 'select' || node.valueEnum || (node.enum && node.enum.length > 0)
        ? 'select'
        : vt === 'multiselect' || vt === 'checkbox-group'
          ? 'multiselect'
          : vt === 'daterange' || vt === 'dateRange'
            ? 'daterange'
            : vt === 'date'
              ? 'date'
              : vt === 'digitRange'
                ? 'digitRange'
                : vt === 'switch'
                  ? 'switch'
                  : vt === 'cascader'
                    ? 'cascader'
                    : vt === 'treeSelect' || vt === 'tree-select'
                      ? 'treeSelect'
                      : vt === 'digit' || vt === 'number' || node.type === 'number'
                        ? 'number'
                        : 'input';
    const colOpts = meta?.columnMap[key]?.options;
    const rawOpts = Array.isArray(colOpts) && colOpts.length > 0 ? colOpts : node.enum;
    items.push({
      key,
      label: node.title ?? key,
      type,
      ...(node.placeholder ? { placeholder: node.placeholder } : {}),
      ...(node.valueEnum ? { valueEnum: node.valueEnum } : {}),
      ...(rawOpts ? {
        options: rawOpts.map((opt) =>
          opt && typeof opt === 'object' && 'value' in opt && 'label' in opt
            ? { label: String((opt as { label: unknown }).label), value: (opt as { value: string | number }).value }
            : { label: String(opt), value: typeof opt === 'number' ? opt : String(opt) },
        ),
      } : {}),
      ...(node.treeOptions ? { treeOptions: node.treeOptions as NonNullable<LightFilterItem['treeOptions']> } : {}),
      ...(node.cascaderOptions ? { cascaderOptions: node.cascaderOptions as NonNullable<LightFilterItem['cascaderOptions']> } : {}),
    });
  }
  return items;
}
