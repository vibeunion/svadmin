/**
 * Local-First 同步存储与亚毫秒级内存副本索引层（纯 TypeScript，零框架依赖）。
 *
 * - 通过 `(tenantId, actorId)` 哈希物理隔离 IndexedDB 数据库：`svadmin_lf_v1_<tenantHash>_<actorHash>`；
 * - 无 IndexedDB / SSR 环境下提供确定性内存存储适配器；
 * - 维护预计算小写检索索引，支撑万级记录 `<1ms` 筛选、排序、分页与全局 Command Palette 检索。
 */
import { openDB, deleteDB } from 'idb';
import { matchClientFilter } from './client-filter';
import {
  DEFAULT_IDB_OPEN_TIMEOUT_MS,
  fnv1a64Hex,
  isValidScopeToken,
  normalizeTenantToken,
  ScopedIdbError,
} from './idb-engine';
import type { TenantCacheIdentity } from './provider-bundle';
import type { BaseRecord, GetListParams, GetListResult, Sort } from './types';

export const LOCAL_FIRST_DB_PREFIX = 'svadmin_lf_v1_';
export const LOCAL_FIRST_DB_VERSION = 1;

export type LocalFirstMutationKind = 'create' | 'createMany' | 'update' | 'updateMany' | 'deleteOne' | 'deleteMany';
export type LocalFirstOutboxStatus = 'pending' | 'syncing' | 'failed' | 'synced';

export interface LocalFirstOutboxRecord {
  readonly id: string;
  readonly idempotencyKey: string;
  readonly kind: LocalFirstMutationKind;
  readonly resource: string;
  readonly ids: readonly (string | number)[];
  readonly payload: unknown;
  /** 乐观写入前的记录快照（用于非可重试 4xx 回滚与冲突合并）。 */
  readonly baseRecords: readonly BaseRecord[];
  readonly status: LocalFirstOutboxStatus;
  readonly retryable: boolean;
  readonly attempts: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly error: string | null;
}

export interface LocalFirstSnapshot {
  readonly records: Record<string, BaseRecord[]>;
  readonly cursors: Record<string, string>;
  readonly outbox: LocalFirstOutboxRecord[];
}

export interface LocalFirstStorageAdapter {
  loadSnapshot(): Promise<LocalFirstSnapshot>;
  putRecords(resource: string, records: readonly BaseRecord[]): Promise<void>;
  deleteRecords(resource: string, ids: readonly (string | number)[]): Promise<void>;
  setCursor(resource: string, cursor: string): Promise<void>;
  putOutbox(entry: LocalFirstOutboxRecord): Promise<void>;
  deleteOutbox(id: string): Promise<void>;
  clear(): Promise<void>;
  close(): void;
}

export interface LocalFirstSearchOptions {
  readonly resources?: readonly string[];
  readonly limit?: number;
  readonly fields?: Readonly<Record<string, readonly string[]>>;
}

export interface LocalFirstSearchHit {
  readonly resource: string;
  readonly id: string | number;
  readonly record: BaseRecord;
  readonly score: number;
  readonly matchedFields: readonly string[];
}

export interface LocalFirstIdbStorageOptions {
  readonly tenantId?: TenantCacheIdentity | undefined;
  readonly actorId: string;
  readonly indexedDB?: IDBFactory | null | undefined;
  readonly openTimeoutMs?: number | undefined;
  readonly idKeyForResource?: ((resource: string) => string) | undefined;
}

function cloneRecord<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function buildSearchText(record: BaseRecord, fields?: readonly string[]): string {
  const keys = fields ?? Object.keys(record);
  const parts: string[] = [];
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string') {
      if (val.length > 0) parts.push(val.toLowerCase());
    } else if (typeof val === 'number' || typeof val === 'boolean') {
      parts.push(String(val).toLowerCase());
    } else if (Array.isArray(val)) {
      for (const item of val) {
        if (typeof item === 'string' || typeof item === 'number') {
          parts.push(String(item).toLowerCase());
        }
      }
    }
  }
  return parts.join('\u0000');
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  if (typeof a === 'number' && typeof b === 'number') {
    return a < b ? -1 : 1;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return a === b ? 0 : a ? 1 : -1;
  }
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function sortRecords(records: BaseRecord[], sorters: readonly Sort[]): void {
  if (sorters.length === 0) return;
  records.sort((a, b) => {
    for (const sorter of sorters) {
      const cmp = compareValues(a[sorter.field], b[sorter.field]);
      if (cmp !== 0) {
        return sorter.order === 'desc' ? -cmp : cmp;
      }
    }
    return 0;
  });
}

