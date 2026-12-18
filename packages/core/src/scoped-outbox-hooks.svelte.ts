import { untrack } from 'svelte';
import { captureAdminContext } from './context.svelte';
import type { ScopedDatabaseEnvironment, ScopedStorageIdentity } from './idb-engine';
import {
  createScopedOutboxStore,
  type EnqueueOutboxRequest,
  type EnqueueOutboxResult,
  type OutboxBannerMutation,
  type OutboxCommandMap,
  type OutboxContract,
  type ReplayOutboxSummary,
  type ScopedOutboxEntry,
} from './scoped-outbox-store';
import type { DataProvider } from './types';
import { HttpError } from './types';

export interface UseScopedOutboxOptions {
  /** Optional custom DataProvider override; defaults to the scoped AdminContext DataProvider. */
  readonly dataProvider?: DataProvider | undefined;
  /** Optional environment override for testing. */
  readonly env?: ScopedDatabaseEnvironment | undefined;
  /** Invoked after each replayed or live-executed command succeeds so queries can be invalidated. */
  readonly onSynced?: ((entry: ScopedOutboxEntry, data: unknown) => void | Promise<void>) | undefined;
}

export type ExecuteOrEnqueueResult<TData = unknown> =
  | { readonly outcome: 'executed'; readonly data: TData }
  | { readonly outcome: 'queued'; readonly deduplicated: boolean; readonly entry: ScopedOutboxEntry };

export interface UseScopedOutboxResult<TCommands extends OutboxCommandMap> {
  isOnline: boolean;
  readonly isLoading: boolean;
  readonly isSyncing: boolean;
  readonly entries: readonly ScopedOutboxEntry[];
  readonly pendingMutations: OutboxBannerMutation[];
  refresh(): Promise<void>;
  enqueue<TKey extends keyof TCommands & string>(
    request: EnqueueOutboxRequest<TCommands, TKey>,
  ): Promise<EnqueueOutboxResult>;
  /**
   * Persist the idempotent mutation first (crash-safe WAL + IndexedDB) and immediately attempt
   * single-item execution when online. On 2xx commit it removes the queue entry and returns
   * `{ outcome: 'executed', data }`; when offline or on transient network/5xx/401 errors it keeps
   * the mutation queued for `OfflineSyncBanner` replay; on deterministic 4xx business rejections
   * it discards the queue entry and rethrows the safe `HttpError`.
   */
  executeOrEnqueue<TKey extends keyof TCommands & string>(
    request: EnqueueOutboxRequest<TCommands, TKey>,
  ): Promise<ExecuteOrEnqueueResult>;
  /** Binds directly to `<OfflineSyncBanner onsync={outbox.syncAll} />`. */
  syncAll(): Promise<ReplayOutboxSummary>;
  /** Binds directly to `<OfflineSyncBanner onretry={outbox.retryOne} />`. */
  retryOne(mutationId: string): Promise<ReplayOutboxSummary>;
  discard(mutationId: string): Promise<boolean>;
}

