import { describe, expect, test } from 'bun:test';
import { Type } from 'typebox';
import {
  SCOPED_DRAFT_WAL_PREFIX,
  SCOPED_IDB_CHANNEL_NAME,
  createScopedDraftStore,
  createScopedOutboxStore,
  defineDraftContract,
  defineOutboxContract,
  fnv1a64Hex,
  notifyExplicitLogout,
  notifyIdentityVerified,
  notifySessionExpired,
  readScopedOwnerRegistry,
  scopedActorDatabaseName,
  type BroadcastChannelLike,
  type BrowserStorageLike,
  type DraftPayloadCipher,
  type OutboxBannerMutation,
  type ScopedDatabaseEnvironment,
  type ScopedStorageIdentity,
} from './browser-storage';
import { defineCommand } from './command-contract';
import { HttpError, type CustomParams, type DataProvider } from './types';

// ---------------------------------------------------------------------------
// Deterministic In-Memory Browser Environment Harness (IDB + Storage + Channel)
// ---------------------------------------------------------------------------

class MemoryWebStorage implements BrowserStorageLike {
  private readonly map = new Map<string, string>();
  private quotaBytes: number;

  constructor(quotaBytes = 5 * 1024 * 1024) {
    this.quotaBytes = quotaBytes;
  }

  get length(): number {
    return this.map.size;
  }

  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    let total = value.length;
    for (const [existingKey, existingVal] of this.map) {
      if (existingKey !== key) total += existingVal.length;
    }
    if (total > this.quotaBytes) {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      throw err;
    }
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  keys(): string[] {
    return [...this.map.keys()];
  }
}

class MemoryBroadcastBus {
  private readonly peers = new Map<string, Set<MemoryBroadcastChannel>>();

  createChannel = (name: string): BroadcastChannelLike => {
    const channel = new MemoryBroadcastChannel(this, name);
    let group = this.peers.get(name);
    if (!group) {
      group = new Set();
      this.peers.set(name, group);
    }
    group.add(channel);
    return channel;
  };

  dispatch(sender: MemoryBroadcastChannel, name: string, data: unknown): void {
    const group = this.peers.get(name);
    if (!group) return;
    for (const peer of group) {
      if (peer !== sender && !peer.closed) {
        peer.onmessage?.({ data: structuredClone(data) });
      }
    }
  }

  remove(channel: MemoryBroadcastChannel, name: string): void {
    this.peers.get(name)?.delete(channel);
  }
}

class MemoryBroadcastChannel implements BroadcastChannelLike {
  onmessage: ((event: { readonly data: unknown }) => void) | null = null;
  closed = false;
  private readonly bus: MemoryBroadcastBus;
  private readonly name: string;

  constructor(bus: MemoryBroadcastBus, name: string) {
    this.bus = bus;
    this.name = name;
  }

  postMessage(message: unknown): void {
    if (this.closed) return;
    this.bus.dispatch(this, this.name, message);
  }

  close(): void {
    this.closed = true;
    this.bus.remove(this, this.name);
  }
}

interface FakeDatabaseRecord {
  version: number;
  readonly stores: Map<string, Map<string, unknown>>;
  readonly openHandles: Set<FakeIdbDatabase>;
}

interface FakeIdbControls {
  openDelayMs: number;
  putDelayMs: number;
  failNextPutWithQuota: boolean;
  dropNextPutSilently: boolean;
  lateOpenClosedCount: number;
  rawRecords(dbName: string, storeName: string): Map<string, unknown>;
  hasDatabase(dbName: string): boolean;
  openHandleCount(dbName: string): number;
}

class FakeObjectStoreList {
  private readonly stores: Map<string, Map<string, unknown>>;

  constructor(stores: Map<string, Map<string, unknown>>) {
    this.stores = stores;
  }

  get length(): number {
    return this.stores.size;
  }

  contains(name: string): boolean {
    return this.stores.has(name);
  }

  item(index: number): string | null {
    return [...this.stores.keys()][index] ?? null;
  }
}

class FakeIdbDatabase {
  readonly name: string;
  readonly version: number;
  readonly objectStoreNames: DOMStringList;
  onversionchange: ((this: IDBDatabase, ev: IDBVersionChangeEvent) => unknown) | null = null;
  onclose: ((this: IDBDatabase, ev: Event) => unknown) | null = null;
  closed = false;
  private readonly record: FakeDatabaseRecord;
  private readonly controls: FakeIdbControls;

  constructor(name: string, record: FakeDatabaseRecord, controls: FakeIdbControls) {
    this.name = name;
    this.version = record.version;
    this.record = record;
    this.controls = controls;
    this.objectStoreNames = new FakeObjectStoreList(record.stores) as unknown as DOMStringList;
    record.openHandles.add(this);
  }

