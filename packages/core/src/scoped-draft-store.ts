import { Type, type TObject, type TSchema } from 'typebox';
import {
  SCOPED_DRAFT_WAL_PREFIX,
  registerScopedDatabaseOwner,
  type SessionExpiryWipePolicy,
} from './browser-storage-lifecycle';
import {
  DEFAULT_IDB_OPEN_TIMEOUT_MS,
  ScopedIdbError,
  getScopedDatabaseCoordinator,
  isValidScopeToken,
  resolveScopedEnvironment,
  validateScopedIdentity,
  type ScopedDatabaseEnvironment,
  type ScopedStorageIdentity,
} from './idb-engine';
import { snapshotPlainData, type JsonValue } from './plain-data';
import { closeContractSchema, type SafeSchema, type SchemaValue } from './resource-contract';
import { checkExact } from './schema-validation';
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
import { HttpError } from './types';

export type { DraftPayloadCipher } from './scoped-storage-box';

export const DEFAULT_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const DEFAULT_DRAFT_WAL_MAX_BYTES = 65_536;
const MAX_CLOCK_SKEW_MS = 60_000;

export interface DraftContractOptions<TSchema extends TObject> {
  readonly schema: TSchema & SafeSchema<TSchema>;
  /** Maximum lifetime of an unsubmitted draft in milliseconds (default: 7 days). */
  readonly ttlMs?: number | undefined;
  /** Maximum time allowed for `indexedDB.open` before failing gracefully (default: 2000ms). */
  readonly openTimeoutMs?: number | undefined;
  /** Session-expiry retention policy on HTTP 401 (default: `'preserve-until-ttl'`). */
  readonly onSessionExpiry?: SessionExpiryWipePolicy | undefined;
  /**
   * Synchronous `sessionStorage` write-ahead rescue slot preventing draft loss when an immediate
   * page refresh or 401 redirect interrupts an in-flight IndexedDB commit. Automatically disabled
   * when `cipher` is configured so plaintext never enters Web Storage.
   */
  readonly emergencyWal?: false | { readonly maxBytes?: number | undefined } | undefined;
  readonly cipher?: DraftPayloadCipher | undefined;
}

const draftBrand: unique symbol = Symbol('DraftContract');

export interface DraftContract<TSchema extends TObject = TObject> {
  readonly name: string;
  readonly [draftBrand]: TSchema;
}

interface ResolvedDraftDefinition {
  readonly name: string;
  readonly closedSchema: TSchema;
  readonly ttlMs: number;
  readonly openTimeoutMs: number;
  readonly onSessionExpiry: SessionExpiryWipePolicy;
  readonly walMaxBytes: number;
  readonly cipher: DraftPayloadCipher | undefined;
}

const draftDefinitions = new WeakMap<DraftContract, ResolvedDraftDefinition>();

function invalidDraftContract(): never {
  throw new HttpError('Invalid draft contract', 400, undefined, {
    code: 'INVALID_DRAFT_CONTRACT',
  });
}

export function defineDraftContract<TSchema extends TObject>(
  name: string,
  options: DraftContractOptions<TSchema>,
): DraftContract<TSchema> {
  if (!isValidScopeToken(name, 128) || typeof options !== 'object' || options === null) {
    return invalidDraftContract();
  }
  if (!Type.IsObject(options.schema)) {
    return invalidDraftContract();
  }
  const ttlMs = options.ttlMs ?? DEFAULT_DRAFT_TTL_MS;
  const openTimeoutMs = options.openTimeoutMs ?? DEFAULT_IDB_OPEN_TIMEOUT_MS;
  const onSessionExpiry = options.onSessionExpiry ?? 'preserve-until-ttl';
  if (
    !Number.isFinite(ttlMs)
    || ttlMs <= 0
    || !Number.isFinite(openTimeoutMs)
    || openTimeoutMs <= 0
    || (onSessionExpiry !== 'preserve-until-ttl' && onSessionExpiry !== 'wipe-immediately')
  ) {
    return invalidDraftContract();
  }

  let walMaxBytes = DEFAULT_DRAFT_WAL_MAX_BYTES;
  if (options.emergencyWal === false || options.cipher !== undefined) {
    walMaxBytes = 0;
  } else if (options.emergencyWal?.maxBytes !== undefined) {
    if (!Number.isFinite(options.emergencyWal.maxBytes) || options.emergencyWal.maxBytes < 0) {
      return invalidDraftContract();
    }
    walMaxBytes = Math.floor(options.emergencyWal.maxBytes);
  }

  if (options.cipher !== undefined && !isValidPayloadCipher(options.cipher)) {
    return invalidDraftContract();
  }

  const closedSchema = closeContractSchema(options.schema);
  const contract: DraftContract<TSchema> = Object.freeze({
    name,
    [draftBrand]: options.schema,
  });
  draftDefinitions.set(contract, {
    name,
    closedSchema,
    ttlMs,
    openTimeoutMs,
    onSessionExpiry,
    walMaxBytes,
    cipher: options.cipher,
  });
  return contract;
}

