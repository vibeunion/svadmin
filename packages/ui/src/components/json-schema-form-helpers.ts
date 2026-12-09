import {
  applySchemaFormComputed,
  isSchemaFormNodeVisible,
  prepareSchemaFormValue,
  resolveSchemaFormLayout,
  type SchemaFormLayoutGroup,
  type SchemaFormLayoutPlan,
  type SchemaFormSchema,
} from '@svadmin/core/schema-form';
import { snapshotPlainData } from '@svadmin/core/schema';
import type { ValueEnumMap } from '@svadmin/core';
import { initializeSchemaForm, schemaFormSnapshot, type JsonSchemaFormSchema } from './json-schema-form-state.js';
import type { JsonScalar, SchemaFormIssue } from './enterprise/json-schema-form.js';
import {
  pruneRecursiveSchemaFormValue,
  schemaFormPointer,
  validateRecursiveSchemaForm,
  type RecursiveSchemaFormModel,
} from './enterprise/recursive-schema-form.js';
import { stripSyntheticSchemaValues, validateBetaSchemaRules, type BetaSchemaMeta } from './beta-schema-columns.js';

export interface JsonSchema extends JsonSchemaFormSchema {
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  oneOf?: JsonSchema[];
  discriminator?: { propertyName: string };
  $defs?: Record<string, JsonSchema>;
  valueType?: string;
  valueEnum?: ValueEnumMap;
  treeOptions?: Array<{ label: string; value: string | number; children?: unknown[] }>;
  cascaderOptions?: Array<{ label: string; value: string | number; children?: unknown[] }>;
  placeholder?: string;
  dependencies?: string[];
  columns?: ((values: Record<string, unknown>) => readonly Record<string, unknown>[]) | undefined;
}

export function nodeType(node: JsonSchema): string | undefined {
  return Array.isArray(node.type) ? node.type.find((type) => type !== 'null') : node.type;
}

export function choices(node: JsonSchema): JsonSchema['enum'] {
  return node.enum ?? (Object.hasOwn(node, 'const') ? [node.const ?? null] : undefined);
}

export function recordValue(current: unknown, key: string): unknown {
  if (current === null || typeof current !== 'object' || Array.isArray(current) || !Object.hasOwn(current, key)) return undefined;
  const descriptor = Object.getOwnPropertyDescriptor(current, key);
  return descriptor !== undefined && 'value' in descriptor ? descriptor.value : undefined;
}

export function childValue(current: unknown, key: string): unknown {
  if (Array.isArray(current)) {
    if (!/^(0|[1-9]\d*)$/u.test(key)) return undefined;
    const descriptor = Object.getOwnPropertyDescriptor(current, key);
    return descriptor !== undefined && 'value' in descriptor ? descriptor.value : undefined;
  }
  return recordValue(current, key);
}

export function cloneDefault(node: JsonSchema): unknown {
  if (node.default !== undefined) return structuredClone(snapshotPlainData(node.default));
  if (node.type === 'null') return null;
  if (node.type === 'object' || node.properties) {
    return Object.fromEntries(
      Object.entries(node.properties ?? {})
        .map(([key, child]) => [key, cloneDefault(child)])
        .filter(([, child]) => child !== undefined),
    );
  }
  if (node.type === 'array') return [];
  return undefined;
}

export function selectOneOfSchema(node: JsonSchema, current: unknown): JsonSchema | undefined {
  const propertyName = node.discriminator?.propertyName;
  if (!propertyName || !node.oneOf?.length) return undefined;
  const val = recordValue(current, propertyName);
  if (val === undefined) return undefined;
  const matched = node.oneOf.filter((branch) => {
    const selector = branch?.properties?.[propertyName];
    const values = selector ? choices(selector) : undefined;
    return values?.some((choice) => Object.is(choice, val)) ?? false;
  });
  return matched.length === 1 ? matched[0] : undefined;
}