  createObjectStore(name: string): IDBObjectStore {
    if (!this.record.stores.has(name)) {
      this.record.stores.set(name, new Map());
    }
    return {} as IDBObjectStore;
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    const wasTracked = this.record.openHandles.delete(this);
    if (wasTracked) {
      this.controls.lateOpenClosedCount += 1;
    }
  }

  transaction(storeNames: string | Iterable<string>, mode: IDBTransactionMode = 'readonly'): IDBTransaction {
    if (this.closed) {
      throw new Error('InvalidStateError: database connection is closed');
    }
    const targetName = typeof storeNames === 'string' ? storeNames : [...storeNames][0] ?? '';
    const map = this.record.stores.get(targetName);
    if (!map) {
      throw new Error(`NotFoundError: missing object store ${targetName}`);
    }

    const txObject: {
      error: DOMException | null;
      oncomplete: (() => void) | null;
      onabort: (() => void) | null;
      onerror: (() => void) | null;
      abort: () => void;
      objectStore: (name: string) => IDBObjectStore;
    } = {
      error: null,
      oncomplete: null,
      onabort: null,
      onerror: null,
      abort: () => {
        queueMicrotask(() => {
          txObject.onabort?.();
        });
      },
      objectStore: () => {
        const scheduleComplete = (req: { result: unknown; error: DOMException | null; onsuccess: (() => void) | null }, work: () => unknown, delayMs = 0) => {
          const run = () => {
            if (this.controls.dropNextPutSilently && mode === 'readwrite') {
              this.controls.dropNextPutSilently = false;
              txObject.onabort?.();
              return;
            }
            if (this.controls.failNextPutWithQuota && mode === 'readwrite') {
              this.controls.failNextPutWithQuota = false;
              const quotaErr = Object.assign(new Error('QuotaExceededError'), {
                name: 'QuotaExceededError',
                code: 22,
              }) as unknown as DOMException;
              req.error = quotaErr;
              txObject.error = quotaErr;
              txObject.onabort?.();
              return;
            }
            req.result = work();
            req.onsuccess?.();
            txObject.oncomplete?.();
          };
          if (delayMs > 0) setTimeout(run, delayMs);
          else queueMicrotask(run);
        };

        const store = {
          get: (key: string) => {
            const req = { result: undefined as unknown, error: null as DOMException | null, onsuccess: null as (() => void) | null };
            scheduleComplete(req, () => {
              const found = map.get(key);
              return found === undefined ? undefined : structuredClone(found);
            });
            return req as unknown as IDBRequest;
          },
          put: (value: unknown) => {
            if (mode !== 'readwrite') throw new Error('ReadOnlyError');
            const req = { result: undefined as unknown, error: null as DOMException | null, onsuccess: null as (() => void) | null };
            const recordKey = typeof value === 'object' && value !== null ? String(Reflect.get(value, 'key')) : '';
            const snapshot = structuredClone(value);
            scheduleComplete(
              req,
              () => {
                map.set(recordKey, snapshot);
                return recordKey;
              },
              this.controls.putDelayMs,
            );
            return req as unknown as IDBRequest;
          },
          delete: (key: string) => {
            if (mode !== 'readwrite') throw new Error('ReadOnlyError');
            const req = { result: undefined as unknown, error: null as DOMException | null, onsuccess: null as (() => void) | null };
            scheduleComplete(req, () => {
              map.delete(key);
              return undefined;
            });
            return req as unknown as IDBRequest;
          },
        };
        return store as unknown as IDBObjectStore;
      },
    };

    return txObject as unknown as IDBTransaction;
  }
}

