import { deleteDB, openDB, unwrap } from 'idb';
import type { TenantCacheIdentity } from './provider-bundle';

/** Object store names managed inside each tenant-and-actor physical database. */
export const SCOPED_IDB_STORES = ['drafts', 'outbox'] as const;
export type ScopedIdbStoreName = (typeof SCOPED_IDB_STORES)[number];

export const SCOPED_IDB_PREFIX = 'svadmin_idb_v1_';
export const SCOPED_IDB_VERSION = 1;
export const DEFAULT_IDB_OPEN_TIMEOUT_MS = 2000;
export const DEFAULT_IDB_DELETE_TIMEOUT_MS = 1500;
export const SCOPED_IDB_CHANNEL_NAME = 'svadmin:idb-lifecycle';

/** Minimal Web Storage interface compatible with localStorage and sessionStorage. */
export interface BrowserStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

/** Minimal BroadcastChannel contract used to release open handles across tabs before deleteDatabase. */
export interface BroadcastChannelLike {
  postMessage(message: unknown): void;
  close(): void;
  onmessage: ((event: { readonly data: unknown }) => void) | null;
}

/** Injectable browser primitives enabling deterministic unit tests without global DOM mutation. */
export interface ScopedDatabaseEnvironment {
  readonly indexedDB?: IDBFactory | null | undefined;
  readonly localStorage?: BrowserStorageLike | null | undefined;
  readonly sessionStorage?: BrowserStorageLike | null | undefined;
  readonly createBroadcastChannel?: ((name: string) => BroadcastChannelLike | null) | undefined;
  readonly now?: (() => number) | undefined;
}

/** Mandatory 4-tuple isolation scope preventing cross-tenant and cross-actor data leakage. */
export interface ScopedStorageIdentity {
  readonly tenantId?: TenantCacheIdentity | undefined;
  readonly actorId: string;
  readonly scope: string;
  readonly entityId: string;
}

export type ScopedIdbErrorCode =
  | 'ssr'
  | 'unsupported'
  | 'invalid-identity'
  | 'timeout'
  | 'quota-exceeded'
  | 'aborted'
  | 'unavailable';

export class ScopedIdbError extends Error {
  readonly code: ScopedIdbErrorCode;

  constructor(code: ScopedIdbErrorCode, message?: string) {
    super(message ?? `Scoped IndexedDB operation failed (${code})`);
    this.name = 'ScopedIdbError';
    this.code = code;
  }
}

const FNV64_OFFSET = 0xcbf29ce484222325n;
const FNV64_PRIME = 0x100000001b3n;
const FNV64_MASK = 0xffffffffffffffffn;
const utf8Encoder = new TextEncoder();

/**
 * 按 UTF-8 字节序列计算确定性 64 位 FNV-1a 十六进制摘要（16 字符），
 * 修复旧版按 UTF-16 `charCodeAt` 码元异或导致的多字节字符截断/碰撞问题。
 */
export function fnv1a64Hex(input: string): string {
  const bytes = utf8Encoder.encode(input);
  let hash = FNV64_OFFSET;
  for (let index = 0; index < bytes.length; index += 1) {
    hash ^= BigInt(bytes[index] ?? 0);
    hash = (hash * FNV64_PRIME) & FNV64_MASK;
  }
  return hash.toString(16).padStart(16, '0');
}