export function mergeDefaults(node: JsonSchema, current: unknown, present: boolean, budget = { nodes: 0 }): unknown {
  if (++budget.nodes > 1000) throw new Error('Schema form data limit exceeded.');
  const candidate = present ? current : cloneDefault(node);
  if (candidate === null || (present && candidate === undefined)) return candidate;
  if (node.oneOf && node.discriminator) {
    const branch = selectOneOfSchema(node, candidate);
    if (!branch) return candidate;
    return mergeDefaults(branch, candidate, true, budget);
  }
  if (node.type === 'array') {
    if (Array.isArray(candidate) && candidate.length > 1000 - budget.nodes) throw new Error('Schema form data limit exceeded.');
    return Array.isArray(candidate)
      ? candidate.map((item) => mergeDefaults(node.items ?? { type: 'string' }, item, true, budget))
      : candidate;
  }
  if (node.type !== 'object' && !node.properties) return candidate;
  if (candidate !== undefined && (typeof candidate !== 'object' || Array.isArray(candidate))) return candidate;
  const source = (candidate ?? {}) as Record<string, unknown>;
  const result: Record<string, unknown> = { ...source };
  for (const [key, child] of Object.entries(node.properties ?? {})) {
    const own = Object.hasOwn(source, key);
    const next = mergeDefaults(child, own ? source[key] : undefined, own, budget);
    if (next !== undefined || own) Object.defineProperty(result, key, { value: next, enumerable: true, configurable: true, writable: true });
  }
  return result;
}

export function pathReadonly(resolvedSchema: JsonSchema | undefined, rootVal: unknown, path: readonly string[]): boolean {
  let node: JsonSchema | undefined = resolvedSchema;
  let current: unknown = rootVal;
  if (!node) return false;
  if (node.readOnly) return true;
  const rootBranch = selectOneOfSchema(node, current);
  if (rootBranch) {
    node = rootBranch;
    if (node.readOnly) return true;
  }
  for (const key of path) {
    if (!node) return false;
    const branch = selectOneOfSchema(node, current);
    if (branch) {
      node = branch;
      if (node.readOnly) return true;
    }
    node = nodeType(node) === 'array' ? node.items : node.properties?.[key];
    current = childValue(current, key);
    if (node?.readOnly) return true;
  }
  if (!node) return false;
  const selected = selectOneOfSchema(node, current);
  return selected?.readOnly === true;
}

export function discriminatorLocked(resolvedSchema: JsonSchema | undefined, rootVal: unknown, path: readonly string[]): boolean {
  let node: JsonSchema | undefined = resolvedSchema;
  let current: unknown = rootVal;
  for (const key of path) {
    if (!node) return false;
    const branch = selectOneOfSchema(node, current);
    if (branch) node = branch;
    node = nodeType(node) === 'array' ? node.items : node.properties?.[key];
    current = childValue(current, key);
  }
  if (!node) return false;
  const propertyName = node.discriminator?.propertyName;
  if (!propertyName) return false;
  const selected = selectOneOfSchema(node, current);
  const branches = selected ? [selected] : node.oneOf ?? [];
  return branches.length > 0 && branches.every((branch) => branch.properties?.[propertyName]?.readOnly === true);
}

export function isVisibleIssuePath(
  coreSchema: SchemaFormSchema | undefined,
  resolvedSchema: JsonSchema | undefined,
  preparedValue: unknown,
  pointer: string,
): boolean {
  if (!coreSchema || !pointer.startsWith('/')) return true;
  const path = pointer.slice(1).split('/').map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'));
  let node: JsonSchema | undefined = resolvedSchema;
  for (const segment of path) {
    if (!node) return true;
    const kind = nodeType(node);
    node = kind === 'array' ? node.items : node.properties?.[segment];
    if (!node) return true;
    if (!isSchemaFormNodeVisible(node as SchemaFormSchema, preparedValue)) return false;
  }
  return true;
}

export function oneOfOptionIndex(choicesList: readonly JsonScalar[][], current: unknown): string {
  for (const [branch, values] of choicesList.entries()) {
    const valueIndex = values.findIndex((v) => Object.is(v, current));
    if (valueIndex >= 0) return `${branch}:${valueIndex}`;
  }
  return '';
}

