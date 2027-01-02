/**
 * Local-First Sync `DataProvider` 公共入口（纯 TypeScript，零 Svelte 运行时依赖）。
 */
import type { OutboxBannerMutation } from './scoped-outbox-store';
import {
  LOCAL_FIRST_DB_PREFIX,
  LOCAL_FIRST_DB_VERSION,
  LocalFirstReplicaIndex,
  createIndexedDbLocalFirstStorage,
  createMemoryLocalFirstStorage,
  localFirstDatabaseName,
  type LocalFirstIdbStorageOptions,
  type LocalFirstMutationKind,
  type LocalFirstOutboxRecord,
  type LocalFirstOutboxStatus,
  type LocalFirstSearchHit,
  type LocalFirstSearchOptions,
  type LocalFirstSnapshot,
  type LocalFirstStorageAdapter,
} from './local-first-store';
import {
  createLocalFirstSyncEngine,
  extractLocalFirstId,
  type CreateLocalFirstSyncOptions,
  type LocalFirstConflictContext,
  type LocalFirstConflictResolver,
  type LocalFirstLiveProviderLike,
  type LocalFirstPullResult,
  type LocalFirstPushResult,
  type LocalFirstSyncState,
  type LocalFirstSyncTransport,
} from './local-first-sync';
import {
  HttpError,
  type BaseRecord,
  type CreateManyParams,
  type CreateManyResult,
  type DataProvider,
  type DeleteManyParams,
  type DeleteManyResult,
  type GetManyParams,
  type GetManyResult,
  type UpdateManyParams,
  type UpdateManyResult,
} from './types';

export {
  LOCAL_FIRST_DB_PREFIX,
  LOCAL_FIRST_DB_VERSION,
  LocalFirstReplicaIndex,
  createIndexedDbLocalFirstStorage,
  createMemoryLocalFirstStorage,
  localFirstDatabaseName,
  type LocalFirstConflictContext,
  type LocalFirstConflictResolver,
  type LocalFirstIdbStorageOptions,
  type LocalFirstLiveProviderLike,
  type LocalFirstMutationKind,
  type LocalFirstOutboxRecord,
  type LocalFirstOutboxStatus,
  type LocalFirstPullResult,
  type LocalFirstPushResult,
  type LocalFirstSearchHit,
  type LocalFirstSearchOptions,
  type LocalFirstSnapshot,
  type LocalFirstStorageAdapter,
  type LocalFirstSyncState,
  type LocalFirstSyncTransport,
};

export type CreateLocalFirstDataProviderOptions = CreateLocalFirstSyncOptions;

export interface LocalFirstDataProvider extends DataProvider {
  getMany: (params: GetManyParams) => Promise<GetManyResult>;
  createMany: (params: CreateManyParams) => Promise<CreateManyResult>;
  updateMany: (params: UpdateManyParams) => Promise<UpdateManyResult>;
  deleteMany: (params: DeleteManyParams) => Promise<DeleteManyResult>;
  hydrate(): Promise<void>;
  seedResource(resource: string, records: readonly BaseRecord[], cursor?: string | null): Promise<void>;
  syncResource(resource: string, options?: { readonly signal?: AbortSignal; readonly limit?: number }): Promise<void>;
  syncAll(options?: { readonly signal?: AbortSignal; readonly limit?: number }): Promise<void>;
  flushOutbox(options?: { readonly signal?: AbortSignal }): Promise<{ readonly synced: number; readonly failed: number; readonly remaining: number }>;
  searchGlobal(query: string, options?: LocalFirstSearchOptions): LocalFirstSearchHit[];
  getPendingMutations(): OutboxBannerMutation[];
  getSyncState(): LocalFirstSyncState;
  connectLive(liveProvider: LocalFirstLiveProviderLike, resources?: readonly string[]): () => void;
  subscribe(listener: (state: LocalFirstSyncState) => void): () => void;
  clearLocalState(): Promise<void>;
  dispose(): void;
}

