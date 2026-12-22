/**
 * Single-Source Unified Entity Schema Registry (`@svadmin/ui` — Horizon-10 `h10-4`).
 *
 * Eliminates schema drift across `AutoTable`, `BetaSchemaForm` (`Form` / `ModalForm` / `DrawerForm` /
 * `StepsForm` / `QueryFilter` / `LightFilter` / `Embed`), and `ProDescriptions` by deriving all
 * three view configurations plus bidirectional `getValueProps` / `normalize` / `transform`
 * pipelines and hidden-tab/panel error-reveal metadata from ONE canonical field schema array.
 */

import type { ResourceDefinition } from '@svadmin/core';
import type { SchemaFormLayoutType } from './auto-form-values.js';
import type { BetaSchemaColumn, BetaSchemaRule } from './beta-schema-helpers.js';
import {
  extractUnifiedFieldsFromResourceDefinition,
  projectUnifiedFieldsToMCPJsonSchema,
  projectUnifiedFieldsToResourceDefinition,
  type ProjectedUnifiedMCPJsonSchema,
  type UnifiedMCPInputProjectionMode,
  type UnifiedToResourceDefinitionOptions,
} from './unified-resource-bridge.js';

export type UnifiedSchemaValueType =
  | 'text'
  | 'textarea'
  | 'password'
  | 'digit'
  | 'number'
  | 'money'
  | 'currency'
  | 'percent'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'checkbox'
  | 'switch'
  | 'boolean'
  | 'date'
  | 'dateTime'
  | 'dateRange'
  | 'dateTimeRange'
  | 'time'
  | 'tags'
  | 'cascader'
  | 'treeSelect'
  | 'code'
  | 'jsonCode';

export interface UnifiedValueEnumItem {
  readonly text: string;
  readonly status?: 'default' | 'processing' | 'success' | 'warning' | 'error' | undefined;
  readonly color?: string | undefined;
  readonly disabled?: boolean | undefined;
}

export type UnifiedValueEnumMap = Readonly<Record<string, string | UnifiedValueEnumItem>>;

export interface UnifiedAutoTableProjectedColumn<TRecord extends Record<string, unknown> = Record<string, unknown>> {
  readonly key: string;
  readonly dataIndex: string;
  readonly title: string;
  readonly valueType: UnifiedSchemaValueType;
  readonly width?: number | string | undefined;
  readonly fixed?: 'left' | 'right' | undefined;
  readonly sortable?: boolean | undefined;
  readonly filterable?: boolean | undefined;
  readonly filterOptions?: ReadonlyArray<{ readonly label: string; readonly value: string }> | undefined;
  readonly copyable?: boolean | undefined;
  readonly ellipsis?: boolean | undefined;
  readonly formatCell: (record: TRecord) => string;
}

export interface UnifiedProDescriptionsProjectedItem {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly rawValue: unknown;
  readonly valueType: UnifiedSchemaValueType;
  readonly span?: number | undefined;
  readonly copyable?: boolean | undefined;
  readonly ellipsis?: boolean | undefined;
  readonly status?: 'default' | 'processing' | 'success' | 'warning' | 'error' | undefined;
  readonly editable?: boolean | undefined;
}

export interface UnifiedErrorRevealContainer {
  readonly fieldKey: string;
  readonly tabKey?: string | undefined;
  readonly panelKey?: string | undefined;
  readonly stepIndex?: number | undefined;
}

