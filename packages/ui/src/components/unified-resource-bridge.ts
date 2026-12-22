/**
 * End-to-End Bridge Between `defineUnifiedEntitySchema`, `@svadmin/core` `ResourceDefinition`,
 * `AdminApp` CRUD Views, and `@svadmin/mcp` Typed JSON Schema Projection (`@svadmin/ui` — Horizon-11 `h11-3`).
 */

import type {
  FieldDefinition,
  ResourceContract,
  ResourceDefinition,
  ResourceProviderConfig,
  Sort,
} from '@svadmin/core';
import type {
  UnifiedEntityFieldSchema,
  UnifiedSchemaValueType,
  UnifiedValueEnumItem,
  UnifiedValueEnumMap,
} from './unified-schema-registry.js';

export interface UnifiedToResourceDefinitionOptions {
  readonly name: string;
  readonly label?: string;
  readonly identifier?: string;
  readonly primaryKey?: string;
  readonly icon?: string;
  readonly group?: string;
  readonly pageSize?: number;
  readonly defaultSort?: Sort;
  readonly canCreate?: boolean;
  readonly canEdit?: boolean;
  readonly canDelete?: boolean;
  readonly canShow?: boolean;
  readonly showInMenu?: boolean;
  readonly menuOrder?: number;
  readonly contract?: ResourceContract;
  readonly provider?: ResourceProviderConfig;
  readonly meta?: Record<string, unknown>;
}

export type UnifiedMCPInputProjectionMode = 'create' | 'update' | 'filter';

export interface ProjectedUnifiedMCPJsonSchema {
  readonly type: 'object';
  readonly properties: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly required?: readonly string[];
  readonly additionalProperties: false;
}

function mapValueTypeToCoreFieldType(vt: UnifiedSchemaValueType | undefined): FieldDefinition['type'] {
  switch (vt) {
    case 'textarea':
      return 'textarea';
    case 'password':
      return 'password';
    case 'digit':
    case 'number':
      return 'number';
    case 'money':
    case 'currency':
      return 'currency';
    case 'percent':
      return 'percent';
    case 'select':
    case 'radio':
      return 'select';
    case 'multiselect':
    case 'checkbox':
      return 'multiselect';
    case 'switch':
    case 'boolean':
      return 'boolean';
    case 'date':
      return 'date';
    case 'dateTime':
      return 'datetime';
    case 'dateRange':
      return 'daterange';
    case 'dateTimeRange':
      return 'dateTimeRange';
    case 'time':
      return 'time';
    case 'tags':
      return 'tags';
    case 'cascader':
      return 'cascader';
    case 'treeSelect':
      return 'tree-select';
    case 'code':
      return 'code';
    case 'jsonCode':
      return 'jsonCode';
    default:
      return 'text';
  }
}

function mapCoreFieldTypeToValueType(ft: FieldDefinition['type']): UnifiedSchemaValueType {
  switch (ft) {
    case 'textarea':
    case 'markdown':
    case 'richtext':
      return 'textarea';
    case 'password':
      return 'password';
    case 'number':
    case 'rate':
    case 'rating':
    case 'slider':
      return 'number';
    case 'currency':
    case 'money':
      return 'money';
    case 'percent':
      return 'percent';
    case 'select':
    case 'segmented':
      return 'select';
    case 'radio':
    case 'radioButton':
      return 'radio';
    case 'multiselect':
    case 'checkbox-group':
      return 'multiselect';
    case 'boolean':
      return 'boolean';
    case 'date':
      return 'date';
    case 'datetime':
      return 'dateTime';
    case 'daterange':
      return 'dateRange';
    case 'dateTimeRange':
      return 'dateTimeRange';
    case 'time':
      return 'time';
    case 'tags':
      return 'tags';
    case 'cascader':
      return 'cascader';
    case 'tree-select':
    case 'treeselect':
      return 'treeSelect';
    case 'code':
      return 'code';
    case 'json':
    case 'jsonCode':
      return 'jsonCode';
    default:
      return 'text';
  }
}

function humanizeResourceLabel(name: string): string {
  return name
    .replace(/[-_]+/gu, ' ')
    .replace(/\b\w/gu, (ch) => ch.toUpperCase());
}

/**
 * Projects `UnifiedEntityFieldSchema[]` into a complete `@svadmin/core` `ResourceDefinition`
 * ready for `<AdminApp resources={[...]} />`, `AutoTable`, `AutoForm`, and `@svadmin/mcp`.
 */
export function projectUnifiedFieldsToResourceDefinition<
  TRecord extends Record<string, unknown> = Record<string, unknown>,