function isTransientTransportFailure(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (typeof error === 'object' && error !== null) {
    const status: unknown = Reflect.get(error, 'statusCode');
    if (status === 0 || status === 408 || status === 502 || status === 503 || status === 504) {
      return true;
    }
    const message: unknown = Reflect.get(error, 'message');
    if (
      typeof message === 'string'
      && /failed to fetch|networkerror|load failed|network request failed/i.test(message)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Reactive Svelte 5 bridge connecting `ScopedOutboxStore` and `defineCommand` idempotent execution
 * directly to `@svadmin/ui`'s `OfflineSyncBanner` component.
 */
export function useScopedOutbox<TCommands extends OutboxCommandMap>(
  contract: OutboxContract<TCommands>,
  getIdentity: () => ScopedStorageIdentity | null,
  options?: UseScopedOutboxOptions,
): UseScopedOutboxResult<TCommands> {
  const adminContext = captureAdminContext();
  const store = createScopedOutboxStore(contract, options?.env);

  let entries = $state.raw<readonly ScopedOutboxEntry[]>([]);
  let isLoading = $state(false);
  let isSyncing = $state(false);
  let isOnline = $state(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  let epoch = 0;
  let disposed = false;

  function resolvedIdentity(): ScopedStorageIdentity | null {
    const raw = getIdentity();
    if (!raw) return null;
    const contextTenant = adminContext.tenantCacheKey?.__svadminTenant;
    if (raw.tenantId !== undefined || contextTenant === undefined) return raw;
    return { ...raw, tenantId: contextTenant };
  }

  function resolveProvider(resource?: string): DataProvider {
    if (options?.dataProvider) return options.dataProvider;
    const provider = adminContext.getDataProvider(resource);
    if (!provider) {
      throw new HttpError('DataProvider is required for outbox execution', 400, undefined, {
        code: 'DATA_PROVIDER_REQUIRED',
      });
    }
    return provider;
  }

  async function refresh(): Promise<void> {
    if (disposed) return;
    const currentIdentity = resolvedIdentity();
    const requestEpoch = ++epoch;
    if (!currentIdentity) {
      entries = [];
      isLoading = false;
      return;
    }
    isLoading = true;
    try {
      const loaded = await store.list(currentIdentity);
      if (!disposed && requestEpoch === epoch) {
        entries = loaded;
      }
    } finally {
      if (!disposed && requestEpoch === epoch) {
        isLoading = false;
      }
    }
  }

  if (typeof window !== 'undefined') {
    $effect(() => {
      const currentIdentity = resolvedIdentity();
      void currentIdentity?.tenantId;
      void currentIdentity?.actorId;
      void currentIdentity?.scope;
      void currentIdentity?.entityId;
      untrack(() => {
        void refresh();
      });
      return () => {
        ++epoch;
      };
    });

    $effect(() => {
      const handleOnline = () => {
        isOnline = true;
      };
      const handleOffline = () => {
        isOnline = false;
      };
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        disposed = true;
        ++epoch;
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    });
  }

  async function enqueue<TKey extends keyof TCommands & string>(
    request: EnqueueOutboxRequest<TCommands, TKey>,
  ): Promise<EnqueueOutboxResult> {
    const currentIdentity = resolvedIdentity();
    if (!currentIdentity) return { ok: false, code: 'invalid-identity' };
    const result = await store.enqueue(currentIdentity, request);
    if (result.ok && !disposed) {
      entries = await store.list(currentIdentity);
    }
    return result;
  }

  async function executeOrEnqueue<TKey extends keyof TCommands & string>(
    request: EnqueueOutboxRequest<TCommands, TKey>,
  ): Promise<ExecuteOrEnqueueResult> {
    if (!isOnline) {
      const queued = await enqueue(request);
      if (!queued.ok) {
        throw new HttpError(`Failed to enqueue offline command (${queued.code})`, 503, undefined, {
          code: 'OUTBOX_ENQUEUE_FAILED',
        });
      }
      return { outcome: 'queued', deduplicated: queued.deduplicated, entry: queued.entry };
    }

    const currentIdentity = resolvedIdentity();
    if (!currentIdentity) {
      throw new HttpError('Invalid scoped storage identity', 400, undefined, {
        code: 'INVALID_OUTBOX_IDENTITY',
      });
    }

    const provider = resolveProvider(request.resource ?? currentIdentity.scope);
    const queuedFirst = await store.enqueue(currentIdentity, request);
    if (!queuedFirst.ok) {
      throw new HttpError(`Invalid outbox command request (${queuedFirst.code})`, 422, undefined, {
        code: 'INVALID_COMMAND_INPUT',
      });
    }

    let executedData: unknown;
    const summary = await store.replay(currentIdentity, provider, {
      mutationId: queuedFirst.entry.id,
      onProgress: (next) => {
        if (!disposed) entries = next;
      },
      onSynced: async (syncedEntry, data) => {
        executedData = data;
        await options?.onSynced?.(syncedEntry, data);
      },
    });

    if (!disposed) {
      entries = summary.remaining;
    }

    if (summary.syncedIds.includes(queuedFirst.entry.id)) {
      return { outcome: 'executed', data: executedData };
    }

    const failedItem = summary.remaining.find((item) => item.id === queuedFirst.entry.id);
    if (failedItem && !failedItem.retryable && summary.abortedReason !== 'session-expired') {
      await store.discard(currentIdentity, failedItem.id);
      if (!disposed) {
        entries = await store.list(currentIdentity);
      }
      throw new HttpError(
        failedItem.lastError ?? 'Command execution failed',
        409,
        undefined,
        { code: failedItem.errorCode ?? 'COMMAND_FAILED' },
      );
    }

    return {
      outcome: 'queued',
      deduplicated: queuedFirst.deduplicated,
      entry: failedItem ?? queuedFirst.entry,
    };
  }

  async function runReplay(mutationId?: string): Promise<ReplayOutboxSummary> {
    const currentIdentity = resolvedIdentity();
    if (!currentIdentity || isSyncing) {
      return { syncedIds: [], failedIds: [], remaining: entries, abortedReason: 'none' };
    }
    const provider = resolveProvider(currentIdentity.scope);
    isSyncing = true;
    try {
      const summary = await store.replay(currentIdentity, provider, {
        ...(mutationId !== undefined ? { mutationId } : {}),
        onProgress: (next) => {
          if (!disposed) entries = next;
        },
        onSynced: async (syncedEntry, data) => {
          await options?.onSynced?.(syncedEntry, data);
        },
      });
      if (!disposed) {
        entries = summary.remaining;
      }
      return summary;
    } catch (error) {
      if (!isTransientTransportFailure(error)) throw error;
      return { syncedIds: [], failedIds: [], remaining: entries, abortedReason: 'transient-error' };
    } finally {
      if (!disposed) isSyncing = false;
    }
  }

  return {
    get isOnline() {
      return isOnline;
    },
    set isOnline(next: boolean) {
      isOnline = next;
    },
    get isLoading() {
      return isLoading;
    },
    get isSyncing() {
      return isSyncing;
    },
    get entries() {
      return entries;
    },
    get pendingMutations() {
      return store.toBannerMutations(entries);
    },
    refresh,
    enqueue,
    executeOrEnqueue,
    syncAll: () => runReplay(),
    retryOne: (mutationId: string) => runReplay(mutationId),
    async discard(mutationId: string): Promise<boolean> {
      const currentIdentity = resolvedIdentity();
      if (!currentIdentity) return false;
      const ok = await store.discard(currentIdentity, mutationId);
      if (ok && !disposed) {
        entries = await store.list(currentIdentity);
      }
      return ok;
    },
  };
}
