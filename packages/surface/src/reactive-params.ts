import { isJsonValue } from './json.js';
import type { SurfaceInteractionEvent } from './interactions.js';
import {
  SURFACE_LIMITS,
  type JsonPrimitive,
  type ResourceListSource,
  type SurfaceCatalog,
  type SurfaceDataSource,
  type SurfaceFilter,
  type SurfacePolicy,
  type SurfaceSort,
  type SurfaceSpec,
  type SurfaceValidationIssue,
  type SurfaceValidationResult,
  type SurfaceVisibilityCondition,
  type SurfaceWidget,
} from './types.js';
import { validateSurfaceSpec } from './validation.js';

/**
 * 受控客户端响应式参数槽定义（生成一次、前端本地免模型重查）。
 *
 * 所有参数仅允许 JSON 标量值，且过滤与排序绑定必须通过 `SurfacePolicy`
 * 的 `filterFields` / `sortFields` / `maxPageSize` 白名单校验（失败关闭）。
 */
export type SurfaceParamKind = 'string' | 'number' | 'boolean' | 'enum';

export interface SurfaceParamDefinition {
  readonly name: string;
  readonly kind: SurfaceParamKind;
  readonly defaultValue: JsonPrimitive;
  readonly label?: string;
  readonly options?: readonly JsonPrimitive[];
  readonly min?: number;
  readonly max?: number;
}

export type SurfaceParamFilterOperator =
  | 'eq'
  | 'ne'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte'
  | 'contains'
  | 'startswith'
  | 'endswith';

export interface SurfaceParamFilterBinding {
  readonly sourceId: string;
  readonly field: string;
  readonly operator: SurfaceParamFilterOperator;
  readonly paramName: string;
  /** 参数为空字符串或 null 时自动省略该过滤条件（默认 true）。 */
  readonly omitWhenEmpty?: boolean;
}

export interface SurfaceParamSortBinding {
  readonly sourceId: string;
  readonly fieldParam?: string;
  readonly orderParam?: string;
  readonly defaultField: string;
  readonly defaultOrder?: 'asc' | 'desc';
}

export interface SurfaceParamPageSizeBinding {
  readonly sourceId: string;
  readonly paramName: string;
}

export interface SurfaceParamActionBinding {
  readonly widgetId: string;
  readonly event: 'select-record' | 'submit-values';
  /** 将组件交互负载中的字段名映射到受控参数槽名称（例如 `{ status: 'statusFilter' }`）。 */
  readonly paramMap: Readonly<Record<string, string>>;
  /** 再次点击已选中的同一图表柱条/数据行时，自动重置回参数默认值（默认 `select-record` 为 `true`）。 */
  readonly toggleOnRepeat?: boolean;
}

export interface SurfaceWidgetVisibilityBinding {
  readonly widgetId: string;
  readonly condition: SurfaceVisibilityCondition;
}

export interface SurfaceParamBindingsSpec {
  readonly params: readonly SurfaceParamDefinition[];
  readonly filters?: readonly SurfaceParamFilterBinding[];
  readonly sorts?: readonly SurfaceParamSortBinding[];
  readonly pageSizes?: readonly SurfaceParamPageSizeBinding[];
  /** 跨组件联动绑定：表格行点击、图表点击、页签切换或受控表单提交自动回写 `$params`。 */
  readonly actions?: readonly SurfaceParamActionBinding[];
  /** 基于 `$params` 的声明式组件条件显隐绑定。 */
  readonly visibility?: readonly SurfaceWidgetVisibilityBinding[];
}

export type SurfaceParamValues = Readonly<Record<string, JsonPrimitive>>;

const PARAM_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/u;
const FORBIDDEN_NAMES = new Set(['__proto__', 'prototype', 'constructor']);

function isPrimitive(value: unknown): value is JsonPrimitive {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  return typeof value === 'number' && Number.isFinite(value);
}