>(
  fields: readonly UnifiedEntityFieldSchema<TRecord>[],
  options: UnifiedToResourceDefinitionOptions,
): ResourceDefinition {
  const coreFields: FieldDefinition[] = fields.map((field) => {
    const enumEntries = field.valueEnum ? Object.entries(field.valueEnum) : [];
    const optionsList =
      enumEntries.length > 0
        ? enumEntries.map(([val, meta]) => ({
            value: val,
            label: typeof meta === 'string' ? meta : meta.text,
            ...(typeof meta === 'object' && meta.disabled !== undefined
              ? { disabled: meta.disabled }
              : {}),
          }))
        : undefined;

    const groupKey = field.tabKey ?? field.panelKey;
    const coreField: FieldDefinition = {
      key: field.key,
      label: field.title,
      type: mapValueTypeToCoreFieldType(field.valueType),
      ...(field.required !== undefined ? { required: field.required } : {}),
      ...(field.sortable !== undefined ? { sortable: field.sortable } : {}),
      searchable: !field.hideInSearch,
      filterable: !field.hideInSearch,
      showInList: !field.hideInTable,
      showInForm: !field.hideInForm,
      showInCreate: !field.hideInForm,
      showInEdit: !field.hideInForm,
      showInShow: !field.hideInDescriptions,
      ...(field.width !== undefined ? { width: String(field.width) } : {}),
      ...(field.span !== undefined ? { colProps: { span: field.span } } : {}),
      ...(field.copyable !== undefined ? { copyable: field.copyable } : {}),
      ...(field.ellipsis !== undefined ? { ellipsis: field.ellipsis } : {}),
      ...(field.tooltip !== undefined ? { tooltip: field.tooltip } : {}),
      ...(field.initialValue !== undefined ? { defaultValue: field.initialValue } : {}),
      ...(field.currencyCode !== undefined ? { currency: field.currencyCode } : {}),
      ...(field.locale !== undefined ? { locale: field.locale } : {}),
      ...(optionsList ? { options: optionsList } : {}),
      ...(groupKey !== undefined ? { group: groupKey } : {}),
      ...(field.stepIndex !== undefined
        ? { layout: { type: 'steps', step: field.stepIndex } }
        : {}),
      ...(field.getValueProps
        ? { convertValue: (v: unknown, vals: Record<string, unknown>) => field.getValueProps?.(v, vals) }
        : {}),
      ...(field.transform
        ? { transform: (v: unknown, vals: Record<string, unknown>) => field.transform?.(v, field.key, vals) }
        : {}),
    };
    return coreField;
  });

  return {
    name: options.name,
    label: options.label ?? humanizeResourceLabel(options.name),
    fields: coreFields,
    primaryKey: options.primaryKey ?? 'id',
    ...(options.identifier !== undefined ? { identifier: options.identifier } : {}),
    ...(options.icon !== undefined ? { icon: options.icon } : {}),
    ...(options.group !== undefined ? { group: options.group } : {}),
    ...(options.pageSize !== undefined ? { pageSize: options.pageSize } : {}),
    ...(options.defaultSort !== undefined ? { defaultSort: options.defaultSort } : {}),
    ...(options.canCreate !== undefined ? { canCreate: options.canCreate } : {}),
    ...(options.canEdit !== undefined ? { canEdit: options.canEdit } : {}),
    ...(options.canDelete !== undefined ? { canDelete: options.canDelete } : {}),
    ...(options.canShow !== undefined ? { canShow: options.canShow } : {}),
    ...(options.showInMenu !== undefined ? { showInMenu: options.showInMenu } : {}),
    ...(options.menuOrder !== undefined ? { menuOrder: options.menuOrder } : {}),
    ...(options.contract !== undefined ? { contract: options.contract } : {}),
    ...(options.provider !== undefined ? { provider: options.provider } : {}),
    ...(options.meta !== undefined ? { meta: options.meta } : {}),
  };
}

/**
 * Reverse projection converting an existing `@svadmin/core` `ResourceDefinition` into
 * `UnifiedEntityFieldSchema[]` so existing resources immediately drive `BetaSchemaForm`
 * (7 layouts), `AutoTable`, and `ProDescriptions`.
 */
export function extractUnifiedFieldsFromResourceDefinition<
  TRecord extends Record<string, unknown> = Record<string, unknown>,