function hasControlChars(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function isValidScopeToken(value: unknown, maxLength = 256): value is string {
  return (
    typeof value === 'string'
    && value.length >= 1
    && value.length <= maxLength
    && value === value.trim()
    && !hasControlChars(value)
  );
}

export function normalizeTenantToken(tenantId: TenantCacheIdentity | undefined): string {
  if (tenantId === undefined) return 'default';
  const text = String(tenantId).trim();
  return text.length > 0 && !hasControlChars(text) ? text : 'default';
}

export function validateScopedIdentity(identity: ScopedStorageIdentity): {
  readonly tenantKey: string;
  readonly actorId: string;
  readonly scope: string;
  readonly entityId: string;
  readonly dbName: string;
  readonly recordKey: string;
} | null {
  if (
    !isValidScopeToken(identity.actorId, 256)
    || !isValidScopeToken(identity.scope, 128)
    || !isValidScopeToken(identity.entityId, 256)
  ) {
    return null;
  }
  const tenantKey = normalizeTenantToken(identity.tenantId);
  const tenantHash = fnv1a64Hex(`tenant:${tenantKey}`);
  const actorHash = fnv1a64Hex(`actor:${identity.actorId}`);
  const dbName = `${SCOPED_IDB_PREFIX}${tenantHash}_${actorHash}`;
  const recordKey = JSON.stringify([tenantKey, identity.actorId, identity.scope, identity.entityId]);
  return Object.freeze({
    tenantKey,
    actorId: identity.actorId,
    scope: identity.scope,
    entityId: identity.entityId,
    dbName,
    recordKey,
  });
}

export function scopedActorDatabaseName(
  tenantId: TenantCacheIdentity | undefined,
  actorId: string,
): string | null {
  if (!isValidScopeToken(actorId, 256)) return null;
  const tenantKey = normalizeTenantToken(tenantId);
  return `${SCOPED_IDB_PREFIX}${fnv1a64Hex(`tenant:${tenantKey}`)}_${fnv1a64Hex(`actor:${actorId}`)}`;
}

export function resolveScopedEnvironment(
  env?: ScopedDatabaseEnvironment,
): {
  readonly indexedDB: IDBFactory | null;
  readonly localStorage: BrowserStorageLike | null;
  readonly sessionStorage: BrowserStorageLike | null;
  readonly createBroadcastChannel: (name: string) => BroadcastChannelLike | null;
  readonly now: () => number;
  readonly isSsr: boolean;
} {
  const isSsr = typeof window === 'undefined' && env?.indexedDB === undefined;
  const readGlobal = <T>(getter: () => T): T | null => {
    try {
      return getter();
    } catch {
      return null;
    }
  };
  const idb = env?.indexedDB !== undefined
    ? env.indexedDB
    : readGlobal(() => (typeof globalThis.indexedDB !== 'undefined' ? globalThis.indexedDB : null));
  const local = env?.localStorage !== undefined
    ? env.localStorage
    : readGlobal(() => (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null));
  const session = env?.sessionStorage !== undefined
    ? env.sessionStorage
    : readGlobal(() => (typeof globalThis.sessionStorage !== 'undefined' ? globalThis.sessionStorage : null));
  const channelFactory = env?.createBroadcastChannel ?? ((name: string): BroadcastChannelLike | null => {
    if (typeof globalThis.BroadcastChannel !== 'function') return null;
    try {
      return new globalThis.BroadcastChannel(name) as unknown as BroadcastChannelLike;
    } catch {
      return null;
    }
  });
  return {
    indexedDB: idb ?? null,
    localStorage: local ?? null,
    sessionStorage: session ?? null,
    createBroadcastChannel: channelFactory,
    now: env?.now ?? Date.now,
    isSsr,
  };
}

function isQuotaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const name: unknown = Reflect.get(error, 'name');
  const code: unknown = Reflect.get(error, 'code');
  return (
    name === 'QuotaExceededError'
    || name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || code === 22
    || code === 1014
  );
}

export type TransactionTaskOutcome<TResult> =
  | { readonly superseded: true }
  | { readonly superseded: false; readonly value: TResult };

export interface ScopedDatabaseCoordinator {
  readonly dbName: string;
  captureGeneration(storeName: ScopedIdbStoreName, recordKey: string): number;
  captureStoreGeneration(storeName: ScopedIdbStoreName): number;
  bumpGeneration(storeName: ScopedIdbStoreName, recordKey: string): number;
  bumpStoreGeneration(storeName: ScopedIdbStoreName): number;
  transact<TResult>(options: {
    readonly storeName: ScopedIdbStoreName;
    readonly mode: IDBTransactionMode;
    readonly openTimeoutMs?: number | undefined;
    readonly fence?: {
      readonly recordKey: string;
      readonly expectedGeneration: number;
      readonly expectedStoreGeneration: number;
    } | undefined;
    readonly operation: (store: IDBObjectStore) => IDBRequest<TResult>;
  }): Promise<TransactionTaskOutcome<TResult>>;
  closeNow(): void;
}

interface CoordinatorRegistryEntry {
  readonly factory: IDBFactory;
  readonly coordinators: Map<string, ScopedDatabaseCoordinatorImpl>;
}

const registries = new WeakMap<IDBFactory, CoordinatorRegistryEntry>();

