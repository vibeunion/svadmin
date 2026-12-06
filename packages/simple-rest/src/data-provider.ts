import type { BaseRecord, DataProvider, RequestClient, RequestConfig } from '@svadmin/core';
import { createRefineAdapter } from '@svadmin/refine-adapter';

export interface SimpleRestRequestOptions {
  apiUrl: string;
  requestClient?: RequestClient;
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
 * 基于 `@svadmin/core` 的 `RequestClient` 创建支持拦截器、401 刷新、5xx 重试与统一错误处理的 Simple REST DataProvider。
 */
export function createSimpleRestClientDataProvider(options: SimpleRestRequestOptions): DataProvider {
  const client = options.requestClient ?? defaultFetchRequestClient(options.apiUrl);
  const baseUrl = options.apiUrl.replace(/\/+$/, '');
  const endpoint = (resource: string, suffix = '') => `${baseUrl}/${resource.replace(/^\/+/, '')}${suffix}`;

  return {
    async getList<TData extends BaseRecord = BaseRecord>({ resource, pagination, sorters, filters }: Parameters<DataProvider['getList']>[0]) {
      const params: Record<string, string | number | boolean> = {};
      if (pagination) {
        const current = pagination.current ?? 1;
        const pageSize = pagination.pageSize ?? 10;
        params['_start'] = (current - 1) * pageSize;
        params['_end'] = current * pageSize;
      }
      if (sorters && sorters.length > 0) {
        params['_sort'] = sorters.map((s) => s.field).join(',');
        params['_order'] = sorters.map((s) => s.order).join(',');
      }
      for (const filter of filters ?? []) {
        if ('field' in filter && filter.value !== undefined) {
          params[filter.field] = String(filter.value);
        }
      }
      const response = await client<Response>(endpoint(resource), { method: 'GET', params, getResponse: true });
      const totalHeader = response.headers.get('x-total-count');
      const data = (await response.json()) as TData[];
      const total = totalHeader ? Number(totalHeader) : data.length;
      return { data, total: Number.isFinite(total) ? total : data.length };
    },
    async getOne<TData extends BaseRecord = BaseRecord>({ resource, id }: Parameters<DataProvider['getOne']>[0]) {
      const data = await client<TData>(endpoint(resource, `/${encodeURIComponent(String(id))}`), { method: 'GET' });
      return { data };
    },
    async getMany<TData extends BaseRecord = BaseRecord>({ resource, ids }: Parameters<NonNullable<DataProvider['getMany']>>[0]) {
      const results = await Promise.all(
        ids.map((id) => client<TData>(endpoint(resource, `/${encodeURIComponent(String(id))}`), { method: 'GET' })),
      );
      return { data: results };
    },
    async create<TData extends BaseRecord = BaseRecord>({ resource, variables }: Parameters<DataProvider['create']>[0]) {
      const data = await client<TData>(endpoint(resource), { method: 'POST', data: variables });
      return { data };
    },
    async update<TData extends BaseRecord = BaseRecord>({ resource, id, variables }: Parameters<DataProvider['update']>[0]) {
      const data = await client<TData>(endpoint(resource, `/${encodeURIComponent(String(id))}`), { method: 'PATCH', data: variables });
      return { data };
    },
    async deleteOne<TData extends BaseRecord = BaseRecord>({ resource, id }: Parameters<DataProvider['deleteOne']>[0]) {
      const data = await client<TData>(endpoint(resource, `/${encodeURIComponent(String(id))}`), { method: 'DELETE' });
      return { data };
    },
    getApiUrl() {
      return baseUrl;
    },
  };
}

/**
 * Creates a simple-rest data provider using `@refinedev/simple-rest` or an injected `RequestClient`.
 */
export async function createSimpleRestDataProvider(...args: unknown[]): Promise<DataProvider> {
  if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null && 'apiUrl' in args[0] && 'requestClient' in args[0]) {
    return createSimpleRestClientDataProvider(args[0] as SimpleRestRequestOptions);
  }
  const pkg = await import('@refinedev/simple-rest');
  const init = resolveInitializer(pkg);
  const refineProvider = init(...args);
  return createRefineAdapter(refineProvider);
}

export type SimpleRestOptions = Record<string, unknown>;

function resolveInitializer(pkg: unknown): (...args: unknown[]) => unknown {
  if (typeof pkg !== 'object' || pkg === null) throw new TypeError('Invalid Simple REST provider module');
  const exports = pkg as Record<string, unknown>;
  for (const key of ['default', 'dataProvider', 'DataProvider']) {
    const candidate = exports[key];
    if (typeof candidate === 'function') return candidate as (...args: unknown[]) => unknown;
  }
  throw new Error('[svadmin] Failed to resolve @refinedev/simple-rest data provider. Ensure the package is installed correctly.');
}
