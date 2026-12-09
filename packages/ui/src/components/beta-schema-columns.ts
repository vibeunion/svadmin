import type { ValueEnumMap } from '@svadmin/core';
import type { JsonSchemaFormSchema } from './json-schema-form-state.js';
import type { SchemaFormIssue } from './enterprise/json-schema-form.js';
import type { ProFormColProps, ProFormRowProps } from './auto-form-pro-utils.js';
import type { LightFilterItem } from './light-filter-types.js';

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
  dataIndex?: string | string[] | undefined;
  key?: string | undefined;
  valueType?: string | undefined;
  valueEnum?: ValueEnumMap | undefined;
  initialValue?: unknown | undefined;
  default?: unknown | undefined;
  description?: string | undefined;
  tooltip?: string | undefined;
  readonly?: boolean | undefined;
  hideInForm?: boolean | undefined;
  required?: boolean | undefined;
  fieldProps?: Record<string, unknown> | ((form: unknown, config: unknown) => Record<string, unknown>) | undefined;
  formItemProps?: {
    rules?: readonly BetaSchemaRule[] | undefined;
    required?: boolean | undefined;
    [key: string]: unknown;
  } | undefined;
  colProps?: ProFormColProps | undefined;
  rowProps?: ProFormRowProps | undefined;
  grid?: boolean | undefined;
  dependencies?: string[] | undefined;
  request?: ((params?: Record<string, unknown>) => Promise<readonly { label: string; value: string | number; disabled?: boolean }[]>) | undefined;
  params?: Record<string, unknown> | undefined;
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
  colPropsMap: Record<string, ProFormColProps>;
  rulesMap: Record<string, readonly BetaSchemaRule[]>;
  fieldPropsMap: Record<string, BetaSchemaColumn['fieldProps']>;
  requestMap: Record<string, BetaSchemaColumn['request']>;
  paramsMap: Record<string, Record<string, unknown> | undefined>;
  dependenciesMap: Record<string, readonly string[] | undefined>;
  steps: BetaSchemaStepConfig[];
}

const schemaMetaRegistry = new WeakMap<object, BetaSchemaMeta>();

export function getBetaSchemaMeta(schema: object | undefined): BetaSchemaMeta | undefined {
  return schema ? schemaMetaRegistry.get(schema) : undefined;
}

export function is2DBetaSchemaColumns(
  columns: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[] | undefined,
): columns is readonly (readonly BetaSchemaColumn[])[] {
  return Array.isArray(columns) && columns.length > 0 && Array.isArray(columns[0]);
}

function mapValueTypeToJsonType(valueType?: string): string {
  switch (valueType) {
    case 'digit':
    case 'number':
    case 'money':
    case 'currency':
    case 'percent':
    case 'rate':
    case 'rating':
    case 'slider':
      return 'number';
    case 'switch':
    case 'boolean':
    case 'checkbox':
      return 'boolean';
    case 'dateRange':
    case 'daterange':
    case 'dateTimeRange':
    case 'timeRange':
      return 'object';
    case 'checkbox-group':
    case 'multiselect':
    case 'tags':
    case 'digitRange':
    case 'cascader':
    case 'upload':
    case 'formList':
    case 'formSet':
    case 'array':
      return 'array';
    default:
      return 'string';
  }
}

export const schemaGridClasses: Record<1 | 2 | 3 | 4, string> = {
  1: 'space-y-3.5',
  2: 'grid grid-cols-1 gap-3.5 md:grid-cols-2',
  3: 'grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3',
  4: 'grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-4',
};

export const schemaSpanClasses: Record<1 | 2 | 3 | 4, string> = {
  1: '',
  2: 'md:col-span-2',
  3: 'md:col-span-2 lg:col-span-3',
  4: 'md:col-span-2 lg:col-span-4',
};

export function schemaColumnsClass(columns: number): string {
  return schemaGridClasses[(columns as 1 | 2 | 3 | 4)] ?? schemaGridClasses[1];
}