export function coerceSurfaceParamValue(
  definition: SurfaceParamDefinition,
  candidate: unknown,
): { readonly ok: true; readonly value: JsonPrimitive } | { readonly ok: false; readonly message: string } {
  if (candidate === null) {
    return { ok: true, value: null };
  }
  if (!isPrimitive(candidate) || !isJsonValue(candidate)) {
    return { ok: false, message: `Parameter "${definition.name}" requires a JSON primitive value` };
  }

  if (definition.kind === 'enum') {
    const allowed = definition.options ?? [];
    if (!allowed.includes(candidate)) {
      return { ok: false, message: `Parameter "${definition.name}" is outside allowed enum options` };
    }
    return { ok: true, value: candidate };
  }

  if (definition.kind === 'string') {
    if (typeof candidate !== 'string') {
      return { ok: false, message: `Parameter "${definition.name}" must be a string or null` };
    }
    if (candidate.length > 512) {
      return { ok: false, message: `Parameter "${definition.name}" exceeds maximum string length` };
    }
    return { ok: true, value: candidate };
  }

  if (definition.kind === 'boolean') {
    if (typeof candidate !== 'boolean') {
      return { ok: false, message: `Parameter "${definition.name}" must be a boolean or null` };
    }
    return { ok: true, value: candidate };
  }

  if (typeof candidate !== 'number' || !Number.isFinite(candidate)) {
    return { ok: false, message: `Parameter "${definition.name}" must be a finite number or null` };
  }
  if (definition.min !== undefined && candidate < definition.min) {
    return { ok: false, message: `Parameter "${definition.name}" is below minimum ${definition.min}` };
  }
  if (definition.max !== undefined && candidate > definition.max) {
    return { ok: false, message: `Parameter "${definition.name}" exceeds maximum ${definition.max}` };
  }
  return { ok: true, value: candidate };
}

