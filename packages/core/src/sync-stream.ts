/**
 * 流式查询与 Local-First 离线同步引擎（零 DOM、零 Node 依赖，兼容 `"types": []` 严格微内核）。
 *
 * - `streamList`: 优先透传原生 `provider.streamList` 异步流，否则自动分页批流式拉取（支持 `AbortSignal` 与 `maxRecords`）；
 * - `createLocalFirstSyncEngine`: 基于可插拔存储适配器（内存/SQLite/OPFS）提供零延迟本地查询、
 *   乐观变更写入 Outbox、增量 `pull`（保留本地未推送脏记录）与 FIFO `push`（含冲突策略及 4xx 回滚）。
 */
import { matchClientFilter } from './client-filter';
import {
  HttpError,
  type BaseRecord,
  type DataProvider,
  type GetListParams,
  type GetListResult,
  type Pagination,
} from './types';

export interface StreamListChunk<TData extends BaseRecord = BaseRecord> {
  readonly items: readonly TData[];
  readonly loaded: number;
  readonly total: number | null;
  readonly page: number;
  readonly done: boolean;
}

export interface StreamingDataProvider extends DataProvider {
  streamList?: <TData extends BaseRecord = BaseRecord>(
    params: GetListParams & { signal?: AbortSignal | undefined },
  ) => AsyncIterable<StreamListChunk<TData>>;
}

export interface StreamListOptions {
  readonly batchSize?: number | undefined;
  readonly maxRecords?: number | undefined;
  readonly signal?: AbortSignal | undefined;
}

function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted) {
    throw new HttpError('Stream cancelled', 499, undefined, { code: 'STREAM_ABORTED' });
  }
}

/**
 * 将 `DataProvider` 列表查询转换为渐进式 `AsyncGenerator` 数据帧流。
 */
export async function* streamList<TData extends BaseRecord = BaseRecord>(
  provider: StreamingDataProvider,
  params: GetListParams,
  options: StreamListOptions = {},
): AsyncGenerator<StreamListChunk<TData>, void, undefined> {
  const signal = options.signal;
  throwIfAborted(signal);

  if (typeof provider.streamList === 'function') {
    for await (const chunk of provider.streamList<TData>({ ...params, signal })) {
      throwIfAborted(signal);
      yield chunk;
      if (chunk.done) return;
    }
    return;
  }

  const batchSize = Math.max(1, options.batchSize ?? params.pagination?.pageSize ?? 100);
  const maxRecords = options.maxRecords;
  const startPage = Math.max(1, params.pagination?.current ?? 1);
  const initialSkipped = (startPage - 1) * batchSize;
  let page = startPage;
  let loaded = 0;

  while (true) {
    throwIfAborted(signal);
    const remaining = maxRecords !== undefined ? maxRecords - loaded : batchSize;
    if (remaining <= 0) return;
    const effectiveSize = Math.min(batchSize, remaining);
    const result = await provider.getList({
      ...params,
      pagination: { current: page, pageSize: effectiveSize, mode: 'server' },
    });
    throwIfAborted(signal);

    const items = result.data.slice(0, remaining) as TData[];
    if (items.length === 0 && page > startPage) return;
    loaded += items.length;
    const total = Number.isFinite(result.total) ? result.total : null;
    const reachedMax = maxRecords !== undefined && loaded >= maxRecords;
    const reachedEnd =
      items.length === 0 ||
      items.length < effectiveSize ||
      (total !== null && initialSkipped + loaded >= total) ||
      reachedMax;

    yield {
      items,
      loaded,
      total,
      page,
      done: reachedEnd,
    };

    if (reachedEnd) return;
    page += 1;
  }
}

export type LocalSyncOperation = 'create' | 'update' | 'delete';

export interface LocalOutboxMutation {
  readonly seq: number;
  readonly resource: string;
  readonly operation: LocalSyncOperation;
  readonly recordId: string | number;
  readonly variables?: BaseRecord | undefined;
  readonly baseRecord: BaseRecord | null;
  readonly createdAt: string;
}

export interface LocalSyncStorageAdapter {
  readCollection(resource: string): readonly BaseRecord[];
  writeCollection(resource: string, records: readonly BaseRecord[]): void;
  readOutbox(): readonly LocalOutboxMutation[];
  writeOutbox(entries: readonly LocalOutboxMutation[]): void;
}

