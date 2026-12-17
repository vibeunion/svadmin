import type { TObject, TSchema } from 'typebox';
import {
  SCOPED_OUTBOX_WAL_PREFIX,
  registerScopedDatabaseOwner,
  type SessionExpiryWipePolicy,
} from './browser-storage-lifecycle';
import {
  executeCommand,
  parseCommandInput,
  type CommandContract,
  type CommandInput,
} from './command-contract';
import {
  DEFAULT_IDB_OPEN_TIMEOUT_MS,
  getScopedDatabaseCoordinator,
  isValidScopeToken,
  resolveScopedEnvironment,
  validateScopedIdentity,
  type ScopedDatabaseEnvironment,
  type ScopedStorageIdentity,
} from './idb-engine';
import { snapshotPlainData } from './plain-data';
import {
  isPlainRecord,
  isStoredPayloadBox,
  isValidPayloadCipher,
  openPayloadBox,
  readEmergencyWalSlot,
  removeEmergencyWalSlot,
  sealPayloadBox,
  writeEmergencyWalSlot,
  type DraftPayloadCipher,
  type StoredPayloadBox,
} from './scoped-storage-box';
import type { DataProvider } from './types';
import { HttpError } from './types';

export const DEFAULT_OUTBOX_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const DEFAULT_OUTBOX_MAX_ENTRIES = 100;
export const DEFAULT_OUTBOX_WAL_MAX_BYTES = 32_768;
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:~-]{1,128}$/;

export type ScopedOutboxStatus = 'pending' | 'syncing' | 'failed' | 'synced';

/**
 * Direct structural match for `@svadmin/ui` `OfflineSyncBanner.svelte`'s `PendingMutation` prop,
 * enabling zero-adapter binding (`<OfflineSyncBanner pendingMutations={bannerItems} ... />`).
 */
export interface OutboxBannerMutation {
  readonly id: string;
  readonly action: string;
  readonly resource: string;
  readonly timestamp: string;
  readonly status: ScopedOutboxStatus;
  readonly error?: string;
}

export interface ScopedOutboxEntry {
  readonly id: string;
  readonly idempotencyKey: string;
  readonly commandName: string;
  readonly action: string;
  readonly resource: string;
  readonly payload: Record<string, unknown>;
  readonly status: ScopedOutboxStatus;
  readonly retryable: boolean;
  readonly attempts: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly errorCode: string | null;
  readonly lastError: string | null;
}

export type OutboxCommandMap = Readonly<Record<string, CommandContract>>;

export interface OutboxContractOptions<TCommands extends OutboxCommandMap> {
  readonly commands: TCommands;
  readonly maxEntries?: number | undefined;
  readonly ttlMs?: number | undefined;
  readonly openTimeoutMs?: number | undefined;
  readonly onSessionExpiry?: SessionExpiryWipePolicy | undefined;
  readonly emergencyWal?: false | { readonly maxBytes?: number | undefined } | undefined;
  readonly cipher?: DraftPayloadCipher | undefined;
}

const outboxBrand: unique symbol = Symbol('OutboxContract');

export interface OutboxContract<TCommands extends OutboxCommandMap = OutboxCommandMap> {
  readonly name: string;
  readonly [outboxBrand]: TCommands;
}

interface ResolvedOutboxDefinition {
  readonly name: string;
  readonly commands: OutboxCommandMap;
  readonly maxEntries: number;
  readonly ttlMs: number;
  readonly openTimeoutMs: number;
  readonly onSessionExpiry: SessionExpiryWipePolicy;
  readonly walMaxBytes: number;
  readonly cipher: DraftPayloadCipher | undefined;
}

const outboxDefinitions = new WeakMap<OutboxContract, ResolvedOutboxDefinition>();

function invalidOutboxContract(): never {
  throw new HttpError('Invalid outbox contract', 400, undefined, {
    code: 'INVALID_OUTBOX_CONTRACT',
  });
}

