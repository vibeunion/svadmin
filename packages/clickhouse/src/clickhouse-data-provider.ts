import {
  createClient,
  type ClickHouseClient,
  type ClickHouseClientConfigOptions,
} from '@clickhouse/client-web';
import type {
  DataProvider,
  GetListParams,
  GetListResult,
  GetOneParams,
  GetOneResult,
  CreateParams,
  CreateResult,
  UpdateParams,
  UpdateResult,
  DeleteParams,
  DeleteResult,
  CustomParams,
  CustomResult,
  BaseRecord,
  Filter,
  Sort,
} from '@svadmin/core';

export interface ClickHouseClientLike {
  query: (params: {
    query: string;
    format?: 'JSON';
    query_params?: Record<string, unknown>;
  }) => Promise<{
    json: () => Promise<unknown>;
  }>;
  command?: (params: {
    query: string;
    query_params?: Record<string, unknown>;
  }) => Promise<unknown>;
}

export interface ClickHouseOptions {
  /** ClickHouse HTTP endpoint URL if no client is provided, e.g. 'http://localhost:8123' */
  url?: string;
  /** Optional database name */
  database?: string;
  /** Optional HTTP basic or bearer authorization header */
  authorization?: string;
  /** Optional ClickHouse username (for @clickhouse/client-web) */
  username?: string;
  /** Optional ClickHouse password (for @clickhouse/client-web) */
  password?: string;
  /** Optional ClickHouse Cloud JWT access token (for @clickhouse/client-web) */
  accessToken?: string;
  /** Optional pre-configured @clickhouse/client-web instance or compatible client */
  client?: ClickHouseClient | ClickHouseClientLike;
  /** Custom fetch function */
  fetch?: typeof fetch;
}

// 严格校验 ClickHouse 标识符（表名、字段名），仅允许安全标识符字符，防止 SQL 注入
const SAFE_IDENTIFIER_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

const MAX_CLICKHOUSE_PAGE_SIZE = 10_000;
const MAX_CLICKHOUSE_PAGE = 1_000_000;
const MAX_CLICKHOUSE_OFFSET = 100_000_000;

export function sanitizeIdentifier(name: string): string {
  if (typeof name !== 'string' || !SAFE_IDENTIFIER_RE.test(name)) {
    throw new Error(`Invalid ClickHouse table or column name: ${String(name)}`);
  }
  return name;
}

// 严格校验排序方向，仅接受 asc / desc / ASC / DESC，拒绝任何额外字符
function normalizeSortOrder(order: unknown): 'ASC' | 'DESC' {
  if (order === 'asc' || order === 'ASC') return 'ASC';
  if (order === 'desc' || order === 'DESC') return 'DESC';
  throw new Error(`Invalid ClickHouse sort order: ${String(order)}`);
}

// 严格校验分页参数，确保 LIMIT / OFFSET 始终为有界安全正整数
function validatePagination(pagination?: GetListParams['pagination']): {
  limit: number;
  offset: number;
} {
  const rawPage: unknown = pagination?.current ?? 1;
  const rawPageSize: unknown = pagination?.pageSize ?? 20;

  if (
    typeof rawPage !== 'number' ||
    !Number.isSafeInteger(rawPage) ||
    rawPage < 1 ||
    rawPage > MAX_CLICKHOUSE_PAGE
  ) {
    throw new Error(
      `Invalid ClickHouse pagination page: expected a safe integer between 1 and ${MAX_CLICKHOUSE_PAGE}, got ${String(rawPage)}`,
    );
  }

  if (
    typeof rawPageSize !== 'number' ||
    !Number.isSafeInteger(rawPageSize) ||
    rawPageSize < 1 ||
    rawPageSize > MAX_CLICKHOUSE_PAGE_SIZE
  ) {
    throw new Error(
      `Invalid ClickHouse pagination pageSize: expected a safe integer between 1 and ${MAX_CLICKHOUSE_PAGE_SIZE}, got ${String(rawPageSize)}`,
    );
  }

  const offset = (rawPage - 1) * rawPageSize;
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > MAX_CLICKHOUSE_OFFSET) {
    throw new Error(`Invalid ClickHouse pagination offset: ${String(offset)}`);
  }

  return { limit: rawPageSize, offset };
}