class ScopedDatabaseCoordinatorImpl implements ScopedDatabaseCoordinator {
  readonly dbName: string;
  private readonly factory: IDBFactory;
  private readonly createChannel: (name: string) => BroadcastChannelLike | null;
  private connection: Promise<IDBDatabase> | undefined;
  private activeDb: IDBDatabase | undefined;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly keyGenerations = new Map<string, number>();
  private readonly storeGenerations = new Map<ScopedIdbStoreName, number>();
  private channel: BroadcastChannelLike | null = null;

  constructor(
    factory: IDBFactory,
    dbName: string,
    createChannel: (name: string) => BroadcastChannelLike | null,
  ) {
    this.factory = factory;
    this.dbName = dbName;
    this.createChannel = createChannel;
    this.attachLifecycleChannel();
  }

  private attachLifecycleChannel(): void {
    const channel = this.createChannel(SCOPED_IDB_CHANNEL_NAME);
    if (!channel) return;
    this.channel = channel;
    channel.onmessage = (event) => {
      const payload = event.data;
      if (typeof payload !== 'object' || payload === null) return;
      if (Reflect.get(payload, 'type') === 'close-db' && Reflect.get(payload, 'dbName') === this.dbName) {
        this.closeNow();
      }
    };
  }

  private compositeKey(storeName: ScopedIdbStoreName, recordKey: string): string {
    return `${storeName}:${recordKey}`;
  }

  captureGeneration(storeName: ScopedIdbStoreName, recordKey: string): number {
    return this.keyGenerations.get(this.compositeKey(storeName, recordKey)) ?? 0;
  }

  captureStoreGeneration(storeName: ScopedIdbStoreName): number {
    return this.storeGenerations.get(storeName) ?? 0;
  }

  bumpGeneration(storeName: ScopedIdbStoreName, recordKey: string): number {
    const key = this.compositeKey(storeName, recordKey);
    const next = (this.keyGenerations.get(key) ?? 0) + 1;
    this.keyGenerations.set(key, next);
    return next;
  }

  bumpStoreGeneration(storeName: ScopedIdbStoreName): number {
    const next = (this.storeGenerations.get(storeName) ?? 0) + 1;
    this.storeGenerations.set(storeName, next);
    return next;
  }

  closeNow(): void {
    const db = this.activeDb;
    this.activeDb = undefined;
    this.connection = undefined;
    if (db) {
      try {
        db.close();
      } catch {
        // Closing an already-closed handle is safe to ignore.
      }
    }
  }

  dispose(): void {
    this.closeNow();
    const channel = this.channel;
    this.channel = null;
    if (channel) {
      try {
        channel.close();
      } catch {
        // Channel teardown must never fail cleanup.
      }
    }
  }

  private isNativeDomFactory(): boolean {
    return (
      typeof globalThis.IDBRequest === 'function'
      && typeof globalThis.IDBDatabase === 'function'
      && typeof globalThis.indexedDB !== 'undefined'
      && this.factory === globalThis.indexedDB
    );
  }