export function defineOutboxContract<TCommands extends OutboxCommandMap>(
  name: string,
  options: OutboxContractOptions<TCommands>,
): OutboxContract<TCommands> {
  if (
    !isValidScopeToken(name, 128)
    || typeof options !== 'object'
    || options === null
    || !isPlainRecord(options.commands)
  ) {
    return invalidOutboxContract();
  }
  const commandEntries = Object.entries(options.commands);
  if (commandEntries.length === 0) return invalidOutboxContract();
  for (const [alias, cmd] of commandEntries) {
    if (!isValidScopeToken(alias, 128) || typeof cmd !== 'object' || cmd === null) {
      return invalidOutboxContract();
    }
  }

  const maxEntries = options.maxEntries ?? DEFAULT_OUTBOX_MAX_ENTRIES;
  const ttlMs = options.ttlMs ?? DEFAULT_OUTBOX_TTL_MS;
  const openTimeoutMs = options.openTimeoutMs ?? DEFAULT_IDB_OPEN_TIMEOUT_MS;
  const onSessionExpiry = options.onSessionExpiry ?? 'preserve-until-ttl';
  if (
    !Number.isInteger(maxEntries)
    || maxEntries < 1
    || maxEntries > 1000
    || !Number.isFinite(ttlMs)
    || ttlMs <= 0
    || !Number.isFinite(openTimeoutMs)
    || openTimeoutMs <= 0
    || (onSessionExpiry !== 'preserve-until-ttl' && onSessionExpiry !== 'wipe-immediately')
  ) {
    return invalidOutboxContract();
  }

  let walMaxBytes = DEFAULT_OUTBOX_WAL_MAX_BYTES;
  if (options.emergencyWal === false || options.cipher !== undefined) {
    walMaxBytes = 0;
  } else if (options.emergencyWal?.maxBytes !== undefined) {
    if (!Number.isFinite(options.emergencyWal.maxBytes) || options.emergencyWal.maxBytes < 0) {
      return invalidOutboxContract();
    }
    walMaxBytes = Math.floor(options.emergencyWal.maxBytes);
  }

  if (options.cipher !== undefined && !isValidPayloadCipher(options.cipher)) {
    return invalidOutboxContract();
  }

  const contract: OutboxContract<TCommands> = Object.freeze({
    name,
    [outboxBrand]: options.commands,
  });
  outboxDefinitions.set(contract, {
    name,
    commands: Object.freeze({ ...options.commands }),
    maxEntries,
    ttlMs,
    openTimeoutMs,
    onSessionExpiry,
    walMaxBytes,
    cipher: options.cipher,
  });
  return contract;
}

function getOutboxDefinition(contract: OutboxContract): ResolvedOutboxDefinition {
  const definition = outboxDefinitions.get(contract);
  if (!definition) return invalidOutboxContract();
  return definition;
}

type CommandInputFor<TCmd> = TCmd extends CommandContract<infer I, TSchema>
  ? CommandInput<I>
  : Record<string, unknown>;

export interface EnqueueOutboxRequest<
  TCommands extends OutboxCommandMap,
  TKey extends keyof TCommands & string,
> {
  readonly command: TKey;
  readonly idempotencyKey: string;
  readonly payload: CommandInputFor<TCommands[TKey]>;
  readonly resource?: string | undefined;
  readonly action?: string | undefined;
}

export type EnqueueOutboxResult =
  | { readonly ok: true; readonly deduplicated: boolean; readonly entry: ScopedOutboxEntry }
  | {
      readonly ok: false;
      readonly code:
        | 'invalid-identity'
        | 'invalid-idempotency-key'
        | 'unknown-command'
        | 'invalid-payload'
        | 'queue-full'
        | 'cipher-failed'
        | 'unavailable';
    };