function recordStorageKey(resource: string, id: string | number): string {
  return `${resource}\u0000${String(id)}`;
}

export function localFirstDatabaseName(tenantId: TenantCacheIdentity | undefined, actorId: string): string {
  if (!isValidScopeToken(actorId, 256)) {
    throw new ScopedIdbError('invalid-identity', 'Local-first actorId must be a non-empty trimmed scope token');
  }
  const tenantToken = normalizeTenantToken(tenantId);
  return `${LOCAL_FIRST_DB_PREFIX}${fnv1a64Hex(tenantToken)}_${fnv1a64Hex(actorId)}`;
}

/** 创建确定性内存存储适配器（SSR 或无 IndexedDB 环境默认使用）。 */
export function createMemoryLocalFirstStorage(
  idKeyForResource: (resource: string) => string = () => 'id',
): LocalFirstStorageAdapter {
  const records = new Map<string, Map<string, BaseRecord>>();
  const cursors = new Map<string, string>();
  const outbox = new Map<string, LocalFirstOutboxRecord>();

  const ensureResource = (resource: string): Map<string, BaseRecord> => {
    let bucket = records.get(resource);
    if (!bucket) {
      bucket = new Map();
      records.set(resource, bucket);
    }
    return bucket;
  };

  return {
    async loadSnapshot(): Promise<LocalFirstSnapshot> {
      const snapshotRecords: Record<string, BaseRecord[]> = {};
      for (const [resource, bucket] of records) {
        snapshotRecords[resource] = [...bucket.values()].map(cloneRecord);
      }
      const snapshotCursors: Record<string, string> = {};
      for (const [resource, cursor] of cursors) {
        snapshotCursors[resource] = cursor;
      }
      return {
        records: snapshotRecords,
        cursors: snapshotCursors,
        outbox: [...outbox.values()].map(cloneRecord),
      };
    },
    async putRecords(resource: string, items: readonly BaseRecord[]): Promise<void> {
      const bucket = ensureResource(resource);
      const idKey = idKeyForResource(resource);
      for (const item of items) {
        const rawId = item[idKey];
        if (rawId === undefined || rawId === null) continue;
        bucket.set(String(rawId), cloneRecord(item));
      }
    },
    async deleteRecords(resource: string, ids: readonly (string | number)[]): Promise<void> {
      const bucket = records.get(resource);
      if (!bucket) return;
      for (const id of ids) {
        bucket.delete(String(id));
      }
    },
    async setCursor(resource: string, cursor: string): Promise<void> {
      cursors.set(resource, cursor);
    },
    async putOutbox(entry: LocalFirstOutboxRecord): Promise<void> {
      outbox.set(entry.id, cloneRecord(entry));
    },
    async deleteOutbox(id: string): Promise<void> {
      outbox.delete(id);
    },
    async clear(): Promise<void> {
      records.clear();
      cursors.clear();
      outbox.clear();
    },
    close(): void {
      // 内存适配器无底层连接句柄。
    },
  };
}

interface StoredRecordRow {
  readonly key: string;
  readonly resource: string;
  readonly id: string;
  readonly data: BaseRecord;
}

interface StoredCursorRow {
  readonly resource: string;
  readonly cursor: string;
}

/**
 * 创建按 `(tenantId, actorId)` 物理隔离的 IndexedDB 持久化适配器。
 * 底层基于 `idb` 维护 `records`、`cursors`、`outbox` 三个对象仓库。
 */
