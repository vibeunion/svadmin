/**
 * Local-First 同步协调器、Outbox 回放、冲突合并与回滚辅助函数（纯 TypeScript）。
 */
import type { LiveEvent } from './live-transport';
import {
  createMemoryLocalFirstStorage,
  LocalFirstReplicaIndex,
  type LocalFirstMutationKind,
  type LocalFirstOutboxRecord,
  type LocalFirstStorageAdapter,
} from './local-first-store';
import type { OutboxBannerMutation } from './scoped-outbox-store';
import { HttpError, type BaseRecord, type DataProvider } from './types';

/** 与 `@svadmin/core` `LiveProvider` 结构兼容，避免引入 `.svelte.ts` 运行时依赖。 */
export interface LocalFirstLiveProviderLike {
  subscribe(params: {
    resource: string;
    liveParams?: Record<string, unknown>;
    callback: (event: LiveEvent) => void;
  }): () => void;
}

export interface LocalFirstPullResult {
  readonly upserts: readonly BaseRecord[];
  readonly deletedIds?: readonly (string | number)[];
  readonly nextCursor: string | null;
  readonly hasMore?: boolean;
}

export interface LocalFirstPushResult {
  readonly syncedIds: readonly string[];
  readonly serverRecords?: Readonly<Record<string, BaseRecord>>;
  readonly failed?: ReadonlyArray<{
    readonly id: string;
    readonly retryable: boolean;
    readonly error: string;
  }>;
}

export interface LocalFirstSyncTransport {
  pull?: (params: {
    readonly resource: string;
    readonly cursor: string | null;
    readonly limit?: number;
    readonly signal?: AbortSignal;
  }) => Promise<LocalFirstPullResult>;
  push?: (
    entries: readonly LocalFirstOutboxRecord[],
    options?: { readonly signal?: AbortSignal },
  ) => Promise<LocalFirstPushResult>;
}

export interface LocalFirstConflictContext {
  readonly resource: string;
  readonly id: string | number;
  readonly local: BaseRecord;
  readonly remote: BaseRecord;
  readonly pendingMutation: LocalFirstOutboxRecord;
}

export type LocalFirstConflictResolver =
  | 'server-wins'
  | 'client-wins'
  | ((context: LocalFirstConflictContext) => BaseRecord);

export interface LocalFirstSyncState {
  readonly hydrated: boolean;
  readonly syncingResources: readonly string[];
  readonly pendingCount: number;
  readonly failedCount: number;
  readonly cursors: Readonly<Record<string, string>>;
  readonly lastSyncedAt: number | null;
}

export interface CreateLocalFirstSyncOptions {
  readonly remote: DataProvider;
  readonly storage?: LocalFirstStorageAdapter;
  readonly transport?: LocalFirstSyncTransport;
  readonly liveProvider?: LocalFirstLiveProviderLike;
  readonly resources?: readonly string[];
  readonly idKey?: string | Readonly<Record<string, string>>;
  readonly searchFields?: Readonly<Record<string, readonly string[]>>;
  readonly conflictStrategy?: LocalFirstConflictResolver;
  readonly autoBootstrapOnRead?: boolean;
  readonly bootstrapPageSize?: number;
  readonly syncMode?: 'optimistic-background' | 'optimistic-await';
  readonly isOnline?: () => boolean;
  readonly now?: () => number;
}

export function isRetryableSyncError(error: unknown): boolean {
  if (error instanceof HttpError) {
    return error.statusCode === 408 || error.statusCode === 429 || error.statusCode >= 500;
  }
  return true;
}

export function extractLocalFirstId(record: BaseRecord, idKey: string): string | number | undefined {
  const raw = record[idKey];
  return typeof raw === 'string' || typeof raw === 'number' ? raw : undefined;
}

function toOutboxAction(kind: LocalFirstMutationKind): string {
  switch (kind) {
    case 'create':
    case 'createMany':
      return 'create';
    case 'update':
    case 'updateMany':
      return 'update';
    case 'deleteOne':
    case 'deleteMany':
      return 'delete';
  }
}