// 转义 LIKE / ILIKE 模式中的反斜杠与通配符（\、%、_），防止用户输入的通配符扩大匹配范围
function escapeLikePattern(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
    throw new Error(`Unsupported ClickHouse filter value: ${String(value)}`);
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new Error('Unsupported ClickHouse filter value: expected a finite number');
  }
  return String(value)
    .replaceAll('\\', '\\\\')
    .replaceAll('%', '\\%')
    .replaceAll('_', '\\_');
}

interface ParamBinder {
  readonly params: Record<string, unknown>;
  bindScalar: (value: unknown) => string;
  bindScalarOrNull: (value: unknown) => string;
  bindArray: (value: unknown, operator: string) => string;
}

// 创建 ClickHouse 参数化占位符绑定器（生成 {p0:String}、{p1:Int64}、{p2:Array(String)} 等）
function createParamBinder(): ParamBinder {
  const params: Record<string, unknown> = {};
  let nextIndex = 0;

  function allocate(chType: string, val: unknown): string {
    const key = `p${nextIndex++}`;
    params[key] = val;
    return `{${key}:${chType}}`;
  }

  function bindScalar(value: unknown): string {
    if (typeof value === 'string') {
      return allocate('String', value);
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        throw new Error('Unsupported ClickHouse filter value: expected a finite number');
      }
      return allocate(Number.isSafeInteger(value) ? 'Int64' : 'Float64', value);
    }
    if (typeof value === 'bigint') {
      return allocate('Int64', value.toString());
    }
    if (typeof value === 'boolean') {
      return allocate('Bool', value);
    }
    throw new Error(`Unsupported ClickHouse filter value: ${String(value)}`);
  }

  function bindScalarOrNull(value: unknown): string {
    if (value === null) {
      return 'NULL';
    }
    return bindScalar(value);
  }

  function bindArray(value: unknown, operator: string): string {
    if (!Array.isArray(value) || value.length === 0) {
      throw new Error(`Unsupported ClickHouse filter operator ${operator}: expected a non-empty array`);
    }

    // 先校验每个元素均为合法标量
    for (const item of value) {
      if (typeof item === 'number' && !Number.isFinite(item)) {
        throw new Error('Unsupported ClickHouse filter value: expected a finite number');
      }
      if (
        typeof item !== 'string' &&
        typeof item !== 'number' &&
        typeof item !== 'bigint' &&
        typeof item !== 'boolean'
      ) {
        throw new Error(`Unsupported ClickHouse filter value: ${String(item)}`);
      }
    }

    if (value.every((item): item is string => typeof item === 'string')) {
      return allocate('Array(String)', [...value]);
    }
    if (value.every((item): item is number => typeof item === 'number')) {
      const arrayType = value.every((item) => Number.isSafeInteger(item))
        ? 'Array(Int64)'
        : 'Array(Float64)';
      return allocate(arrayType, [...value]);
    }
    if (value.every((item): item is boolean => typeof item === 'boolean')) {
      return allocate('Array(Bool)', [...value]);
    }
    if (value.every((item): item is bigint => typeof item === 'bigint')) {
      return allocate(
        'Array(Int64)',
        value.map((item) => item.toString()),
      );
    }

    // 混合标量数组回退为逐元素独立参数绑定
    return `[${value.map((item) => bindScalar(item)).join(', ')}]`;
  }

  return {
    params,
    bindScalar,
    bindScalarOrNull,
    bindArray,
  };
}

