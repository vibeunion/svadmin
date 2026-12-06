import type { BaseRecord, DataProvider, RequestClient, RequestConfig } from '@svadmin/core';
import { createRefineAdapter } from '@svadmin/refine-adapter';

export interface RestClientDataProviderOptions {
  baseURL: string;
  requestClient?: RequestClient;
  pageParam?: string;
  pageSizeParam?: string;
  sortParam?: string;
  orderParam?: string;
  extractList?: (payload: unknown) => { data: BaseRecord[]; total: number };
}

function defaultFetchRequestClient(baseURL: string): RequestClient {
  const exec = async <T = unknown>(url: string, config: RequestConfig = {}): Promise<T> => {
    const query = config.params
      ? Object.entries(config.params)
          .filter(([, v]) => v !== undefined && v !== null)
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
          .join('&')
      : '';
    const fullUrl = query ? `${url}${url.includes('?') ? '&' : '?'}${query}` : url;
    const headers = new Headers(config.headers as HeadersInit | undefined);
    let body = config.body;
    if (body === undefined && config.data !== undefined) {
      body = typeof config.data === 'string' ? config.data : JSON.stringify(config.data);
      if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    }
    const resp = await fetch(fullUrl, { ...config, headers, ...(body !== undefined ? { body } : {}) });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    if (config.getResponse) return resp as unknown as T;
    return (await resp.json()) as T;
  };
  const client = exec as RequestClient;
  client.get = <T = unknown>(u: string, c?: RequestConfig) => exec<T>(u, { ...c, method: 'GET' });
  client.post = <T = unknown>(u: string, d?: unknown, c?: RequestConfig) => exec<T>(u, { ...c, method: 'POST', data: d });
  client.put = <T = unknown>(u: string, d?: unknown, c?: RequestConfig) => exec<T>(u, { ...c, method: 'PUT', data: d });
  client.patch = <T = unknown>(u: string, d?: unknown, c?: RequestConfig) => exec<T>(u, { ...c, method: 'PATCH', data: d });
  client.delete = <T = unknown>(u: string, c?: RequestConfig) => exec<T>(u, { ...c, method: 'DELETE' });
  void baseURL;
  return client;
}

/**
 * 基于 `@svadmin/core` `RequestClient` 创建通用 REST DataProvider，直接享受统一错误处理、刷新令牌与 5xx 重试。
 */
export function createRequestRestDataProvider(options: RestClientDataProviderOptions): DataProvider {
  const client = options.requestClient ?? defaultFetchRequestClient(options.baseURL);
  const baseUrl = options.baseURL.replace(/\/+$/, '');
  const endpoint = (resource: string, suffix = '') => `${baseUrl}/${resource.replace(/^\/+/, '')}${suffix}`;
  const pageParam = options.pageParam ?? 'page';
  const pageSizeParam = options.pageSizeParam ?? 'pageSize';
  const sortParam = options.sortParam ?? 'sort';
  const orderParam = options.orderParam ?? 'order';

  return {
    async getList<TData extends BaseRecord = BaseRecord>({ resource, pagination, sorters, filters }: Parameters<DataProvider['getList']>[0]) {
      const params: Record<string, string | number | boolean> = {};
      if (pagination) {
        if (pagination.current !== undefined) params[pageParam] = pagination.current;
        if (pagination.pageSize !== undefined) params[pageSizeParam] = pagination.pageSize;
      }
      if (sorters && sorters.length > 0) {
        params[sortParam] = sorters.map((s) => s.field).join(',');
        params[orderParam] = sorters.map((s) => s.order).join(',');
      }
      for (const filter of filters ?? []) {
        if ('field' in filter && filter.value !== undefined) {
          params[filter.field] = String(filter.value);
        }
      }
      const payload = await client<unknown>(endpoint(resource), { method: 'GET', params });
      if (options.extractList) {
        return options.extractList(payload) as { data: TData[]; total: number };
      }
      if (Array.isArray(payload)) {
        return { data: payload as TData[], total: payload.length };
      }
      const record = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
      const list = Array.isArray(record['data']) ? (record['data'] as TData[]) : [];
      const total = typeof record['total'] === 'number' ? record['total'] : list.length;
      return { data: list, total };
    },
    async getOne<TData extends BaseRecord = BaseRecord>({ resource, id }: Parameters<DataProvider['getOne']>[0]) {
      const payload = await client<unknown>(endpoint(resource, `/${encodeURIComponent(String(id))}`), { method: 'GET' });
      const data = payload && typeof payload === 'object' && 'data' in payload
        ? ((payload as { data: TData }).data)
        : (payload as TData);
      return { data };
    },
    async create<TData extends BaseRecord = BaseRecord>({ resource, variables }: Parameters<DataProvider['create']>[0]) {
      const payload = await client<unknown>(endpoint(resource), { method: 'POST', data: variables });
      const data = payload && typeof payload === 'object' && 'data' in payload
        ? ((payload as { data: TData }).data)
        : (payload as TData);
      return { data };
    },
    async update<TData extends BaseRecord = BaseRecord>({ resource, id, variables }: Parameters<DataProvider['update']>[0]) {
      const payload = await client<unknown>(endpoint(resource, `/${encodeURIComponent(String(id))}`), { method: 'PATCH', data: variables });
      const data = payload && typeof payload === 'object' && 'data' in payload
        ? ((payload as { data: TData }).data)
        : (payload as TData);
      return { data };
    },
    async deleteOne<TData extends BaseRecord = BaseRecord>({ resource, id }: Parameters<DataProvider['deleteOne']>[0]) {
      const payload = await client<unknown>(endpoint(resource, `/${encodeURIComponent(String(id))}`), { method: 'DELETE' });
      const data = payload && typeof payload === 'object' && 'data' in payload
        ? ((payload as { data: TData }).data)
        : (payload as TData);
      return { data };
    },
    getApiUrl() {
      return baseUrl;
    },
  };
}

/**
 * Creates a data provider from `@refinedev/rest` or delegates to `createRequestRestDataProvider` when `requestClient` is passed.
 */
export async function createRestDataProvider(...args: unknown[]): Promise<DataProvider> {
  if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null && 'baseURL' in args[0] && 'requestClient' in args[0]) {
    return createRequestRestDataProvider(args[0] as RestClientDataProviderOptions);
  }
  const pkg = await import('@refinedev/rest');
  const init = resolveInitializer(pkg);
  const created = init(...args);
  const refineProvider = isProviderBundle(created)
    ? created.dataProvider
    : created;
  return createRefineAdapter(refineProvider);
}

export type RestDataProviderArgs = unknown[];

function resolveInitializer(pkg: unknown): (...args: unknown[]) => unknown {
  if (typeof pkg !== 'object' || pkg === null) throw new TypeError('Invalid REST provider module');
  const exports = pkg as Record<string, unknown>;
  for (const key of ['createDataProvider', 'default', 'dataProvider', 'DataProvider']) {
    const candidate = exports[key];
    if (typeof candidate === 'function') return candidate as (...args: unknown[]) => unknown;
  }
  throw new Error('[svadmin] Failed to resolve @refinedev/rest. Ensure the package is installed correctly.');
}

function isProviderBundle(value: unknown): value is { dataProvider: unknown } {
  return typeof value === 'object'
    && value !== null
    && 'dataProvider' in value;
}