export function createIndexedDbLocalFirstStorage(
  options: LocalFirstIdbStorageOptions,
): LocalFirstStorageAdapter {
  const dbName = localFirstDatabaseName(options.tenantId, options.actorId);
  const timeoutMs = options.openTimeoutMs ?? DEFAULT_IDB_OPEN_TIMEOUT_MS;
  const idKeyForResource = options.idKeyForResource ?? (() => 'id');
  const factory = options.indexedDB !== undefined
    ? options.indexedDB
    : typeof globalThis !== 'undefined' && 'indexedDB' in globalThis
      ? globalThis.indexedDB
      : null;

  if (!factory) {
    return createMemoryLocalFirstStorage(idKeyForResource);
  }

  let closed = false;
  let dbPromise: ReturnType<typeof openDB> | null = null;
  const originalGlobalIdb = typeof globalThis !== 'undefined' ? globalThis.indexedDB : undefined;

  const getDb = async (): Promise<Awaited<ReturnType<typeof openDB>>> => {
    if (closed) {
      throw new ScopedIdbError('aborted', 'Local-first IndexedDB adapter is closed');
    }
    if (!dbPromise) {
      const openTask = (async () => {
        if (options.indexedDB !== undefined && options.indexedDB !== originalGlobalIdb && typeof globalThis !== 'undefined') {
          Object.defineProperty(globalThis, 'indexedDB', {
            configurable: true,
            value: factory,
          });
        }
        try {
          return await openDB(dbName, LOCAL_FIRST_DB_VERSION, {
            upgrade(db) {
              if (!db.objectStoreNames.contains('records')) {
                const recordStore = db.createObjectStore('records', { keyPath: 'key' });
                recordStore.createIndex('byResource', 'resource');
              }
              if (!db.objectStoreNames.contains('cursors')) {
                db.createObjectStore('cursors', { keyPath: 'resource' });
              }
              if (!db.objectStoreNames.contains('outbox')) {
                db.createObjectStore('outbox', { keyPath: 'id' });
              }
            },
          });
        } finally {
          if (options.indexedDB !== undefined && options.indexedDB !== originalGlobalIdb && typeof globalThis !== 'undefined') {
            if (originalGlobalIdb === undefined) {
              Reflect.deleteProperty(globalThis, 'indexedDB');
            } else {
              Object.defineProperty(globalThis, 'indexedDB', {
                configurable: true,
                value: originalGlobalIdb,
              });
            }
          }
        }
      })();

      let timer: ReturnType<typeof setTimeout> | undefined;
      dbPromise = Promise.race([
        openTask,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject(new ScopedIdbError('timeout', `Timed out opening ${dbName}`));
          }, timeoutMs);
        }),
      ]).finally(() => {
        if (timer !== undefined) clearTimeout(timer);
      });
    }
    return await dbPromise;
  };

  return {
    async loadSnapshot(): Promise<LocalFirstSnapshot> {
      const db = await getDb();
      const rawRecords = (await db.getAll('records')) as unknown[];
      const rawCursors = (await db.getAll('cursors')) as unknown[];
      const rawOutbox = (await db.getAll('outbox')) as unknown[];

      const records: Record<string, BaseRecord[]> = {};
      for (const item of rawRecords) {
        if (!isPlainObject(item) || typeof item['resource'] !== 'string' || !isPlainObject(item['data'])) continue;
        const resource = item['resource'];
        const list = records[resource] ?? [];
        list.push(cloneRecord(item['data']));
        records[resource] = list;
      }

      const cursors: Record<string, string> = {};
      for (const item of rawCursors) {
        if (!isPlainObject(item) || typeof item['resource'] !== 'string' || typeof item['cursor'] !== 'string') continue;
        cursors[item['resource']] = item['cursor'];
      }

      const outbox: LocalFirstOutboxRecord[] = [];
      for (const item of rawOutbox) {
        if (!isPlainObject(item) || typeof item['id'] !== 'string' || typeof item['resource'] !== 'string') continue;
        outbox.push(cloneRecord(item as unknown as LocalFirstOutboxRecord));
      }
      outbox.sort((a, b) => a.createdAt - b.createdAt);

      return { records, cursors, outbox };
    },
    async putRecords(resource: string, items: readonly BaseRecord[]): Promise<void> {
      if (items.length === 0) return;
      const db = await getDb();
      const tx = db.transaction('records', 'readwrite');
      const idKey = idKeyForResource(resource);
      for (const item of items) {
        const rawId = item[idKey];
        if (rawId === undefined || rawId === null) continue;
        const idText = String(rawId);
        const row: StoredRecordRow = {
          key: recordStorageKey(resource, idText),
          resource,
          id: idText,
          data: cloneRecord(item),
        };
        await tx.store.put(row);
      }
      await tx.done;
    },
    async deleteRecords(resource: string, ids: readonly (string | number)[]): Promise<void> {
      if (ids.length === 0) return;
      const db = await getDb();
      const tx = db.transaction('records', 'readwrite');
      for (const id of ids) {
        await tx.store.delete(recordStorageKey(resource, id));
      }
      await tx.done;
    },
    async setCursor(resource: string, cursor: string): Promise<void> {
      const db = await getDb();
      const row: StoredCursorRow = { resource, cursor };
      await db.put('cursors', row);
    },
    async putOutbox(entry: LocalFirstOutboxRecord): Promise<void> {
      const db = await getDb();
      await db.put('outbox', cloneRecord(entry));
    },
    async deleteOutbox(id: string): Promise<void> {
      const db = await getDb();
      await db.delete('outbox', id);
    },
    async clear(): Promise<void> {
      const current = dbPromise;
      dbPromise = null;
      if (current) {
        try {
          const db = await current;
          db.close();
        } catch {
          // 忽略关闭前的失败连接。
        }
      }
      if (typeof globalThis !== 'undefined' && 'indexedDB' in globalThis && factory === globalThis.indexedDB) {
        await deleteDB(dbName);
      }
    },
    close(): void {
      closed = true;
      const current = dbPromise;
      dbPromise = null;
      if (current) {
        void current.then((db) => db.close()).catch(() => {});
      }
    },
  };
}

