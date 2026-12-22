import type { Snippet } from 'svelte';
import { deserializeProFormUrlValue, type ProFormFieldName, type ProFormInstance, type ProFormSubmitterConfig } from './pro-form-context.svelte.js';
import type { ProFormColProps, ProFormRowProps } from '../auto-form-pro-utils.js';
import type { SchemaFormLayoutType } from '../auto-form-values.js';
import type { BetaSchemaColumn, BetaSchemaGroupMeta, BetaSchemaMeta, BetaSchemaStepConfig } from '../beta-schema-helpers.js';
import type { SchemaFormIssue } from '../enterprise/json-schema-form.js';
import type { SchemaFormReferenceDocuments } from '../enterprise/schema-form-references.js';
import type { JsonSchema } from '../json-schema-form-helpers.js';

export type SyncToUrlConfig =
  | boolean
  | ((values: Record<string, unknown>, type: 'get' | 'set') => Record<string, unknown>);

export interface SchemaStepRenderItem extends BetaSchemaStepConfig {
  title: string;
  fields: string[];
}

export interface JsonSchemaFormProps {
  schema?: JsonSchema | undefined;
  columns?: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[] | undefined;
  steps?: readonly BetaSchemaStepConfig[] | undefined;
  current?: number | undefined;
  onStepChange?: ((step: number) => void) | undefined;
  stepsRender?: Snippet<[{ steps: SchemaStepRenderItem[]; current: number; goto: (index: number) => void }]> | undefined;
  value?: Record<string, unknown>;
  onsubmit?: ((data: Record<string, unknown>) => unknown) | undefined;
  params?: Record<string, unknown> | undefined;
  request?: ((params?: Record<string, unknown>) => Promise<Record<string, unknown>>) | undefined;
  onRequestError?: ((error: unknown) => void) | undefined;
  formRef?: ((form: ProFormInstance) => void) | undefined;
  omitNil?: boolean | undefined;
  syncToUrl?: SyncToUrlConfig | undefined;
  syncToUrlAsImportant?: boolean | undefined;
  extraUrlParams?: Record<string, unknown> | undefined;
  onValuesChange?: ((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void) | undefined;
  onReset?: (() => void) | undefined;
  submitText?: string;
  submitter?: ProFormSubmitterConfig | false | undefined;
  disabled?: boolean;
  readonly?: boolean;
  locale?: string;
  onerror?: (error: unknown) => void;
  onvalidationerror?: (issues: SchemaFormIssue[]) => void;
  onschemaerror?: (issues: SchemaFormIssue[]) => void;
  referenceDocuments?: SchemaFormReferenceDocuments;
  idPrefix?: string;
  layout?: 'vertical' | 'horizontal' | 'inline';
  layoutType?: SchemaFormLayoutType;
  open?: boolean;
  title?: string;
  triggerText?: string;
  trigger?: Snippet<[{ open: () => void }]>;
  onopenchange?: (open: boolean) => void;
  labelWidth?: number | string;
  labelAlign?: 'left' | 'right';
  labelCol?: ProFormColProps | undefined;
  wrapperCol?: ProFormColProps | undefined;
  size?: 'mini' | 'small' | 'default' | 'large' | undefined;
  validateTrigger?: 'change' | 'blur' | 'submit' | ReadonlyArray<'change' | 'blur' | 'submit'> | undefined;
  autoFocusFirstInput?: boolean | undefined;
  scrollToFirstError?: boolean;
  grid?: boolean;
  rowProps?: ProFormRowProps | undefined;
  colProps?: ProFormColProps | undefined;
  cols?: 1 | 2 | 3 | 4;
  defaultCollapsed?: boolean;
  collapsed?: boolean | undefined;
  defaultColsNumber?: number | undefined;
  optionRender?: false | Snippet | undefined;
  shouldUpdate?: boolean | ((newValues: Record<string, unknown>, oldValues: Record<string, unknown>) => boolean);
  class?: string;
}

export function readSchemaUrlOverrides(
  syncToUrl: SyncToUrlConfig | undefined,
  syncToUrlAsImportant: boolean | undefined,
  template: Record<string, unknown>,
  urlSyncedKeys: Set<string>,
): Record<string, unknown> {
  if ((!syncToUrl && !syncToUrlAsImportant) || typeof window === 'undefined' || !window.location.search) return {};
  const out: Record<string, unknown> = {};
  const sp = new URLSearchParams(window.location.search);
  sp.forEach((raw, key) => {
    out[key] = deserializeProFormUrlValue(raw, template[key]);
    urlSyncedKeys.add(key);
  });
  return typeof syncToUrl === 'function' ? syncToUrl(out, 'get') : out;
}

export function writeSchemaUrlSnapshot(
  syncToUrl: SyncToUrlConfig | undefined,
  syncToUrlAsImportant: boolean | undefined,
  values: Record<string, unknown>,
  urlSyncedKeys: Set<string>,
  extraUrlParams?: Record<string, unknown>,
): void {
  if ((!syncToUrl && !syncToUrlAsImportant) || typeof window === 'undefined' || typeof window.history?.replaceState !== 'function') return;
  const base = { ...values, ...(extraUrlParams ?? {}) };
  const mapped = typeof syncToUrl === 'function' ? syncToUrl(base, 'set') : base;
  const url = new URL(window.location.href);
  const nextKeys = new Set<string>();
  for (const [k, v] of Object.entries(mapped)) {
    if (v === undefined || v === null || v === '') {
      url.searchParams.delete(k);
    } else {
      url.searchParams.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
      nextKeys.add(k);
    }
  }
  for (const prevKey of urlSyncedKeys) {
    if (!nextKeys.has(prevKey)) url.searchParams.delete(prevKey);
  }
  urlSyncedKeys.clear();
  for (const k of nextKeys) urlSyncedKeys.add(k);
  window.history.replaceState(null, '', url.toString());
}

export function writeSchemaUrlParam(
  syncToUrl: SyncToUrlConfig | undefined,
  syncToUrlAsImportant: boolean | undefined,
  key: string,
  nextValue: unknown,
  urlSyncedKeys: Set<string>,
  allValues?: Record<string, unknown>,
  extraUrlParams?: Record<string, unknown>,
): void {
  if ((!syncToUrl && !syncToUrlAsImportant) || typeof window === 'undefined' || typeof window.history?.replaceState !== 'function') return;
  if (allValues && (typeof syncToUrl === 'function' || extraUrlParams)) {
    writeSchemaUrlSnapshot(syncToUrl, syncToUrlAsImportant, allValues, urlSyncedKeys, extraUrlParams);
    return;
  }
  urlSyncedKeys.add(key);
  const url = new URL(window.location.href);
  if (nextValue === undefined || nextValue === null || nextValue === '') url.searchParams.delete(key);
  else url.searchParams.set(key, typeof nextValue === 'object' ? JSON.stringify(nextValue) : String(nextValue));
  window.history.replaceState(null, '', url.toString());
}

export function clearSchemaUrlParams(
  syncToUrl: SyncToUrlConfig | undefined,
  syncToUrlAsImportant: boolean | undefined,
  urlSyncedKeys: Set<string>,
  schemaPropertyKeys: readonly string[],
  extraUrlParams?: Record<string, unknown>,
): void {
  if ((!syncToUrl && !syncToUrlAsImportant) || typeof window === 'undefined' || typeof window.history?.replaceState !== 'function') return;
  const url = new URL(window.location.href);
  for (const k of urlSyncedKeys) url.searchParams.delete(k);
  for (const k of schemaPropertyKeys) url.searchParams.delete(k);
  urlSyncedKeys.clear();
  if (extraUrlParams) {
    for (const [k, v] of Object.entries(extraUrlParams)) {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
        urlSyncedKeys.add(k);
      }
    }
  }
  window.history.replaceState(null, '', url.toString());
}