export interface UnifiedEntityFieldSchema<TRecord extends Record<string, unknown> = Record<string, unknown>> {
  readonly key: keyof TRecord & string;
  readonly title: string;
  readonly valueType?: UnifiedSchemaValueType | undefined;
  readonly valueEnum?: UnifiedValueEnumMap | undefined;
  readonly placeholder?: string | undefined;
  readonly tooltip?: string | undefined;
  readonly initialValue?: unknown;
  readonly required?: boolean | undefined;
  readonly rules?: readonly BetaSchemaRule[] | undefined;
  readonly dependencies?: readonly string[] | undefined;
  /** Store -> Control synchronous projection (e.g., epoch ms -> ISO date string). */
  readonly getValueProps?: ((storeValue: unknown, allValues: Record<string, unknown>) => unknown) | undefined;
  /** Control -> Store synchronous normalization on every input/change (e.g., trimming, uppercase, CSV array). */
  readonly normalize?: ((controlValue: unknown, prevValue: unknown, allValues: Record<string, unknown>) => unknown) | undefined;
  /** Submit-time payload reshaping (e.g., splitting `[start, end]` into `{ startAt, endAt }`). */
  readonly transform?: ((value: unknown, namePath: string, allValues: Record<string, unknown>) => unknown) | undefined;
  readonly hideInTable?: boolean | undefined;
  readonly hideInForm?: boolean | undefined;
  readonly hideInSearch?: boolean | undefined;
  readonly hideInDescriptions?: boolean | undefined;
  readonly editableInDescriptions?: boolean | undefined;
  readonly width?: number | string | undefined;
  readonly fixed?: 'left' | 'right' | undefined;
  readonly sortable?: boolean | undefined;
  readonly copyable?: boolean | undefined;
  readonly ellipsis?: boolean | undefined;
  readonly span?: number | undefined;
  readonly currencyCode?: string | undefined;
  readonly locale?: string | undefined;
  /** Optional container metadata used by `onRevealRequest` to auto-open hidden Tabs/Panels/Steps on error. */
  readonly tabKey?: string | undefined;
  readonly panelKey?: string | undefined;
  readonly stepIndex?: number | undefined;
}

export interface UnifiedEntitySchemaRegistry<TRecord extends Record<string, unknown> = Record<string, unknown>> {
  readonly fields: readonly UnifiedEntityFieldSchema<TRecord>[];
  toAutoTableColumns(): readonly UnifiedAutoTableProjectedColumn<TRecord>[];
  toBetaSchemaColumns(layoutType?: SchemaFormLayoutType): readonly BetaSchemaColumn[];
  toProDescriptionsItems(record: Partial<TRecord> | null | undefined): readonly UnifiedProDescriptionsProjectedItem[];
  hydrateControlValues(storeValues: Readonly<Record<string, unknown>>): Record<string, unknown>;
  normalizeFieldChange(
    fieldKey: string,
    nextControlValue: unknown,
    currentStoreValues: Readonly<Record<string, unknown>>,
  ): unknown;
  transformSubmitPayload(storeValues: Readonly<Record<string, unknown>>): Record<string, unknown>;
  resolveErrorRevealContainer(fieldKey: string): UnifiedErrorRevealContainer | undefined;
  toResourceDefinition(options: UnifiedToResourceDefinitionOptions): ResourceDefinition;
  toMCPInputJsonSchema(mode?: UnifiedMCPInputProjectionMode): ProjectedUnifiedMCPJsonSchema;
}

function resolveEnumMeta(
  valueEnum: UnifiedValueEnumMap | undefined,
  rawVal: unknown,
): { readonly label: string; readonly status?: UnifiedValueEnumItem['status'] } | null {
  if (!valueEnum || rawVal === null || rawVal === undefined) return null;
  const entry = valueEnum[String(rawVal)];
  if (entry === undefined) return null;
  if (typeof entry === 'string') return { label: entry };
  return { label: entry.text, ...(entry.status !== undefined ? { status: entry.status } : {}) };
}

function formatUnifiedValue(
  field: UnifiedEntityFieldSchema<Record<string, unknown>>,
  rawVal: unknown,
): { readonly text: string; readonly status?: UnifiedValueEnumItem['status'] } {
  if (rawVal === null || rawVal === undefined || rawVal === '') {
    return { text: '—' };
  }
  const enumHit = resolveEnumMeta(field.valueEnum, rawVal);
  if (enumHit) {
    return {
      text: enumHit.label,
      ...(enumHit.status !== undefined ? { status: enumHit.status } : {}),
    };
  }
  const vt = field.valueType ?? 'text';
  if ((vt === 'money' || vt === 'currency') && (typeof rawVal === 'number' || typeof rawVal === 'string')) {
    const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
    if (Number.isFinite(num)) {
      const code = field.currencyCode ?? 'USD';
      try {
        return {
          text: new Intl.NumberFormat(field.locale ?? 'en-US', {
            style: 'currency',
            currency: code,
            currencyDisplay: 'code',
          }).format(num),
        };
      } catch {
        return { text: `${code} ${num.toFixed(2)}` };
      }
    }
  }
  if (vt === 'percent' && (typeof rawVal === 'number' || typeof rawVal === 'string')) {
    const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
    if (Number.isFinite(num)) {
      return { text: `${num.toFixed(2)}%` };
    }
  }
  if (Array.isArray(rawVal)) {
    if (vt === 'dateRange' || vt === 'dateTimeRange') {
      return { text: rawVal.map((v) => String(v ?? '')).join(' ~ ') };
    }
    return {
      text: rawVal
        .map((item) => resolveEnumMeta(field.valueEnum, item)?.label ?? String(item ?? ''))
        .join(', '),
    };
  }
  if (typeof rawVal === 'boolean') {
    return { text: rawVal ? 'Yes' : 'No' };
  }
  if (typeof rawVal === 'object') {
    return { text: JSON.stringify(rawVal) };
  }
  return { text: String(rawVal) };
}