function createFakeIndexedDb(existingDbs?: Map<string, FakeDatabaseRecord>): {
  readonly factory: IDBFactory;
  readonly controls: FakeIdbControls;
  readonly dbs: Map<string, FakeDatabaseRecord>;
} {
  const dbs = existingDbs ?? new Map<string, FakeDatabaseRecord>();

  const controls: FakeIdbControls = {
    openDelayMs: 0,
    putDelayMs: 0,
    failNextPutWithQuota: false,
    dropNextPutSilently: false,
    lateOpenClosedCount: 0,
    rawRecords(dbName: string, storeName: string): Map<string, unknown> {
      return dbs.get(dbName)?.stores.get(storeName) ?? new Map();
    },
    hasDatabase(dbName: string): boolean {
      return dbs.has(dbName);
    },
    openHandleCount(dbName: string): number {
      return dbs.get(dbName)?.openHandles.size ?? 0;
    },
  };

  const factory = {
    open(name: string, version = 1): IDBOpenDBRequest {
      const req = {
        result: undefined as unknown as IDBDatabase,
        error: null as DOMException | null,
        onupgradeneeded: null as ((ev: IDBVersionChangeEvent) => void) | null,
        onsuccess: null as ((ev: Event) => void) | null,
        onerror: null as ((ev: Event) => void) | null,
        onblocked: null as ((ev: IDBVersionChangeEvent) => void) | null,
      };

      const finishOpen = () => {
        let existing = dbs.get(name);
        const needsUpgrade = !existing || existing.version < version;
        if (!existing) {
          existing = {
            version,
            stores: new Map(),
            openHandles: new Set(),
          };
          dbs.set(name, existing);
        } else {
          existing.version = version;
        }
        const handle = new FakeIdbDatabase(name, existing, controls);
        req.result = handle as unknown as IDBDatabase;
        if (needsUpgrade) {
          req.onupgradeneeded?.({} as IDBVersionChangeEvent);
        }
        req.onsuccess?.({} as Event);
      };

      if (controls.openDelayMs > 0) setTimeout(finishOpen, controls.openDelayMs);
      else queueMicrotask(finishOpen);

      return req as unknown as IDBOpenDBRequest;
    },

    deleteDatabase(name: string): IDBOpenDBRequest {
      const req = {
        result: undefined,
        error: null as DOMException | null,
        onsuccess: null as ((ev: Event) => void) | null,
        onerror: null as ((ev: Event) => void) | null,
        onblocked: null as ((ev: IDBVersionChangeEvent) => void) | null,
      };

      queueMicrotask(() => {
        const existing = dbs.get(name);
        if (existing && existing.openHandles.size > 0) {
          for (const handle of [...existing.openHandles]) {
            handle.onversionchange?.call(
              handle as unknown as IDBDatabase,
              { newVersion: null, oldVersion: existing.version } as unknown as IDBVersionChangeEvent,
            );
          }
        }
        if (existing && existing.openHandles.size > 0) {
          req.onblocked?.({} as IDBVersionChangeEvent);
          return;
        }
        dbs.delete(name);
        req.onsuccess?.({} as Event);
      });

      return req as unknown as IDBOpenDBRequest;
    },

    async databases(): Promise<Array<{ name: string; version: number }>> {
      return [...dbs.entries()].map(([name, record]) => ({ name, version: record.version }));
    },
  };

  return { factory: factory as unknown as IDBFactory, controls, dbs };
}

function createTestHarness(initialNow = 1_700_000_000_000) {
  let clock = initialNow;
  const idb = createFakeIndexedDb();
  const localStorage = new MemoryWebStorage();
  const sessionStorage = new MemoryWebStorage();
  const bus = new MemoryBroadcastBus();

  const env: ScopedDatabaseEnvironment = {
    indexedDB: idb.factory,
    localStorage,
    sessionStorage,
    createBroadcastChannel: bus.createChannel,
    now: () => clock,
  };

  return {
    env,
    controls: idb.controls,
    localStorage,
    sessionStorage,
    bus,
    reloadTabEnv(): ScopedDatabaseEnvironment {
      for (const record of idb.dbs.values()) {
        for (const handle of [...record.openHandles]) {
          handle.close();
        }
      }
      const reloadedIdb = createFakeIndexedDb(idb.dbs);
      return {
        indexedDB: reloadedIdb.factory,
        localStorage,
        sessionStorage,
        createBroadcastChannel: bus.createChannel,
        now: () => clock,
      };
    },
    advanceTime(ms: number) {
      clock += ms;
    },
    now: () => clock,
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(encoded: string): Uint8Array {
  const binary = atob(encoded);
  const out = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    out[index] = binary.charCodeAt(index);
  }
  return out;
}

async function createWebCryptoAesCipher(keyId = 'session-key-1'): Promise<DraftPayloadCipher> {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
  return {
    keyId,
    async encrypt(plaintextUtf8: Uint8Array) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const buf = new ArrayBuffer(plaintextUtf8.byteLength);
      new Uint8Array(buf).set(plaintextUtf8);
      const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buf);
      return {
        ivBase64: bytesToBase64(iv),
        ciphertextBase64: bytesToBase64(new Uint8Array(cipherBuf)),
      };
    },
    async decrypt(encrypted) {
      if (encrypted.keyId !== keyId) {
        throw new Error('Mismatched encryption key ID');
      }
      const ivBytes = base64ToBytes(encrypted.ivBase64);
      const ivBuf = new ArrayBuffer(ivBytes.byteLength);
      new Uint8Array(ivBuf).set(ivBytes);

      const cipherBytes = base64ToBytes(encrypted.ciphertextBase64);
      const cipherBuf = new ArrayBuffer(cipherBytes.byteLength);
      new Uint8Array(cipherBuf).set(cipherBytes);

      const plainBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(ivBuf) },
        key,
        cipherBuf,
      );
      return new Uint8Array(plainBuf);
    },
  };
}