export function resolveSchemaQueryFieldLayout(opts: {
  column?: BetaSchemaColumn | undefined;
  fieldColProps?: ProFormColProps | undefined;
  groupMeta?: BetaSchemaGroupMeta | undefined;
  formColProps?: ProFormColProps | undefined;
  cols: number;
}): { colSize?: number | undefined; colProps?: ProFormColProps | undefined } {
  const mergedColProps = opts.fieldColProps ?? opts.groupMeta?.colProps ?? opts.formColProps;
  if (opts.column?.colSize !== undefined) {
    return { colSize: opts.column.colSize, colProps: mergedColProps };
  }
  if (typeof mergedColProps?.span === 'number' && mergedColProps.span > 0) {
    const derivedColSize = mergedColProps.span > opts.cols
      ? Math.max(1, Math.round((mergedColProps.span / 24) * opts.cols))
      : Math.max(1, Math.round(mergedColProps.span));
    return { colSize: derivedColSize, colProps: mergedColProps };
  }
  return { colProps: mergedColProps };
}

export function resolveSchemaDependencyNodeNames(
  node: { name?: ProFormFieldName | readonly ProFormFieldName[] | undefined; dependencies?: readonly ProFormFieldName[] | undefined },
): ProFormFieldName[] | undefined {
  if (node.name !== undefined) {
    return Array.isArray(node.name) ? [...(node.name as readonly ProFormFieldName[])] : [node.name as ProFormFieldName];
  }
  if (node.dependencies !== undefined) {
    return [...node.dependencies];
  }
  return undefined;
}

