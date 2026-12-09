import type { FieldDefinition, ValueEnumMap } from '@svadmin/core';
import type { JsonSchemaFormSchema } from './json-schema-form-state.js';
import type { ProFormColProps } from './auto-form-pro-utils.js';
import {
  extractColumnDependencyNames,
  normalizeBetaStringDeps,
  pickDependencyValues,
  type BetaSchemaColumn,
  type BetaSchemaFormSetMeta,
  type BetaSchemaGroupMeta,
  type BetaSchemaMeta,
  type BetaSchemaRule,
  type BetaSchemaStepConfig,
} from './beta-schema-helpers.js';

export type {
  BetaSchemaColumn,
  BetaSchemaFormSetMeta,
  BetaSchemaGroupMeta,
  BetaSchemaMeta,
  BetaSchemaRule,
  BetaSchemaStepConfig,
};

export {
  applyBetaConvertValues,
  applyBetaTransforms,
  collectBetaDependencyFilter,
  extractColumnDependencyNames,
  hasDependencyValuesChanged,
  normalizeBetaDependencyNames,
  pickDependencyValues,
  schemaPropertiesToLightFilterItems,
  seedBetaColumnDefaults,
  stripSyntheticSchemaValues,
  validateBetaSchemaRules,
} from './beta-schema-helpers.js';

const schemaMetaRegistry = new WeakMap<object, BetaSchemaMeta>();
const dependencyColumnCache = new WeakMap<BetaSchemaColumn, { sig: string; cols: readonly BetaSchemaColumn[] }>();

export function getBetaSchemaMeta(schema: object | undefined): BetaSchemaMeta | undefined {
  return schema ? schemaMetaRegistry.get(schema) : undefined;
}

export function is2DBetaSchemaColumns(
  columns: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[] | undefined,
): columns is readonly (readonly BetaSchemaColumn[])[] {
  return Array.isArray(columns) && columns.length > 0 && Array.isArray(columns[0]);
}

function mapValueTypeToJsonType(valueType?: string, hasOptions = false): string {
  switch (valueType) {
    case 'digit':
    case 'number':
    case 'money':
    case 'currency':
    case 'percent':
    case 'rate':
    case 'rating':
    case 'slider':
    case 'second':
    case 'progress':
      return 'number';
    case 'switch':
    case 'boolean':
      return 'boolean';
    case 'checkbox':
      return hasOptions ? 'array' : 'boolean';
    case 'dateRange':
    case 'daterange':
    case 'dateTimeRange':
    case 'timeRange':
    case 'dateWeekRange':
    case 'dateMonthRange':
    case 'dateQuarterRange':
    case 'dateYearRange':
      return 'object';
    case 'checkbox-group':
    case 'multiselect':
    case 'tags':
    case 'digitRange':
    case 'cascader':
    case 'transfer':
    case 'upload':
    case 'file':
    case 'images':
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
    formListMetas: {},
    columnMap: {},
    colPropsMap: {},
    rulesMap: {},
    fieldPropsMap: {},
    requestMap: {},
    paramsMap: {},
    dependenciesMap: {},
    convertValueMap: {},
    transformMap: {},
    steps: [],
  };
}