// 按 ClickHouse HTTP 接口规范格式化 param_<name> 查询参数值（与 @clickhouse/client-web 编码保持一致）
function formatClickHouseHttpParam(value: unknown, insideContainer = false): string {
  if (value === null || value === undefined) {
    return insideContainer ? 'NULL' : '\\N';
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return String(value);
  }
  if (typeof value === 'boolean') {
    if (insideContainer) {
      return value ? 'TRUE' : 'FALSE';
    }
    return value ? '1' : '0';
  }
  if (typeof value === 'string') {
    let escaped = '';
    for (let i = 0; i < value.length; i++) {
      const ch = value[i];
      switch (ch) {
        case '\t':
          escaped += '\\t';
          break;
        case '\n':
          escaped += '\\n';
          break;
        case '\r':
          escaped += '\\r';
          break;
        case "'":
          escaped += "\\'";
          break;
        case '\\':
          escaped += '\\\\';
          break;
        default:
          escaped += ch;
      }
    }
    return insideContainer ? `'${escaped}'` : escaped;
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => formatClickHouseHttpParam(item, true)).join(',')}]`;
  }
  throw new Error(`Unsupported ClickHouse query parameter value: ${String(value)}`);
}

function buildFilterClause(filter: Filter, binder: ParamBinder): string {
  if ('field' in filter) {
    const field = sanitizeIdentifier(filter.field);
    const value: unknown = filter.value;
    const operator: string = filter.operator;

    switch (operator) {
      case 'eq':
      case 'eqs':
        return value === null ? `${field} IS NULL` : `${field} = ${binder.bindScalar(value)}`;
      case 'ne':
      case 'nes':
        return value === null ? `${field} IS NOT NULL` : `${field} != ${binder.bindScalar(value)}`;
      case 'lt':
        return `${field} < ${binder.bindScalar(value)}`;
      case 'lte':
        return `${field} <= ${binder.bindScalar(value)}`;
      case 'gt':
        return `${field} > ${binder.bindScalar(value)}`;
      case 'gte':
        return `${field} >= ${binder.bindScalar(value)}`;
      case 'in':
        return `${field} IN ${binder.bindArray(value, operator)}`;
      case 'nin':
        return `${field} NOT IN ${binder.bindArray(value, operator)}`;
      case 'ina':
        return `hasAll(${field}, ${binder.bindArray(value, operator)})`;
      case 'nina':
        return `NOT hasAll(${field}, ${binder.bindArray(value, operator)})`;
      case 'contains':
      case 'containss':
        return `${field} LIKE ${binder.bindScalar(`%${escapeLikePattern(value)}%`)}`;
      case 'icontains':
        return `${field} ILIKE ${binder.bindScalar(`%${escapeLikePattern(value)}%`)}`;
      case 'ncontains':
      case 'ncontainss':
        return `${field} NOT LIKE ${binder.bindScalar(`%${escapeLikePattern(value)}%`)}`;
      case 'startswith':
      case 'startswiths':
        return `${field} LIKE ${binder.bindScalar(`${escapeLikePattern(value)}%`)}`;
      case 'nstartswith':
      case 'nstartswiths':
        return `${field} NOT LIKE ${binder.bindScalar(`${escapeLikePattern(value)}%`)}`;
      case 'endswith':
      case 'endswiths':
        return `${field} LIKE ${binder.bindScalar(`%${escapeLikePattern(value)}`)}`;
      case 'nendswith':
      case 'nendswiths':
        return `${field} NOT LIKE ${binder.bindScalar(`%${escapeLikePattern(value)}`)}`;
      case 'null':
        return `${field} IS NULL`;
      case 'nnull':
        return `${field} IS NOT NULL`;
      case 'between':
      case 'nbetween': {
        if (!Array.isArray(value) || value.length !== 2) {
          throw new Error(`Unsupported ClickHouse filter operator ${operator}: expected two values`);
        }
        const minParam = binder.bindScalar(value[0]);
        const maxParam = binder.bindScalar(value[1]);
        const clause = `${field} BETWEEN ${minParam} AND ${maxParam}`;
        return operator === 'between' ? clause : `NOT (${clause})`;
      }
      default:
        throw new Error(`Unsupported ClickHouse filter operator: ${operator}`);
    }
  }

  const logicalOp = typeof filter.operator === 'string' ? filter.operator.toLowerCase() : '';
  if (logicalOp !== 'and' && logicalOp !== 'or') {
    throw new Error(`Unsupported ClickHouse logical operator: ${String(filter.operator)}`);
  }
  if (!Array.isArray(filter.value) || filter.value.length === 0) {
    throw new Error(`Unsupported ClickHouse logical operator ${filter.operator}: expected a non-empty filter group`);
  }
  const clauses = filter.value.map((child) => buildFilterClause(child, binder));
  return `(${clauses.join(` ${logicalOp.toUpperCase()} `)})`;
}

function buildWhereClause(filters: Filter[] | undefined, binder: ParamBinder): string {
  if (!filters || filters.length === 0) return '';
  return `WHERE ${filters.map((filter) => buildFilterClause(filter, binder)).join(' AND ')}`;
}

function buildOrderBy(sorters?: Sort[]): string {
  if (!sorters || sorters.length === 0) return '';
  const parts = sorters.map((s: Sort) => `${sanitizeIdentifier(s.field)} ${normalizeSortOrder(s.order)}`);
  return `ORDER BY ${parts.join(', ')}`;
}

function isClickHouseClientLike(value: ClickHouseClient | ClickHouseClientLike | ClickHouseOptions): value is ClickHouseClient | ClickHouseClientLike {
  return 'query' in value && typeof value.query === 'function';
}

// 创建官方 @clickhouse/client-web 客户端实例
export function createClickHouseClient(config?: ClickHouseClientConfigOptions): ClickHouseClient {
  return createClient(config);
}

export function createClickHouseDataProvider(
  clientOrOptions: ClickHouseClient | ClickHouseClientLike | ClickHouseOptions,
): DataProvider {
  const directClient = isClickHouseClientLike(clientOrOptions) ? clientOrOptions : undefined;
  const options = !directClient ? (clientOrOptions as ClickHouseOptions) : undefined;
  const baseUrl = options ? (options.url ?? 'http://localhost:8123').replace(/\/+$/, '') : '';
  const database = options?.database;
  const authHeader = options?.authorization;
  const customFetch = options?.fetch;

  // 若传入 client 或未指定原始自定义 fetch，则优先使用 @clickhouse/client-web 官方客户端
  const activeClient: ClickHouseClient | ClickHouseClientLike | undefined =
    directClient ??
    options?.client ??
    (!customFetch
      ? createClient({
          url: baseUrl,
          ...(database !== undefined ? { database } : {}),
          ...(options?.username !== undefined ? { username: options.username } : {}),
          ...(options?.password !== undefined ? { password: options.password } : {}),
          ...(options?.accessToken !== undefined ? { access_token: options.accessToken } : {}),
          ...(authHeader !== undefined ? { http_headers: { Authorization: authHeader } } : {}),
        })
      : undefined);

  async function executeSql(
    sql: string,
    queryParams?: Record<string, unknown>,
    isMutation = false,
  ): Promise<Record<string, unknown>[]> {
    const hasParams = queryParams !== undefined && Object.keys(queryParams).length > 0;

    if (activeClient) {
      if (isMutation && 'command' in activeClient && typeof activeClient.command === 'function') {
        await activeClient.command({
          query: sql,
          ...(hasParams ? { query_params: queryParams } : {}),
        });
        return [];
      }

      const res = await activeClient.query({
        query: sql,
        format: 'JSON',
        ...(hasParams ? { query_params: queryParams } : {}),
      });
      const parsed = await res.json();
      if (parsed && typeof parsed === 'object' && 'data' in parsed) {
        const rows = (parsed as { data?: unknown }).data;
        return Array.isArray(rows) ? (rows as Record<string, unknown>[]) : [];
      }
      return Array.isArray(parsed) ? (parsed as Record<string, unknown>[]) : [];
    }

    const fetchImpl = customFetch ?? fetch;
    const headers: Record<string, string> = { 'Content-Type': 'text/plain' };
    if (authHeader) headers['Authorization'] = authHeader;
    if (database) headers['X-ClickHouse-Database'] = database;

    const searchParams = new URLSearchParams();
    if (!isMutation) {
      searchParams.set('default_format', 'JSON');
    }
    if (hasParams && queryParams) {
      for (const [key, val] of Object.entries(queryParams)) {
        searchParams.append(`param_${key}`, formatClickHouseHttpParam(val));
      }
    }

    const queryString = searchParams.toString();
    const requestUrl = `${baseUrl}/${queryString ? `?${queryString}` : ''}`;

    const response = await fetchImpl(requestUrl, {
      method: 'POST',
      headers,
      body: sql,
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`ClickHouse query failed (${response.status}): ${errText}`);
    }

    if (isMutation || response.status === 204) {
      return [];
    }

    const body = (await response.json()) as { data?: Record<string, unknown>[] };
    return body.data ?? [];
  }

  return {
    getApiUrl: () => baseUrl,

    async getList<TData extends BaseRecord = BaseRecord>(params: GetListParams): Promise<GetListResult<TData>> {
      const table = sanitizeIdentifier(params.resource);
      const binder = createParamBinder();
      const where = buildWhereClause(params.filters, binder);
      const order = buildOrderBy(params.sorters);
      const { limit, offset } = validatePagination(params.pagination);

      const whereSegment = where ? ` ${where}` : '';
      const orderSegment = order ? ` ${order}` : '';

      const dataQuery = `SELECT * FROM ${table}${whereSegment}${orderSegment} LIMIT ${limit} OFFSET ${offset}`;
      const countQuery = `SELECT count() AS total FROM ${table}${whereSegment}`;

      const [data, countResult] = await Promise.all([
        executeSql(dataQuery, binder.params),
        executeSql(countQuery, binder.params),
      ]);

      const firstRow = countResult[0];
      const countVal = firstRow ? firstRow['total'] : undefined;
      const total = Number(countVal ?? data.length);

      return {
        data: data as unknown as TData[],
        total,
      };
    },

    async getOne<TData extends BaseRecord = BaseRecord>(params: GetOneParams): Promise<GetOneResult<TData>> {
      const table = sanitizeIdentifier(params.resource);
      const binder = createParamBinder();
      const idPlaceholder = binder.bindScalar(params.id);
      const sql = `SELECT * FROM ${table} WHERE id = ${idPlaceholder} LIMIT 1`;
      const rows = await executeSql(sql, binder.params);

      if (rows.length === 0) {
        throw new Error(`Record with id ${String(params.id)} not found in ${params.resource}`);
      }

      return {
        data: rows[0] as unknown as TData,
      };
    },

    async create<TData extends BaseRecord = BaseRecord>(params: CreateParams): Promise<CreateResult<TData>> {
      const table = sanitizeIdentifier(params.resource);
      const rawVariables = params.variables;
      if (!rawVariables || typeof rawVariables !== 'object' || Array.isArray(rawVariables)) {
        throw new Error('ClickHouse create requires an object of column variables');
      }
      const variables = rawVariables as Record<string, unknown>;
      const entries = Object.entries(variables);
      if (entries.length === 0) {
        throw new Error('ClickHouse create requires at least one column variable');
      }

      const binder = createParamBinder();
      const keys = entries.map(([key]) => sanitizeIdentifier(key));
      const placeholders = entries.map(([, val]) => binder.bindScalarOrNull(val));

      const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders.join(', ')})`;
      await executeSql(sql, binder.params, true);

      return {
        data: variables as unknown as TData,
      };
    },

    async update<TData extends BaseRecord = BaseRecord>(params: UpdateParams): Promise<UpdateResult<TData>> {
      const table = sanitizeIdentifier(params.resource);
      const rawVariables = params.variables;
      if (!rawVariables || typeof rawVariables !== 'object' || Array.isArray(rawVariables)) {
        throw new Error('ClickHouse update requires an object of column variables');
      }
      const variables = rawVariables as Record<string, unknown>;
      const entries = Object.entries(variables);
      if (entries.length === 0) {
        throw new Error('ClickHouse update requires at least one column variable');
      }

      const binder = createParamBinder();
      const assignments = entries.map(([key, val]) => {
        const col = sanitizeIdentifier(key);
        const placeholder = binder.bindScalarOrNull(val);
        return `${col} = ${placeholder}`;
      });
      const idPlaceholder = binder.bindScalar(params.id);

      const sql = `ALTER TABLE ${table} UPDATE ${assignments.join(', ')} WHERE id = ${idPlaceholder}`;
      await executeSql(sql, binder.params, true);

      return {
        data: { id: params.id, ...variables } as unknown as TData,
      };
    },

    async deleteOne<TData extends BaseRecord = BaseRecord>(params: DeleteParams): Promise<DeleteResult<TData>> {
      const table = sanitizeIdentifier(params.resource);
      const binder = createParamBinder();
      const idPlaceholder = binder.bindScalar(params.id);
      const sql = `ALTER TABLE ${table} DELETE WHERE id = ${idPlaceholder}`;
      await executeSql(sql, binder.params, true);

      return {
        data: { id: params.id } as unknown as TData,
      };
    },

    async custom<TData = unknown>(params: CustomParams): Promise<CustomResult<TData>> {
      const metaQuery =
        params.meta && typeof params.meta['query'] === 'string' ? params.meta['query'] : undefined;
      const sql = metaQuery ?? params.url;
      if (!sql) {
        throw new Error('ClickHouse custom query requires params.meta.query or params.url');
      }
      const rawQueryParams = params.meta?.['query_params'];
      const queryParams =
        rawQueryParams && typeof rawQueryParams === 'object' && !Array.isArray(rawQueryParams)
          ? (rawQueryParams as Record<string, unknown>)
          : undefined;
      const data = await executeSql(sql, queryParams);
      return {
        data: data as unknown as TData,
      };
    },
  };
}