export function createLocalFirstDataProvider(
  options: CreateLocalFirstDataProviderOptions,
): LocalFirstDataProvider {
  const engine = createLocalFirstSyncEngine(options);
  const { idKeyFor, now, checkOnline, storage, replica, nextId } = engine;

  const makeEntry = (
    kind: LocalFirstMutationKind,
    resource: string,
    ids: readonly (string | number)[],
    payload: unknown,
    baseRecords: readonly BaseRecord[],
  ): LocalFirstOutboxRecord => ({
    id: nextId('obx'),
    idempotencyKey: nextId('idem'),
    kind,
    resource,
    ids,
    payload,
    baseRecords,
    status: 'pending',
    retryable: true,
    attempts: 0,
    createdAt: now(),
    updatedAt: now(),
    error: null,
  });

  return {
    getApiUrl: () => options.remote.getApiUrl(),
    hydrate: engine.hydrate,
    seedResource: engine.seedResource,
    syncResource: engine.syncResource,
    async syncAll(syncOptions): Promise<void> {
      await engine.hydrate();
      const targets = options.resources ?? replica.resources();
      await Promise.all(targets.map((resource) => engine.syncResource(resource, syncOptions)));
    },
    flushOutbox: engine.flushOutbox,
    searchGlobal: (query, searchOptions) => replica.searchGlobal(query, searchOptions),
    getPendingMutations: engine.getPendingMutations,
    getSyncState: engine.buildState,
    connectLive: engine.connectLive,
    subscribe: engine.subscribe,
    clearLocalState: engine.clearLocalState,
    dispose: engine.dispose,

    async getList(params) {
      await engine.ensureBootstrapped(params.resource);
      return replica.queryList(params);
    },

    async getOne(params) {
      await engine.ensureBootstrapped(params.resource);
      const local = replica.getOne(params.resource, params.id);
      if (local) return { data: local };
      if (!checkOnline()) {
        throw new HttpError(`Record ${params.id} not available offline in ${params.resource}`, 404);
      }
      const remoteRes = await options.remote.getOne(params);
      replica.upsertMany(params.resource, [remoteRes.data], options.searchFields?.[params.resource]);
      await storage.putRecords(params.resource, [remoteRes.data]);
      return { data: remoteRes.data };
    },

    async getMany(params) {
      await engine.ensureBootstrapped(params.resource);
      const found = replica.getMany(params.resource, params.ids);
      const idKey = idKeyFor(params.resource);
      const foundIds = new Set(found.map((item) => String(item[idKey])));
      const missingIds = params.ids.filter((id) => !foundIds.has(String(id)));
      if (missingIds.length === 0 || !checkOnline() || !options.remote.getMany) {
        return { data: found };
      }
      const remoteRes = await options.remote.getMany({ resource: params.resource, ids: missingIds });
      if (remoteRes.data.length > 0) {
        replica.upsertMany(params.resource, remoteRes.data, options.searchFields?.[params.resource]);
        await storage.putRecords(params.resource, remoteRes.data);
      }
      return { data: [...found, ...remoteRes.data] };
    },

    async create(params) {
      await engine.hydrate();
      const idKey = idKeyFor(params.resource);
      const vars = (params.variables && typeof params.variables === 'object' ? params.variables : {}) as BaseRecord;
      const tempId = extractLocalFirstId(vars, idKey) ?? nextId('tmp');
      const optimisticRecord: BaseRecord = { ...vars, [idKey]: tempId };
      replica.upsertMany(params.resource, [optimisticRecord], options.searchFields?.[params.resource]);
      await storage.putRecords(params.resource, [optimisticRecord]);
      return await engine.applyOptimisticAndSync(
        makeEntry('create', params.resource, [tempId], vars, []),
        { data: optimisticRecord },
        (recs) => ({ data: recs[0] ?? optimisticRecord }),
      );
    },

    async createMany(params) {
      await engine.hydrate();
      const idKey = idKeyFor(params.resource);
      const optimisticRecords: BaseRecord[] = params.variables.map((raw) => {
        const vars = (raw && typeof raw === 'object' ? raw : {}) as BaseRecord;
        const id = extractLocalFirstId(vars, idKey) ?? nextId('tmp');
        return { ...vars, [idKey]: id };
      });
      const ids = optimisticRecords
        .map((rec) => extractLocalFirstId(rec, idKey))
        .filter((id): id is string | number => id !== undefined);
      replica.upsertMany(params.resource, optimisticRecords, options.searchFields?.[params.resource]);
      await storage.putRecords(params.resource, optimisticRecords);
      return await engine.applyOptimisticAndSync(
        makeEntry('createMany', params.resource, ids, params.variables, []),
        { data: optimisticRecords },
        (recs) => ({ data: [...recs] }),
      );
    },

    async update(params) {
      await engine.hydrate();
      const idKey = idKeyFor(params.resource);
      const prev = replica.getOne(params.resource, params.id);
      const patch = (params.variables && typeof params.variables === 'object' ? params.variables : {}) as BaseRecord;
      const optimisticRecord: BaseRecord = { ...(prev ?? { [idKey]: params.id }), ...patch, [idKey]: params.id };
      replica.upsertMany(params.resource, [optimisticRecord], options.searchFields?.[params.resource]);
      await storage.putRecords(params.resource, [optimisticRecord]);
      return await engine.applyOptimisticAndSync(
        makeEntry('update', params.resource, [params.id], patch, prev ? [prev] : []),
        { data: optimisticRecord },
        (recs) => ({ data: recs[0] ?? optimisticRecord }),
      );
    },

    async updateMany(params) {
      await engine.hydrate();
      const idKey = idKeyFor(params.resource);
      const baseRecords = replica.getMany(params.resource, params.ids);
      const baseById = new Map(baseRecords.map((item) => [String(item[idKey]), item]));
      const patch = (params.variables && typeof params.variables === 'object' ? params.variables : {}) as BaseRecord;
      const optimisticRecords: BaseRecord[] = params.ids.map((id) => ({
        ...(baseById.get(String(id)) ?? { [idKey]: id }),
        ...patch,
        [idKey]: id,
      }));
      replica.upsertMany(params.resource, optimisticRecords, options.searchFields?.[params.resource]);
      await storage.putRecords(params.resource, optimisticRecords);
      return await engine.applyOptimisticAndSync(
        makeEntry('updateMany', params.resource, [...params.ids], patch, baseRecords),
        { data: optimisticRecords },
        (recs) => ({ data: [...recs] }),
      );
    },

    async deleteOne(params) {
      await engine.hydrate();
      const idKey = idKeyFor(params.resource);
      const removed = replica.deleteMany(params.resource, [params.id]);
      await storage.deleteRecords(params.resource, [params.id]);
      return await engine.applyOptimisticAndSync(
        makeEntry('deleteOne', params.resource, [params.id], params.variables ?? null, removed),
        { data: removed[0] ?? { [idKey]: params.id } },
      );
    },

    async deleteMany(params) {
      await engine.hydrate();
      const idKey = idKeyFor(params.resource);
      const removed = replica.deleteMany(params.resource, params.ids);
      await storage.deleteRecords(params.resource, params.ids);
      const fallback = removed.length > 0 ? removed : params.ids.map((id) => ({ [idKey]: id }));
      return await engine.applyOptimisticAndSync(
        makeEntry('deleteMany', params.resource, [...params.ids], params.variables ?? null, removed),
        { data: fallback },
      );
    },

    async custom(params) {
      if (!options.remote.custom) {
        throw new HttpError('Underlying DataProvider does not implement custom()', 501);
      }
      return await options.remote.custom(params);
    },
  };
}