export type LocalSyncConflictPolicy = 'server-wins' | 'client-wins';

export type LocalSyncConflictResolver = (
  mutation: LocalOutboxMutation,
  error: unknown,
) => 'keep-client' | 'rollback';

export interface LocalFirstSyncEngineOptions {
  readonly storage?: LocalSyncStorageAdapter | undefined;
  readonly idKey?: string | undefined;
  readonly conflictPolicy?: LocalSyncConflictPolicy | LocalSyncConflictResolver | undefined;
  readonly now?: (() => string) | undefined;
}

export interface LocalSyncMutateInput {
  readonly resource: string;
  readonly operation: LocalSyncOperation;
  readonly id?: string | number | undefined;
  readonly variables?: BaseRecord | undefined;
}

export interface LocalSyncPushSummary {
  readonly pushed: number;
  readonly failed: number;
  readonly remaining: number;
}

export interface LocalFirstSyncEngine {
  seed(resource: string, records: readonly BaseRecord[]): void;
  getList<TData extends BaseRecord = BaseRecord>(params: GetListParams): GetListResult<TData>;
  getOne<TData extends BaseRecord = BaseRecord>(resource: string, id: string | number): TData | undefined;
  mutate(input: LocalSyncMutateInput): { readonly seq: number; readonly record: BaseRecord | null };
  pull(remoteProvider: DataProvider, resource: string, pagination?: Pagination): Promise<number>;
  push(remoteProvider: DataProvider): Promise<LocalSyncPushSummary>;
  getOutbox(): readonly LocalOutboxMutation[];
  subscribe(listener: (resource: string) => void): () => void;
}

function cloneRecord<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * 内存态同步存储适配器，适用于单测、原型与无持久化宿主环境。
 */
export function createMemorySyncStorage(): LocalSyncStorageAdapter {
  const collections = new Map<string, BaseRecord[]>();
  let outbox: LocalOutboxMutation[] = [];
  return {
    readCollection(resource: string): readonly BaseRecord[] {
      return cloneRecord(collections.get(resource) ?? []);
    },
    writeCollection(resource: string, records: readonly BaseRecord[]): void {
      collections.set(resource, cloneRecord([...records]));
    },
    readOutbox(): readonly LocalOutboxMutation[] {
      return cloneRecord(outbox);
    },
    writeOutbox(entries: readonly LocalOutboxMutation[]): void {
      outbox = cloneRecord([...entries]);
    },
  };
}

function isUnrecoverableClientError(error: unknown): boolean {
  return error instanceof HttpError && error.statusCode >= 400 && error.statusCode < 500;
}

/**
 * 创建 Local-First 离线同步引擎：本地即读即写，远端按 Outbox FIFO 增量同步。
 */