function getDraftDefinition(contract: DraftContract): ResolvedDraftDefinition {
  const definition = draftDefinitions.get(contract);
  if (!definition) return invalidDraftContract();
  return definition;
}

export type ScopedDraftUnavailableReason =
  | 'ssr'
  | 'unsupported'
  | 'invalid-identity'
  | 'timeout'
  | 'aborted'
  | 'cipher-failed';

export type ScopedDraftReadResult<TValue> =
  | { readonly status: 'missing' }
  | { readonly status: 'unavailable'; readonly reason: ScopedDraftUnavailableReason }
  | {
      readonly status: 'restored';
      readonly value: TValue;
      readonly revision: string;
      readonly savedAt: number;
    }
  | {
      readonly status: 'conflict';
      readonly value: TValue;
      readonly draftRevision: string;
      readonly serverRevision: string;
      readonly savedAt: number;
    };

export type ScopedDraftWriteResult =
  | { readonly ok: true; readonly code: 'saved'; readonly savedAt: number }
  | {
      readonly ok: false;
      readonly code:
        | 'superseded'
        | 'invalid-identity'
        | 'invalid-payload'
        | 'quota-exceeded'
        | 'timeout'
        | 'cipher-failed'
        | 'unavailable';
    };

export interface ScopedDraftStore<TSchema extends TObject> {
  read(
    identity: ScopedStorageIdentity,
    serverRevision: string,
  ): Promise<ScopedDraftReadResult<SchemaValue<TSchema>>>;
  write(
    identity: ScopedStorageIdentity,
    revision: string,
    value: SchemaValue<TSchema>,
  ): Promise<ScopedDraftWriteResult>;
  remove(identity: ScopedStorageIdentity): Promise<boolean>;
}

interface StoredDraftEnvelope {
  readonly key: string;
  readonly version: 1;
  readonly contractName: string;
  readonly tenantKey: string;
  readonly actorId: string;
  readonly scope: string;
  readonly entityId: string;
  readonly revision: string;
  readonly seq: number;
  readonly savedAt: number;
  readonly expiresAt: number;
  readonly box: StoredPayloadBox;
}

function isStoredEnvelope(candidate: unknown): candidate is StoredDraftEnvelope {
  if (!isPlainRecord(candidate)) return false;
  return (
    candidate['version'] === 1
    && typeof candidate['key'] === 'string'
    && typeof candidate['contractName'] === 'string'
    && typeof candidate['tenantKey'] === 'string'
    && typeof candidate['actorId'] === 'string'
    && typeof candidate['scope'] === 'string'
    && typeof candidate['entityId'] === 'string'
    && typeof candidate['revision'] === 'string'
    && typeof candidate['seq'] === 'number'
    && Number.isSafeInteger(candidate['seq'])
    && typeof candidate['savedAt'] === 'number'
    && Number.isFinite(candidate['savedAt'])
    && typeof candidate['expiresAt'] === 'number'
    && Number.isFinite(candidate['expiresAt'])
    && isStoredPayloadBox(candidate['box'])
  );
}