export interface ReplayOutboxOptions {
  /** Replay only a specific mutation ID (binds directly to `OfflineSyncBanner`'s `onretry`). */
  readonly mutationId?: string | undefined;
  /** Stop sequential FIFO replay when a transient network/5xx error occurs (default: `true`). */
  readonly stopOnTransientError?: boolean | undefined;
  /** Invoked whenever queue state transitions so reactive UI banners stay live. */
  readonly onProgress?: ((entries: readonly ScopedOutboxEntry[]) => void) | undefined;
  /** Invoked after each committed command so callers can invalidate owned queries. */
  readonly onSynced?: ((entry: ScopedOutboxEntry, data: unknown) => void | Promise<void>) | undefined;
}

export interface ReplayOutboxSummary {
  readonly syncedIds: readonly string[];
  readonly failedIds: readonly string[];
  readonly remaining: readonly ScopedOutboxEntry[];
  readonly abortedReason: 'none' | 'session-expired' | 'transient-error';
}

export interface ScopedOutboxStore<TCommands extends OutboxCommandMap> {
  list(identity: ScopedStorageIdentity): Promise<readonly ScopedOutboxEntry[]>;
  enqueue<TKey extends keyof TCommands & string>(
    identity: ScopedStorageIdentity,
    request: EnqueueOutboxRequest<TCommands, TKey>,
  ): Promise<EnqueueOutboxResult>;
  discard(identity: ScopedStorageIdentity, mutationId: string): Promise<boolean>;
  clear(identity: ScopedStorageIdentity): Promise<boolean>;
  replay(
    identity: ScopedStorageIdentity,
    provider: DataProvider,
    options?: ReplayOutboxOptions,
  ): Promise<ReplayOutboxSummary>;
  toBannerMutations(entries: readonly ScopedOutboxEntry[]): OutboxBannerMutation[];
}

interface StoredOutboxEnvelope {
  readonly key: string;
  readonly version: 1;
  readonly contractName: string;
  readonly tenantKey: string;
  readonly actorId: string;
  readonly scope: string;
  readonly entityId: string;
  readonly seq: number;
  readonly updatedAt: number;
  readonly expiresAt: number;
  readonly box: StoredPayloadBox;
}

function isStoredOutboxEnvelope(candidate: unknown): candidate is StoredOutboxEnvelope {
  if (!isPlainRecord(candidate)) return false;
  return (
    candidate['version'] === 1
    && typeof candidate['key'] === 'string'
    && typeof candidate['contractName'] === 'string'
    && typeof candidate['tenantKey'] === 'string'
    && typeof candidate['actorId'] === 'string'
    && typeof candidate['scope'] === 'string'
    && typeof candidate['entityId'] === 'string'
    && typeof candidate['seq'] === 'number'
    && typeof candidate['updatedAt'] === 'number'
    && typeof candidate['expiresAt'] === 'number'
    && isStoredPayloadBox(candidate['box'])
  );
}

function parseOutboxEntry(
  candidate: unknown,
  commands: OutboxCommandMap,
  now: number,
  ttlMs: number,
): ScopedOutboxEntry | null {
  if (!isPlainRecord(candidate)) return null;
  const id = candidate['id'];
  const idempotencyKey = candidate['idempotencyKey'];
  const commandName = candidate['commandName'];
  const action = candidate['action'];
  const resource = candidate['resource'];
  const payload = candidate['payload'];
  const status = candidate['status'];
  const retryable = candidate['retryable'];
  const attempts = candidate['attempts'];
  const createdAt = candidate['createdAt'];
  const updatedAt = candidate['updatedAt'];
  const errorCode = candidate['errorCode'];
  const lastError = candidate['lastError'];

  if (
    typeof id !== 'string'
    || typeof idempotencyKey !== 'string'
    || !IDEMPOTENCY_KEY_PATTERN.test(idempotencyKey)
    || typeof commandName !== 'string'
    || !Object.hasOwn(commands, commandName)
    || typeof action !== 'string'
    || typeof resource !== 'string'
    || !isPlainRecord(payload)
    || (status !== 'pending' && status !== 'syncing' && status !== 'failed' && status !== 'synced')
    || typeof retryable !== 'boolean'
    || typeof attempts !== 'number'
    || !Number.isInteger(attempts)
    || attempts < 0
    || typeof createdAt !== 'number'
    || !Number.isFinite(createdAt)
    || typeof updatedAt !== 'number'
    || !Number.isFinite(updatedAt)
    || now - createdAt > ttlMs
    || (errorCode !== null && typeof errorCode !== 'string')
    || (lastError !== null && typeof lastError !== 'string')
  ) {
    return null;
  }

  const command = commands[commandName];
  if (!command) return null;
  try {
    const validatedPayload = parseCommandInput(command, payload);
    const normalizedStatus: ScopedOutboxStatus = status === 'syncing' ? 'pending' : status;
    return Object.freeze({
      id,
      idempotencyKey,
      commandName,
      action,
      resource,
      payload: validatedPayload,
      status: normalizedStatus,
      retryable,
      attempts,
      createdAt,
      updatedAt,
      errorCode,
      lastError,
    });
  } catch {
    return null;
  }
}