const layoutPlans = new WeakMap<SchemaFormSchema, SchemaFormLayoutPlan>();

export function getSchemaLayoutGroups(
  coreSchema: SchemaFormSchema | undefined,
  node: JsonSchema,
): readonly SchemaFormLayoutGroup[] {
  if (coreSchema) {
    const key = node as SchemaFormSchema;
    let plan = layoutPlans.get(key);
    if (!plan) {
      try {
        plan = resolveSchemaFormLayout(key);
        layoutPlans.set(key, plan);
      } catch {
        plan = undefined;
      }
    }
    if (plan) return plan.groups;
  }
  return [{
    key: '',
    columns: 1,
    fields: Object.keys(node.properties ?? {}).map((fieldKey) => ({ key: fieldKey, span: 1 })),
  }];
}

export function shiftArrayIssues(parseIssues: readonly SchemaFormIssue[], path: readonly string[], index: number): SchemaFormIssue[] {
  const pfx = schemaFormPointer(path) + '/';
  return parseIssues.flatMap((issue) => {
    if (!issue.path.startsWith(pfx)) return [issue];
    const tail = issue.path.slice(pfx.length);
    const separator = tail.indexOf('/');
    const segment = separator < 0 ? tail : tail.slice(0, separator);
    if (!/^(0|[1-9][0-9]*)$/u.test(segment)) return [issue];
    const itemIndex = Number(segment);
    if (itemIndex === index) return [];
    if (itemIndex < index) return [issue];
    return [{ ...issue, path: pfx + String(itemIndex - 1) + (separator < 0 ? '' : tail.slice(separator)) }];
  });
}

export type SchemaSubmissionVerdict =
  | { ok: true; payload: Record<string, unknown> }
  | { ok: false; problems: SchemaFormIssue[]; messages: Record<string, string> };

export function validateSchemaSubmission(opts: {
  model: RecursiveSchemaFormModel;
  preparedValue: Record<string, unknown>;
  coreSchema: SchemaFormSchema | undefined;
  resolvedSchema: JsonSchema | undefined;
  schemaMeta: BetaSchemaMeta | undefined;
  parseIssues: readonly SchemaFormIssue[];
  targetKeys?: ReadonlySet<string> | undefined;
}): SchemaSubmissionVerdict | Promise<SchemaSubmissionVerdict> {
  const { model, preparedValue, coreSchema, resolvedSchema, schemaMeta, parseIssues, targetKeys } = opts;
  const pruned = pruneRecursiveSchemaFormValue(model, preparedValue);
  const submittedValue = coreSchema
    ? applySchemaFormComputed(coreSchema, pruned) as Record<string, unknown>
    : pruned;
  const result = coreSchema ? prepareSchemaFormValue(coreSchema, submittedValue) : undefined;
  const detailedIssues = model.issues.length ? [] : validateRecursiveSchemaForm(model, submittedValue);
  const activeParseIssues = parseIssues.filter((issue) => isVisibleIssuePath(coreSchema, resolvedSchema, preparedValue, issue.path));
  const baseProblems = [...activeParseIssues, ...(result
    ? result.errors.map((issue) => {
        const path = schemaFormPointer(JSON.parse(issue.path) as string[]);
        return detailedIssues.find((detail) => detail.path === path) ?? { path, code: 'invalid-value' as const };
      })
    : detailedIssues)];
  const finalize = (ruleResult: { issues: SchemaFormIssue[]; messages: Record<string, string> }): SchemaSubmissionVerdict => {
    const mergedMap = new Map<string, SchemaFormIssue>();
    for (const p of baseProblems) mergedMap.set(p.path, p);
    for (const p of ruleResult.issues) if (!mergedMap.has(p.path)) mergedMap.set(p.path, p);
    let problems = Array.from(mergedMap.values());
    if (targetKeys) {
      problems = problems.filter((p) => {
        const topKey = p.path.slice(1).split('/')[0]?.replaceAll('~1', '/').replaceAll('~0', '~') ?? '';
        return targetKeys.has(topKey);
      });
    }
    if (problems.length) return { ok: false, problems, messages: ruleResult.messages };
    return { ok: true, payload: stripSyntheticSchemaValues(schemaFormSnapshot(result?.data ?? submittedValue), schemaMeta) };
  };
  const maybeRules = validateBetaSchemaRules(schemaMeta?.rulesMap, submittedValue, targetKeys, schemaMeta?.formListMetas);
  if (maybeRules instanceof Promise) return maybeRules.then(finalize);
  return finalize(maybeRules);
}