export function schemaSpanClass(span: number): string {
  return schemaSpanClasses[(span as 1 | 2 | 3 | 4)] ?? '';
}

export function schemaEnumToken(index: number, usePrefix: boolean): string {
  return usePrefix ? `__json_enum_${index}` : String(index);
}

export function schemaEnumIndex(current: unknown, options: JsonSchemaFormSchema['enum']): number {
  return options?.findIndex((option) => Object.is(option, current)) ?? -1;
}

export function schemaEnumValue(raw: string, options: JsonSchemaFormSchema['enum']): unknown {
  if (!/^(?:__json_enum_)?(0|[1-9]\d*)$/.test(raw)) return undefined;
  const index = Number(raw.replace(/^__json_enum_/, ''));
  return Number.isSafeInteger(index) ? options?.[index] : undefined;
}

function createEmptyMeta(): BetaSchemaMeta {
  return {
    groups: [],
    dividerKeys: new Set<string>(),
    dividerTitles: {},
    formSets: {},
    formListColumns: {},
    colPropsMap: {},
    rulesMap: {},
    fieldPropsMap: {},
    requestMap: {},
    paramsMap: {},
    dependenciesMap: {},
    steps: [],
  };
}

function buildColumnNode(
  col: BetaSchemaColumn,
  rawKey: string,
  meta: BetaSchemaMeta,
  currentValues: Record<string, unknown>,
  sectionLayout?: JsonSchemaFormSchema['layout'],
): { node: JsonSchemaFormSchema; isRequired: boolean } {
  const rules = col.formItemProps?.rules ?? [];
  const isReq = Boolean(
    col.required
    || col.formItemProps?.required
    || rules.some((r) => Boolean(r.required)),
  );
  if (rules.length > 0 || isReq) {
    const normalizedRules: BetaSchemaRule[] = isReq && !rules.some((r) => r.required)
      ? [{ required: true }, ...rules]
      : [...rules];
    meta.rulesMap[rawKey] = normalizedRules;
  }
  if (col.colProps) meta.colPropsMap[rawKey] = col.colProps;

  const fp = typeof col.fieldProps === 'function' ? col.fieldProps(undefined, { entity: currentValues }) : (col.fieldProps ?? {});
  if (col.fieldProps) meta.fieldPropsMap[rawKey] = col.fieldProps;
  if (col.request) meta.requestMap[rawKey] = col.request;
  if (col.params) meta.paramsMap[rawKey] = col.params;
  if (col.dependencies) meta.dependenciesMap[rawKey] = col.dependencies;

  const jsonType = mapValueTypeToJsonType(col.valueType);
  const colTitle = col.title ?? col.label;
  const colDesc = col.description ?? col.tooltip;
  const node: JsonSchemaFormSchema = {
    type: jsonType,
    ...(colTitle ? { title: colTitle } : {}),
    ...(colDesc ? { description: colDesc } : {}),
    ...(col.valueType ? { valueType: col.valueType } : {}),
    ...(col.valueEnum ? { valueEnum: col.valueEnum } : {}),
    ...(col.initialValue !== undefined ? { default: col.initialValue } : col.default !== undefined ? { default: col.default } : {}),
    ...(col.readonly ? { readOnly: true } : {}),
    ...(sectionLayout ? { layout: sectionLayout } : {}),
    ...(typeof fp['placeholder'] === 'string' ? { placeholder: fp['placeholder'] } : {}),
    ...(Array.isArray(fp['options']) ? { enum: fp['options'] as NonNullable<JsonSchemaFormSchema['enum']> } : {}),
    ...(Array.isArray(fp['treeOptions']) ? { treeOptions: fp['treeOptions'] as NonNullable<JsonSchemaFormSchema['treeOptions']> } : {}),
    ...(Array.isArray(fp['cascaderOptions']) ? { cascaderOptions: fp['cascaderOptions'] as NonNullable<JsonSchemaFormSchema['cascaderOptions']> } : {}),
  };

  for (const rule of rules) {
    if (rule.min !== undefined) {
      if (jsonType === 'number') node.minimum = rule.min;
      else if (jsonType === 'string') node.minLength = rule.min;
    }
    if (rule.max !== undefined) {
      if (jsonType === 'number') node.maximum = rule.max;
      else if (jsonType === 'string') node.maxLength = rule.max;
    }
    if (rule.pattern !== undefined && jsonType === 'string') {
      node.pattern = typeof rule.pattern === 'string' ? rule.pattern : rule.pattern.source;
    }
  }

  if (col.valueType === 'formList') {
    const itemCols = typeof col.columns === 'function' ? col.columns(currentValues) : col.columns;
    if (Array.isArray(itemCols) && itemCols.length > 0) {
      meta.formListColumns[rawKey] = itemCols;
      const itemSchema = columnsToJsonSchema(itemCols, undefined, currentValues);
      node.items = {
        type: 'object',
        ...(itemSchema.properties ? { properties: itemSchema.properties } : {}),
        ...(itemSchema.required ? { required: itemSchema.required } : {}),
      };
    } else {
      node.items = { type: 'object', properties: {} };
    }
  } else if (col.valueType === 'formSet') {
    const setCols = typeof col.columns === 'function' ? col.columns(currentValues) : col.columns;
    if (Array.isArray(setCols) && setCols.length > 0) {
      meta.formSets[rawKey] = {
        key: rawKey,
        title: col.title ?? col.label,
        columns: setCols,
        ...(col.colProps ? { colProps: col.colProps } : {}),
      };
    }
    node.items = { type: 'string' };
  }

  return { node, isRequired: isReq };
}