/** 亚毫秒级内存副本与预计算全文检索索引。 */
export class LocalFirstReplicaIndex {
  readonly #records = new Map<string, Map<string, BaseRecord>>();
  readonly #searchIndex = new Map<string, Map<string, string>>();
  readonly #idKeyForResource: (resource: string) => string;

  constructor(idKeyForResource: (resource: string) => string = () => 'id') {
    this.#idKeyForResource = idKeyForResource;
  }

  hasResource(resource: string): boolean {
    return this.#records.has(resource);
  }

  resources(): string[] {
    return [...this.#records.keys()];
  }

  size(resource: string): number {
    return this.#records.get(resource)?.size ?? 0;
  }

  #ensureResource(resource: string): {
    bucket: Map<string, BaseRecord>;
    index: Map<string, string>;
  } {
    let bucket = this.#records.get(resource);
    let index = this.#searchIndex.get(resource);
    if (!bucket) {
      bucket = new Map();
      this.#records.set(resource, bucket);
    }
    if (!index) {
      index = new Map();
      this.#searchIndex.set(resource, index);
    }
    return { bucket, index };
  }

  upsertMany(resource: string, records: readonly BaseRecord[], searchFields?: readonly string[]): void {
    const { bucket, index } = this.#ensureResource(resource);
    const idKey = this.#idKeyForResource(resource);
    for (const record of records) {
      const rawId = record[idKey];
      if (rawId === undefined || rawId === null) continue;
      const idText = String(rawId);
      const copy = cloneRecord(record);
      bucket.set(idText, copy);
      index.set(idText, buildSearchText(copy, searchFields));
    }
  }

  replaceResource(resource: string, records: readonly BaseRecord[], searchFields?: readonly string[]): void {
    const bucket = new Map<string, BaseRecord>();
    const index = new Map<string, string>();
    const idKey = this.#idKeyForResource(resource);
    for (const record of records) {
      const rawId = record[idKey];
      if (rawId === undefined || rawId === null) continue;
      const idText = String(rawId);
      const copy = cloneRecord(record);
      bucket.set(idText, copy);
      index.set(idText, buildSearchText(copy, searchFields));
    }
    this.#records.set(resource, bucket);
    this.#searchIndex.set(resource, index);
  }

  deleteMany(resource: string, ids: readonly (string | number)[]): BaseRecord[] {
    const bucket = this.#records.get(resource);
    const index = this.#searchIndex.get(resource);
    if (!bucket) return [];
    const removed: BaseRecord[] = [];
    for (const id of ids) {
      const key = String(id);
      const prev = bucket.get(key);
      if (prev) {
        removed.push(cloneRecord(prev));
        bucket.delete(key);
        index?.delete(key);
      }
    }
    return removed;
  }

  getOne(resource: string, id: string | number): BaseRecord | undefined {
    const record = this.#records.get(resource)?.get(String(id));
    return record ? cloneRecord(record) : undefined;
  }

  getMany(resource: string, ids: readonly (string | number)[]): BaseRecord[] {
    const bucket = this.#records.get(resource);
    if (!bucket) return [];
    const out: BaseRecord[] = [];
    for (const id of ids) {
      const record = bucket.get(String(id));
      if (record) out.push(cloneRecord(record));
    }
    return out;
  }