  private openDatabase(openTimeoutMs: number): Promise<IDBDatabase> {
    if (this.connection) return this.connection;
    const timeoutMs = Number.isFinite(openTimeoutMs) && openTimeoutMs > 0
      ? openTimeoutMs
      : DEFAULT_IDB_OPEN_TIMEOUT_MS;

    // 真实浏览器环境委托给 `idb` (`openDB`) 管理 Promise 化升级、versionchange 与 close 生命周期；
    // 单测注入的轻量内存 FakeIdbFactory（无全局 DOM EventTarget 原型）走兼容分支。
    const pending = (this.isNativeDomFactory()
      ? new Promise<IDBDatabase>((resolve, reject) => {
          let settled = false;
          const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            reject(new ScopedIdbError('timeout', `IndexedDB open timed out after ${timeoutMs}ms`));
          }, timeoutMs);

          openDB(this.dbName, SCOPED_IDB_VERSION, {
            upgrade: (db) => {
              for (const storeName of SCOPED_IDB_STORES) {
                if (!db.objectStoreNames.contains(storeName)) {
                  db.createObjectStore(storeName, { keyPath: 'key' });
                }
              }
            },
            blocked: () => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              reject(new ScopedIdbError('timeout', 'IndexedDB open blocked by another connection'));
            },
            blocking: () => {
              this.closeNow();
            },
            terminated: () => {
              this.activeDb = undefined;
              this.connection = undefined;
            },
          }).then(
            (wrappedDb) => {
              clearTimeout(timer);
              const rawDb = unwrap(wrappedDb);
              if (settled) {
                try {
                  wrappedDb.close();
                } catch {
                  // 忽略超时后迟到句柄的关闭异常
                }
                return;
              }
              settled = true;
              this.activeDb = rawDb;
              resolve(rawDb);
            },
            (err: unknown) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              reject(new ScopedIdbError(isQuotaError(err) ? 'quota-exceeded' : 'unavailable'));
            },
          );
        })
      : new Promise<IDBDatabase>((resolve, reject) => {
          let settled = false;
          let request: IDBOpenDBRequest;
          try {
            request = this.factory.open(this.dbName, SCOPED_IDB_VERSION);
          } catch {
            reject(new ScopedIdbError('unavailable', 'indexedDB.open threw synchronously'));
            return;
          }

          const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            reject(new ScopedIdbError('timeout', `IndexedDB open timed out after ${timeoutMs}ms`));
          }, timeoutMs);

          request.onupgradeneeded = () => {
            const db = request.result;
            for (const storeName of SCOPED_IDB_STORES) {
              if (!db.objectStoreNames.contains(storeName)) {
                db.createObjectStore(storeName, { keyPath: 'key' });
              }
            }
          };

          request.onerror = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            const err = request.error;
            reject(new ScopedIdbError(isQuotaError(err) ? 'quota-exceeded' : 'unavailable'));
          };

          request.onblocked = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            reject(new ScopedIdbError('timeout', 'IndexedDB open blocked by another connection'));
          };

          request.onsuccess = () => {
            clearTimeout(timer);
            const db = request.result;
            if (settled) {
              // Close late-arriving handles immediately so timed-out opens never leak blocking connections.
              try {
                db.close();
              } catch {
                // Ignore close failure on late handle.
              }
              return;
            }
            settled = true;
            this.activeDb = db;
            db.onversionchange = () => {
              this.closeNow();
            };
            db.onclose = () => {
              if (this.activeDb === db) {
                this.activeDb = undefined;
                this.connection = undefined;
              }
            };
            resolve(db);
          };
        })
    ).catch((error: unknown) => {
      if (this.connection === pending) {
        this.connection = undefined;
      }
      throw error;
    });

    this.connection = pending;
    return pending;
  }

  transact<TResult>(options: {
    readonly storeName: ScopedIdbStoreName;
    readonly mode: IDBTransactionMode;
    readonly openTimeoutMs?: number | undefined;
    readonly fence?: {
      readonly recordKey: string;
      readonly expectedGeneration: number;
      readonly expectedStoreGeneration: number;
    } | undefined;
    readonly operation: (store: IDBObjectStore) => IDBRequest<TResult>;
  }): Promise<TransactionTaskOutcome<TResult>> {
    const timeoutMs = options.openTimeoutMs ?? DEFAULT_IDB_OPEN_TIMEOUT_MS;
    const runTask = async (): Promise<TransactionTaskOutcome<TResult>> => {
      if (options.fence !== undefined) {
        const currentKeyGen = this.captureGeneration(options.storeName, options.fence.recordKey);
        const currentStoreGen = this.captureStoreGeneration(options.storeName);
        if (
          currentKeyGen !== options.fence.expectedGeneration
          || currentStoreGen !== options.fence.expectedStoreGeneration
        ) {
          return { superseded: true };
        }
      }

      const db = await this.openDatabase(timeoutMs);

      if (options.fence !== undefined) {
        const currentKeyGen = this.captureGeneration(options.storeName, options.fence.recordKey);
        const currentStoreGen = this.captureStoreGeneration(options.storeName);
        if (
          currentKeyGen !== options.fence.expectedGeneration
          || currentStoreGen !== options.fence.expectedStoreGeneration
        ) {
          return { superseded: true };
        }
      }

      // Execute the object-store request synchronously inside the transaction with zero await points.
      const value = await new Promise<TResult>((resolve, reject) => {
        let tx: IDBTransaction;
        try {
          tx = db.transaction(options.storeName, options.mode);
        } catch (error) {
          this.closeNow();
          reject(new ScopedIdbError(isQuotaError(error) ? 'quota-exceeded' : 'unavailable'));
          return;
        }

        let request: IDBRequest<TResult>;
        try {
          request = options.operation(tx.objectStore(options.storeName));
        } catch (error) {
          try {
            tx.abort();
          } catch {
            // Transaction may already be inactive.
          }
          reject(new ScopedIdbError(isQuotaError(error) ? 'quota-exceeded' : 'unavailable'));
          return;
        }

        let settled = false;
        tx.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(request.result);
        };
        tx.onabort = () => {
          if (settled) return;
          settled = true;
          const cause = tx.error ?? request.error;
          reject(new ScopedIdbError(isQuotaError(cause) ? 'quota-exceeded' : 'aborted'));
        };
        tx.onerror = () => {
          if (settled) return;
          settled = true;
          const cause = tx.error ?? request.error;
          reject(new ScopedIdbError(isQuotaError(cause) ? 'quota-exceeded' : 'unavailable'));
        };
      });

      return { superseded: false, value };
    };

    const scheduled = this.queue.then(runTask, runTask);
    this.queue = scheduled.then(() => undefined, () => undefined);
    return scheduled;
  }
}