export function columnsToJsonSchema(
  columns: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[],
  title?: string,
  currentValues: Record<string, unknown> = {},
  stepsConfig?: readonly BetaSchemaStepConfig[],
): JsonSchemaFormSchema {
  if (is2DBetaSchemaColumns(columns)) {
    const properties: Record<string, JsonSchemaFormSchema> = {};
    const required: string[] = [];
    const meta = createEmptyMeta();
    columns.forEach((stepCols, stepIndex) => {
      const stepCfg = stepsConfig?.[stepIndex];
      const stepTitle = stepCfg?.title ?? `Step ${stepIndex + 1}`;
      meta.steps.push({
        title: stepTitle,
        ...(stepCfg?.subTitle ? { subTitle: stepCfg.subTitle } : {}),
        ...(stepCfg?.description ? { description: stepCfg.description } : {}),
      });
      const stepSchema = columnsToJsonSchema(stepCols, undefined, currentValues);
      const stepMeta = getBetaSchemaMeta(stepSchema);
      for (const [k, child] of Object.entries(stepSchema.properties ?? {})) {
        properties[k] = {
          ...child,
          layout: {
            type: 'steps',
            step: stepIndex + 1,
            title: stepTitle,
            ...(stepCfg?.description ? { description: stepCfg.description } : {}),
          },
        };
      }
      if (stepSchema.required) required.push(...stepSchema.required);
      if (stepMeta) {
        stepMeta.dividerKeys.forEach((dk) => meta.dividerKeys.add(dk));
        Object.assign(meta.dividerTitles, stepMeta.dividerTitles);
        Object.assign(meta.formSets, stepMeta.formSets);
        Object.assign(meta.formListColumns, stepMeta.formListColumns);
        Object.assign(meta.colPropsMap, stepMeta.colPropsMap);
        Object.assign(meta.rulesMap, stepMeta.rulesMap);
        Object.assign(meta.fieldPropsMap, stepMeta.fieldPropsMap);
        Object.assign(meta.requestMap, stepMeta.requestMap);
        Object.assign(meta.paramsMap, stepMeta.paramsMap);
        Object.assign(meta.dependenciesMap, stepMeta.dependenciesMap);
      }
    });
    const out: JsonSchemaFormSchema = {
      type: 'object',
      ...(title ? { title } : {}),
      properties,
      ...(required.length > 0 ? { required } : {}),
    };
    schemaMetaRegistry.set(out, meta);
    return out;
  }

  const properties: Record<string, JsonSchemaFormSchema> = {};
  const required: string[] = [];
  const meta = createEmptyMeta();
  let dividerCounter = 0;
  let groupCounter = 0;

  function visitColumns(cols: readonly BetaSchemaColumn[], activeGroup?: BetaSchemaGroupMeta): void {
    for (let i = 0; i < cols.length; i += 1) {
      const col = cols[i];
      if (!col || col.hideInForm) continue;

      if (col.valueType === 'group' && Array.isArray(col.columns)) {
        const groupKey = col.key ?? (Array.isArray(col.dataIndex) ? col.dataIndex.join('.') : col.dataIndex) ?? `group_${groupCounter++}`;
        const groupTitle = col.title ?? col.label;
        const groupMeta: BetaSchemaGroupMeta = {
          key: groupKey,
          ...(groupTitle ? { title: groupTitle } : {}),
          ...(col.description ?? col.tooltip ? { description: col.description ?? col.tooltip } : {}),
          ...(col.grid !== undefined ? { grid: col.grid } : {}),
          ...(col.rowProps ? { rowProps: col.rowProps } : {}),
          ...(col.colProps ? { colProps: col.colProps } : {}),
          fieldKeys: [],
        };
        meta.groups.push(groupMeta);
        visitColumns(col.columns, groupMeta);
        continue;
      }

      if (col.valueType === 'dependency' && typeof col.columns === 'function') {
        const dynamicCols = col.columns(currentValues);
        if (Array.isArray(dynamicCols)) visitColumns(dynamicCols, activeGroup);
        continue;
      }

      if (col.valueType === 'divider') {
        const divKey = (Array.isArray(col.dataIndex) ? col.dataIndex.join('.') : (col.dataIndex ?? col.key)) ?? `__divider_${dividerCounter++}`;
        meta.dividerKeys.add(divKey);
        meta.dividerTitles[divKey] = col.title ?? col.label;
        if (activeGroup) activeGroup.fieldKeys.push(divKey);
        const divTitle = col.title ?? col.label;
        properties[divKey] = {
          type: 'string',
          valueType: 'divider',
          ...(divTitle ? { title: divTitle } : {}),
          ...(activeGroup?.title ? { layout: { type: 'section', title: activeGroup.title } } : {}),
        };
        continue;
      }

      const rawKey = Array.isArray(col.dataIndex) ? col.dataIndex.join('.') : (col.dataIndex ?? col.key);
      if (!rawKey) continue;

      if (activeGroup) activeGroup.fieldKeys.push(rawKey);
      const sectionLayout: JsonSchemaFormSchema['layout'] | undefined = activeGroup
        ? {
            type: 'section',
            ...(activeGroup.title ? { title: activeGroup.title } : {}),
            ...(activeGroup.description ? { description: activeGroup.description } : {}),
          }
        : undefined;

      const { node, isRequired } = buildColumnNode(col, rawKey, meta, currentValues, sectionLayout);
      if (isRequired) required.push(rawKey);
      properties[rawKey] = node;
    }
  }

  visitColumns(columns);

  const schema: JsonSchemaFormSchema = {
    type: 'object',
    ...(title ? { title } : {}),
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
  schemaMetaRegistry.set(schema, meta);
  return schema;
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
  if (asyncTasks.length === 0) return { issues, messages };
  return Promise.all(asyncTasks.map(async (t) => ({ key: t.key, msg: await t.promise }))).then((resolved) => {
    for (const item of resolved) {
      if (typeof item.msg === 'string' && item.msg) {
        const pointer = `/${item.key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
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
    items.push({
      key,
      label: node.title ?? key,
      type,
      ...(node.placeholder ? { placeholder: node.placeholder } : {}),
      ...(node.valueEnum ? { valueEnum: node.valueEnum } : {}),
      ...(node.enum ? {
        options: node.enum.map((opt) =>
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
