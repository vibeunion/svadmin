import { PostgrestFilterBuilder } from '@supabase/postgrest-js';
import type { CrudOperator, Filter } from '@svadmin/core';

export interface DynamicPostgrestTable {
  Row: Record<string, unknown>;
  Insert: Record<string, unknown>;
  Update: Record<string, unknown>;
  Relationships: never[];
}

export interface DynamicPostgrestSchema {
  Tables: Record<string, DynamicPostgrestTable>;
  Views: Record<string, never>;
  Functions: Record<string, never>;
}

export interface DynamicPostgrestDatabase {
  public: DynamicPostgrestSchema;
}

export type UntypedPostgrestFilterBuilder = PostgrestFilterBuilder<
  Record<string, never>,
  DynamicPostgrestSchema,
  Record<string, unknown>,
  Record<string, unknown>[]
>;

// 校验 PostgREST 列路径（支持普通列名、关联表 table.col 以及 JSON 路径 data->a->>b）
const SAFE_POSTGREST_COLUMN_RE =
  /^[a-zA-Z_][a-zA-Z0-9_]*(?:(?:\.|->|->>)[a-zA-Z_][a-zA-Z0-9_]*)*$/;

const SAFE_POSTGREST_RESOURCE_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

// PostgREST 列表 in.(...) 与复合逻辑树 or=(...)/and=(...) 中必须使用双引号包裹的保留字符
const POSTGREST_NEEDS_QUOTES_RE = /[",()\\\s{}]/;

export function sanitizePostgrestColumn(column: string): string {
  if (typeof column !== 'string' || !SAFE_POSTGREST_COLUMN_RE.test(column)) {
    throw new Error(`Invalid PostgREST column identifier: ${String(column)}`);
  }
  return column;
}

export function sanitizePostgrestResource(resource: string): string {
  if (typeof resource !== 'string' || !SAFE_POSTGREST_RESOURCE_RE.test(resource)) {
    throw new Error(`Invalid PostgREST resource name: ${String(resource)}`);
  }
  return resource;
}

export function normalizeSortAscending(order: unknown): boolean {
  if (order === 'asc' || order === 'ASC') return true;
  if (order === 'desc' || order === 'DESC') return false;
  throw new Error(`Invalid PostgREST sort order: ${String(order)}`);
}

export function validatePostgrestScalar(value: unknown, operator: string): string {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(
        `Unsupported PostgREST filter value for ${operator}: expected a finite number`,
      );
    }
    return String(value);
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  throw new Error(`Unsupported PostgREST filter value for ${operator}: ${String(value)}`);
}

// 按 PostgREST 规范对 in.(...) / not.in.(...) / or=(...) / and=(...) 内的特殊字符进行双引号包裹与转义
export function quotePostgrestValue(value: unknown, operator = 'eq'): string {
  const raw = validatePostgrestScalar(value, operator);
  if (
    typeof value === 'string' &&
    (raw.length === 0 || POSTGREST_NEEDS_QUOTES_RE.test(raw))
  ) {
    const escaped = raw.replaceAll('\\', '\\\\').replaceAll('"', '\\"');
    return `"${escaped}"`;
  }
  return raw;
}

// 转义 PostgREST LIKE/ILIKE 模式中的 \、%、_，避免用户输入通配符意外匹配
function escapePostgrestLikeValue(value: unknown, operator: string): string {
  const raw = validatePostgrestScalar(value, operator);
  return raw
    .replaceAll('\\', '\\\\')
    .replaceAll('%', '\\%')
    .replaceAll('_', '\\_');
}

function formatPostgrestListValues(value: unknown, operator: string): string {
  if (!Array.isArray(value)) {
    throw new Error(`Unsupported PostgREST filter operator ${operator}: expected an array`);
  }
  return value.map((item) => quotePostgrestValue(item, operator)).join(',');
}

function validateBetweenTuple(value: unknown, operator: string): [string, string] {
  if (!Array.isArray(value) || value.length !== 2) {
    throw new Error(
      `Unsupported PostgREST filter operator ${operator}: expected a [min, max] tuple of length 2`,
    );
  }
  return [quotePostgrestValue(value[0], operator), quotePostgrestValue(value[1], operator)];
}

export function mapOperatorToPostgrest(operator: CrudOperator): string {
  const op: string = operator;
  switch (op) {
    case 'eq':
    case 'eqs':
      return 'eq';
    case 'ne':
    case 'nes':
      return 'neq';
    case 'lt':
      return 'lt';
    case 'lte':
      return 'lte';
    case 'gt':
      return 'gt';
    case 'gte':
      return 'gte';
    case 'in':
      return 'in';
    case 'nin':
      return 'not.in';
    case 'ina':
      return 'cs';
    case 'nina':
      return 'not.cs';
    case 'contains':
      return 'cs';
    case 'icontains':
      return 'ilike';
    case 'containss':
      return 'cd';
    case 'ncontains':
      return 'not.ilike';
    case 'ncontainss':
      return 'not.like';
    case 'startswith':
    case 'endswith':
      return 'ilike';
    case 'startswiths':
    case 'endswiths':
      return 'like';
    case 'nstartswith':
    case 'nendswith':
      return 'not.ilike';
    case 'nstartswiths':
    case 'nendswiths':
      return 'not.like';
    case 'null':
      return 'is.null';
    case 'nnull':
      return 'not.is.null';
    default:
      throw new Error(`Unsupported PostgREST filter operator: ${op}`);
  }
}