function walStorageKey(dbName: string, recordKey: string): string {
  return `${SCOPED_DRAFT_WAL_PREFIX}${dbName}:${recordKey}`;
}

function mapReadUnavailableReason(code: ScopedIdbError['code']): ScopedDraftUnavailableReason {
  switch (code) {
    case 'ssr':
      return 'ssr';
    case 'unsupported':
      return 'unsupported';
    case 'invalid-identity':
      return 'invalid-identity';
    case 'timeout':
      return 'timeout';
    case 'aborted':
    case 'quota-exceeded':
    case 'unavailable':
      return 'aborted';
  }
}

export function createScopedDraftStore<TSchema extends TObject>(
  contract: DraftContract<TSchema>,
  env?: ScopedDatabaseEnvironment,
): ScopedDraftStore<TSchema> {
  const definition = getDraftDefinition(contract);
  let nextSeq = 0;

  function recordKeyFor(validated: NonNullable<ReturnType<typeof validateScopedIdentity>>): string {
    return `${definition.name}:${validated.recordKey}`;
  }

  async function deleteRecordQuietly(dbName: string, fullKey: string): Promise<void> {
    const handle = getScopedDatabaseCoordinator(dbName, env);
    if (!handle.coordinator) return;
    try {
      await handle.coordinator.transact({
        storeName: 'drafts',
        mode: 'readwrite',
        openTimeoutMs: definition.openTimeoutMs,
        operation: (store) => store.delete(fullKey),
      });
    } catch {
      // Eviction of corrupt or expired entries is best-effort.
    }
  }

  async function decodeAndValidateEnvelope(
    envelope: StoredDraftEnvelope,
    validated: NonNullable<ReturnType<typeof validateScopedIdentity>>,
    fullKey: string,
    now: number,
  ): Promise<
    | { readonly valid: true; readonly value: SchemaValue<TSchema> }
    | { readonly valid: false; readonly reason: 'evict' | 'cipher-failed' }
  > {
    if (
      envelope.key !== fullKey
      || envelope.contractName !== definition.name
      || envelope.tenantKey !== validated.tenantKey
      || envelope.actorId !== validated.actorId
      || envelope.scope !== validated.scope
      || envelope.entityId !== validated.entityId
      || envelope.savedAt > now + MAX_CLOCK_SKEW_MS
      || envelope.expiresAt <= now
      || now - envelope.savedAt > definition.ttlMs
    ) {
      return { valid: false, reason: 'evict' };
    }

    const opened = await openPayloadBox(envelope.box, definition.cipher);
    if (!opened.ok) {
      return { valid: false, reason: opened.reason };
    }

    try {
      const snap = snapshotPlainData(opened.data);
      if (!checkExact(definition.closedSchema, snap)) {
        return { valid: false, reason: 'evict' };
      }
      return { valid: true, value: snap as SchemaValue<TSchema> };
    } catch {
      return { valid: false, reason: 'evict' };
    }
  }

  return Object.freeze({
    async write(
      identity: ScopedStorageIdentity,
      revision: string,
      value: SchemaValue<TSchema>,
    ): Promise<ScopedDraftWriteResult> {
      const validated = validateScopedIdentity(identity);
      if (!validated || !isValidScopeToken(revision, 256)) {
        return { ok: false, code: 'invalid-identity' };
      }

      let plainSnapshot: JsonValue;
      try {
        plainSnapshot = snapshotPlainData(value);
        if (!checkExact(definition.closedSchema, plainSnapshot)) {
          return { ok: false, code: 'invalid-payload' };
        }
      } catch {
        return { ok: false, code: 'invalid-payload' };
      }

      const resolvedEnv = resolveScopedEnvironment(env);
      const handle = getScopedDatabaseCoordinator(validated.dbName, env);
      const fullKey = recordKeyFor(validated);
      const walKey = walStorageKey(validated.dbName, fullKey);
      const savedAt = resolvedEnv.now();
      const seq = ++nextSeq;

      const expectedGeneration = handle.coordinator?.captureGeneration('drafts', fullKey) ?? 0;
      const expectedStoreGeneration = handle.coordinator?.captureStoreGeneration('drafts') ?? 0;

      // Keep plain-mode box construction and emergency WAL staging strictly synchronous (0 microtask
      // yields) so `pagehide` / `beforeunload` or synchronous 401 redirects never lose the WAL write.
      let sealedBox: StoredPayloadBox;
      if (definition.cipher === undefined) {
        sealedBox = { kind: 'plain', data: plainSnapshot };
      } else {
        const sealed = await sealPayloadBox(plainSnapshot, definition.cipher);
        if (!sealed.ok) {
          return { ok: false, code: 'cipher-failed' };
        }
        sealedBox = sealed.box;
      }

      const envelope: StoredDraftEnvelope = {
        key: fullKey,
        version: 1,
        contractName: definition.name,
        tenantKey: validated.tenantKey,
        actorId: validated.actorId,
        scope: validated.scope,
        entityId: validated.entityId,
        revision,
        seq,
        savedAt,
        expiresAt: savedAt + definition.ttlMs,
        box: sealedBox,
      };

      const walWritten = writeEmergencyWalSlot(
        resolvedEnv.sessionStorage,
        walKey,
        envelope,
        definition.walMaxBytes,
      );

      if (!handle.coordinator) {
        return walWritten
          ? { ok: true, code: 'saved', savedAt }
          : { ok: false, code: 'unavailable' };
      }

      if (
        handle.coordinator.captureGeneration('drafts', fullKey) !== expectedGeneration
        || handle.coordinator.captureStoreGeneration('drafts') !== expectedStoreGeneration
      ) {
        removeEmergencyWalSlot(resolvedEnv.sessionStorage, walKey, isStoredEnvelope, seq);
        return { ok: false, code: 'superseded' };
      }

      registerScopedDatabaseOwner({
        tenantId: identity.tenantId,
        actorId: validated.actorId,
        policy: definition.onSessionExpiry,
        ttlMs: definition.ttlMs,
        env,
      });

      try {
        const outcome = await handle.coordinator.transact({
          storeName: 'drafts',
          mode: 'readwrite',
          openTimeoutMs: definition.openTimeoutMs,
          fence: {
            recordKey: fullKey,
            expectedGeneration,
            expectedStoreGeneration,
          },
          operation: (store) => store.put(envelope),
        });

        removeEmergencyWalSlot(resolvedEnv.sessionStorage, walKey, isStoredEnvelope, seq);
        if (outcome.superseded) {
          return { ok: false, code: 'superseded' };
        }
        return { ok: true, code: 'saved', savedAt };
      } catch (error) {
        if (error instanceof ScopedIdbError) {
          if (error.code === 'quota-exceeded') return { ok: false, code: 'quota-exceeded' };
          if (error.code === 'timeout') return { ok: false, code: 'timeout' };
        }
        return walWritten
          ? { ok: true, code: 'saved', savedAt }
          : { ok: false, code: 'unavailable' };
      }
    },

    async read(
      identity: ScopedStorageIdentity,
      serverRevision: string,
    ): Promise<ScopedDraftReadResult<SchemaValue<TSchema>>> {
      const validated = validateScopedIdentity(identity);
      if (!validated || !isValidScopeToken(serverRevision, 256)) {
        return { status: 'unavailable', reason: 'invalid-identity' };
      }

      const resolvedEnv = resolveScopedEnvironment(env);
      const now = resolvedEnv.now();
      const fullKey = recordKeyFor(validated);
      const walKey = walStorageKey(validated.dbName, fullKey);
      const walCandidate = readEmergencyWalSlot(
        resolvedEnv.sessionStorage,
        walKey,
        isStoredEnvelope,
      );
      const handle = getScopedDatabaseCoordinator(validated.dbName, env);

      let idbCandidate: StoredDraftEnvelope | null = null;
      let idbUnavailableReason: ScopedDraftUnavailableReason | null = null;

      if (!handle.coordinator) {
        idbUnavailableReason = mapReadUnavailableReason(handle.error.code);
      } else {
        try {
          const outcome = await handle.coordinator.transact<unknown>({
            storeName: 'drafts',
            mode: 'readonly',
            openTimeoutMs: definition.openTimeoutMs,
            operation: (store) => store.get(fullKey),
          });
          if (!outcome.superseded && outcome.value !== undefined) {
            if (isStoredEnvelope(outcome.value)) {
              idbCandidate = outcome.value;
            } else {
              await deleteRecordQuietly(validated.dbName, fullKey);
            }
          }
        } catch (error) {
          idbUnavailableReason = error instanceof ScopedIdbError
            ? mapReadUnavailableReason(error.code)
            : 'aborted';
        }
      }

      let chosen: StoredDraftEnvelope | null = idbCandidate;
      let chosenFromWal = false;
      if (walCandidate !== null) {
        if (
          chosen === null
          || walCandidate.savedAt > chosen.savedAt
          || (walCandidate.savedAt === chosen.savedAt && walCandidate.seq > chosen.seq)
        ) {
          chosen = walCandidate;
          chosenFromWal = true;
        } else {
          removeEmergencyWalSlot(
            resolvedEnv.sessionStorage,
            walKey,
            isStoredEnvelope,
            walCandidate.seq,
          );
        }
      }

      if (chosen === null) {
        return idbUnavailableReason !== null
          ? { status: 'unavailable', reason: idbUnavailableReason }
          : { status: 'missing' };
      }

      const decoded = await decodeAndValidateEnvelope(chosen, validated, fullKey, now);
      if (!decoded.valid) {
        removeEmergencyWalSlot(resolvedEnv.sessionStorage, walKey, isStoredEnvelope);
        if (decoded.reason === 'evict') {
          await deleteRecordQuietly(validated.dbName, fullKey);
          return { status: 'missing' };
        }
        return { status: 'unavailable', reason: 'cipher-failed' };
      }

      if (chosenFromWal && handle.coordinator && idbUnavailableReason === null) {
        const promoted = chosen;
        try {
          registerScopedDatabaseOwner({
            tenantId: identity.tenantId,
            actorId: validated.actorId,
            policy: definition.onSessionExpiry,
            ttlMs: definition.ttlMs,
            env,
          });
          await handle.coordinator.transact({
            storeName: 'drafts',
            mode: 'readwrite',
            openTimeoutMs: definition.openTimeoutMs,
            operation: (store) => store.put(promoted),
          });
          removeEmergencyWalSlot(
            resolvedEnv.sessionStorage,
            walKey,
            isStoredEnvelope,
            promoted.seq,
          );
        } catch {
          // Keep WAL copy in place if promotion could not complete yet.
        }
      }

      if (chosen.revision === serverRevision) {
        return Object.freeze({
          status: 'restored',
          value: decoded.value,
          revision: chosen.revision,
          savedAt: chosen.savedAt,
        });
      }

      return Object.freeze({
        status: 'conflict',
        value: decoded.value,
        draftRevision: chosen.revision,
        serverRevision,
        savedAt: chosen.savedAt,
      });
    },

    async remove(identity: ScopedStorageIdentity): Promise<boolean> {
      const validated = validateScopedIdentity(identity);
      if (!validated) return false;
      const resolvedEnv = resolveScopedEnvironment(env);
      const fullKey = recordKeyFor(validated);
      const walKey = walStorageKey(validated.dbName, fullKey);

      removeEmergencyWalSlot(resolvedEnv.sessionStorage, walKey, isStoredEnvelope);

      const handle = getScopedDatabaseCoordinator(validated.dbName, env);
      if (!handle.coordinator) return false;

      handle.coordinator.bumpGeneration('drafts', fullKey);

      try {
        await handle.coordinator.transact({
          storeName: 'drafts',
          mode: 'readwrite',
          openTimeoutMs: definition.openTimeoutMs,
          operation: (store) => store.delete(fullKey),
        });
        return true;
      } catch {
        return false;
      }
    },
  });
}