export function findSchemaGroupMeta(
  schemaMeta: BetaSchemaMeta | undefined,
  group: { title?: string | undefined; fields: ReadonlyArray<{ key: string }> },
): BetaSchemaGroupMeta | undefined {
  return schemaMeta?.groups.find(
    (g) => g.title === group.title || g.fieldKeys.some((fk) => group.fields.some((f) => f.key === fk)),
  );
}

export function hasSchemaFormListDependency(cols: readonly BetaSchemaColumn[] | undefined): boolean {
  if (!cols || cols.length === 0) return false;
  return cols.some(
    (c) =>
      c?.valueType === 'dependency'
      || (c?.valueType === 'group' && Array.isArray(c.columns) && hasSchemaFormListDependency(c.columns)),
  );
}

export function createSchemaFormInstance(opts: {
  readPath: (path: string[]) => unknown;
  writePath: (path: string[], nextVal: unknown) => boolean;
  normalizeSegments: (name: ProFormFieldName) => string[];
  getValuesSnapshot: () => Record<string, unknown>;
  runValidation: () => { ok: boolean; payload?: Record<string, unknown> } | Promise<{ ok: boolean; payload?: Record<string, unknown> }>;
  reset: () => void;
  submit: () => Promise<void>;
}) {
  return {
    getFieldValue: (name: ProFormFieldName) => opts.readPath(opts.normalizeSegments(name)),
    getFieldsValue: opts.getValuesSnapshot,
    setFieldValue: (name: ProFormFieldName, nextVal: unknown) => {
      opts.writePath(opts.normalizeSegments(name), nextVal);
    },
    setFieldsValue: (patch: Record<string, unknown>) => {
      for (const [k, v] of Object.entries(patch)) opts.writePath(k.split('.'), v);
    },
    resetFields: opts.reset,
    validateFields: async () => {
      const maybe = opts.runValidation();
      const verdict = maybe instanceof Promise ? await maybe : maybe;
      if (!verdict.ok) throw verdict;
      return verdict.payload ?? {};
    },
    validateAll: async () => {
      const maybe = opts.runValidation();
      const verdict = maybe instanceof Promise ? await maybe : maybe;
      return verdict.ok;
    },
    submit: opts.submit,
    reset: opts.reset,
  };
}