export function validateSurfaceParamBindings(
  baseSpec: SurfaceSpec,
  bindings: SurfaceParamBindingsSpec,
  policy: SurfacePolicy,
): readonly SurfaceValidationIssue[] {
  const issues: SurfaceValidationIssue[] = [];
  const paramMap = new Map<string, SurfaceParamDefinition>();

  for (const [idx, param] of bindings.params.entries()) {
    if (!PARAM_NAME_RE.test(param.name) || FORBIDDEN_NAMES.has(param.name)) {
      issues.push({
        code: 'invalid_json',
        path: `/params/${idx}/name`,
        message: `Invalid parameter name "${param.name}"`,
      });
      continue;
    }
    if (paramMap.has(param.name)) {
      issues.push({
        code: 'duplicate_id',
        path: `/params/${idx}/name`,
        message: `Duplicate parameter name "${param.name}"`,
      });
      continue;
    }
    const defaultCheck = coerceSurfaceParamValue(param, param.defaultValue);
    if (!defaultCheck.ok) {
      issues.push({
        code: 'invalid_json',
        path: `/params/${idx}/defaultValue`,
        message: defaultCheck.message,
      });
      continue;
    }
    paramMap.set(param.name, param);
  }

  const listSources = new Map<string, ResourceListSource>();
  for (const source of baseSpec.dataSources) {
    if (source.type === 'resource-list') listSources.set(source.id, source);
  }

  for (const [idx, filterBinding] of (bindings.filters ?? []).entries()) {
    const source = listSources.get(filterBinding.sourceId);
    if (!source) {
      issues.push({
        code: 'unknown_data_source',
        path: `/filters/${idx}/sourceId`,
        message: `Filter binding references unknown list source "${filterBinding.sourceId}"`,
        sourceId: filterBinding.sourceId,
      });
      continue;
    }
    if (!paramMap.has(filterBinding.paramName)) {
      issues.push({
        code: 'invalid_json',
        path: `/filters/${idx}/paramName`,
        message: `Unknown parameter "${filterBinding.paramName}"`,
        sourceId: source.id,
      });
      continue;
    }
    const resPolicy = Object.hasOwn(policy.resources, source.resource)
      ? policy.resources[source.resource]
      : undefined;
    if (!resPolicy) {
      issues.push({
        code: 'resource_denied',
        path: `/filters/${idx}/sourceId`,
        message: `Resource "${source.resource}" is not allowed`,
        sourceId: source.id,
      });
      continue;
    }
    if (!(resPolicy.filterFields ?? []).includes(filterBinding.field)) {
      issues.push({
        code: 'field_denied',
        path: `/filters/${idx}/field`,
        message: `Filtering by "${filterBinding.field}" on "${source.resource}" is not allowed`,
        sourceId: source.id,
      });
    }
  }

  for (const [idx, sortBinding] of (bindings.sorts ?? []).entries()) {
    const source = listSources.get(sortBinding.sourceId);
    if (!source) {
      issues.push({
        code: 'unknown_data_source',
        path: `/sorts/${idx}/sourceId`,
        message: `Sort binding references unknown list source "${sortBinding.sourceId}"`,
        sourceId: sortBinding.sourceId,
      });
      continue;
    }
    if (sortBinding.fieldParam !== undefined && !paramMap.has(sortBinding.fieldParam)) {
      issues.push({
        code: 'invalid_json',
        path: `/sorts/${idx}/fieldParam`,
        message: `Unknown sort field parameter "${sortBinding.fieldParam}"`,
        sourceId: source.id,
      });
    }
    if (sortBinding.orderParam !== undefined && !paramMap.has(sortBinding.orderParam)) {
      issues.push({
        code: 'invalid_json',
        path: `/sorts/${idx}/orderParam`,
        message: `Unknown sort order parameter "${sortBinding.orderParam}"`,
        sourceId: source.id,
      });
    }
    const resPolicy = Object.hasOwn(policy.resources, source.resource)
      ? policy.resources[source.resource]
      : undefined;
    if (!resPolicy || !(resPolicy.sortFields ?? []).includes(sortBinding.defaultField)) {
      issues.push({
        code: 'field_denied',
        path: `/sorts/${idx}/defaultField`,
        message: `Sorting by "${sortBinding.defaultField}" on "${source.resource}" is not allowed`,
        sourceId: source.id,
      });
    }
  }

  for (const [idx, pageBinding] of (bindings.pageSizes ?? []).entries()) {
    if (!listSources.has(pageBinding.sourceId)) {
      issues.push({
        code: 'unknown_data_source',
        path: `/pageSizes/${idx}/sourceId`,
        message: `PageSize binding references unknown list source "${pageBinding.sourceId}"`,
        sourceId: pageBinding.sourceId,
      });
    }
    if (!paramMap.has(pageBinding.paramName)) {
      issues.push({
        code: 'invalid_json',
        path: `/pageSizes/${idx}/paramName`,
        message: `Unknown pageSize parameter "${pageBinding.paramName}"`,
        sourceId: pageBinding.sourceId,
      });
    }
  }

  const widgetIds = new Set(baseSpec.widgets.map((w) => w.id));
  for (const [idx, action] of (bindings.actions ?? []).entries()) {
    if (!widgetIds.has(action.widgetId)) {
      issues.push({
        code: 'invalid_json',
        path: `/actions/${idx}/widgetId`,
        message: `Action binding references unknown widget "${action.widgetId}"`,
        widgetId: action.widgetId,
      });
    }
    const entries = Object.entries(action.paramMap);
    if (entries.length === 0) {
      issues.push({
        code: 'invalid_json',
        path: `/actions/${idx}/paramMap`,
        message: 'Action binding paramMap must map at least one field',
        widgetId: action.widgetId,
      });
    }
    for (const [fieldKey, paramName] of entries) {
      if (!PARAM_NAME_RE.test(fieldKey) || FORBIDDEN_NAMES.has(fieldKey)) {
        issues.push({
          code: 'invalid_json',
          path: `/actions/${idx}/paramMap/${fieldKey}`,
          message: `Invalid payload field key "${fieldKey}"`,
          widgetId: action.widgetId,
        });
      }
      if (!paramMap.has(paramName)) {
        issues.push({
          code: 'invalid_json',
          path: `/actions/${idx}/paramMap/${fieldKey}`,
          message: `Action binding references unknown parameter "${paramName}"`,
          widgetId: action.widgetId,
        });
      }
    }
  }

  for (const [idx, vis] of (bindings.visibility ?? []).entries()) {
    if (!widgetIds.has(vis.widgetId)) {
      issues.push({
        code: 'invalid_json',
        path: `/visibility/${idx}/widgetId`,
        message: `Visibility binding references unknown widget "${vis.widgetId}"`,
        widgetId: vis.widgetId,
      });
    }
    if (!paramMap.has(vis.condition.param)) {
      issues.push({
        code: 'invalid_json',
        path: `/visibility/${idx}/condition/param`,
        message: `Visibility binding references unknown parameter "${vis.condition.param}"`,
        widgetId: vis.widgetId,
      });
    }
  }

  for (const [wIdx, widget] of baseSpec.widgets.entries()) {
    if (widget.visibleWhen && !paramMap.has(widget.visibleWhen.param)) {
      issues.push({
        code: 'invalid_json',
        path: `/widgets/${wIdx}/visibleWhen/param`,
        message: `Widget visibleWhen references unknown parameter "${widget.visibleWhen.param}"`,
        widgetId: widget.id,
      });
    }
  }

  return issues;
}