>(
  resource: ResourceDefinition,
): readonly UnifiedEntityFieldSchema<TRecord>[] {
  return resource.fields.map((field): UnifiedEntityFieldSchema<TRecord> => {
    let valueEnum: UnifiedValueEnumMap | undefined;
    if (field.valueEnum) {
      const mapped: Record<string, string | UnifiedValueEnumItem> = {};
      for (const [k, meta] of Object.entries(field.valueEnum)) {
        if (typeof meta === 'string') {
          mapped[k] = meta;
        } else if (meta && typeof meta === 'object') {
          const rec = meta as unknown as Record<string, unknown>;
          const rawStatus = typeof rec['status'] === 'string' ? rec['status'].toLowerCase() : undefined;
          const validStatus =
            rawStatus === 'default' ||
            rawStatus === 'processing' ||
            rawStatus === 'success' ||
            rawStatus === 'warning' ||
            rawStatus === 'error'
              ? rawStatus
              : undefined;
          mapped[k] = {
            text: typeof rec['text'] === 'string' ? rec['text'] : k,
            ...(validStatus ? { status: validStatus } : {}),
            ...(typeof rec['color'] === 'string' ? { color: rec['color'] } : {}),
            ...(typeof rec['disabled'] === 'boolean' ? { disabled: rec['disabled'] } : {}),
          };
        }
      }
      valueEnum = mapped;
    } else if (field.options && field.options.length > 0) {
      const mapped: Record<string, string | UnifiedValueEnumItem> = {};
      for (const opt of field.options) {
        mapped[String(opt.value)] =
          opt.disabled !== undefined
            ? { text: opt.label, disabled: opt.disabled }
            : opt.label;
      }
      valueEnum = mapped;
    }

    return {
      key: field.key as keyof TRecord & string,
      title: field.label,
      valueType: mapCoreFieldTypeToValueType(field.type),
      ...(valueEnum ? { valueEnum } : {}),
      ...(field.description ? { placeholder: field.description } : {}),
      ...(field.tooltip ? { tooltip: field.tooltip } : {}),
      ...(field.defaultValue !== undefined ? { initialValue: field.defaultValue } : {}),
      ...(field.required !== undefined ? { required: field.required } : {}),
      ...(field.showInList === false ? { hideInTable: true } : {}),
      ...(field.showInForm === false ? { hideInForm: true } : {}),
      ...(field.searchable === false && field.filterable === false ? { hideInSearch: true } : {}),
      ...(field.showInShow === false ? { hideInDescriptions: true } : {}),
      ...(field.width !== undefined ? { width: field.width } : {}),
      ...(field.sortable !== undefined ? { sortable: field.sortable } : {}),
      ...(field.copyable !== undefined ? { copyable: field.copyable } : {}),
      ...(field.ellipsis !== undefined ? { ellipsis: field.ellipsis } : {}),
      ...(field.colProps?.span !== undefined ? { span: field.colProps.span } : {}),
      ...(field.currency !== undefined ? { currencyCode: field.currency } : {}),
      ...(field.locale !== undefined ? { locale: field.locale } : {}),
      ...(field.group !== undefined ? { tabKey: field.group } : {}),
      ...(field.layout?.type === 'steps' && field.layout.step !== undefined
        ? { stepIndex: field.layout.step }
        : {}),
      ...(field.convertValue
        ? { getValueProps: (v: unknown, vals: Record<string, unknown>) => field.convertValue?.(v, vals) }
        : {}),
      ...(field.transform
        ? { transform: (v: unknown, _name: string, vals: Record<string, unknown>) => field.transform?.(v, vals) }
        : {}),
    };
  });
}

/**
 * Projects `UnifiedEntityFieldSchema[]` into a strict JSON Schema `inputSchema` object for
 * `@svadmin/mcp` tool registration (`create`, `update`, or `filter`).
 */
export function projectUnifiedFieldsToMCPJsonSchema<
  TRecord extends Record<string, unknown> = Record<string, unknown>,
>(
  fields: readonly UnifiedEntityFieldSchema<TRecord>[],
  mode: UnifiedMCPInputProjectionMode = 'create',
): ProjectedUnifiedMCPJsonSchema {
  const properties: Record<string, Readonly<Record<string, unknown>>> = {};
  const required: string[] = [];

  for (const field of fields) {
    if (mode === 'filter' && field.hideInSearch) continue;
    if ((mode === 'create' || mode === 'update') && field.hideInForm) continue;

    const vt = field.valueType ?? 'text';
    const prop: Record<string, unknown> = { description: field.title };

    if (vt === 'digit' || vt === 'number' || vt === 'money' || vt === 'currency' || vt === 'percent') {
      prop['type'] = 'number';
    } else if (vt === 'boolean' || vt === 'switch') {
      prop['type'] = 'boolean';
    } else if (
      vt === 'multiselect' ||
      vt === 'checkbox' ||
      vt === 'tags' ||
      vt === 'cascader' ||
      vt === 'dateRange' ||
      vt === 'dateTimeRange'
    ) {
      prop['type'] = 'array';
      prop['items'] = { type: 'string' };
    } else if (vt === 'jsonCode') {
      prop['type'] = 'object';
    } else {
      prop['type'] = 'string';
    }

    if (field.valueEnum && prop['type'] === 'string') {
      prop['enum'] = Object.keys(field.valueEnum);
    }

    properties[field.key] = prop;
    if (mode === 'create' && field.required) {
      required.push(field.key);
    }
  }

  return {
    type: 'object',
    properties,
    ...(required.length > 0 ? { required } : {}),
    additionalProperties: false,
  };
}
