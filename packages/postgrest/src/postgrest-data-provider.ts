import {
  PostgrestClient,
  PostgrestError,
  PostgrestFilterBuilder,
  PostgrestQueryBuilder,
} from '@supabase/postgrest-js';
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
} from '@svadmin/core';
import {
  applyFiltersToBuilder,
  buildPostgrestFilterQuery,
  mapOperatorToPostgrest,
  normalizeSortAscending,
  quotePostgrestValue,
  sanitizePostgrestColumn,
  sanitizePostgrestResource,
  validatePostgrestScalar,
  type DynamicPostgrestDatabase,
  type DynamicPostgrestSchema,
  type DynamicPostgrestTable,
  type UntypedPostgrestFilterBuilder,
} from './postgrest-filter.js';

export {
  buildPostgrestFilterQuery,
  mapOperatorToPostgrest,
  quotePostgrestValue,
  type DynamicPostgrestDatabase,
  type DynamicPostgrestSchema,
  type DynamicPostgrestTable,
};

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export type PostgrestCountMode = 'exact' | 'planned' | 'estimated';

export interface PostgrestOptions {
  /** PostgREST server API URL, e.g. 'https://api.example.com' */
  apiUrl: string;
  /** Static headers or dynamic header getter (e.g. for JWT tokens) */
  headers?:
    | Record<string, string>
    | (() => Record<string, string> | Promise<Record<string, string>>)
    | undefined;
  /** Custom fetch implementation (for test mock or runtime interceptor) */
  fetch?: FetchLike | undefined;
  /** Primary key field name (default: 'id') */
  primaryKey?: string | undefined;
  /** Optional PostgreSQL schema name (sets Accept-Profile / Content-Profile) */
  schema?: string | undefined;
  /** Count strategy for paginated lists; defaults to 'exact'. */
  count?: PostgrestCountMode | false | undefined;
}

function resolveCountMode(
  value: unknown,
  fallback: PostgrestCountMode | false,
): PostgrestCountMode | false {
  if (value === false) return false;
  if (value === 'exact' || value === 'planned' || value === 'estimated') return value;
  return fallback;
}

// 创建预绑定动态请求头与自定义 fetch 的官方 @supabase/postgrest-js 客户端
export function createPostgrestClient(
  options: PostgrestOptions,
): PostgrestClient<DynamicPostgrestDatabase> {
  const apiUrl = options.apiUrl.replace(/\/+$/, '');
  const fetchFn = options.fetch ?? globalThis.fetch;

  const wrappedFetch: FetchLike = async (input, init) => {
    const resolvedHeaders =
      typeof options.headers === 'function' ? await options.headers() : (options.headers ?? {});
    const mergedHeaders: Record<string, string> = {
      ...resolvedHeaders,
    };
    if (init?.headers) {
      if (init.headers instanceof Headers) {
        init.headers.forEach((v, k) => {
          mergedHeaders[k] = v;
        });
      } else if (Array.isArray(init.headers)) {
        for (const [k, v] of init.headers) {
          mergedHeaders[k] = v;
        }
      } else {
        Object.assign(mergedHeaders, init.headers);
      }
    }
    return fetchFn(input, {
      ...init,
      headers: mergedHeaders,
    });
  };

  return new PostgrestClient<DynamicPostgrestDatabase>(apiUrl, {
    fetch: wrappedFetch as typeof fetch,
    retry: false,
  });
}