// ---------------------------------------------------------------------------
// Test Suite
// ---------------------------------------------------------------------------

describe('ScopedDraftStore — revision conflict detection, schema eviction, timeout & anti-resurrection', () => {
  const reportDraftSchema = Type.Object({
    summary: Type.String({ minLength: 1 }),
    pageNumber: Type.Integer({ minimum: 1 }),
    confirmed: Type.Boolean(),
  });

  const identityA: ScopedStorageIdentity = {
    tenantId: 'org-alpha',
    actorId: 'engineer-101',
    scope: 'ocr-page',
    entityId: 'task-9:page-3',
  };

  test('restores matching revision, flags conflict when server revision advances, and isolates actors', async () => {
    const harness = createTestHarness();
    const contract = defineDraftContract('qualification.ocrDraft', {
      schema: reportDraftSchema,
      ttlMs: 8 * 3600_000,
    });
    const store = createScopedDraftStore(contract, harness.env);

    expect(await store.read(identityA, 'rev-1')).toEqual({ status: 'missing' });

    const written = await store.write(identityA, 'rev-1', {
      summary: 'Corrected resistor tolerance +/-1%',
      pageNumber: 3,
      confirmed: false,
    });
    expect(written).toEqual({ ok: true, code: 'saved', savedAt: harness.now() });

    const restored = await store.read(identityA, 'rev-1');
    expect(restored).toEqual({
      status: 'restored',
      value: {
        summary: 'Corrected resistor tolerance +/-1%',
        pageNumber: 3,
        confirmed: false,
      },
      revision: 'rev-1',
      savedAt: harness.now(),
    });

    const conflict = await store.read(identityA, 'rev-2');
    expect(conflict).toEqual({
      status: 'conflict',
      value: {
        summary: 'Corrected resistor tolerance +/-1%',
        pageNumber: 3,
        confirmed: false,
      },
      draftRevision: 'rev-1',
      serverRevision: 'rev-2',
      savedAt: harness.now(),
    });

    // Another actor on the same tenant cannot see engineer-101's draft.
    const foreignRead = await store.read(
      { ...identityA, actorId: 'engineer-202' },
      'rev-1',
    );
    expect(foreignRead).toEqual({ status: 'missing' });
  });

  test('rejects undeclared properties on write and auto-evicts expired or schema-drifted records on read', async () => {
    const harness = createTestHarness();
    const v1Contract = defineDraftContract('fa.workRecordDraft', {
      schema: Type.Object({ note: Type.String() }),
      ttlMs: 60_000,
    });
    const v1Store = createScopedDraftStore(v1Contract, harness.env);

    const extraFieldPayload = { note: 'hello', injectedField: true } as unknown as { note: string };
    const invalidWrite = await v1Store.write(identityA, 'r1', extraFieldPayload);
    expect(invalidWrite).toEqual({ ok: false, code: 'invalid-payload' });

    expect(await v1Store.write(identityA, 'r1', { note: 'valid v1 draft' })).toMatchObject({
      ok: true,
      code: 'saved',
    });

    // Simulate frontend deployment upgrading schema to require `severity` while keeping contract name.
    const v2Contract = defineDraftContract('fa.workRecordDraft', {
      schema: Type.Object({ note: Type.String(), severity: Type.String() }),
      ttlMs: 60_000,
    });
    const v2Store = createScopedDraftStore(v2Contract, harness.env);
    expect(await v2Store.read(identityA, 'r1')).toEqual({ status: 'missing' });

    // Confirm the stale v1 entry was physically evicted from IndexedDB on read.
    const dbName = scopedActorDatabaseName(identityA.tenantId, identityA.actorId) ?? '';
    expect(harness.controls.rawRecords(dbName, 'drafts').size).toBe(0);

    // Verify TTL expiry eviction.
    await v2Store.write(identityA, 'r2', { note: 'fresh v2', severity: 'major' });
    harness.advanceTime(60_001);
    expect(await v2Store.read(identityA, 'r2')).toEqual({ status: 'missing' });
    expect(harness.controls.rawRecords(dbName, 'drafts').size).toBe(0);
  });

  test('enforces the open() timeout fuse and closes late-arriving zombie connections', async () => {
    const harness = createTestHarness();
    harness.controls.openDelayMs = 120;

    const contract = defineDraftContract('fa.timeoutTest', {
      schema: Type.Object({ body: Type.String() }),
      openTimeoutMs: 25,
      emergencyWal: false,
    });
    const store = createScopedDraftStore(contract, harness.env);

    const writeOutcome = await store.write(identityA, 'rev-1', { body: 'stalled open' });
    expect(writeOutcome).toEqual({ ok: false, code: 'timeout' });

    const readOutcome = await store.read(identityA, 'rev-1');
    expect(readOutcome).toEqual({ status: 'unavailable', reason: 'timeout' });

    // Wait for the late open() callbacks to fire and verify zombie handles were immediately closed.
    await new Promise((resolve) => setTimeout(resolve, 150));
    const dbName = scopedActorDatabaseName(identityA.tenantId, identityA.actorId) ?? '';
    expect(harness.controls.openHandleCount(dbName)).toBe(0);
    expect(harness.controls.lateOpenClosedCount).toBeGreaterThanOrEqual(2);
  });

  test('generation fence prevents a slow in-flight autosave from resurrecting a submitted draft', async () => {
    const harness = createTestHarness();
    harness.controls.putDelayMs = 40;

    const contract = defineDraftContract('fa.antiResurrection', {
      schema: Type.Object({ text: Type.String() }),
    });
    const store = createScopedDraftStore(contract, harness.env);

    // Queue first write so DB is already open, then race a delayed write against remove().
    await store.write(identityA, 'rev-1', { text: 'initial' });

    const slowAutosave = store.write(identityA, 'rev-1', { text: 'stale debounced autosave' });
    // User submits form right away and clears draft synchronously before slowAutosave finishes!
    const removed = await store.remove(identityA);
    const slowOutcome = await slowAutosave;

    expect(removed).toBe(true);
    expect(['saved', 'superseded']).toContain(slowOutcome.code);
    // Either slowAutosave finished before delete (and delete wiped it) or fence superseded it;
    // in BOTH cases, reading afterwards MUST return `missing`, never the stale autosave!
    expect(await store.read(identityA, 'rev-1')).toEqual({ status: 'missing' });

    // Also verify a pre-queued write skipped by generation fence returns `superseded`.
    harness.controls.openDelayMs = 50;
    const coldIdentity: ScopedStorageIdentity = {
      tenantId: 'org-beta',
      actorId: 'engineer-555',
      scope: 'report',
      entityId: 'case-77',
    };
    const pendingColdWrite = store.write(coldIdentity, 'rev-1', { text: 'queued while opening' });
    await store.remove(coldIdentity);
    expect(await pendingColdWrite).toEqual({ ok: false, code: 'superseded' });
    expect(await store.read(coldIdentity, 'rev-1')).toEqual({ status: 'missing' });
  });

  test('rescues an interrupted IndexedDB write from synchronous sessionStorage WAL after 401/refresh', async () => {
    const harness = createTestHarness();
    const contract = defineDraftContract('cq.walRescue', {
      schema: Type.Object({ ocrText: Type.String() }),
    });
    const store = createScopedDraftStore(contract, harness.env);

    // Simulate page unload / 401 redirect interrupting IndexedDB before its transaction completes.
    harness.controls.dropNextPutSilently = true;
    void store.write(identityA, 'rev-5', { ocrText: 'rescued before 401 redirect' });

    // WAL was written synchronously before any async IndexedDB boundary!
    const walKeys = harness.sessionStorage
      .keys()
      .filter((key) => key.startsWith(SCOPED_DRAFT_WAL_PREFIX));
    expect(walKeys.length).toBe(1);

    // Simulate fresh page load after 401 redirect sharing persisted IndexedDB disk + sessionStorage.
    const reloadedEnv = harness.reloadTabEnv();
    const freshTabStore = createScopedDraftStore(contract, reloadedEnv);
    const recovered = await freshTabStore.read(identityA, 'rev-5');
    expect(recovered).toEqual({
      status: 'restored',
      value: { ocrText: 'rescued before 401 redirect' },
      revision: 'rev-5',
      savedAt: harness.now(),
    });

    // WAL slot is automatically promoted into IndexedDB and removed from sessionStorage.
    expect(
      harness.sessionStorage.keys().filter((key) => key.startsWith(SCOPED_DRAFT_WAL_PREFIX)),
    ).toHaveLength(0);
    const dbName = scopedActorDatabaseName(identityA.tenantId, identityA.actorId) ?? '';
    expect(harness.controls.rawRecords(dbName, 'drafts').size).toBe(1);
  });

  test('encrypts sensitive drafts at rest with WebCrypto AES-GCM and disables plaintext WAL', async () => {
    const harness = createTestHarness();
    const cipherA = await createWebCryptoAesCipher('key-epoch-1');
    const contractA = defineDraftContract('im.encryptedDraft', {
      schema: Type.Object({ secretBody: Type.String() }),
      cipher: cipherA,
    });
    const storeA = createScopedDraftStore(contractA, harness.env);

    const saved = await storeA.write(identityA, 'rev-9', {
      secretBody: 'TOP-SECRET-COMPONENT-BATCH-9912',
    });
    expect(saved.ok).toBe(true);

    // Zero plaintext allowed in sessionStorage WAL when cipher is active.
    expect(harness.sessionStorage.keys()).toHaveLength(0);

    // Raw IndexedDB record must contain ciphertext only, never the plaintext secret.
    const dbName = scopedActorDatabaseName(identityA.tenantId, identityA.actorId) ?? '';
    const rawJson = JSON.stringify([...harness.controls.rawRecords(dbName, 'drafts').values()]);
    expect(rawJson).not.toContain('TOP-SECRET-COMPONENT-BATCH-9912');
    expect(rawJson).toContain('"kind":"encrypted"');

    // Reading with the matching cipher decrypts cleanly.
    expect(await storeA.read(identityA, 'rev-9')).toMatchObject({
      status: 'restored',
      value: { secretBody: 'TOP-SECRET-COMPONENT-BATCH-9912' },
    });

    // Reading with a rotated/wrong session key reports `cipher-failed` without crashing.
    const cipherB = await createWebCryptoAesCipher('key-epoch-2');
    const storeWrongKey = createScopedDraftStore(
      defineDraftContract('im.encryptedDraft', {
        schema: Type.Object({ secretBody: Type.String() }),
        cipher: cipherB,
      }),
      harness.env,
    );
    expect(await storeWrongKey.read(identityA, 'rev-9')).toEqual({
      status: 'unavailable',
      reason: 'cipher-failed',
    });
  });
});

