import {
  QdrantClient,
  type QdrantClientParams,
} from '@qdrant/js-client-rest';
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
  buildQdrantFilter,
  type QdrantCondition,
  type QdrantFilter,
  type QdrantFilterGroup,
  type QdrantSchemas,
} from './qdrant-filter.js';

export {
  buildQdrantFilter,
  type QdrantCondition,
  type QdrantFilter,
  type QdrantFilterGroup,
  type QdrantSchemas,
};

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export type QdrantClientLike = Pick<
  QdrantClient,
  'scroll' | 'count' | 'query' | 'retrieve' | 'upsert' | 'setPayload' | 'updateVectors' | 'delete'
>;

export interface QdrantOptions {
  /** Base URL of the Qdrant instance, e.g. 'http://localhost:6333' or Qdrant Cloud URL */
  host: string;
  /** Qdrant API Key (for Qdrant Cloud or API key protected instances) */
  apiKey?: string | undefined;
  /** Custom request headers */
  headers?: Record<string, string> | undefined;
  /** Optional mapping translating svadmin resource names to Qdrant collection names */
  collectionMap?: Record<string, string> | undefined;
  /** Primary identifier key field (default: 'id') */
  primaryKey?: string | undefined;
  /** Optional pre-configured @qdrant/js-client-rest QdrantClient instance */
  client?: QdrantClient | QdrantClientLike | undefined;
  /** Custom fetch implementation (useful for tests or runtime hooks) */
  fetch?: FetchLike | undefined;
}

function normalizeQdrantBaseUrl(host: string): string {
  const trimmed = host.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `http://${trimmed}`;
}

function toQdrantPointId(id: unknown): string | number {
  if (typeof id === 'number' && Number.isFinite(id)) {
    return id;
  }
  return String(id);
}

function toNumberVector(value: unknown): number[] {
  if (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((n): n is number => typeof n === 'number' && Number.isFinite(n))
  ) {
    return value;
  }
  return [0.0];
}

// 创建官方 @qdrant/js-client-rest QdrantClient 实例（默认关闭构造期自动版本探测以避免未捕获网络请求）
export function createQdrantClient(
  options: Pick<QdrantOptions, 'host' | 'apiKey' | 'headers'> & {
    checkCompatibility?: boolean;
    timeout?: number;
  },
): QdrantClient {
  const url = normalizeQdrantBaseUrl(options.host);
  const clientParams: QdrantClientParams = {
    url,
    checkCompatibility: options.checkCompatibility ?? false,
    ...(options.apiKey !== undefined ? { apiKey: options.apiKey } : {}),
    ...(options.headers !== undefined ? { headers: options.headers } : {}),
    ...(options.timeout !== undefined ? { timeout: options.timeout } : {}),
  };
  return new QdrantClient(clientParams);
}