function deriveFormSetItemSchema(setCols: readonly BetaSchemaColumn[] | undefined): JsonSchemaFormSchema {
  if (!Array.isArray(setCols) || setCols.length === 0) return { type: 'string' };
  const types = Array.from(
    new Set(
      setCols.map((sc) =>
        mapValueTypeToJsonType(
          sc.valueType,
          Boolean(sc.valueEnum || sc.request || Array.isArray(sc.options)),
        ),
      ),
    ),
  );
  if (types.length === 1 && types[0]) {
    const first = setCols[0];
    const enumOpts = setCols.length === 1 && Array.isArray(first?.options)
      ? first.options.map((o: unknown) => (o && typeof o === 'object' && 'value' in o ? o.value : o))
      : undefined;
    return {
      type: types[0],
      ...(enumOpts && enumOpts.length > 0 ? { enum: enumOpts as NonNullable<JsonSchemaFormSchema['enum']> } : {}),
    };
  }
  const allOptions = setCols.every((sc) => Array.isArray(sc.options))
    ? setCols.flatMap((sc) =>
        (sc.options ?? []).map((o: unknown) => (o && typeof o === 'object' && 'value' in o ? o.value : o)),
      )
    : undefined;
  if (allOptions && allOptions.length > 0) {
    return { enum: allOptions as NonNullable<JsonSchemaFormSchema['enum']> };
  }
  return { type: types[0] ?? 'string' };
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
  meta.columnMap[rawKey] = col;

  const fp = typeof col.fieldProps === 'function' ? col.fieldProps(undefined, { entity: currentValues }) : (col.fieldProps ?? {});
  if (col.fieldProps) meta.fieldPropsMap[rawKey] = col.fieldProps;
  if (col.request) meta.requestMap[rawKey] = col.request;
  if (col.params) meta.paramsMap[rawKey] = col.params;
  const normalizedDeps = normalizeBetaStringDeps(col.dependencies);
  if (normalizedDeps) meta.dependenciesMap[rawKey] = normalizedDeps;
  if (col.convertValue) meta.convertValueMap[rawKey] = col.convertValue;
  if (col.transform) meta.transformMap[rawKey] = col.transform;

  const hasChoiceSource = Boolean(
    col.valueEnum || col.request || Array.isArray(col.options) || Array.isArray(fp['options']),
  );
  const jsonType = col.valueType === 'relation' && (col.multiple || fp['multiple'])
    ? 'array'
    : mapValueTypeToJsonType(col.valueType, hasChoiceSource);
  const colTitle = col.title ?? col.label;
  const colDesc = col.description ?? col.tooltip;
  const resolvedPlaceholder = typeof fp['placeholder'] === 'string' ? fp['placeholder'] : col.placeholder;
  const rawEnumSource = Array.isArray(fp['options'])
    ? fp['options']
    : Array.isArray(col.options)
      ? col.options
      : undefined;
  const resolvedEnum = Array.isArray(rawEnumSource) && rawEnumSource.length > 0
    ? (rawEnumSource.map((opt) =>
        opt && typeof opt === 'object' && 'value' in opt ? (opt as { value: unknown }).value : opt,
      ) as NonNullable<JsonSchemaFormSchema['enum']>)
    : undefined;
  const resolvedTreeOpts = Array.isArray(fp['treeOptions']) ? fp['treeOptions'] : col.treeOptions;
  const resolvedCascaderOpts = Array.isArray(fp['cascaderOptions']) ? fp['cascaderOptions'] : col.cascaderOptions;
  const node: JsonSchemaFormSchema = {
    type: jsonType,
    ...(colTitle ? { title: colTitle } : {}),
    ...(colDesc ? { description: colDesc } : {}),
    ...(col.valueType ? { valueType: col.valueType } : {}),
    ...(col.valueEnum ? { valueEnum: col.valueEnum } : {}),
    ...(col.initialValue !== undefined ? { default: col.initialValue } : col.default !== undefined ? { default: col.default } : {}),
    ...(col.readonly ? { readOnly: true } : {}),
    ...(sectionLayout ? { layout: sectionLayout } : {}),
    ...(resolvedPlaceholder ? { placeholder: resolvedPlaceholder } : {}),
    ...(resolvedEnum ? { enum: resolvedEnum } : {}),
    ...(Array.isArray(resolvedTreeOpts) ? { treeOptions: resolvedTreeOpts as NonNullable<JsonSchemaFormSchema['treeOptions']> } : {}),
    ...(Array.isArray(resolvedCascaderOpts) ? { cascaderOptions: resolvedCascaderOpts as NonNullable<JsonSchemaFormSchema['cascaderOptions']> } : {}),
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
      const baseItemSchema = columnsToJsonSchema(itemCols, undefined, currentValues);
      const mergedProps: Record<string, JsonSchemaFormSchema> = { ...(baseItemSchema.properties ?? {}) };
      const baseMeta = getBetaSchemaMeta(baseItemSchema);
      const rawRows = currentValues[rawKey];
      const hasDepCol = itemCols.some((c) => c?.valueType === 'dependency');
      if (hasDepCol && Array.isArray(rawRows)) {
        for (const row of rawRows) {
          if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
          const rowCtx = { ...currentValues, ...(row as Record<string, unknown>) };
          const rowSchema = columnsToJsonSchema(itemCols, undefined, rowCtx);
          if (rowSchema.properties) Object.assign(mergedProps, rowSchema.properties);
          const rowMeta = getBetaSchemaMeta(rowSchema);
          if (baseMeta && rowMeta) {
            Object.assign(baseMeta.columnMap, rowMeta.columnMap);
            Object.assign(baseMeta.colPropsMap, rowMeta.colPropsMap);
            Object.assign(baseMeta.fieldPropsMap, rowMeta.fieldPropsMap);
            Object.assign(baseMeta.requestMap, rowMeta.requestMap);
            Object.assign(baseMeta.paramsMap, rowMeta.paramsMap);
            Object.assign(baseMeta.dependenciesMap, rowMeta.dependenciesMap);
            Object.assign(baseMeta.convertValueMap, rowMeta.convertValueMap);
            Object.assign(baseMeta.transformMap, rowMeta.transformMap);
          }
        }
      }
      if (baseMeta) meta.formListMetas[rawKey] = baseMeta;
      node.items = {
        type: 'object',
        properties: mergedProps,
        ...(baseItemSchema.required ? { required: baseItemSchema.required } : {}),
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
    node.items = deriveFormSetItemSchema(setCols);
  }

  return { node, isRequired: isReq };
}

function evaluateDependencyColumns(
  col: BetaSchemaColumn,
  currentValues: Record<string, unknown>,
): readonly BetaSchemaColumn[] {
  const fn = col.columns;
  if (typeof fn !== 'function') return [];
  const depNames = extractColumnDependencyNames(col, currentValues);
  if (!depNames || depNames.length === 0) {
    const res = fn(currentValues);
    return Array.isArray(res) ? res : [];
  }
  const picked = pickDependencyValues(currentValues, depNames);
  const sig = JSON.stringify(picked);
  const cached = dependencyColumnCache.get(col);
  if (cached && cached.sig === sig) {
    return cached.cols;
  }
  const res = fn(picked);
  const normalized = Array.isArray(res) ? res : [];
  dependencyColumnCache.set(col, { sig, cols: normalized });
  return normalized;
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
      const stepDescription = stepCfg?.description ?? stepCfg?.subTitle;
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
            ...(stepDescription ? { description: stepDescription } : {}),
          },
        };
      }
      if (stepSchema.required) required.push(...stepSchema.required);
      if (stepMeta) {
        stepMeta.dividerKeys.forEach((dk) => meta.dividerKeys.add(dk));
        Object.assign(meta.dividerTitles, stepMeta.dividerTitles);
        Object.assign(meta.formSets, stepMeta.formSets);
        Object.assign(meta.formListColumns, stepMeta.formListColumns);
        Object.assign(meta.formListMetas, stepMeta.formListMetas);
        Object.assign(meta.columnMap, stepMeta.columnMap);
        Object.assign(meta.colPropsMap, stepMeta.colPropsMap);
        Object.assign(meta.rulesMap, stepMeta.rulesMap);
        Object.assign(meta.fieldPropsMap, stepMeta.fieldPropsMap);
        Object.assign(meta.requestMap, stepMeta.requestMap);
        Object.assign(meta.paramsMap, stepMeta.paramsMap);
        Object.assign(meta.dependenciesMap, stepMeta.dependenciesMap);
        Object.assign(meta.convertValueMap, stepMeta.convertValueMap);
        Object.assign(meta.transformMap, stepMeta.transformMap);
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
        const dynamicCols = evaluateDependencyColumns(col, currentValues);
        if (dynamicCols.length > 0) visitColumns(dynamicCols, activeGroup);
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

export function resolveBetaFieldMeta(
  meta: BetaSchemaMeta | undefined,
  path: readonly string[],
): {
  column?: BetaSchemaColumn | undefined;
  fieldProps?: BetaSchemaColumn['fieldProps'] | undefined;
  request?: BetaSchemaColumn['request'] | undefined;
  params?: Record<string, unknown> | undefined;
  dependencies?: readonly string[] | undefined;
  colProps?: ProFormColProps | undefined;
} {
  if (!meta || path.length === 0) return {};
  const fieldKey = path.join('.');
  if (
    meta.columnMap[fieldKey]
    || meta.fieldPropsMap[fieldKey]
    || meta.requestMap[fieldKey]
    || meta.paramsMap[fieldKey]
    || meta.dependenciesMap[fieldKey]
    || meta.colPropsMap[fieldKey]
  ) {
    return {
      column: meta.columnMap[fieldKey],
      fieldProps: meta.fieldPropsMap[fieldKey],
      request: meta.requestMap[fieldKey],
      params: meta.paramsMap[fieldKey],
      dependencies: meta.dependenciesMap[fieldKey],
      colProps: meta.colPropsMap[fieldKey],
    };
  }
  if (path.length >= 3) {
    const listKey = path.slice(0, -2).join('.');
    const idxSeg = path[path.length - 2] ?? '';
    const itemKey = path[path.length - 1] ?? '';
    const itemMeta = meta.formListMetas[listKey];
    if (itemMeta && /^(0|[1-9]\d*)$/.test(idxSeg)) {
      return {
        column: itemMeta.columnMap[itemKey],
        fieldProps: itemMeta.fieldPropsMap[itemKey],
        request: itemMeta.requestMap[itemKey],
        params: itemMeta.paramsMap[itemKey],
        dependencies: itemMeta.dependenciesMap[itemKey],
        colProps: itemMeta.colPropsMap[itemKey],
      };
    }
  }
  return {};
}

export function buildBetaFieldDefinition(opts: {
  fieldKey: string;
  title: string;
  valueType: string;
  required?: boolean;
  description?: string | undefined;
  placeholder?: string | undefined;
  valueEnum?: ValueEnumMap | undefined;
  enumOptions?: readonly unknown[] | undefined;
  treeOptions?: unknown[] | undefined;
  cascaderOptions?: unknown[] | undefined;
  column?: BetaSchemaColumn | undefined;
  resolvedFieldProps?: Record<string, unknown> | undefined;
}): FieldDefinition {
  const {
    fieldKey,
    title,
    valueType,
    required,
    description,
    placeholder,
    valueEnum,
    enumOptions,
    treeOptions,
    cascaderOptions,
    column,
    resolvedFieldProps,
  } = opts;
  const fp = resolvedFieldProps ?? {};
  const rawOptions = Array.isArray(fp['options'])
    ? fp['options']
    : Array.isArray(column?.options)
      ? column.options
      : enumOptions;
  const normalizedOptions = Array.isArray(rawOptions)
    ? rawOptions.map((opt) =>
        opt && typeof opt === 'object' && 'value' in opt && 'label' in opt
          ? {
              label: String((opt as { label: unknown }).label),
              value: (opt as { value: string | number }).value,
              ...('disabled' in opt && typeof (opt as { disabled?: unknown }).disabled === 'boolean'
                ? { disabled: Boolean((opt as { disabled?: boolean }).disabled) }
                : {}),
            }
          : { label: String(opt), value: typeof opt === 'number' ? opt : String(opt) },
      )
    : undefined;
  const rawType = valueType === 'upload' ? 'file' : valueType;
  const minVal = typeof fp['min'] === 'number' ? fp['min'] : column?.min;
  const maxVal = typeof fp['max'] === 'number' ? fp['max'] : column?.max;
  const stepVal = typeof fp['step'] === 'number' ? fp['step'] : column?.step;
  const precisionVal = typeof fp['precision'] === 'number' ? fp['precision'] : column?.precision;
  const scaleVal = fp['scale'] === '1' || fp['scale'] === '100' ? fp['scale'] : column?.scale;
  const currencyVal = typeof fp['currency'] === 'string' ? fp['currency'] : column?.currency;
  const resourceVal = typeof fp['resource'] === 'string' ? fp['resource'] : column?.resource;
  const optionLabelVal = typeof fp['optionLabel'] === 'string' ? fp['optionLabel'] : column?.optionLabel;
  const optionValueVal = typeof fp['optionValue'] === 'string' ? fp['optionValue'] : column?.optionValue;
  const multipleVal = typeof fp['multiple'] === 'boolean' ? fp['multiple'] : column?.multiple;
  const acceptVal = typeof fp['accept'] === 'string' ? fp['accept'] : column?.accept;
  const maxSizeVal = typeof fp['maxSize'] === 'number' ? fp['maxSize'] : column?.maxSize;
  const otpLengthVal = typeof fp['otpLength'] === 'number' ? fp['otpLength'] : column?.otpLength;
  const resolvedPlaceholder = typeof fp['placeholder'] === 'string' ? fp['placeholder'] : (placeholder ?? column?.placeholder);
  const resolvedTreeOpts = (Array.isArray(fp['treeOptions']) ? fp['treeOptions'] : column?.treeOptions ?? treeOptions) as FieldDefinition['treeOptions'] | undefined;
  const resolvedCascaderOpts = (Array.isArray(fp['cascaderOptions']) ? fp['cascaderOptions'] : column?.cascaderOptions ?? cascaderOptions) as FieldDefinition['cascaderOptions'] | undefined;
  const resolvedTransferData = (Array.isArray(fp['dataSource'])
    ? fp['dataSource']
    : Array.isArray(fp['transferData'])
      ? fp['transferData']
      : column?.transferData) as FieldDefinition['transferData'] | undefined;
  const resolvedDateInput = (fp['dateInput'] && typeof fp['dateInput'] === 'object' ? fp['dateInput'] : column?.dateInput) as FieldDefinition['dateInput'] | undefined;

  return {
    key: fieldKey,
    label: title,
    type: rawType as FieldDefinition['type'],
    ...(required ? { required: true } : {}),
    ...(description ? { description } : {}),
    ...(resolvedPlaceholder ? { placeholder: resolvedPlaceholder } : {}),
    ...(valueEnum ? { valueEnum } : {}),
    ...(normalizedOptions ? { options: normalizedOptions } : {}),
    ...(resolvedTreeOpts ? { treeOptions: resolvedTreeOpts } : {}),
    ...(resolvedCascaderOpts ? { cascaderOptions: resolvedCascaderOpts } : {}),
    ...(resolvedTransferData ? { transferData: resolvedTransferData } : {}),
    ...(resolvedDateInput ? { dateInput: resolvedDateInput } : {}),
    ...(minVal !== undefined ? { min: minVal } : {}),
    ...(maxVal !== undefined ? { max: maxVal } : {}),
    ...(stepVal !== undefined ? { step: stepVal } : {}),
    ...(precisionVal !== undefined ? { precision: precisionVal } : {}),
    ...(scaleVal !== undefined ? { scale: scaleVal } : {}),
    ...(currencyVal !== undefined ? { currency: currencyVal } : {}),
    ...(resourceVal !== undefined ? { resource: resourceVal } : {}),
    ...(optionLabelVal !== undefined ? { optionLabel: optionLabelVal } : {}),
    ...(optionValueVal !== undefined ? { optionValue: optionValueVal } : {}),
    ...(multipleVal !== undefined ? { multiple: multipleVal } : {}),
    ...(acceptVal !== undefined ? { accept: acceptVal } : {}),
    ...(maxSizeVal !== undefined ? { maxSize: maxSizeVal } : {}),
    ...(otpLengthVal !== undefined ? { otpLength: otpLengthVal } : {}),
  } as FieldDefinition;
}