export function createLocalFirstSyncEngine(
  options: LocalFirstSyncEngineOptions = {},
): LocalFirstSyncEngine {
  const storage = options.storage ?? createMemorySyncStorage();
  const idKey = options.idKey ?? 'id';
  const conflictPolicy = options.conflictPolicy ?? 'server-wins';
  const now = options.now ?? (() => new Date().toISOString());
  const listeners = new Set<(resource: string) => void>();
  let nextSeq = storage.readOutbox().reduce((max, entry) => Math.max(max, entry.seq), 0);
  let nextTempId = 0;

  const notify = (resource: string): void => {
    for (const listener of listeners) {
      listener(resource);
    }
  };

  const replaceRecord = (
    records: readonly BaseRecord[],
    targetId: string | number,
    next: BaseRecord | null,
  ): BaseRecord[] => {
    const key = String(targetId);
    const filtered = records.filter((item) => String(item[idKey]) !== key);
    if (next !== null) {
      filtered.push(cloneRecord(next));
    }
    return filtered;
  };

  const resolveRollback = (mutation: LocalOutboxMutation, error: unknown): boolean => {
    if (typeof conflictPolicy === 'function') {
      return conflictPolicy(mutation, error) === 'rollback';
    }
    if (conflictPolicy === 'client-wins') {
      return false;
    }
    return isUnrecoverableClientError(error);
  };

  return {
    seed(resource: string, records: readonly BaseRecord[]): void {
      storage.writeCollection(resource, records);
      notify(resource);
    },

    getList<TData extends BaseRecord = BaseRecord>(params: GetListParams): GetListResult<TData> {
      let records = [...storage.readCollection(params.resource)];
      for (const filter of params.filters ?? []) {
        records = records.filter((item) => matchClientFilter(item, filter));
      }
      const sorters = params.sorters ?? [];
      if (sorters.length > 0) {
        records.sort((a, b) => {
          for (const sorter of sorters) {
            const left = a[sorter.field];
            const right = b[sorter.field];
            if (left === right) continue;
            if (left === undefined || left === null) return 1;
            if (right === undefined || right === null) return -1;
            const factor = sorter.order === 'desc' ? -1 : 1;
            if (typeof left === 'number' && typeof right === 'number') {
              return (left - right) * factor;
            }
            return String(left).localeCompare(String(right)) * factor;
          }
          return 0;
        });
      }
      const total = records.length;
      if (
        params.pagination &&
        params.pagination.mode !== 'off' &&
        params.pagination.pageSize !== undefined &&
        params.pagination.pageSize <= 0
      ) {
        return { data: [], total };
      }
      const current = params.pagination?.current ?? 1;
      const pageSize = params.pagination?.pageSize ?? total;
      const start = Math.max(0, (current - 1) * pageSize);
      const slice = params.pagination?.mode === 'off'
        ? records
        : records.slice(start, start + Math.max(1, pageSize));
      return {
        data: slice as TData[],
        total,
      };
    },

    getOne<TData extends BaseRecord = BaseRecord>(resource: string, id: string | number): TData | undefined {
      const targetKey = String(id);
      return storage.readCollection(resource).find((item) => String(item[idKey]) === targetKey) as TData | undefined;
    },

    mutate(input: LocalSyncMutateInput): { readonly seq: number; readonly record: BaseRecord | null } {
      const currentRecords = [...storage.readCollection(input.resource)];
      const seq = ++nextSeq;
      const createdAt = now();

      if (input.operation === 'create') {
        const providedId = input.variables?.[idKey];
        const recordId: string | number =
          input.id !== undefined
            ? input.id
            : typeof providedId === 'string' || typeof providedId === 'number'
              ? providedId
              : `local-${++nextTempId}`;
        const nextRecord: BaseRecord = { ...(input.variables ?? {}), [idKey]: recordId };
        storage.writeCollection(input.resource, [...currentRecords, nextRecord]);
        const outbox = [...storage.readOutbox(), {
          seq,
          resource: input.resource,
          operation: 'create' as const,
          recordId,
          variables: cloneRecord(nextRecord),
          baseRecord: null,
          createdAt,
        }];
        storage.writeOutbox(outbox);
        notify(input.resource);
        return { seq, record: nextRecord };
      }

      if (input.id === undefined) {
        throw new HttpError(`Sync mutation "${input.operation}" requires an id`, 400, undefined, {
          code: 'SYNC_MUTATION_ID_REQUIRED',
        });
      }
      const existing = currentRecords.find((item) => String(item[idKey]) === String(input.id)) ?? null;
      const baseRecord = existing ? cloneRecord(existing) : null;

      if (input.operation === 'update') {
        const nextRecord: BaseRecord = {
          ...(existing ?? {}),
          ...(input.variables ?? {}),
          [idKey]: input.id,
        };
        storage.writeCollection(input.resource, replaceRecord(currentRecords, input.id, nextRecord));
        storage.writeOutbox([...storage.readOutbox(), {
          seq,
          resource: input.resource,
          operation: 'update' as const,
          recordId: input.id,
          variables: cloneRecord(input.variables ?? {}),
          baseRecord,
          createdAt,
        }]);
        notify(input.resource);
        return { seq, record: nextRecord };
      }

      storage.writeCollection(input.resource, replaceRecord(currentRecords, input.id, null));
      storage.writeOutbox([...storage.readOutbox(), {
        seq,
        resource: input.resource,
        operation: 'delete' as const,
        recordId: input.id,
        baseRecord,
        createdAt,
      }]);
      notify(input.resource);
      return { seq, record: null };
    },

    async pull(remoteProvider: DataProvider, resource: string, pagination?: Pagination): Promise<number> {
      const result = await remoteProvider.getList({
        resource,
        pagination: pagination ?? { current: 1, pageSize: 100, mode: 'server' },
      });
      const dirtyIds = new Set(
        storage
          .readOutbox()
          .filter((entry) => entry.resource === resource)
          .map((entry) => String(entry.recordId)),
      );
      const localMap = new Map<string, BaseRecord>();
      for (const existing of storage.readCollection(resource)) {
        localMap.set(String(existing[idKey]), existing);
      }
      for (const remote of result.data) {
        const key = String(remote[idKey]);
        if (!dirtyIds.has(key)) {
          localMap.set(key, remote);
        }
      }
      const merged = [...localMap.values()];
      storage.writeCollection(resource, merged);
      notify(resource);
      return result.data.length;
    },

    async push(remoteProvider: DataProvider): Promise<LocalSyncPushSummary> {
      const snapshot = [...storage.readOutbox()].sort((a, b) => a.seq - b.seq);
      const processedSeqs = new Set<number>();
      const tempIdMap = new Map<string, string | number>();
      const rolledBackCreates = new Set<string>();
      const blockedRecords = new Set<string>();
      let pushed = 0;
      let failed = 0;

      for (const rawMutation of snapshot) {
        const origKey = `${rawMutation.resource}\0${String(rawMutation.recordId)}`;
        if (rolledBackCreates.has(origKey)) {
          processedSeqs.add(rawMutation.seq);
          continue;
        }
        const effectiveId = tempIdMap.get(origKey) ?? rawMutation.recordId;
        const mutation: LocalOutboxMutation =
          effectiveId === rawMutation.recordId
            ? rawMutation
            : { ...rawMutation, recordId: effectiveId };
        const effKey = `${mutation.resource}\0${String(mutation.recordId)}`;
        if (blockedRecords.has(origKey) || blockedRecords.has(effKey)) {
          continue;
        }

        try {
          if (mutation.operation === 'create') {
            const res = await remoteProvider.create({
              resource: mutation.resource,
              variables: mutation.variables ?? {},
            });
            const serverId = res.data[idKey];
            if (
              (typeof serverId === 'string' || typeof serverId === 'number') &&
              String(serverId) !== String(mutation.recordId)
            ) {
              tempIdMap.set(origKey, serverId);
            }
            const updated = replaceRecord(
              storage.readCollection(mutation.resource),
              mutation.recordId,
              res.data,
            );
            storage.writeCollection(mutation.resource, updated);
          } else if (mutation.operation === 'update') {
            const res = await remoteProvider.update({
              resource: mutation.resource,
              id: mutation.recordId,
              variables: mutation.variables ?? {},
            });
            const updated = replaceRecord(
              storage.readCollection(mutation.resource),
              mutation.recordId,
              res.data,
            );
            storage.writeCollection(mutation.resource, updated);
          } else {
            await remoteProvider.deleteOne({
              resource: mutation.resource,
              id: mutation.recordId,
            });
          }
          processedSeqs.add(mutation.seq);
          pushed += 1;
          notify(mutation.resource);
        } catch (error) {
          failed += 1;
          if (resolveRollback(mutation, error)) {
            const restored = replaceRecord(
              storage.readCollection(mutation.resource),
              mutation.recordId,
              mutation.baseRecord,
            );
            storage.writeCollection(mutation.resource, restored);
            processedSeqs.add(mutation.seq);
            if (rawMutation.operation === 'create') {
              rolledBackCreates.add(origKey);
            }
            notify(mutation.resource);
          } else {
            blockedRecords.add(origKey);
            blockedRecords.add(effKey);
          }
        }
      }

      const mergedOutbox = storage
        .readOutbox()
        .filter(
          (entry) =>
            !processedSeqs.has(entry.seq) &&
            !rolledBackCreates.has(`${entry.resource}\0${String(entry.recordId)}`),
        )
        .map((entry) => {
          const mapped = tempIdMap.get(`${entry.resource}\0${String(entry.recordId)}`);
          return mapped !== undefined ? { ...entry, recordId: mapped } : entry;
        });
      storage.writeOutbox(mergedOutbox);
      return { pushed, failed, remaining: mergedOutbox.length };
    },

    getOutbox(): readonly LocalOutboxMutation[] {
      return storage.readOutbox();
    },

    subscribe(listener: (resource: string) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