export function buildFreshSchemaValues(resolvedSchema: JsonSchema): Record<string, unknown> {
  return initializeSchemaForm(resolvedSchema, mergeDefaults(resolvedSchema, {}, false) as Record<string, unknown>);
}

export function mergeLightFilterPatch(
  current: Record<string, unknown>,
  items: ReadonlyArray<{ key: string }>,
  nextVals: Record<string, unknown>,
): Record<string, unknown> {
  const merged = { ...current };
  for (const item of items) {
    if (Object.hasOwn(nextVals, item.key)) merged[item.key] = nextVals[item.key];
    else Reflect.deleteProperty(merged, item.key);
  }
  return merged;
}

export const RICH_BETA_VALUE_TYPES = new Set([
  'date', 'datetime', 'dateTime', 'daterange', 'dateRange', 'dateTimeRange', 'time', 'timeRange',
  'dateWeek', 'dateMonth', 'dateQuarter', 'dateYear',
  'dateWeekRange', 'dateMonthRange', 'dateQuarterRange', 'dateYearRange',
  'money', 'currency', 'percent', 'digitRange', 'second', 'progress', 'fromNow',
  'select', 'multiselect', 'radio', 'radioButton', 'checkbox', 'checkbox-group',
  'cascader', 'treeSelect', 'tree-select', 'transfer', 'relation', 'tags', 'segmented',
  'upload', 'file', 'image', 'images', 'avatar',
  'textarea', 'password', 'code', 'jsonCode', 'markdown', 'richtext', 'json', 'copy',
  'rate', 'rating', 'slider', 'color', 'switch', 'otp',
  'email', 'url', 'phone', 'option',
  'text', 'string', 'digit', 'number',
]);

export function normalizeFieldValueForSchema(node: JsonSchema, next: unknown): unknown {
  if (next === null && node.type !== 'null' && !(Array.isArray(node.type) && node.type.includes('null'))) {
    return undefined;
  }
  return next;
}

export function mapSchemaRuleErrors(messages: Record<string, string>): Record<string, string | undefined> {
  const mapped: Record<string, string | undefined> = {};
  for (const [ptr, msg] of Object.entries(messages)) {
    mapped[ptr.replace(/^\//, '').replaceAll('/', '.')] = msg;
  }
  return mapped;
}

export function normalizeSchemaPathSegments(name: string | readonly (string | number)[]): string[] {
  return Array.isArray(name) ? name.map(String) : String(name).split('.');
}

export function readSchemaPath(root: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>((current, key) => (
    current && typeof current === 'object' && Object.hasOwn(current, key) ? (current as Record<string, unknown>)[key] : undefined
  ), root);
}

export function collectStepFieldKeys(groups: readonly SchemaFormLayoutGroup[], endStep: number): Set<string> {
  const stepKeys = new Set<string>();
  for (let idx = 0; idx <= endStep; idx += 1) {
    for (const f of groups[idx]?.fields ?? []) stepKeys.add(f.key);
  }
  return stepKeys;
}

export function parseOneOfToken(token: string): [number, number] | undefined {
  if (!/^(0|[1-9]\d*):(0|[1-9]\d*)$/u.test(token)) return undefined;
  const [branchToken, valueToken] = token.split(':');
  return [Number(branchToken), Number(valueToken)];
}