export function createQdrantDataProvider(options: QdrantOptions): DataProvider {
  const host = options.host.replace(/\/+$/, '');
  const fetchFn = options.fetch ?? globalThis.fetch;
  const primaryKey = options.primaryKey ?? 'id';
  const sdkClient = options.client;

  function resolveCollection(resource: string): string {
    return options.collectionMap?.[resource] ?? resource;
  }

  function mapPointRecord<TData extends BaseRecord>(
    id: string | number,
    payload?: Record<string, unknown> | null,
    score?: number,
  ): TData {
    const doc: Record<string, unknown> = {
      id,
      ...(score !== undefined ? { _score: score } : {}),
      ...(payload ?? {}),
    };
    if (primaryKey !== 'id' && doc[primaryKey] !== undefined && doc['id'] === undefined) {
      doc['id'] = doc[primaryKey];
    }
    return doc as unknown as TData;
  }

  function getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    if (options.apiKey) {
      headers['api-key'] = options.apiKey;
    }
    return headers;
  }

  async function request<T>(endpoint: string, init?: RequestInit): Promise<T> {
    const url = `${host}${endpoint}`;
    const res = await fetchFn(url, {
      ...init,
      headers: {
        ...getHeaders(),
        ...init?.headers,
      },
    });

    if (!res.ok) {
      let errorMsg = `Qdrant request failed (${res.status} ${res.statusText})`;
      try {
        const json = (await res.json()) as Record<string, unknown>;
        if (json && typeof json['status'] === 'string') {
          errorMsg = `${errorMsg}: ${json['status']}`;
        } else if (
          json?.['status'] &&
          typeof (json['status'] as Record<string, unknown>)?.['error'] === 'string'
        ) {
          errorMsg = `${errorMsg}: ${(json['status'] as Record<string, unknown>)['error']}`;
        }
      } catch {
        // ignore parsing error
      }
      throw new Error(errorMsg);
    }

    if (res.status === 204) {
      return {} as T;
    }

    return (await res.json()) as T;
  }

  return {
    getList: async <TData extends BaseRecord = BaseRecord>(
      params: GetListParams,
    ): Promise<GetListResult<TData>> => {
      const { resource, pagination, filters, meta } = params;
      const collection = resolveCollection(resource);
      const encodedCollection = encodeURIComponent(collection);

      const page = pagination?.current ?? 1;
      const pageSize = pagination?.pageSize ?? 10;
      const offset = (page - 1) * pageSize;

      const qdrantFilter = buildQdrantFilter(filters);
      const queryVector = meta?.['vector'] as number[] | undefined;
      const withVector = Boolean(meta?.['with_vector']);

      let records: TData[];
      let total: number;

      if (sdkClient) {
        if (Array.isArray(queryVector) && queryVector.length > 0) {
          const queryRes = await sdkClient.query(collection, {
            query: queryVector,
            limit: pageSize,
            offset,
            with_payload: true,
            with_vector: withVector,
            ...(qdrantFilter ? { filter: qdrantFilter } : {}),
          });
          records = (queryRes.points ?? []).map((hit) =>
            mapPointRecord<TData>(hit.id, hit.payload ?? undefined, hit.score),
          );
          total = records.length;
        } else {
          const rawOffset = meta?.['offset'];
          const scrollOffset =
            typeof rawOffset === 'string' || typeof rawOffset === 'number'
              ? rawOffset
              : undefined;
          const scrollRes = await sdkClient.scroll(collection, {
            limit: pageSize,
            with_payload: true,
            with_vector: withVector,
            ...(scrollOffset !== undefined ? { offset: scrollOffset } : {}),
            ...(qdrantFilter ? { filter: qdrantFilter } : {}),
          });
          records = (scrollRes.points ?? []).map((p) =>
            mapPointRecord<TData>(p.id, p.payload ?? undefined),
          );
          total = records.length;
        }

        if (meta?.['exact_count'] !== false) {
          try {
            const countRes = await sdkClient.count(collection, {
              exact: true,
              ...(qdrantFilter ? { filter: qdrantFilter } : {}),
            });
            if (typeof countRes.count === 'number') {
              total = countRes.count;
            }
          } catch {
            // Fallback to records.length if count endpoint is unavailable
          }
        }

        return {
          data: records,
          total,
        };
      }

      // 1. Vector similarity search mode
      if (Array.isArray(queryVector) && queryVector.length > 0) {
        interface QdrantSearchResponse {
          result: Array<{
            id: string | number;
            score?: number;
            payload?: Record<string, unknown>;
            version?: number;
          }>;
          status: string;
          time: number;
        }

        const body: Record<string, unknown> = {
          vector: queryVector,
          limit: pageSize,
          offset,
          with_payload: true,
          with_vector: withVector,
        };

        if (qdrantFilter) {
          body['filter'] = qdrantFilter;
        }

        const res = await request<QdrantSearchResponse>(
          `/collections/${encodedCollection}/points/search`,
          {
            method: 'POST',
            body: JSON.stringify(body),
          },
        );

        records = (res.result || []).map((hit) =>
          mapPointRecord<TData>(hit.id, hit.payload, hit.score),
        );

        total = records.length;
      } else {
        // 2. Standard point scroll browsing mode
        interface QdrantScrollResponse {
          result: {
            points: Array<{
              id: string | number;
              payload?: Record<string, unknown>;
              vector?: unknown;
            }>;
            next_page_offset?: string | number | null;
          };
          status: string;
          time: number;
        }

        const body: Record<string, unknown> = {
          limit: pageSize,
          with_payload: true,
          with_vector: withVector,
        };

        if (meta?.['offset'] !== undefined) {
          body['offset'] = meta['offset'];
        }

        if (qdrantFilter) {
          body['filter'] = qdrantFilter;
        }

        const res = await request<QdrantScrollResponse>(
          `/collections/${encodedCollection}/points/scroll`,
          {
            method: 'POST',
            body: JSON.stringify(body),
          },
        );

        records = (res.result?.points || []).map((p) =>
          mapPointRecord<TData>(p.id, p.payload),
        );

        total = records.length;
      }

      // 3. Fetch exact total points count if requested
      if (meta?.['exact_count'] !== false) {
        try {
          interface QdrantCountResponse {
            result: { count: number };
            status: string;
          }
          const countBody: Record<string, unknown> = { exact: true };
          if (qdrantFilter) countBody['filter'] = qdrantFilter;

          const countRes = await request<QdrantCountResponse>(
            `/collections/${encodedCollection}/points/count`,
            {
              method: 'POST',
              body: JSON.stringify(countBody),
            },
          );
          if (countRes.result?.count !== undefined) {
            total = countRes.result.count;
          }
        } catch {
          // Fallback to records.length if count endpoint is unavailable
        }
      }

      return {
        data: records,
        total,
      };
    },

    getOne: async <TData extends BaseRecord = BaseRecord>(
      params: GetOneParams,
    ): Promise<GetOneResult<TData>> => {
      const { resource, id } = params;
      const collection = resolveCollection(resource);

      if (sdkClient) {
        const points = await sdkClient.retrieve(collection, {
          ids: [toQdrantPointId(id)],
          with_payload: true,
        });
        const point = points[0];
        if (!point) {
          throw new Error(`Qdrant point ${String(id)} not found in collection ${collection}`);
        }
        return {
          data: mapPointRecord<TData>(point.id, point.payload ?? undefined),
        };
      }

      interface QdrantGetPointResponse {
        result: {
          id: string | number;
          payload?: Record<string, unknown>;
          vector?: unknown;
        };
      }

      const res = await request<QdrantGetPointResponse>(
        `/collections/${encodeURIComponent(collection)}/points/${encodeURIComponent(String(id))}`,
      );

      const point = res.result;
      return {
        data: mapPointRecord<TData>(point.id, point.payload),
      };
    },

    create: async <TData extends BaseRecord = BaseRecord, TVariables = Record<string, unknown>>(
      params: CreateParams<TVariables>,
    ): Promise<CreateResult<TData>> => {
      const { resource, variables } = params;
      const collection = resolveCollection(resource);

      const vars = (variables || {}) as Record<string, unknown>;
      const rawId =
        vars[primaryKey] ??
        vars['id'] ??
        (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : String(Date.now()));
      const pointId = toQdrantPointId(rawId);
      const vector = toNumberVector(vars['vector']);

      // Exclude vector, id, and primaryKey from point payload to prevent redundancy
      const payload: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(vars)) {
        if (key !== 'vector' && key !== 'id' && key !== primaryKey) {
          payload[key] = val;
        }
      }

      if (sdkClient) {
        await sdkClient.upsert(collection, {
          wait: true,
          points: [
            {
              id: pointId,
              vector,
              payload,
            },
          ],
        });
      } else {
        const body = {
          points: [
            {
              id: pointId,
              vector,
              payload,
            },
          ],
        };

        await request(`/collections/${encodeURIComponent(collection)}/points?wait=true`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
      }

      return {
        data: {
          id: pointId,
          ...payload,
        } as unknown as TData,
      };
    },

    update: async <TData extends BaseRecord = BaseRecord, TVariables = Record<string, unknown>>(
      params: UpdateParams<TVariables>,
    ): Promise<UpdateResult<TData>> => {
      const { resource, id, variables } = params;
      const collection = resolveCollection(resource);
      const pointId = toQdrantPointId(id);

      const vars = (variables || {}) as Record<string, unknown>;
      const { vector, ...payloadToUpdate } = vars;

      if (sdkClient) {
        await sdkClient.setPayload(collection, {
          wait: true,
          points: [pointId],
          payload: payloadToUpdate,
        });
        if (Array.isArray(vector)) {
          await sdkClient.updateVectors(collection, {
            wait: true,
            points: [
              {
                id: pointId,
                vector: toNumberVector(vector),
              },
            ],
          });
        }
      } else {
        const encodedCollection = encodeURIComponent(collection);
        // 1. Update payload attributes
        await request(`/collections/${encodedCollection}/points/payload?wait=true`, {
          method: 'POST',
          body: JSON.stringify({
            points: [id],
            payload: payloadToUpdate,
          }),
        });

        // 2. Update vector if provided
        if (Array.isArray(vector)) {
          await request(`/collections/${encodedCollection}/points/vectors?wait=true`, {
            method: 'PUT',
            body: JSON.stringify({
              points: [
                {
                  id,
                  vector,
                },
              ],
            }),
          });
        }
      }

      return {
        data: {
          id,
          ...vars,
        } as unknown as TData,
      };
    },

    deleteOne: async <TData extends BaseRecord = BaseRecord>(
      params: DeleteParams,
    ): Promise<DeleteResult<TData>> => {
      const { resource, id } = params;
      const collection = resolveCollection(resource);

      if (sdkClient) {
        await sdkClient.delete(collection, {
          wait: true,
          points: [toQdrantPointId(id)],
        });
      } else {
        await request(`/collections/${encodeURIComponent(collection)}/points/delete?wait=true`, {
          method: 'POST',
          body: JSON.stringify({
            points: [id],
          }),
        });
      }

      return {
        data: { [primaryKey]: id } as unknown as TData,
      };
    },

    custom: async <TData = unknown>(params: CustomParams): Promise<CustomResult<TData>> => {
      const { url, method = 'get', headers, payload } = params;
      const data = await request<TData>(url.startsWith('/') ? url : `/${url}`, {
        method: method.toUpperCase(),
        ...(headers && { headers }),
        ...(payload ? { body: JSON.stringify(payload) } : {}),
      });
      return { data };
    },

    getApiUrl: () => host,
  };
}