async function replayViaRemote(remote: DataProvider, entry: LocalFirstOutboxRecord): Promise<BaseRecord[]> {
  const { resource, kind, ids, payload } = entry;
  switch (kind) {
    case 'create':
      return [(await remote.create({ resource, variables: payload })).data];
    case 'createMany': {
      const variables = Array.isArray(payload) ? payload : [];
      if (remote.createMany) return (await remote.createMany({ resource, variables })).data;
      const created: BaseRecord[] = [];
      for (const item of variables) created.push((await remote.create({ resource, variables: item })).data);
      return created;
    }
    case 'update': {
      const id = ids[0];
      if (id === undefined) return [];
      return [(await remote.update({ resource, id, variables: payload })).data];
    }
    case 'updateMany': {
      if (remote.updateMany) return (await remote.updateMany({ resource, ids: [...ids], variables: payload })).data;
      const updated: BaseRecord[] = [];
      for (const id of ids) updated.push((await remote.update({ resource, id, variables: payload })).data);
      return updated;
    }
    case 'deleteOne': {
      const id = ids[0];
      if (id !== undefined) await remote.deleteOne({ resource, id, variables: payload });
      return [];
    }
    case 'deleteMany': {
      if (remote.deleteMany) {
        await remote.deleteMany({ resource, ids: [...ids], variables: payload });
      } else {
        for (const id of ids) await remote.deleteOne({ resource, id, variables: payload });
      }
      return [];
    }
  }
}