describe('ScopedOutboxStore — defineCommand idempotent replay & OfflineSyncBanner integration', () => {
  const recordSampleCommand = defineCommand('RecordExperiment', {
    url: '/api/qualifications/:id/records',
    method: 'post',
    input: Type.Object({
      id: Type.String({ minLength: 1 }),
      measuredValue: Type.String({ minLength: 1 }),
    }),
    output: Type.Object({
      recordId: Type.String(),
      accepted: Type.Boolean(),
    }),
    diagnostics: {
      safe: {
        INSTRUMENT_CALIBRATION_EXPIRED: 'Selected instrument calibration has expired.',
      },
    },
  });

  const outboxContract = defineOutboxContract('qualification.outbox', {
    commands: {
      recordSample: recordSampleCommand,
    },
    maxEntries: 5,
  });

  const identity: ScopedStorageIdentity = {
    tenantId: 'lab-1',
    actorId: 'operator-7',
    scope: 'qualifications',
    entityId: 'task-42',
  };

  test('deduplicates by idempotencyKey, projects OfflineSyncBanner props, and forwards Idempotency-Key header', async () => {
    const harness = createTestHarness();
    const outbox = createScopedOutboxStore(outboxContract, harness.env);

    const first = await outbox.enqueue(identity, {
      command: 'recordSample',
      idempotencyKey: 'txn-001',
      payload: { id: 'task-42', measuredValue: '12.4mA' },
      resource: 'analysis-records',
      action: 'update',
    });
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.deduplicated).toBe(false);

    // Re-enqueueing the same idempotencyKey updates in place instead of duplicating.
    const duplicate = await outbox.enqueue(identity, {
      command: 'recordSample',
      idempotencyKey: 'txn-001',
      payload: { id: 'task-42', measuredValue: '12.5mA' },
      resource: 'analysis-records',
      action: 'update',
    });
    expect(duplicate).toMatchObject({
      ok: true,
      deduplicated: true,
      entry: { payload: { id: 'task-42', measuredValue: '12.5mA' } },
    });

    await outbox.enqueue(identity, {
      command: 'recordSample',
      idempotencyKey: 'txn-002',
      payload: { id: 'task-42', measuredValue: '12.8mA' },
      resource: 'analysis-records',
      action: 'update',
    });

    const queued = await outbox.list(identity);
    expect(queued).toHaveLength(2);

    // Direct structural check against OfflineSyncBanner's PendingMutation interface.
    const bannerItems: OutboxBannerMutation[] = outbox.toBannerMutations(queued);
    expect(bannerItems).toEqual([
      {
        id: 'recordSample:txn-001',
        action: 'update',
        resource: 'analysis-records',
        timestamp: new Date(harness.now()).toISOString(),
        status: 'pending',
      },
      {
        id: 'recordSample:txn-002',
        action: 'update',
        resource: 'analysis-records',
        timestamp: new Date(harness.now()).toISOString(),
        status: 'pending',
      },
    ]);

    const capturedRequests: CustomParams[] = [];
    const syncedPayloads: unknown[] = [];
    const provider: DataProvider = {
      getApiUrl: () => 'http://test.local',
      getList: async () => { throw new Error('unused'); },
      getOne: async () => { throw new Error('unused'); },
      create: async () => { throw new Error('unused'); },
      update: async () => { throw new Error('unused'); },
      deleteOne: async () => { throw new Error('unused'); },
      custom: async (params) => {
        capturedRequests.push(params);
        if (params.headers?.['Idempotency-Key'] === 'txn-002') {
          throw new HttpError('RAW internal stack trace', 409, undefined, {
            code: 'INSTRUMENT_CALIBRATION_EXPIRED',
          });
        }
        return { data: { recordId: 'rec-1', accepted: true } };
      },
    };

    const summary = await outbox.replay(identity, provider, {
      onSynced: (_entry, data) => {
        syncedPayloads.push(data);
      },
    });

    expect(capturedRequests).toHaveLength(2);
    expect(capturedRequests[0]?.headers).toEqual({ 'Idempotency-Key': 'txn-001' });
    expect(capturedRequests[0]?.meta).toEqual({ idempotencyKey: 'txn-001' });
    expect(syncedPayloads).toEqual([{ recordId: 'rec-1', accepted: true }]);

    expect(summary.syncedIds).toEqual(['recordSample:txn-001']);
    expect(summary.failedIds).toEqual(['recordSample:txn-002']);
    expect(summary.abortedReason).toBe('none');
    expect(summary.remaining).toHaveLength(1);
    expect(summary.remaining[0]).toMatchObject({
      id: 'recordSample:txn-002',
      status: 'failed',
      retryable: false,
      errorCode: 'INSTRUMENT_CALIBRATION_EXPIRED',
      lastError: 'Selected instrument calibration has expired.',
    });

    // OfflineSyncBanner receives the safe declarative diagnostic message, never the raw stack trace.
    const postReplayBanner = outbox.toBannerMutations(summary.remaining);
    expect(postReplayBanner[0]?.error).toBe('Selected instrument calibration has expired.');
  });

  test('preserves pending mutations on 401 session-expired and halts ordered replay on 503', async () => {
    const harness = createTestHarness();
    const outbox = createScopedOutboxStore(outboxContract, harness.env);

    await outbox.enqueue(identity, {
      command: 'recordSample',
      idempotencyKey: 'txn-a',
      payload: { id: 'task-42', measuredValue: '1.1V' },
    });
    await outbox.enqueue(identity, {
      command: 'recordSample',
      idempotencyKey: 'txn-b',
      payload: { id: 'task-42', measuredValue: '1.2V' },
    });

    let responseStatus = 401;
    const provider: DataProvider = {
      getApiUrl: () => 'http://test.local',
      getList: async () => { throw new Error('unused'); },
      getOne: async () => { throw new Error('unused'); },
      create: async () => { throw new Error('unused'); },
      update: async () => { throw new Error('unused'); },
      deleteOne: async () => { throw new Error('unused'); },
      custom: async () => {
        throw new HttpError('Unauthorized', responseStatus);
      },
    };

    const expiredRun = await outbox.replay(identity, provider);
    expect(expiredRun.abortedReason).toBe('session-expired');
    expect(expiredRun.remaining).toHaveLength(2);
    expect(expiredRun.remaining[0]?.status).toBe('pending');
    expect(expiredRun.remaining[1]?.status).toBe('pending');

    responseStatus = 503;
    const transientRun = await outbox.replay(identity, provider);
    expect(transientRun.abortedReason).toBe('transient-error');
    expect(transientRun.failedIds).toEqual(['recordSample:txn-a']);
    // Second dependent mutation was NOT dispatched out-of-order after first failed transiently.
    expect(transientRun.remaining[0]?.status).toBe('failed');
    expect(transientRun.remaining[0]?.retryable).toBe(true);
    expect(transientRun.remaining[1]?.status).toBe('pending');
    expect(transientRun.remaining[1]?.attempts).toBe(0);
  });
});