function classifyReplayFailure(error: unknown): {
  readonly sessionExpired: boolean;
  readonly retryable: boolean;
  readonly errorCode: string;
  readonly message: string;
} {
  if (typeof error === 'object' && error !== null) {
    const status: unknown = Reflect.get(error, 'statusCode');
    const code: unknown = Reflect.get(error, 'code');
    const message: unknown = Reflect.get(error, 'message');
    const safeCode = typeof code === 'string' && code.length > 0 ? code : 'COMMAND_FAILED';
    const safeMsg = typeof message === 'string' && message.length > 0
      ? message
      : 'Command execution failed';

    if (status === 401) {
      return { sessionExpired: true, retryable: true, errorCode: safeCode, message: safeMsg };
    }
    if (
      typeof status === 'number'
      && status >= 400
      && status < 500
      && status !== 408
      && status !== 429
    ) {
      return { sessionExpired: false, retryable: false, errorCode: safeCode, message: safeMsg };
    }
    return { sessionExpired: false, retryable: true, errorCode: safeCode, message: safeMsg };
  }
  return {
    sessionExpired: false,
    retryable: true,
    errorCode: 'NETWORK_ERROR',
    message: 'Network unavailable; mutation remains queued for retry',
  };
}

function outboxWalKey(dbName: string, fullKey: string): string {
  return `${SCOPED_OUTBOX_WAL_PREFIX}${dbName}:${fullKey}`;
}