// 序列化嵌套在 or=(...) / and=(...) 逻辑树内部的单个过滤节点
function serializePostgrestTreeCondition(filter: Filter): string {
  if ('field' in filter) {
    const field = sanitizePostgrestColumn(filter.field);
    const op: string = filter.operator;
    const val: unknown = filter.value;

    switch (op) {
      case 'eq':
      case 'eqs':
        return val === null ? `${field}.is.null` : `${field}.eq.${quotePostgrestValue(val, op)}`;
      case 'ne':
      case 'nes':
        return val === null
          ? `${field}.not.is.null`
          : `${field}.neq.${quotePostgrestValue(val, op)}`;
      case 'lt':
      case 'lte':
      case 'gt':
      case 'gte':
        return `${field}.${op}.${quotePostgrestValue(val, op)}`;
      case 'null':
        return `${field}.is.null`;
      case 'nnull':
        return `${field}.not.is.null`;
      case 'in':
        return `${field}.in.(${formatPostgrestListValues(val, op)})`;
      case 'nin':
        return `${field}.not.in.(${formatPostgrestListValues(val, op)})`;
      case 'ina':
        return `${field}.cs.${quotePostgrestValue(`{${formatPostgrestListValues(val, op)}}`, op)}`;
      case 'nina':
        return `${field}.not.cs.${quotePostgrestValue(`{${formatPostgrestListValues(val, op)}}`, op)}`;
      case 'between': {
        const [minStr, maxStr] = validateBetweenTuple(val, op);
        return `and(${field}.gte.${minStr},${field}.lte.${maxStr})`;
      }
      case 'nbetween': {
        const [minStr, maxStr] = validateBetweenTuple(val, op);
        return `or(${field}.lt.${minStr},${field}.gt.${maxStr})`;
      }
      case 'contains':
      case 'icontains':
        return `${field}.ilike.${quotePostgrestValue(`*${escapePostgrestLikeValue(val, op)}*`, op)}`;
      case 'containss':
        return `${field}.like.${quotePostgrestValue(`*${escapePostgrestLikeValue(val, op)}*`, op)}`;
      case 'ncontains':
        return `${field}.not.ilike.${quotePostgrestValue(`*${escapePostgrestLikeValue(val, op)}*`, op)}`;
      case 'ncontainss':
        return `${field}.not.like.${quotePostgrestValue(`*${escapePostgrestLikeValue(val, op)}*`, op)}`;
      case 'startswith':
        return `${field}.ilike.${quotePostgrestValue(`${escapePostgrestLikeValue(val, op)}*`, op)}`;
      case 'startswiths':
        return `${field}.like.${quotePostgrestValue(`${escapePostgrestLikeValue(val, op)}*`, op)}`;
      case 'nstartswith':
        return `${field}.not.ilike.${quotePostgrestValue(`${escapePostgrestLikeValue(val, op)}*`, op)}`;
      case 'nstartswiths':
        return `${field}.not.like.${quotePostgrestValue(`${escapePostgrestLikeValue(val, op)}*`, op)}`;
      case 'endswith':
        return `${field}.ilike.${quotePostgrestValue(`*${escapePostgrestLikeValue(val, op)}`, op)}`;
      case 'endswiths':
        return `${field}.like.${quotePostgrestValue(`*${escapePostgrestLikeValue(val, op)}`, op)}`;
      case 'nendswith':
        return `${field}.not.ilike.${quotePostgrestValue(`*${escapePostgrestLikeValue(val, op)}`, op)}`;
      case 'nendswiths':
        return `${field}.not.like.${quotePostgrestValue(`*${escapePostgrestLikeValue(val, op)}`, op)}`;
      default:
        throw new Error(`Unsupported PostgREST filter operator: ${op}`);
    }
  }

  const logicalOp = typeof filter.operator === 'string' ? filter.operator.toLowerCase() : '';
  if (logicalOp !== 'or' && logicalOp !== 'and') {
    throw new Error(`Unsupported PostgREST logical operator: ${String(filter.operator)}`);
  }
  if (!Array.isArray(filter.value) || filter.value.length === 0) {
    throw new Error(
      `Unsupported PostgREST logical operator ${filter.operator}: expected a non-empty filter group`,
    );
  }

  const children = filter.value.map((child) => serializePostgrestTreeCondition(child)).join(',');
  return `${logicalOp}(${children})`;
}