  queryList<TData extends BaseRecord = BaseRecord>(params: GetListParams): GetListResult<TData> {
    const bucket = this.#records.get(params.resource);
    const index = this.#searchIndex.get(params.resource);
    if (!bucket || bucket.size === 0) {
      return { data: [], total: 0 };
    }

    const filters = params.filters ?? [];
    let quickQuery: string | null = null;
    const fieldFilters = filters.filter((filter) => {
      if (
        'field' in filter
        && filter.field === 'q'
        && filter.operator === 'contains'
        && typeof filter.value === 'string'
      ) {
        const trimmed = filter.value.trim().toLowerCase();
        if (trimmed.length > 0) quickQuery = trimmed;
        return false;
      }
      return true;
    });

    const idKey = this.#idKeyForResource(params.resource);
    const matched: BaseRecord[] = [];
    for (const [idText, record] of bucket) {
      if (quickQuery !== null) {
        const haystack = index?.get(idText) ?? '';
        if (!haystack.includes(quickQuery)) continue;
      }
      let pass = true;
      for (const filter of fieldFilters) {
        if (!matchClientFilter(record, filter)) {
          pass = false;
          break;
        }
      }
      if (pass) {
        matched.push(record);
      }
    }

    const sorters = params.sorters ?? [];
    if (sorters.length > 0) {
      sortRecords(matched, sorters);
    } else if (quickQuery !== null) {
      // 无显式排序时保持主键值稳定性，便于确定性翻页。
      sortRecords(matched, [{ field: idKey, order: 'asc' }]);
    }

    const total = matched.length;
    const mode = params.pagination?.mode ?? 'server';
    if (mode === 'off') {
      return {
        data: matched.map((item) => cloneRecord(item) as TData),
        total,
      };
    }

    const current = Math.max(1, params.pagination?.current ?? 1);
    const pageSize = Math.max(1, params.pagination?.pageSize ?? 10);
    const start = (current - 1) * pageSize;
    const page = matched.slice(start, start + pageSize);
    return {
      data: page.map((item) => cloneRecord(item) as TData),
      total,
    };
  }

  /** 面向 Command Palette 的跨资源全局检索（亚毫秒级预计算索引扫描）。 */
  searchGlobal(query: string, options: LocalFirstSearchOptions = {}): LocalFirstSearchHit[] {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    const tokens = trimmed.split(/\s+/u).filter(Boolean);
    const limit = Math.max(1, options.limit ?? 20);
    const targetResources = options.resources ?? [...this.#records.keys()];
    const hits: LocalFirstSearchHit[] = [];

    for (const resource of targetResources) {
      const bucket = this.#records.get(resource);
      const index = this.#searchIndex.get(resource);
      if (!bucket || !index) continue;
      const idKey = this.#idKeyForResource(resource);
      const configuredFields = options.fields?.[resource];

      for (const [idText, record] of bucket) {
        const haystack = index.get(idText) ?? '';
        let allTokensHit = true;
        for (const token of tokens) {
          if (!haystack.includes(token)) {
            allTokensHit = false;
            break;
          }
        }
        if (!allTokensHit) continue;

        let score = haystack.includes(trimmed) ? 10 : 5;
        const matchedFields: string[] = [];
        const keys = configuredFields ?? Object.keys(record);
        for (const key of keys) {
          const val = record[key];
          if (val === undefined || val === null) continue;
          const text = typeof val === 'string' ? val.toLowerCase() : String(val).toLowerCase();
          if (text === trimmed) {
            score += 20;
            matchedFields.push(key);
          } else if (text.startsWith(trimmed)) {
            score += 12;
            matchedFields.push(key);
          } else if (tokens.some((token) => text.includes(token))) {
            score += 4;
            matchedFields.push(key);
          }
        }

        const rawId = record[idKey];
        const normalizedId = typeof rawId === 'number' || typeof rawId === 'string' ? rawId : idText;
        hits.push({
          resource,
          id: normalizedId,
          record: cloneRecord(record),
          score,
          matchedFields,
        });
      }
    }

    hits.sort((a, b) => (b.score !== a.score ? b.score - a.score : compareValues(a.id, b.id)));
    return hits.slice(0, limit);
  }

  clear(): void {
    this.#records.clear();
    this.#searchIndex.clear();
  }
}