export function createLocalFirstSyncEngine(options: CreateLocalFirstSyncOptions) {
  const idKeyFor = (resource: string): string =>
    typeof options.idKey === 'string' ? options.idKey : (options.idKey?.[resource] ?? 'id');
  const now = options.now ?? (() => Date.now());
  const checkOnline = options.isOnline ?? (() => true);
  const autoBootstrap = options.autoBootstrapOnRead ?? true;
  const bootstrapPageSize = options.bootstrapPageSize ?? 500;
  const conflictStrategy = options.conflictStrategy ?? 'server-wins';
  const syncMode = options.syncMode ?? 'optimistic-await';

  const storage = options.storage ?? createMemoryLocalFirstStorage(idKeyFor);
  const replica = new LocalFirstReplicaIndex(idKeyFor);
  const cursors = new Map<string, string>();
  const outbox = new Map<string, LocalFirstOutboxRecord>();
  const syncingResources = new Set<string>();
  const bootstrappedResources = new Set<string>();
  const listeners = new Set<(state: LocalFirstSyncState) => void>();
  const liveUnsubscribers: Array<() => void> = [];

  let hydrated = false;
  let hydratePromise: Promise<void> | null = null;
  let lastSyncedAt: number | null = null;
  let seq = 0;

  const nextId = (prefix: string): string => `${prefix}_${now()}_${(seq += 1)}`;

  const buildState = (): LocalFirstSyncState => {
    let pendingCount = 0;
    let failedCount = 0;
    for (const entry of outbox.values()) {
      if (entry.status === 'pending' || entry.status === 'syncing') pendingCount += 1;
      else if (entry.status === 'failed') failedCount += 1;
    }
    const cursorRecord: Record<string, string> = {};
    for (const [resource, cursor] of cursors) cursorRecord[resource] = cursor;
    return {
      hydrated,
      syncingResources: [...syncingResources],
      pendingCount,
      failedCount,
      cursors: cursorRecord,
      lastSyncedAt,
    };
  };

  const emit = (): void => {
    const state = buildState();
    for (const listener of listeners) {
      try {
        listener(state);
      } catch {
        // 监听方异常不得中断本地副本或同步状态流转。
      }
    }
  };

  const findPendingForRecord = (resource: string, id: string | number): LocalFirstOutboxRecord | undefined => {
    const target = String(id);
    return [...outbox.values()]
      .sort((a, b) => b.createdAt - a.createdAt)
      .find((entry) => entry.resource === resource && entry.ids.some((item) => String(item) === target));
  };

  const resolveConflict = (
    resource: string,
    id: string | number,
    local: BaseRecord,
    remote: BaseRecord,
    pendingMutation: LocalFirstOutboxRecord,
  ): BaseRecord => {
    if (typeof conflictStrategy === 'function') {
      return conflictStrategy({ resource, id, local, remote, pendingMutation });
    }
    return conflictStrategy === 'client-wins' ? local : remote;
  };

  const hydrate = async (): Promise<void> => {
    if (hydrated) return;
    if (!hydratePromise) {
      hydratePromise = (async () => {
        const snapshot = await storage.loadSnapshot();
        for (const [resource, records] of Object.entries(snapshot.records)) {
          replica.replaceResource(resource, records, options.searchFields?.[resource]);
          bootstrappedResources.add(resource);
        }
        for (const [resource, cursor] of Object.entries(snapshot.cursors)) cursors.set(resource, cursor);
        for (const entry of snapshot.outbox) outbox.set(entry.id, entry);
        hydrated = true;
        emit();
      })().finally(() => {
        hydratePromise = null;
      });
    }
    await hydratePromise;
  };

  const applyPulledRecords = async (
    resource: string,
    upserts: readonly BaseRecord[],
    deletedIds: readonly (string | number)[],
  ): Promise<void> => {
    const idKey = idKeyFor(resource);
    const mergedUpserts: BaseRecord[] = [];
    for (const remoteRecord of upserts) {
      const id = extractLocalFirstId(remoteRecord, idKey);
      if (id === undefined) continue;
      const pending = findPendingForRecord(resource, id);
      const localRecord = replica.getOne(resource, id);
      mergedUpserts.push(
        pending && localRecord ? resolveConflict(resource, id, localRecord, remoteRecord, pending) : remoteRecord,
      );
    }
    if (mergedUpserts.length > 0) {
      replica.upsertMany(resource, mergedUpserts, options.searchFields?.[resource]);
      await storage.putRecords(resource, mergedUpserts);
    }
    const deletions = deletedIds.filter((id) => !findPendingForRecord(resource, id));
    if (deletions.length > 0) {
      replica.deleteMany(resource, deletions);
      await storage.deleteRecords(resource, deletions);
    }
  };

  const syncResource = async (
    resource: string,
    syncOptions?: { readonly signal?: AbortSignal; readonly limit?: number },
  ): Promise<void> => {
    await hydrate();
    if (!checkOnline()) return;
    syncingResources.add(resource);
    emit();
    try {
      if (options.transport?.pull) {
        let cursor: string | null = cursors.get(resource) ?? null;
        let hasMore = true;
        let guard = 0;
        while (hasMore && guard < 100) {
          guard += 1;
          const result = await options.transport.pull({
            resource,
            cursor,
            ...(syncOptions?.limit !== undefined ? { limit: syncOptions.limit } : {}),
            ...(syncOptions?.signal !== undefined ? { signal: syncOptions.signal } : {}),
          });
          await applyPulledRecords(resource, result.upserts, result.deletedIds ?? []);
          if (result.nextCursor !== null) {
            cursor = result.nextCursor;
            cursors.set(resource, result.nextCursor);
            await storage.setCursor(resource, result.nextCursor);
          }
          hasMore = result.hasMore === true && result.nextCursor !== null;
        }
      } else {
        const res = await options.remote.getList({
          resource,
          pagination: { current: 1, pageSize: syncOptions?.limit ?? bootstrapPageSize },
        });
        await applyPulledRecords(resource, res.data, []);
      }
      bootstrappedResources.add(resource);
      lastSyncedAt = now();
    } finally {
      syncingResources.delete(resource);
      emit();
    }
  };

  const rollbackMutation = async (entry: LocalFirstOutboxRecord): Promise<void> => {
    if (entry.kind === 'create' || entry.kind === 'createMany') {
      replica.deleteMany(entry.resource, entry.ids);
      await storage.deleteRecords(entry.resource, entry.ids);
    } else if (entry.baseRecords.length > 0) {
      replica.upsertMany(entry.resource, entry.baseRecords, options.searchFields?.[entry.resource]);
      await storage.putRecords(entry.resource, entry.baseRecords);
    } else if (entry.kind === 'update' || entry.kind === 'updateMany') {
      replica.deleteMany(entry.resource, entry.ids);
      await storage.deleteRecords(entry.resource, entry.ids);
    }
    outbox.delete(entry.id);
    await storage.deleteOutbox(entry.id);
    emit();
  };

  const commitServerRecords = async (
    entry: LocalFirstOutboxRecord,
    serverRecords: readonly BaseRecord[],
  ): Promise<void> => {
    const idKey = idKeyFor(entry.resource);
    if (entry.kind === 'create' || entry.kind === 'createMany') {
      const serverIds = new Set(
        serverRecords
          .map((record) => extractLocalFirstId(record, idKey))
          .filter((id): id is string | number => id !== undefined)
          .map(String),
      );
      const tempIds = entry.ids.filter((id) => !serverIds.has(String(id)));
      if (tempIds.length > 0) {
        replica.deleteMany(entry.resource, tempIds);
        await storage.deleteRecords(entry.resource, tempIds);
      }
    }
    if (serverRecords.length > 0) {
      replica.upsertMany(entry.resource, serverRecords, options.searchFields?.[entry.resource]);
      await storage.putRecords(entry.resource, serverRecords);
    }
    outbox.delete(entry.id);
    await storage.deleteOutbox(entry.id);
    lastSyncedAt = now();
    emit();
  };

  const markOutboxFailure = async (
    entry: LocalFirstOutboxRecord,
    status: 'pending' | 'failed',
    error: unknown,
  ): Promise<void> => {
    const updated: LocalFirstOutboxRecord = {
      ...entry,
      status,
      retryable: true,
      attempts: entry.attempts + 1,
      updatedAt: now(),
      error: error instanceof Error ? error.message : String(error),
    };
    outbox.set(updated.id, updated);
    await storage.putOutbox(updated);
  };

  const flushOutbox = async (flushOptions?: { readonly signal?: AbortSignal }) => {
    await hydrate();
    if (!checkOnline() || outbox.size === 0) {
      return { synced: 0, failed: 0, remaining: outbox.size };
    }
    const queue = [...outbox.values()].sort((a, b) => a.createdAt - b.createdAt);
    let synced = 0;
    let failed = 0;

    if (options.transport?.push) {
      const pushRes = await options.transport.push(
        queue,
        flushOptions?.signal !== undefined ? { signal: flushOptions.signal } : undefined,
      );
      const syncedSet = new Set(pushRes.syncedIds);
      for (const entry of queue) {
        if (!syncedSet.has(entry.id)) continue;
        const serverRec = pushRes.serverRecords?.[entry.id];
        await commitServerRecords(entry, serverRec ? [serverRec] : []);
        synced += 1;
      }
      for (const failure of pushRes.failed ?? []) {
        const entry = outbox.get(failure.id);
        if (!entry) continue;
        failed += 1;
        if (!failure.retryable) await rollbackMutation(entry);
        else await markOutboxFailure(entry, 'failed', failure.error);
      }
      emit();
      return { synced, failed, remaining: outbox.size };
    }

    for (const entry of queue) {
      try {
        await commitServerRecords(entry, await replayViaRemote(options.remote, entry));
        synced += 1;
      } catch (error) {
        failed += 1;
        if (!isRetryableSyncError(error)) await rollbackMutation(entry);
        else await markOutboxFailure(entry, 'failed', error);
      }
    }
    emit();
    return { synced, failed, remaining: outbox.size };
  };

  const applyOptimisticAndSync = async <TResult>(
    entry: LocalFirstOutboxRecord,
    optimisticResult: TResult,
    onServerRecords?: (serverRecords: readonly BaseRecord[]) => TResult,
  ): Promise<TResult> => {
    outbox.set(entry.id, entry);
    await storage.putOutbox(entry);
    emit();
    if (!checkOnline()) return optimisticResult;

    const executeSync = async (): Promise<TResult> => {
      try {
        if (options.transport?.push) {
          const pushRes = await options.transport.push([entry]);
          if (pushRes.syncedIds.includes(entry.id)) {
            const rec = pushRes.serverRecords?.[entry.id];
            const recs = rec ? [rec] : [];
            await commitServerRecords(entry, recs);
            return onServerRecords && recs.length > 0 ? onServerRecords(recs) : optimisticResult;
          }
          const failure = pushRes.failed?.find((item) => item.id === entry.id);
          if (failure && !failure.retryable) {
            await rollbackMutation(entry);
            throw new HttpError(failure.error, 422);
          }
          if (failure) {
            await markOutboxFailure(entry, 'failed', failure.error);
            emit();
          }
          return optimisticResult;
        }
        const serverRecords = await replayViaRemote(options.remote, entry);
        await commitServerRecords(entry, serverRecords);
        return onServerRecords && serverRecords.length > 0 ? onServerRecords(serverRecords) : optimisticResult;
      } catch (error) {
        if (!isRetryableSyncError(error)) {
          await rollbackMutation(entry);
          throw error;
        }
        await markOutboxFailure(entry, 'pending', error);
        emit();
        return optimisticResult;
      }
    };

    if (syncMode === 'optimistic-background') {
      void executeSync().catch(() => {});
      return optimisticResult;
    }
    return await executeSync();
  };

  const connectLive = (
    liveProvider: LocalFirstLiveProviderLike,
    targetResources?: readonly string[],
  ): (() => void) => {
    const channels = targetResources ?? options.resources ?? replica.resources();
    const unsubs = channels.map((resource) =>
      liveProvider.subscribe({
        resource,
        callback: (event) => {
          const payload = event.payload;
          if (event.type === 'INSERT' || event.type === 'UPDATE') {
            const idKey = idKeyFor(resource);
            const recordCandidate = payload['record'];
            const record = recordCandidate && typeof recordCandidate === 'object' && !Array.isArray(recordCandidate)
              ? (recordCandidate as BaseRecord)
              : extractLocalFirstId(payload, idKey) !== undefined
                ? payload
                : undefined;
            if (record) void applyPulledRecords(resource, [record], []).then(emit);
            else void syncResource(resource).catch(() => {});
          } else if (event.type === 'DELETE') {
            const idsRaw = payload['ids'];
            const ids: (string | number)[] = Array.isArray(idsRaw)
              ? idsRaw.filter((item): item is string | number => typeof item === 'string' || typeof item === 'number')
              : typeof payload['id'] === 'string' || typeof payload['id'] === 'number'
                ? [payload['id']]
                : [];
            if (ids.length > 0) void applyPulledRecords(resource, [], ids).then(emit);
          }
        },
      }),
    );
    const cleanup = () => {
      for (const unsub of unsubs) unsub();
    };
    liveUnsubscribers.push(cleanup);
    return cleanup;
  };

  if (options.liveProvider && options.resources && options.resources.length > 0) {
    connectLive(options.liveProvider, options.resources);
  }

  return {
    idKeyFor,
    now,
    checkOnline,
    storage,
    replica,
    nextId,
    hydrate,
    emit,
    buildState,
    syncResource,
    flushOutbox,
    applyOptimisticAndSync,
    connectLive,
    async ensureBootstrapped(resource: string): Promise<void> {
      await hydrate();
      if (bootstrappedResources.has(resource) || replica.hasResource(resource)) return;
      if (!autoBootstrap || !checkOnline()) return;
      await syncResource(resource);
    },
    async seedResource(resource: string, records: readonly BaseRecord[], cursor?: string | null): Promise<void> {
      await hydrate();
      replica.replaceResource(resource, records, options.searchFields?.[resource]);
      await storage.putRecords(resource, records);
      if (cursor !== undefined && cursor !== null) {
        cursors.set(resource, cursor);
        await storage.setCursor(resource, cursor);
      }
      bootstrappedResources.add(resource);
      lastSyncedAt = now();
      emit();
    },
    getPendingMutations: (): OutboxBannerMutation[] =>
      [...outbox.values()]
        .sort((a, b) => a.createdAt - b.createdAt)
        .map((entry) => ({
          id: entry.id,
          action: toOutboxAction(entry.kind),
          resource: entry.resource,
          timestamp: new Date(entry.updatedAt).toISOString(),
          status: entry.status,
          ...(entry.error !== null ? { error: entry.error } : {}),
        })),
    subscribe(listener: (state: LocalFirstSyncState) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async clearLocalState(): Promise<void> {
      replica.clear();
      cursors.clear();
      outbox.clear();
      bootstrappedResources.clear();
      lastSyncedAt = null;
      await storage.clear();
      emit();
    },
    dispose(): void {
      while (liveUnsubscribers.length > 0) liveUnsubscribers.pop()?.();
      listeners.clear();
      storage.close();
    },
  };
}