/**
 * 按当前 `$params` 值确定性求值 `SurfaceVisibilityCondition`（零动态代码执行）。
 */
export function evaluateSurfaceVisibility(
  condition: SurfaceVisibilityCondition,
  values: SurfaceParamValues,
): boolean {
  const current = Object.hasOwn(values, condition.param) ? values[condition.param] : null;
  switch (condition.operator) {
    case 'truthy':
      return current !== null && current !== undefined && current !== '' && current !== false && current !== 0;
    case 'falsy':
      return current === null || current === undefined || current === '' || current === false || current === 0;
    case 'eq':
      return !Array.isArray(condition.value) && current === (condition.value ?? null);
    case 'neq':
      return !Array.isArray(condition.value) && current !== (condition.value ?? null);
    case 'gt':
      return typeof current === 'number' && typeof condition.value === 'number' && current > condition.value;
    case 'gte':
      return typeof current === 'number' && typeof condition.value === 'number' && current >= condition.value;
    case 'lt':
      return typeof current === 'number' && typeof condition.value === 'number' && current < condition.value;
    case 'lte':
      return typeof current === 'number' && typeof condition.value === 'number' && current <= condition.value;
    case 'in':
      return Array.isArray(condition.value) && current !== undefined && condition.value.includes(current);
    case 'notIn':
      return Array.isArray(condition.value) && (current === undefined || !condition.value.includes(current));
    default:
      return true;
  }
}

/**
 * 综合评估某个 Widget 的内联 `visibleWhen` 与 `bindings.visibility`（逻辑与）。
 */
export function isSurfaceWidgetVisible(
  widget: SurfaceWidget,
  bindings: SurfaceParamBindingsSpec | undefined,
  values: SurfaceParamValues,
): boolean {
  if (widget.visibleWhen && !evaluateSurfaceVisibility(widget.visibleWhen, values)) {
    return false;
  }
  for (const vis of bindings?.visibility ?? []) {
    if (vis.widgetId === widget.id && !evaluateSurfaceVisibility(vis.condition, values)) {
      return false;
    }
  }
  return true;
}

/**
 * 将组件交互事件按 `bindings.actions` 提取并校验为参数增量补丁；无匹配时返回 `null`。
 */
export function resolveSurfaceInteractionParamPatch(
  bindings: SurfaceParamBindingsSpec,
  event: SurfaceInteractionEvent,
  currentValues?: SurfaceParamValues,
): Record<string, JsonPrimitive> | null {
  const actions = bindings.actions;
  if (!actions || actions.length === 0) return null;
  const paramDefs = new Map(bindings.params.map((p) => [p.name, p]));
  const payload = event.type === 'select-record' ? event.record : event.values;
  let patch: Record<string, JsonPrimitive> | null = null;

  for (const action of actions) {
    if (action.widgetId !== event.widgetId || action.event !== event.type) continue;
    const shouldToggle = action.toggleOnRepeat ?? (event.type === 'select-record');
    for (const [payloadField, paramName] of Object.entries(action.paramMap)) {
      if (!Object.hasOwn(payload, payloadField)) continue;
      const def = paramDefs.get(paramName);
      if (!def) continue;
      const checked = coerceSurfaceParamValue(def, payload[payloadField]);
      if (!checked.ok) continue;
      patch ??= {};
      const activeVal = currentValues && Object.hasOwn(currentValues, paramName) ? currentValues[paramName] : undefined;
      if (shouldToggle && activeVal !== undefined && activeVal === checked.value && activeVal !== def.defaultValue) {
        patch[paramName] = def.defaultValue;
      } else {
        patch[paramName] = checked.value;
      }
    }
  }
  return patch;
}