export function createScopedOutboxStore<TCommands extends OutboxCommandMap>(
  contract: OutboxContract<TCommands>,
  env?: ScopedDatabaseEnvironment,
): ScopedOutboxStore<TCommands> {
  const definition = getOutboxDefinition(contract);
  let nextSeq = 0;

  function fullKeyFor(validated: NonNullable<ReturnType<typeof validateScopedIdentity>>): string {
    return `${definition.name}:${validated.recordKey}`;
  }

  async function readEntriesInternal(
    validated: NonNullable<ReturnType<typeof validateScopedIdentity>>,
  ): Promise<ScopedOutboxEntry[]> {
    const resolvedEnv = resolveScopedEnvironment(env);
    const now = resolvedEnv.now();
    const fullKey = fullKeyFor(validated);
    const walKey = outboxWalKey(validated.dbName, fullKey);
    const walEnvelope = readEmergencyWalSlot(
      resolvedEnv.localStorage,
      walKey,
      isStoredOutboxEnvelope,
    );
    const handle = getScopedDatabaseCoordinator(validated.dbName, env);

    let idbEnvelope: StoredOutboxEnvelope | null = null;
    if (handle.coordinator) {
      try {
        const outcome = await handle.coordinator.transact<unknown>({
          storeName: 'outbox',
          mode: 'readonly',
          openTimeoutMs: definition.openTimeoutMs,
          operation: (store) => store.get(fullKey),
        });
        if (!outcome.superseded && outcome.value !== undefined && isStoredOutboxEnvelope(outcome.value)) {
          idbEnvelope = outcome.value;
        }
      } catch {
        // Fall back to WAL if IndexedDB read failed transiently.
      }
    }

    let chosen: StoredOutboxEnvelope | null = idbEnvelope;
    if (walEnvelope !== null) {
      if (
        chosen === null
        || walEnvelope.updatedAt > chosen.updatedAt
        || (walEnvelope.updatedAt === chosen.updatedAt && walEnvelope.seq > chosen.seq)
      ) {
        chosen = walEnvelope;
      } else {
        removeEmergencyWalSlot(
          resolvedEnv.localStorage,
          walKey,
          isStoredOutboxEnvelope,
          walEnvelope.seq,
        );
      }
    }

    if (!chosen || chosen.expiresAt <= now || chosen.key !== fullKey) return [];

    const opened = await openPayloadBox(chosen.box, definition.cipher);
    if (!opened.ok || !Array.isArray(opened.data)) return [];

    const entries: ScopedOutboxEntry[] = [];
    for (const item of opened.data) {
      const parsed = parseOutboxEntry(item, definition.commands, now, definition.ttlMs);
      if (parsed) entries.push(parsed);
    }
    return entries.sort((left, right) => left.createdAt - right.createdAt);
  }

  async function persistEntriesInternal(
    identity: ScopedStorageIdentity,
    validated: NonNullable<ReturnType<typeof validateScopedIdentity>>,
    entries: readonly ScopedOutboxEntry[],
  ): Promise<'saved' | 'cipher-failed' | 'unavailable'> {
    const resolvedEnv = resolveScopedEnvironment(env);
    const fullKey = fullKeyFor(validated);
    const walKey = outboxWalKey(validated.dbName, fullKey);
    const handle = getScopedDatabaseCoordinator(validated.dbName, env);

    if (entries.length === 0) {
      removeEmergencyWalSlot(resolvedEnv.localStorage, walKey, isStoredOutboxEnvelope);
      if (!handle.coordinator) return 'saved';
      handle.coordinator.bumpGeneration('outbox', fullKey);
      try {
        await handle.coordinator.transact({
          storeName: 'outbox',
          mode: 'readwrite',
          openTimeoutMs: definition.openTimeoutMs,
          operation: (store) => store.delete(fullKey),
        });
      } catch {
        // Ignore empty delete failure.
      }
      return 'saved';
    }

    const now = resolvedEnv.now();
    const seq = ++nextSeq;
    const expectedGeneration = handle.coordinator?.captureGeneration('outbox', fullKey) ?? 0;
    const expectedStoreGeneration = handle.coordinator?.captureStoreGeneration('outbox') ?? 0;
    const plainEntries = snapshotPlainData(entries);

    const sealed = await sealPayloadBox(plainEntries, definition.cipher);
    if (!sealed.ok) return 'cipher-failed';

    const envelope: StoredOutboxEnvelope = {
      key: fullKey,
      version: 1,
      contractName: definition.name,
      tenantKey: validated.tenantKey,
      actorId: validated.actorId,
      scope: validated.scope,
      entityId: validated.entityId,
      seq,
      updatedAt: now,
      expiresAt: now + definition.ttlMs,
      box: sealed.box,
    };

    const walSaved = writeEmergencyWalSlot(
      resolvedEnv.localStorage,
      walKey,
      envelope,
      definition.walMaxBytes,
    );

    if (!handle.coordinator) {
      return walSaved ? 'saved' : 'unavailable';
    }

    registerScopedDatabaseOwner({
      tenantId: identity.tenantId,
      actorId: validated.actorId,
      policy: definition.onSessionExpiry,
      ttlMs: definition.ttlMs,
      env,
    });

    try {
      await handle.coordinator.transact({
        storeName: 'outbox',
        mode: 'readwrite',
        openTimeoutMs: definition.openTimeoutMs,
        fence: {
          recordKey: fullKey,
          expectedGeneration,
          expectedStoreGeneration,
        },
        operation: (store) => store.put(envelope),
      });
      removeEmergencyWalSlot(resolvedEnv.localStorage, walKey, isStoredOutboxEnvelope, seq);
      return 'saved';
    } catch {
      return walSaved ? 'saved' : 'unavailable';
    }
  }

  return Object.freeze({
    async list(identity: ScopedStorageIdentity): Promise<readonly ScopedOutboxEntry[]> {
      const validated = validateScopedIdentity(identity);
      if (!validated) return [];
      return Object.freeze(await readEntriesInternal(validated));
    },

    async enqueue<TKey extends keyof TCommands & string>(
      identity: ScopedStorageIdentity,
      request: EnqueueOutboxRequest<TCommands, TKey>,
    ): Promise<EnqueueOutboxResult> {
      const validated = validateScopedIdentity(identity);
      if (!validated) return { ok: false, code: 'invalid-identity' };
      if (!IDEMPOTENCY_KEY_PATTERN.test(request.idempotencyKey)) {
        return { ok: false, code: 'invalid-idempotency-key' };
      }
      if (!Object.hasOwn(definition.commands, request.command)) {
        return { ok: false, code: 'unknown-command' };
      }
      const command = definition.commands[request.command];
      if (!command) return { ok: false, code: 'unknown-command' };

      let checkedPayload: Record<string, unknown>;
      try {
        checkedPayload = parseCommandInput(command, request.payload);
      } catch {
        return { ok: false, code: 'invalid-payload' };
      }

      const resolvedEnv = resolveScopedEnvironment(env);
      const now = resolvedEnv.now();
      const current = await readEntriesInternal(validated);
      const existingIndex = current.findIndex(
        (item) => item.idempotencyKey === request.idempotencyKey,
      );

      if (existingIndex >= 0) {
        const existing = current[existingIndex];
        if (!existing) return { ok: false, code: 'unavailable' };
        const refreshed: ScopedOutboxEntry = Object.freeze({
          ...existing,
          payload: checkedPayload,
          status: 'pending',
          retryable: true,
          updatedAt: now,
          errorCode: null,
          lastError: null,
        });
        const updatedList = current.map((item, idx) => (idx === existingIndex ? refreshed : item));
        const persisted = await persistEntriesInternal(identity, validated, updatedList);
        if (persisted !== 'saved') return { ok: false, code: persisted };
        return { ok: true, deduplicated: true, entry: refreshed };
      }

      if (current.length >= definition.maxEntries) {
        return { ok: false, code: 'queue-full' };
      }

      const entry: ScopedOutboxEntry = Object.freeze({
        id: `${request.command}:${request.idempotencyKey}`,
        idempotencyKey: request.idempotencyKey,
        commandName: request.command,
        action: request.action ?? command.name,
        resource: request.resource ?? validated.scope,
        payload: checkedPayload,
        status: 'pending',
        retryable: true,
        attempts: 0,
        createdAt: now,
        updatedAt: now,
        errorCode: null,
        lastError: null,
      });

      const persisted = await persistEntriesInternal(identity, validated, [...current, entry]);
      if (persisted !== 'saved') return { ok: false, code: persisted };
      return { ok: true, deduplicated: false, entry };
    },

    async discard(identity: ScopedStorageIdentity, mutationId: string): Promise<boolean> {
      const validated = validateScopedIdentity(identity);
      if (!validated || !isValidScopeToken(mutationId, 256)) return false;
      const current = await readEntriesInternal(validated);
      const next = current.filter((item) => item.id !== mutationId);
      if (next.length === current.length) return false;
      return (await persistEntriesInternal(identity, validated, next)) === 'saved';
    },

    async clear(identity: ScopedStorageIdentity): Promise<boolean> {
      const validated = validateScopedIdentity(identity);
      if (!validated) return false;
      return (await persistEntriesInternal(identity, validated, [])) === 'saved';
    },

    async replay(
      identity: ScopedStorageIdentity,
      provider: DataProvider,
      options?: ReplayOutboxOptions,
    ): Promise<ReplayOutboxSummary> {
      const validated = validateScopedIdentity(identity);
      if (!validated) {
        return { syncedIds: [], failedIds: [], remaining: [], abortedReason: 'none' };
      }
      const resolvedEnv = resolveScopedEnvironment(env);
      const stopOnTransient = options?.stopOnTransientError ?? true;
      let working = await readEntriesInternal(validated);
      const syncedIds: string[] = [];
      const failedIds: string[] = [];
      let abortedReason: ReplayOutboxSummary['abortedReason'] = 'none';

      const targetIds = working
        .filter((entry) =>
          options?.mutationId !== undefined
            ? entry.id === options.mutationId
            : entry.status === 'pending' || (entry.status === 'failed' && entry.retryable),
        )
        .map((entry) => entry.id);

      for (const targetId of targetIds) {
        const index = working.findIndex((item) => item.id === targetId);
        if (index < 0) continue;
        const entry = working[index];
        if (!entry) continue;
        const command = definition.commands[entry.commandName];
        if (!command) continue;

        const syncingEntry: ScopedOutboxEntry = Object.freeze({
          ...entry,
          status: 'syncing',
          attempts: entry.attempts + 1,
          updatedAt: resolvedEnv.now(),
        });
        working = working.map((item, idx) => (idx === index ? syncingEntry : item));
        options?.onProgress?.(working);

        try {
          const response = await executeCommand(
            provider,
            command as CommandContract<TObject, TSchema>,
            syncingEntry.payload,
            { idempotencyKey: syncingEntry.idempotencyKey },
          );
          syncedIds.push(syncingEntry.id);
          working = working.filter((item) => item.id !== syncingEntry.id);
          await persistEntriesInternal(identity, validated, working);
          options?.onProgress?.(working);
          await options?.onSynced?.(syncingEntry, response.data);
        } catch (error) {
          const classified = classifyReplayFailure(error);
          if (classified.sessionExpired) {
            const restoredPending: ScopedOutboxEntry = Object.freeze({
              ...entry,
              status: 'pending',
              retryable: true,
              updatedAt: resolvedEnv.now(),
              errorCode: classified.errorCode,
              lastError: classified.message,
            });
            working = working.map((item) => (item.id === syncingEntry.id ? restoredPending : item));
            await persistEntriesInternal(identity, validated, working);
            options?.onProgress?.(working);
            abortedReason = 'session-expired';
            break;
          }

          failedIds.push(syncingEntry.id);
          const failedEntry: ScopedOutboxEntry = Object.freeze({
            ...syncingEntry,
            status: 'failed',
            retryable: classified.retryable,
            updatedAt: resolvedEnv.now(),
            errorCode: classified.errorCode,
            lastError: classified.message,
          });
          working = working.map((item) => (item.id === syncingEntry.id ? failedEntry : item));
          await persistEntriesInternal(identity, validated, working);
          options?.onProgress?.(working);

          if (classified.retryable && stopOnTransient) {
            abortedReason = 'transient-error';
            break;
          }
        }
      }

      return Object.freeze({
        syncedIds: Object.freeze(syncedIds),
        failedIds: Object.freeze(failedIds),
        remaining: Object.freeze(working),
        abortedReason,
      });
    },

    toBannerMutations(entries: readonly ScopedOutboxEntry[]): OutboxBannerMutation[] {
      return entries.map((entry) => ({
        id: entry.id,
        action: entry.action,
        resource: entry.resource,
        timestamp: new Date(entry.createdAt).toISOString(),
        status: entry.status,
        ...(entry.lastError !== null ? { error: entry.lastError } : {}),
      }));
    },
  });
}