describe('3-Trigger Auth Wipe & Shared-Terminal Multi-Tab Lifecycle', () => {
  const draftSchema = Type.Object({ content: Type.String() });

  test('401 preserves preserve-until-ttl drafts, wipes wipe-immediately stores, and purges foreign actors on login', async () => {
    const harness = createTestHarness();

    const recoverableContract = defineDraftContract('app.recoverableDraft', {
      schema: draftSchema,
      onSessionExpiry: 'preserve-until-ttl',
      ttlMs: 3600_000,
    });
    const classifiedContract = defineDraftContract('app.classifiedScratch', {
      schema: draftSchema,
      onSessionExpiry: 'wipe-immediately',
      ttlMs: 3600_000,
    });

    const recoverableStore = createScopedDraftStore(recoverableContract, harness.env);
    const classifiedStore = createScopedDraftStore(classifiedContract, harness.env);

    const aliceRecoverable: ScopedStorageIdentity = {
      tenantId: 't1',
      actorId: 'alice',
      scope: 'report',
      entityId: 'doc-1',
    };
    const bobClassified: ScopedStorageIdentity = {
      tenantId: 't1',
      actorId: 'bob',
      scope: 'secret',
      entityId: 'doc-2',
    };

    await recoverableStore.write(aliceRecoverable, 'v1', { content: 'Alice 30-min work' });
    await classifiedStore.write(bobClassified, 'v1', { content: 'Bob classified buffer' });

    const aliceDb = scopedActorDatabaseName('t1', 'alice') ?? '';
    const bobDb = scopedActorDatabaseName('t1', 'bob') ?? '';
    expect(harness.controls.hasDatabase(aliceDb)).toBe(true);
    expect(harness.controls.hasDatabase(bobDb)).toBe(true);

    // Trigger 2: 401 session expiry wipes `wipe-immediately` (bobDb) while preserving Alice's recoverable DB.
    const expiredWiped = await notifySessionExpired('t1', harness.env);
    expect(expiredWiped).toEqual([bobDb]);
    expect(harness.controls.hasDatabase(bobDb)).toBe(false);
    expect(harness.controls.hasDatabase(aliceDb)).toBe(true);

    // Same actor ('alice') logs back in -> her recoverable draft is intact!
    await notifyIdentityVerified('t1', 'alice', harness.env);
    expect(await recoverableStore.read(aliceRecoverable, 'v1')).toMatchObject({
      status: 'restored',
      value: { content: 'Alice 30-min work' },
    });

    // Trigger 3: A DIFFERENT operator ('charlie') logs into the shared workstation -> Alice's DB is immediately purged!
    const foreignPurged = await notifyIdentityVerified('t1', 'charlie', harness.env);
    expect(foreignPurged).toEqual([aliceDb]);
    expect(harness.controls.hasDatabase(aliceDb)).toBe(false);
    expect(await recoverableStore.read(aliceRecoverable, 'v1')).toEqual({ status: 'missing' });
  });

  test('explicit logout broadcasts handle release across sibling tabs and physically deletes actor DB + WAL', async () => {
    const harness = createTestHarness();
    const contract = defineDraftContract('app.multiTabDraft', { schema: draftSchema });

    // Tab 1 writes a draft and holds an open IDBDatabase connection.
    const tab1Store = createScopedDraftStore(contract, harness.env);
    const identity: ScopedStorageIdentity = {
      tenantId: 't1',
      actorId: 'operator-99',
      scope: 'form',
      entityId: 'item-1',
    };
    await tab1Store.write(identity, 'v1', { content: 'open across two tabs' });

    // Simulate a second browser tab holding its own BroadcastChannel listener & open IDB connection.
    const dbName = scopedActorDatabaseName('t1', 'operator-99') ?? '';
    const tab2IdbEnv: ScopedDatabaseEnvironment = {
      indexedDB: harness.env.indexedDB,
      localStorage: harness.localStorage,
      sessionStorage: new MemoryWebStorage(),
      createBroadcastChannel: harness.bus.createChannel,
      now: harness.now,
    };
    const tab2Channel = harness.bus.createChannel(SCOPED_IDB_CHANNEL_NAME);
    let tab2ReceivedCloseSignal = false;
    tab2Channel.onmessage = (event) => {
      if (typeof event.data === 'object' && event.data !== null && Reflect.get(event.data, 'dbName') === dbName) {
        tab2ReceivedCloseSignal = true;
      }
    };

    expect(harness.controls.openHandleCount(dbName)).toBe(1);

    // Trigger 1: Explicit logout from Tab 2 closes Tab 1's handle via BroadcastChannel and deletes the DB cleanly!
    const wiped = await notifyExplicitLogout('t1', 'operator-99', tab2IdbEnv);
    expect(tab2ReceivedCloseSignal).toBe(true);
    expect(wiped).toEqual([dbName]);
    expect(harness.controls.hasDatabase(dbName)).toBe(false);
    expect(readScopedOwnerRegistry(harness.localStorage)).toEqual([]);

    tab2Channel.close();
  });

  test('fnv1a64Hex hashes UTF-8 octets per standard 64-bit FNV-1a vectors including multi-byte CJK and Emoji', () => {
    expect(fnv1a64Hex('')).toBe('cbf29ce484222325');
    expect(fnv1a64Hex('foobar')).toBe('85944171f73967e8');
    // UTF-8 encoding of "🚀" is [0xF0, 0x9F, 0x9A, 0x80]
    const rocketBytes = new TextEncoder().encode('🚀');
    let expected = 0xcbf29ce484222325n;
    for (const byte of rocketBytes) {
      expected ^= BigInt(byte);
      expected = (expected * 0x100000001b3n) & 0xffffffffffffffffn;
    }
    expect(fnv1a64Hex('🚀')).toBe(expected.toString(16).padStart(16, '0'));
    expect(scopedActorDatabaseName('租户A', '操作员🚀')).not.toBe(scopedActorDatabaseName('租户B', '操作员🚀'));
  });
});