export function resolveParameterizedSurfaceSpec(
  baseSpec: SurfaceSpec,
  bindings: SurfaceParamBindingsSpec,
  values: SurfaceParamValues,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
): SurfaceValidationResult {
  const bindingIssues = validateSurfaceParamBindings(baseSpec, bindings, policy);
  if (bindingIssues.length > 0) {
    return { ok: false, issues: bindingIssues };
  }

  const effectiveValues: Record<string, JsonPrimitive> = {};
  for (const def of bindings.params) {
    const raw = Object.hasOwn(values, def.name) ? values[def.name] : def.defaultValue;
    const checked = coerceSurfaceParamValue(def, raw === undefined ? def.defaultValue : raw);
    if (!checked.ok) {
      return {
        ok: false,
        issues: [{ code: 'invalid_json', path: `/params/${def.name}`, message: checked.message }],
      };
    }
    effectiveValues[def.name] = checked.value;
  }

  const nextSources: SurfaceDataSource[] = baseSpec.dataSources.map((source) => {
    if (source.type !== 'resource-list') return source;
    const resPolicy = policy.resources[source.resource];
    const maxPageSize = Math.min(resPolicy?.maxPageSize ?? SURFACE_LIMITS.maxPageSize, SURFACE_LIMITS.maxPageSize);

    const boundFilters: SurfaceFilter[] = [];
    const boundFields = new Set<string>();
    for (const fb of bindings.filters ?? []) {
      if (fb.sourceId !== source.id) continue;
      const val = effectiveValues[fb.paramName] ?? null;
      const omitEmpty = fb.omitWhenEmpty ?? true;
      if (omitEmpty && (val === null || val === '')) continue;
      boundFields.add(`${fb.field}:${fb.operator}`);
      boundFilters.push({ field: fb.field, operator: fb.operator, value: val });
    }
    const preservedStaticFilters = (source.filters ?? []).filter(
      (f) => !boundFields.has(`${f.field}:${f.operator}`),
    );
    const mergedFilters = [...preservedStaticFilters, ...boundFilters];

    let mergedSorters: readonly SurfaceSort[] | undefined = source.sorters;
    const sortBindings = (bindings.sorts ?? []).filter((sb) => sb.sourceId === source.id);
    if (sortBindings.length > 0) {
      const computedSorts: SurfaceSort[] = [];
      for (const sb of sortBindings) {
        const rawField = sb.fieldParam ? effectiveValues[sb.fieldParam] : sb.defaultField;
        const field = typeof rawField === 'string' && rawField.length > 0 ? rawField : sb.defaultField;
        const rawOrder = sb.orderParam ? effectiveValues[sb.orderParam] : (sb.defaultOrder ?? 'asc');
        const order: 'asc' | 'desc' = rawOrder === 'desc' ? 'desc' : 'asc';
        computedSorts.push({ field, order });
      }
      mergedSorters = computedSorts;
    }

    let nextPageSize = source.pageSize;
    const pageSizeBinding = (bindings.pageSizes ?? []).find((pb) => pb.sourceId === source.id);
    if (pageSizeBinding) {
      const rawSize = effectiveValues[pageSizeBinding.paramName];
      if (typeof rawSize === 'number' && Number.isFinite(rawSize)) {
        nextPageSize = Math.max(1, Math.min(maxPageSize, Math.trunc(rawSize)));
      }
    }

    return {
      ...source,
      ...(nextPageSize === undefined ? {} : { pageSize: nextPageSize }),
      ...(mergedFilters.length > 0 ? { filters: mergedFilters } : {}),
      ...(mergedSorters !== undefined && mergedSorters.length > 0 ? { sorters: mergedSorters } : {}),
    };
  });

  return validateSurfaceSpec({ ...baseSpec, dataSources: nextSources }, catalog, policy);
}

export interface CreateSurfaceParamControllerOptions {
  readonly baseSpec: SurfaceSpec;
  readonly bindings: SurfaceParamBindingsSpec;
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly initialValues?: SurfaceParamValues;
  readonly onResolvedChange?: (result: {
    readonly spec: SurfaceSpec;
    readonly params: SurfaceParamValues;
    readonly affectedSourceIds: readonly string[];
  }) => void;
}