export function createPostgrestDataProvider(options: PostgrestOptions): DataProvider {
  const apiUrl = options.apiUrl.replace(/\/+$/, '');
  const fetchFn = options.fetch ?? globalThis.fetch;
  const primaryKey = sanitizePostgrestColumn(options.primaryKey ?? 'id');
  const postgrestClient = createPostgrestClient(options);

  async function resolveHeaders(): Promise<Record<string, string>> {
    if (!options.headers) {
      return {};
    }
    if (typeof options.headers === 'function') {
      return await options.headers();
    }
    return options.headers;
  }

  async function request<T>(
    path: string,
    init?: RequestInit,
  ): Promise<{ data: T; count: number | null }> {
    const customHeaders = await resolveHeaders();
    const method = (init?.method ?? 'GET').toUpperCase();
    const schemaHeaders: Record<string, string> = {};
    if (options.schema) {
      if (method === 'GET' || method === 'HEAD') {
        schemaHeaders['Accept-Profile'] = options.schema;
      } else {
        schemaHeaders['Content-Profile'] = options.schema;
      }
    }

    const headers: Record<string, string> = {
      ...schemaHeaders,
      ...customHeaders,
      ...(init?.headers as Record<string, string> | undefined),
    };

    const url = path.startsWith('http')
      ? path
      : `${apiUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const res = await fetchFn(url, {
      ...init,
      headers,
    });

    if (!res.ok) {
      let errorMsg = `PostgREST request failed (${res.status} ${res.statusText})`;
      try {
        const errorJson = (await res.json()) as Record<string, unknown>;
        if (errorJson && typeof errorJson['message'] === 'string') {
          const pgError = new PostgrestError({
            message: errorJson['message'],
            details: typeof errorJson['details'] === 'string' ? errorJson['details'] : '',
            hint: typeof errorJson['hint'] === 'string' ? errorJson['hint'] : '',
            code: typeof errorJson['code'] === 'string' ? errorJson['code'] : '',
          });
          errorMsg = `${errorMsg}: ${pgError.message}`;
        }
      } catch {
        // ignore parse error
      }
      throw new Error(errorMsg);
    }

    let count: number | null = null;
    const contentRange = res.headers.get('content-range');
    if (contentRange) {
      const parts = contentRange.split('/');
      if (parts.length === 2 && parts[1] && parts[1] !== '*') {
        const parsed = parseInt(parts[1], 10);
        if (!Number.isNaN(parsed)) {
          count = parsed;
        }
      }
    }

    if (res.status === 204) {
      return { data: {} as T, count };
    }

    const data = (await res.json()) as T;
    return { data, count };
  }

  return {
    getList: async <TData extends BaseRecord = BaseRecord>(
      params: GetListParams,
    ): Promise<GetListResult<TData>> => {
      const { resource, pagination, sorters, filters, meta } = params;
      const safeResource = sanitizePostgrestResource(resource);

      // 借助 PostgrestQueryBuilder 与 PostgrestFilterBuilder 构建 select、filters 与 order 参数
      const queryBuilder = new PostgrestQueryBuilder<
        Record<string, never>,
        DynamicPostgrestSchema,
        DynamicPostgrestTable
      >(new URL(`${postgrestClient.url}/${safeResource}`), {
        retry: false,
      });

      const select = typeof meta?.['select'] === 'string' ? meta['select'] : '*';
      const targetUrl = new URL(`${postgrestClient.url}/${safeResource}`);
      void queryBuilder.select(select);

      const filterBuilder: UntypedPostgrestFilterBuilder = new PostgrestFilterBuilder({
        method: 'GET',
        url: targetUrl,
        headers: {},
        retry: false,
      });
      applyFiltersToBuilder(filterBuilder, targetUrl, filters);
      targetUrl.searchParams.set('select', select);

      if (sorters && sorters.length > 0) {
        for (const s of sorters) {
          const safeField = sanitizePostgrestColumn(s.field);
          const ascending = normalizeSortAscending(s.order);
          filterBuilder.order(safeField, { ascending });
        }
      }

      // `client` and `off` modes intentionally fetch without server ranges;
      // the core table state uses a large sentinel page size for both modes.
      // A range on that sentinel would turn an unpaginated read into an
      // expensive offset query and would diverge from Refine's provider.
      const paginationMode = pagination?.mode ?? 'server';
      const defaultCount = paginationMode === 'server' ? (options.count ?? 'exact') : false;
      const countMode = resolveCountMode(meta?.['count'], defaultCount);
      const headers: Record<string, string> = {};
      if (countMode !== false) headers['Prefer'] = `count=${countMode}`;

      if (paginationMode === 'server' && pagination && pagination.pageSize !== undefined) {
        const current = pagination.current ?? 1;
        const pageSize = pagination.pageSize;
        if (
          !Number.isSafeInteger(current) ||
          current < 1 ||
          !Number.isSafeInteger(pageSize) ||
          pageSize < 1
        ) {
          throw new Error(
            `Invalid PostgREST pagination: current=${String(current)}, pageSize=${String(pageSize)}`,
          );
        }
        const from = (current - 1) * pageSize;
        const to = from + pageSize - 1;
        headers['Range-Unit'] = 'items';
        headers['Range'] = `${from}-${to}`;
      }

      const queryString = targetUrl.searchParams.toString();
      const path = `/${safeResource}${queryString ? `?${queryString}` : ''}`;

      const { data, count: totalCount } = await request<TData[]>(path, {
        method: 'GET',
        headers,
      });

      return {
        data: Array.isArray(data) ? data : [],
        total: totalCount ?? (Array.isArray(data) ? data.length : 0),
      };
    },

    getOne: async <TData extends BaseRecord = BaseRecord>(
      params: GetOneParams,
    ): Promise<GetOneResult<TData>> => {
      const { resource, id, meta } = params;
      const safeResource = sanitizePostgrestResource(resource);
      const targetUrl = new URL(`${postgrestClient.url}/${safeResource}`);
      const filterBuilder: UntypedPostgrestFilterBuilder = new PostgrestFilterBuilder({
        method: 'GET',
        url: targetUrl,
        headers: {},
        retry: false,
      });
      const select = typeof meta?.['select'] === 'string' ? meta['select'] : '*';
      targetUrl.searchParams.set('select', select);
      filterBuilder.eq(primaryKey, validatePostgrestScalar(id, 'eq'));

      const { data } = await request<TData>(`/${safeResource}?${targetUrl.searchParams.toString()}`, {
        method: 'GET',
        headers: {
          Accept: 'application/vnd.pgrst.object+json',
        },
      });

      return {
        data,
      };
    },

    create: async <TData extends BaseRecord = BaseRecord, TVariables = Record<string, unknown>>(
      params: CreateParams<TVariables>,
    ): Promise<CreateResult<TData>> => {
      const { resource, variables } = params;
      const safeResource = sanitizePostgrestResource(resource);
      const { data } = await request<TData>(`/${safeResource}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
          Accept: 'application/vnd.pgrst.object+json',
        },
        body: JSON.stringify(variables),
      });

      return {
        data,
      };
    },

    update: async <TData extends BaseRecord = BaseRecord, TVariables = Record<string, unknown>>(
      params: UpdateParams<TVariables>,
    ): Promise<UpdateResult<TData>> => {
      const { resource, id, variables } = params;
      const safeResource = sanitizePostgrestResource(resource);
      const targetUrl = new URL(`${postgrestClient.url}/${safeResource}`);
      const filterBuilder: UntypedPostgrestFilterBuilder = new PostgrestFilterBuilder({
        method: 'PATCH',
        url: targetUrl,
        headers: {},
        retry: false,
      });
      filterBuilder.eq(primaryKey, validatePostgrestScalar(id, 'eq'));

      const { data } = await request<TData>(`/${safeResource}?${targetUrl.searchParams.toString()}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
          Accept: 'application/vnd.pgrst.object+json',
        },
        body: JSON.stringify(variables),
      });

      return {
        data,
      };
    },

    deleteOne: async <TData extends BaseRecord = BaseRecord>(
      params: DeleteParams,
    ): Promise<DeleteResult<TData>> => {
      const { resource, id } = params;
      const safeResource = sanitizePostgrestResource(resource);
      const targetUrl = new URL(`${postgrestClient.url}/${safeResource}`);
      const filterBuilder: UntypedPostgrestFilterBuilder = new PostgrestFilterBuilder({
        method: 'DELETE',
        url: targetUrl,
        headers: {},
        retry: false,
      });
      filterBuilder.eq(primaryKey, validatePostgrestScalar(id, 'eq'));

      const { data } = await request<TData>(`/${safeResource}?${targetUrl.searchParams.toString()}`, {
        method: 'DELETE',
        headers: {
          Prefer: 'return=representation',
          Accept: 'application/vnd.pgrst.object+json',
        },
      });

      return {
        data: (data && Object.keys(data).length > 0
          ? data
          : ({ [primaryKey]: id } as unknown)) as TData,
      };
    },

    custom: async (params: CustomParams): Promise<CustomResult> => {
      const { url, method = 'get', headers: customH, payload } = params;
      const reqHeaders: Record<string, string> = {
        ...(customH && typeof customH === 'object' ? (customH as Record<string, string>) : {}),
      };

      if (payload) {
        reqHeaders['Content-Type'] = 'application/json';
      }

      const { data } = await request(url, {
        method: method.toUpperCase(),
        headers: reqHeaders,
        ...(payload ? { body: JSON.stringify(payload) } : {}),
      });

      return { data };
    },

    getApiUrl: () => apiUrl,
  };
}