// 使用 @supabase/postgrest-js 的 PostgrestFilterBuilder 构建标准 PostgREST 查询参数
export function applyFiltersToBuilder(
  builder: UntypedPostgrestFilterBuilder,
  targetUrl: URL,
  filters?: Filter[],
): void {
  if (!filters || filters.length === 0) {
    return;
  }

  for (const f of filters) {
    if ('field' in f) {
      const field = sanitizePostgrestColumn(f.field);
      const op: string = f.operator;
      const val: unknown = f.value;

      switch (op) {
        case 'eq':
        case 'eqs':
          if (val === null) {
            builder.is(field, null);
          } else {
            builder.eq(field, validatePostgrestScalar(val, op));
          }
          break;
        case 'ne':
        case 'nes':
          if (val === null) {
            builder.not(field, 'is', null);
          } else {
            builder.neq(field, validatePostgrestScalar(val, op));
          }
          break;
        case 'lt':
          builder.lt(field, validatePostgrestScalar(val, op));
          break;
        case 'lte':
          builder.lte(field, validatePostgrestScalar(val, op));
          break;
        case 'gt':
          builder.gt(field, validatePostgrestScalar(val, op));
          break;
        case 'gte':
          builder.gte(field, validatePostgrestScalar(val, op));
          break;
        case 'null':
          builder.is(field, null);
          break;
        case 'nnull':
          builder.not(field, 'is', null);
          break;
        case 'in':
          builder.filter(field, 'in', `(${formatPostgrestListValues(val, op)})`);
          break;
        case 'nin':
          builder.not(field, 'in', `(${formatPostgrestListValues(val, op)})`);
          break;
        case 'ina':
          builder.filter(field, 'cs', `{${formatPostgrestListValues(val, op)}}`);
          break;
        case 'nina':
          builder.not(field, 'cs', `{${formatPostgrestListValues(val, op)}}`);
          break;
        case 'between': {
          const [minStr, maxStr] = validateBetweenTuple(val, op);
          targetUrl.searchParams.append('and', `(${field}.gte.${minStr},${field}.lte.${maxStr})`);
          break;
        }
        case 'nbetween': {
          const [minStr, maxStr] = validateBetweenTuple(val, op);
          builder.or(`${field}.lt.${minStr},${field}.gt.${maxStr}`);
          break;
        }
        case 'contains':
        case 'icontains':
          builder.ilike(field, `*${escapePostgrestLikeValue(val, op)}*`);
          break;
        case 'containss':
          builder.like(field, `*${escapePostgrestLikeValue(val, op)}*`);
          break;
        case 'ncontains':
          builder.not(field, 'ilike', `*${escapePostgrestLikeValue(val, op)}*`);
          break;
        case 'ncontainss':
          builder.not(field, 'like', `*${escapePostgrestLikeValue(val, op)}*`);
          break;
        case 'startswith':
          builder.ilike(field, `${escapePostgrestLikeValue(val, op)}*`);
          break;
        case 'startswiths':
          builder.like(field, `${escapePostgrestLikeValue(val, op)}*`);
          break;
        case 'nstartswith':
          builder.not(field, 'ilike', `${escapePostgrestLikeValue(val, op)}*`);
          break;
        case 'nstartswiths':
          builder.not(field, 'like', `${escapePostgrestLikeValue(val, op)}*`);
          break;
        case 'endswith':
          builder.ilike(field, `*${escapePostgrestLikeValue(val, op)}`);
          break;
        case 'endswiths':
          builder.like(field, `*${escapePostgrestLikeValue(val, op)}`);
          break;
        case 'nendswith':
          builder.not(field, 'ilike', `*${escapePostgrestLikeValue(val, op)}`);
          break;
        case 'nendswiths':
          builder.not(field, 'like', `*${escapePostgrestLikeValue(val, op)}`);
          break;
        default:
          throw new Error(`Unsupported PostgREST filter operator: ${op}`);
      }
    } else {
      const logicalOp = typeof f.operator === 'string' ? f.operator.toLowerCase() : '';
      if (logicalOp !== 'or' && logicalOp !== 'and') {
        throw new Error(`Unsupported PostgREST logical operator: ${String(f.operator)}`);
      }
      if (!Array.isArray(f.value) || f.value.length === 0) {
        throw new Error(
          `Unsupported PostgREST logical operator ${f.operator}: expected a non-empty filter group`,
        );
      }

      const serialized = f.value.map((child) => serializePostgrestTreeCondition(child)).join(',');
      if (logicalOp === 'or') {
        builder.or(serialized);
      } else {
        targetUrl.searchParams.append('and', `(${serialized})`);
      }
    }
  }
}

export function buildPostgrestFilterQuery(filters?: Filter[]): URLSearchParams {
  const targetUrl = new URL('http://postgrest.local/_');
  const builder: UntypedPostgrestFilterBuilder = new PostgrestFilterBuilder({
    method: 'GET',
    url: targetUrl,
    headers: {},
    retry: false,
  });

  applyFiltersToBuilder(builder, targetUrl, filters);
  return targetUrl.searchParams;
}