export interface SurfaceParamController {
  getParams(): SurfaceParamValues;
  getSpec(): SurfaceSpec;
  setParam(name: string, value: JsonPrimitive): SurfaceValidationResult;
  setParams(patch: SurfaceParamValues): SurfaceValidationResult;
  applyInteraction(event: SurfaceInteractionEvent): SurfaceValidationResult | null;
  resetParams(names?: readonly string[]): SurfaceValidationResult;
  affectedSourcesFor(paramNames: readonly string[]): readonly string[];
}

export function createSurfaceParamController(
  options: CreateSurfaceParamControllerOptions,
): SurfaceParamController {
  const { baseSpec, bindings, catalog, policy, onResolvedChange } = options;
  const defaults: Record<string, JsonPrimitive> = {};
  for (const def of bindings.params) {
    defaults[def.name] = def.defaultValue;
  }

  let currentParams: Record<string, JsonPrimitive> = {
    ...defaults,
    ...(options.initialValues ?? {}),
  };

  const initialResolved = resolveParameterizedSurfaceSpec(
    baseSpec,
    bindings,
    currentParams,
    catalog,
    policy,
  );
  if (!initialResolved.ok) {
    throw new Error(
      `Invalid initial Surface parameter controller configuration: ${initialResolved.issues.map((i) => i.message).join('; ')}`,
    );
  }
  let currentSpec: SurfaceSpec = initialResolved.value;

  function affectedSourcesFor(paramNames: readonly string[]): readonly string[] {
    const targetParams = new Set(paramNames);
    const affected = new Set<string>();
    for (const fb of bindings.filters ?? []) {
      if (targetParams.has(fb.paramName)) affected.add(fb.sourceId);
    }
    for (const sb of bindings.sorts ?? []) {
      if ((sb.fieldParam && targetParams.has(sb.fieldParam)) || (sb.orderParam && targetParams.has(sb.orderParam))) {
        affected.add(sb.sourceId);
      }
    }
    for (const pb of bindings.pageSizes ?? []) {
      if (targetParams.has(pb.paramName)) affected.add(pb.sourceId);
    }
    return [...affected];
  }

  function commit(nextCandidate: Record<string, JsonPrimitive>, changedKeys: readonly string[]): SurfaceValidationResult {
    const resolved = resolveParameterizedSurfaceSpec(baseSpec, bindings, nextCandidate, catalog, policy);
    if (!resolved.ok) return resolved;
    currentParams = nextCandidate;
    currentSpec = resolved.value;
    onResolvedChange?.({
      spec: currentSpec,
      params: { ...currentParams },
      affectedSourceIds: affectedSourcesFor(changedKeys),
    });
    return resolved;
  }

  return {
    getParams: () => ({ ...currentParams }),
    getSpec: () => currentSpec,
    affectedSourcesFor,
    setParam(name, value) {
      if (!Object.hasOwn(defaults, name)) {
        return {
          ok: false,
          issues: [{ code: 'invalid_json', path: `/params/${name}`, message: `Unknown parameter "${name}"` }],
        };
      }
      return commit({ ...currentParams, [name]: value }, [name]);
    },
    setParams(patch) {
      const next = { ...currentParams };
      const changed: string[] = [];
      for (const [key, val] of Object.entries(patch)) {
        if (!Object.hasOwn(defaults, key)) {
          return {
            ok: false,
            issues: [{ code: 'invalid_json', path: `/params/${key}`, message: `Unknown parameter "${key}"` }],
          };
        }
        next[key] = val;
        changed.push(key);
      }
      return commit(next, changed);
    },
    applyInteraction(event) {
      const patch = resolveSurfaceInteractionParamPatch(bindings, event, currentParams);
      if (!patch) return null;
      const changed = Object.keys(patch);
      return commit({ ...currentParams, ...patch }, changed);
    },
    resetParams(names) {
      const keysToReset = names ? [...names] : Object.keys(defaults);
      const next = { ...currentParams };
      for (const key of keysToReset) {
        if (Object.hasOwn(defaults, key)) {
          next[key] = defaults[key] ?? null;
        }
      }
      return commit(next, keysToReset);
    },
  };
}