export function defineUnifiedEntitySchema<
  TRecord extends Record<string, unknown> = Record<string, unknown>,
>(
  fields: readonly UnifiedEntityFieldSchema<TRecord>[],
): UnifiedEntitySchemaRegistry<TRecord> {
  const byKey = new Map<string, UnifiedEntityFieldSchema<TRecord>>(fields.map((f) => [f.key, f]));

  return {
    fields,

    toAutoTableColumns(): readonly UnifiedAutoTableProjectedColumn<TRecord>[] {
      return fields
        .filter((f) => !f.hideInTable)
        .map((field) => {
          const enumEntries = field.valueEnum ? Object.entries(field.valueEnum) : [];
          const filterOptions =
            enumEntries.length > 0
              ? enumEntries.map(([val, meta]) => ({
                  value: val,
                  label: typeof meta === 'string' ? meta : meta.text,
                }))
              : undefined;
          return {
            key: field.key,
            dataIndex: field.key,
            title: field.title,
            valueType: field.valueType ?? 'text',
            ...(field.width !== undefined ? { width: field.width } : {}),
            ...(field.fixed !== undefined ? { fixed: field.fixed } : {}),
            ...(field.sortable !== undefined ? { sortable: field.sortable } : {}),
            ...(filterOptions !== undefined ? { filterable: true, filterOptions } : {}),
            ...(field.copyable !== undefined ? { copyable: field.copyable } : {}),
            ...(field.ellipsis !== undefined ? { ellipsis: field.ellipsis } : {}),
            formatCell: (record: TRecord) =>
              formatUnifiedValue(
                field as unknown as UnifiedEntityFieldSchema<Record<string, unknown>>,
                record[field.key],
              ).text,
          };
        });
    },

    toBetaSchemaColumns(layoutType: SchemaFormLayoutType = 'Form'): readonly BetaSchemaColumn[] {
      const isFilterLayout = layoutType === 'QueryFilter' || layoutType === 'LightFilter';
      return fields
        .filter((f) => (isFilterLayout ? !f.hideInSearch : !f.hideInForm))
        .map((field): BetaSchemaColumn => {
          const rules: BetaSchemaRule[] = [...(field.rules ?? [])];
          if (!isFilterLayout && field.required && !rules.some((r) => r.required)) {
            rules.unshift({ required: true, message: `${field.title} is required` });
          }
          const enumOptions = field.valueEnum
            ? Object.entries(field.valueEnum).map(([value, meta]) => ({
                value,
                label: typeof meta === 'string' ? meta : meta.text,
                ...(typeof meta === 'object' && meta.disabled !== undefined
                  ? { disabled: meta.disabled }
                  : {}),
              }))
            : undefined;

          const col: Record<string, unknown> = {
            dataIndex: field.key,
            title: field.title,
            valueType: field.valueType ?? 'text',
          };
          if (field.placeholder !== undefined) col['placeholder'] = field.placeholder;
          if (field.tooltip !== undefined) col['tooltip'] = field.tooltip;
          if (!isFilterLayout && field.initialValue !== undefined) {
            col['initialValue'] = field.initialValue;
          }
          if (rules.length > 0 && !isFilterLayout) {
            col['formItemProps'] = { rules };
          }
          if (enumOptions !== undefined) {
            col['fieldProps'] = { options: enumOptions };
          }
          if (field.dependencies && field.dependencies.length > 0) {
            col['dependencies'] = [...field.dependencies];
          }
          if (field.getValueProps) {
            col['convertValue'] = (val: unknown) => field.getValueProps?.(val, {});
          }
          if (field.transform) {
            col['transform'] = (val: unknown, namePath: string, allValues: Record<string, unknown>) =>
              field.transform?.(val, namePath, allValues);
          }
          if (field.stepIndex !== undefined) {
            col['stepIndex'] = field.stepIndex;
          }
          return col as unknown as BetaSchemaColumn;
        });
    },

    toProDescriptionsItems(
      record: Partial<TRecord> | null | undefined,
    ): readonly UnifiedProDescriptionsProjectedItem[] {
      const safeRecord = (record ?? {}) as Record<string, unknown>;
      return fields
        .filter((f) => !f.hideInDescriptions)
        .map((field) => {
          const rawVal = safeRecord[field.key];
          const formatted = formatUnifiedValue(
            field as unknown as UnifiedEntityFieldSchema<Record<string, unknown>>,
            rawVal,
          );
          return {
            key: field.key,
            label: field.title,
            value: formatted.text,
            rawValue: rawVal,
            valueType: field.valueType ?? 'text',
            ...(field.span !== undefined ? { span: field.span } : {}),
            ...(field.copyable !== undefined ? { copyable: field.copyable } : {}),
            ...(field.ellipsis !== undefined ? { ellipsis: field.ellipsis } : {}),
            ...(formatted.status !== undefined ? { status: formatted.status } : {}),
            ...(field.editableInDescriptions !== undefined
              ? { editable: field.editableInDescriptions }
              : {}),
          };
        });
    },

    hydrateControlValues(storeValues: Readonly<Record<string, unknown>>): Record<string, unknown> {
      const all = { ...storeValues };
      const out: Record<string, unknown> = { ...storeValues };
      for (const field of fields) {
        if (field.getValueProps && Object.hasOwn(storeValues, field.key)) {
          out[field.key] = field.getValueProps(storeValues[field.key], all);
        }
      }
      return out;
    },

    normalizeFieldChange(
      fieldKey: string,
      nextControlValue: unknown,
      currentStoreValues: Readonly<Record<string, unknown>>,
    ): unknown {
      const field = byKey.get(fieldKey);
      if (!field?.normalize) return nextControlValue;
      return field.normalize(nextControlValue, currentStoreValues[fieldKey], { ...currentStoreValues });
    },

    transformSubmitPayload(storeValues: Readonly<Record<string, unknown>>): Record<string, unknown> {
      const snapshot = { ...storeValues };
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(storeValues)) {
        const field = byKey.get(k);
        if (!field?.transform) {
          out[k] = val;
          continue;
        }
        const transformed = field.transform(val, k, snapshot);
        if (transformed && typeof transformed === 'object' && !Array.isArray(transformed) && !(transformed instanceof Date)) {
          Object.assign(out, transformed);
        } else {
          out[k] = transformed;
        }
      }
      return out;
    },

    resolveErrorRevealContainer(fieldKey: string): UnifiedErrorRevealContainer | undefined {
      const field = byKey.get(fieldKey);
      if (!field) return undefined;
      if (field.tabKey === undefined && field.panelKey === undefined && field.stepIndex === undefined) {
        return undefined;
      }
      return {
        fieldKey,
        ...(field.tabKey !== undefined ? { tabKey: field.tabKey } : {}),
        ...(field.panelKey !== undefined ? { panelKey: field.panelKey } : {}),
        ...(field.stepIndex !== undefined ? { stepIndex: field.stepIndex } : {}),
      };
    },

    toResourceDefinition(options: UnifiedToResourceDefinitionOptions): ResourceDefinition {
      return projectUnifiedFieldsToResourceDefinition(fields, options);
    },

    toMCPInputJsonSchema(mode: UnifiedMCPInputProjectionMode = 'create'): ProjectedUnifiedMCPJsonSchema {
      return projectUnifiedFieldsToMCPJsonSchema(fields, mode);
    },
  };
}

export function defineUnifiedEntitySchemaFromResource<
  TRecord extends Record<string, unknown> = Record<string, unknown>,
>(
  resource: ResourceDefinition,
): UnifiedEntitySchemaRegistry<TRecord> {
  return defineUnifiedEntitySchema(extractUnifiedFieldsFromResourceDefinition<TRecord>(resource));
}

export {
  extractUnifiedFieldsFromResourceDefinition,
  projectUnifiedFieldsToMCPJsonSchema,
  projectUnifiedFieldsToResourceDefinition,
  type ProjectedUnifiedMCPJsonSchema,
  type UnifiedMCPInputProjectionMode,
  type UnifiedToResourceDefinitionOptions,
};