export function getScopedDatabaseCoordinator(
  dbName: string,
  env?: ScopedDatabaseEnvironment,
): { readonly coordinator: ScopedDatabaseCoordinator; readonly error?: undefined }
  | { readonly coordinator?: undefined; readonly error: ScopedIdbError } {
  const resolved = resolveScopedEnvironment(env);
  if (!resolved.indexedDB) {
    return { error: new ScopedIdbError(resolved.isSsr ? 'ssr' : 'unsupported') };
  }
  let entry = registries.get(resolved.indexedDB);
  if (!entry) {
    entry = { factory: resolved.indexedDB, coordinators: new Map() };
    registries.set(resolved.indexedDB, entry);
  }
  let coordinator = entry.coordinators.get(dbName);
  if (!coordinator) {
    coordinator = new ScopedDatabaseCoordinatorImpl(
      resolved.indexedDB,
      dbName,
      resolved.createBroadcastChannel,
    );
    entry.coordinators.set(dbName, coordinator);
  }
  return { coordinator };
}

/** Broadcast handle release across tabs and physically delete a scoped IndexedDB database. */
export async function deleteScopedDatabase(
  dbName: string,
  env?: ScopedDatabaseEnvironment,
  deleteTimeoutMs = DEFAULT_IDB_DELETE_TIMEOUT_MS,
): Promise<boolean> {
  const resolved = resolveScopedEnvironment(env);
  if (!resolved.indexedDB) return false;

  const entry = registries.get(resolved.indexedDB);
  const localCoordinator = entry?.coordinators.get(dbName);
  if (localCoordinator) {
    localCoordinator.dispose();
    entry?.coordinators.delete(dbName);
  }

  const channel = resolved.createBroadcastChannel(SCOPED_IDB_CHANNEL_NAME);
  if (channel) {
    try {
      channel.postMessage({ type: 'close-db', dbName });
    } catch {
      // Ignore BroadcastChannel serialization errors.
    } finally {
      try {
        channel.close();
      } catch {
        // Ignore close failure.
      }
    }
  }

  const factory = resolved.indexedDB;
  const timeout = Number.isFinite(deleteTimeoutMs) && deleteTimeoutMs > 0
    ? deleteTimeoutMs
    : DEFAULT_IDB_DELETE_TIMEOUT_MS;

  const isNativeDom = typeof globalThis.IDBRequest === 'function'
    && typeof globalThis.indexedDB !== 'undefined'
    && factory === globalThis.indexedDB;

  if (isNativeDom) {
    return await new Promise<boolean>((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve(false);
      }, timeout);

      deleteDB(dbName, {
        blocked: () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(false);
        },
      }).then(
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(true);
        },
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(false);
        },
      );
    });
  }

  return await new Promise<boolean>((resolve) => {
    let settled = false;
    let request: IDBOpenDBRequest;
    try {
      request = factory.deleteDatabase(dbName);
    } catch {
      resolve(false);
      return;
    }

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(false);
    }, timeout);

    request.onsuccess = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(true);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(false);
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(false);
    };
  });
}
