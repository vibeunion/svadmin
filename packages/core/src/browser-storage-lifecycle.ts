import { registerContextResetter } from './context-reset';
import type { TenantCacheIdentity } from './provider-bundle';
import {
  SCOPED_IDB_PREFIX,
  deleteScopedDatabase,
  fnv1a64Hex,
  isValidScopeToken,
  normalizeTenantToken,
  resolveScopedEnvironment,
  scopedActorDatabaseName,
  type BrowserStorageLike,
  type ScopedDatabaseEnvironment,
} from './idb-engine';

/**
 * Disposal policy when an authentication session expires involuntarily (e.g. HTTP 401):
 * - `preserve-until-ttl`: keeps drafts and pending outbox entries inside the actor-isolated DB
 *   until their TTL expires so the same user recovers unsaved work after re-authenticating.
 * - `wipe-immediately`: physically deletes the database even on involuntary 401 session expiry.
 *
 * Explicit user logout (`notifyExplicitLogout` / `useLogout`) ALWAYS wipes every database
 * belonging to the signing-out actor regardless of this setting.
 */
export type SessionExpiryWipePolicy = 'preserve-until-ttl' | 'wipe-immediately';

export const SCOPED_IDB_REGISTRY_KEY = 'svadmin:idb-owners:v1';
export const SCOPED_DRAFT_WAL_PREFIX = 'svadmin:draft-wal:v1:';
export const SCOPED_OUTBOX_WAL_PREFIX = 'svadmin:outbox-wal:v1:';
const MAX_REGISTRY_ENTRIES = 64;

export interface ScopedDatabaseOwnerRecord {
  readonly dbName: string;
  readonly tenantKey: string;
  readonly actorHash: string;
  readonly policy: SessionExpiryWipePolicy;
  readonly updatedAt: number;
  readonly expiresAt: number;
}

/** Active in-memory actor bindings observed per tenant in the current runtime. */
const activeActorHashesByTenant = new Map<string, Set<string>>();

registerContextResetter(() => {
  activeActorHashesByTenant.clear();
});

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseOwnerRecord(candidate: unknown): ScopedDatabaseOwnerRecord | null {
  if (!isPlainObject(candidate)) return null;
  const dbName = candidate['dbName'];
  const tenantKey = candidate['tenantKey'];
  const actorHash = candidate['actorHash'];
  const policy = candidate['policy'];
  const updatedAt = candidate['updatedAt'];
  const expiresAt = candidate['expiresAt'];
  if (
    typeof dbName !== 'string'
    || !dbName.startsWith(SCOPED_IDB_PREFIX)
    || typeof tenantKey !== 'string'
    || tenantKey.length === 0
    || typeof actorHash !== 'string'
    || actorHash.length === 0
    || (policy !== 'preserve-until-ttl' && policy !== 'wipe-immediately')
    || typeof updatedAt !== 'number'
    || !Number.isFinite(updatedAt)
    || typeof expiresAt !== 'number'
    || !Number.isFinite(expiresAt)
  ) {
    return null;
  }
  return { dbName, tenantKey, actorHash, policy, updatedAt, expiresAt };
}

export function readScopedOwnerRegistry(
  storage: BrowserStorageLike | null,
): ScopedDatabaseOwnerRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SCOPED_IDB_REGISTRY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const records: ScopedDatabaseOwnerRecord[] = [];
    for (const item of parsed) {
      const valid = parseOwnerRecord(item);
      if (valid) records.push(valid);
    }
    return records;
  } catch {
    return [];
  }
}

function writeScopedOwnerRegistry(
  storage: BrowserStorageLike | null,
  records: readonly ScopedDatabaseOwnerRecord[],
): void {
  if (!storage) return;
  try {
    if (records.length === 0) {
      storage.removeItem(SCOPED_IDB_REGISTRY_KEY);
      return;
    }
    const sorted = [...records]
      .sort((left, right) => right.updatedAt - left.updatedAt)
      .slice(0, MAX_REGISTRY_ENTRIES);
    storage.setItem(SCOPED_IDB_REGISTRY_KEY, JSON.stringify(sorted));
  } catch {
    // Registry persistence is best-effort and must never break primary writes.
  }
}

function rememberActiveActor(tenantKey: string, actorHash: string): void {
  let set = activeActorHashesByTenant.get(tenantKey);
  if (!set) {
    set = new Set<string>();
    activeActorHashesByTenant.set(tenantKey, set);
  }
  set.add(actorHash);
}

/** Register or refresh ownership metadata whenever a scoped store opens or writes data. */
export function registerScopedDatabaseOwner(options: {
  readonly tenantId?: TenantCacheIdentity | undefined;
  readonly actorId: string;
  readonly policy: SessionExpiryWipePolicy;
  readonly ttlMs: number;
  readonly env?: ScopedDatabaseEnvironment | undefined;
}): string | null {
  const dbName = scopedActorDatabaseName(options.tenantId, options.actorId);
  if (!dbName) return null;
  const resolved = resolveScopedEnvironment(options.env);
  const tenantKey = normalizeTenantToken(options.tenantId);
  const actorHash = fnv1a64Hex(`actor:${options.actorId}`);
  const now = resolved.now();
  const ttlMs = Number.isFinite(options.ttlMs) && options.ttlMs > 0 ? options.ttlMs : 86_400_000;
  const expiresAt = now + ttlMs;

  rememberActiveActor(tenantKey, actorHash);

  const existing = readScopedOwnerRegistry(resolved.localStorage);
  const previous = existing.find((entry) => entry.dbName === dbName);
  // If any contract sharing this actor DB demands immediate wipe on 401, enforce the stricter policy.
  const mergedPolicy: SessionExpiryWipePolicy =
    previous?.policy === 'wipe-immediately' || options.policy === 'wipe-immediately'
      ? 'wipe-immediately'
      : 'preserve-until-ttl';
  const mergedExpiresAt = previous ? Math.max(previous.expiresAt, expiresAt) : expiresAt;

  const updated: ScopedDatabaseOwnerRecord = {
    dbName,
    tenantKey,
    actorHash,
    policy: mergedPolicy,
    updatedAt: now,
    expiresAt: mergedExpiresAt,
  };
  const rest = existing.filter((entry) => entry.dbName !== dbName);
  writeScopedOwnerRegistry(resolved.localStorage, [updated, ...rest]);
  return dbName;
}

function sweepStoragePrefix(
  storage: BrowserStorageLike | null,
  predicate: (key: string) => boolean,
): void {
  if (!storage || typeof storage.length !== 'number' || typeof storage.key !== 'function') return;
  try {
    const keysToRemove: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const currentKey = storage.key(index);
      if (typeof currentKey === 'string' && predicate(currentKey)) {
        keysToRemove.push(currentKey);
      }
    }
    for (const targetKey of keysToRemove) {
      storage.removeItem(targetKey);
    }
  } catch {
    // Best-effort WAL sweep.
  }
}

export function clearEmergencyWalForDatabase(
  dbName: string,
  env?: ScopedDatabaseEnvironment,
): void {
  const resolved = resolveScopedEnvironment(env);
  const draftPrefix = `${SCOPED_DRAFT_WAL_PREFIX}${dbName}:`;
  const outboxPrefix = `${SCOPED_OUTBOX_WAL_PREFIX}${dbName}:`;
  sweepStoragePrefix(resolved.sessionStorage, (key) => key.startsWith(draftPrefix));
  sweepStoragePrefix(resolved.localStorage, (key) => key.startsWith(outboxPrefix));
}

async function enumerateBrowserScopedDatabases(idb: IDBFactory | null): Promise<string[]> {
  if (!idb) return [];
  const databasesFn = Reflect.get(idb, 'databases');
  if (typeof databasesFn !== 'function') return [];
  try {
    const list: unknown = await Reflect.apply(databasesFn, idb, []);
    if (!Array.isArray(list)) return [];
    const names: string[] = [];
    for (const item of list) {
      const name: unknown = isPlainObject(item) ? item['name'] : undefined;
      if (typeof name === 'string' && name.startsWith(SCOPED_IDB_PREFIX)) {
        names.push(name);
      }
    }
    return names;
  } catch {
    return [];
  }
}

async function deleteDatabasesAndSyncRegistry(
  targets: ReadonlySet<string>,
  env?: ScopedDatabaseEnvironment,
): Promise<string[]> {
  const resolved = resolveScopedEnvironment(env);
  if (targets.size === 0) return [];

  const deleted: string[] = [];
  const failed = new Set<string>();
  for (const dbName of targets) {
    clearEmergencyWalForDatabase(dbName, env);
    const ok = await deleteScopedDatabase(dbName, env);
    if (ok) deleted.push(dbName);
    else failed.add(dbName);
  }

  const remaining = readScopedOwnerRegistry(resolved.localStorage).filter(
    (entry) => !targets.has(entry.dbName) || failed.has(entry.dbName),
  );
  writeScopedOwnerRegistry(resolved.localStorage, remaining);
  return deleted;
}

/**
 * Trigger 1: Explicit user logout (`useLogout`).
 * Physically destroys all scoped databases and emergency WAL slots belonging to the signing-out
 * actor (or all registered databases for the tenant when no specific actorId is supplied).
 */
export async function notifyExplicitLogout(
  tenantId?: TenantCacheIdentity,
  actorId?: string,
  env?: ScopedDatabaseEnvironment,
): Promise<string[]> {
  const resolved = resolveScopedEnvironment(env);
  const tenantKey = normalizeTenantToken(tenantId);
  const registry = readScopedOwnerRegistry(resolved.localStorage);
  const discovered = await enumerateBrowserScopedDatabases(resolved.indexedDB);
  const targets = new Set<string>();

  if (actorId !== undefined && isValidScopeToken(actorId, 256)) {
    const specificDb = scopedActorDatabaseName(tenantId, actorId);
    if (specificDb) targets.add(specificDb);
    activeActorHashesByTenant.get(tenantKey)?.delete(fnv1a64Hex(`actor:${actorId}`));
  } else {
    const activeActors = activeActorHashesByTenant.get(tenantKey);
    for (const entry of registry) {
      if (tenantId === undefined || entry.tenantKey === tenantKey) {
        if (!activeActors || activeActors.size === 0 || activeActors.has(entry.actorHash)) {
          targets.add(entry.dbName);
        }
      }
    }
    const tenantPrefix = `${SCOPED_IDB_PREFIX}${fnv1a64Hex(`tenant:${tenantKey}`)}_`;
    for (const dbName of discovered) {
      if (tenantId === undefined || dbName.startsWith(tenantPrefix)) {
        targets.add(dbName);
      }
    }
    if (tenantId === undefined) activeActorHashesByTenant.clear();
    else activeActorHashesByTenant.delete(tenantKey);
  }

  return await deleteDatabasesAndSyncRegistry(targets, env);
}

/**
 * Trigger 2: Involuntary session expiry (`401` / `handleAuthError` with `logout: true`).
 * Wipes databases marked `wipe-immediately` and expired databases, while preserving
 * `preserve-until-ttl` drafts and outbox queues so the same user can recover work after re-login.
 */
export async function notifySessionExpired(
  tenantId?: TenantCacheIdentity,
  env?: ScopedDatabaseEnvironment,
): Promise<string[]> {
  const resolved = resolveScopedEnvironment(env);
  const now = resolved.now();
  const tenantKey = normalizeTenantToken(tenantId);
  const registry = readScopedOwnerRegistry(resolved.localStorage);
  const targets = new Set<string>();

  for (const entry of registry) {
    const matchesTenant = tenantId === undefined || entry.tenantKey === tenantKey;
    if (entry.expiresAt <= now || (matchesTenant && entry.policy === 'wipe-immediately')) {
      targets.add(entry.dbName);
    }
  }

  return await deleteDatabasesAndSyncRegistry(targets, env);
}

/**
 * Trigger 3: Authenticated identity verification (`useGetIdentity`).
 * Purges any residual databases left behind on a shared terminal by a DIFFERENT actor or past TTL,
 * ensuring zero cross-account residue while keeping the returning actor's own active drafts intact.
 */
export async function notifyIdentityVerified(
  tenantId: TenantCacheIdentity | undefined,
  actorId: string,
  env?: ScopedDatabaseEnvironment,
): Promise<string[]> {
  if (!isValidScopeToken(actorId, 256)) return [];
  const resolved = resolveScopedEnvironment(env);
  const now = resolved.now();
  const tenantKey = normalizeTenantToken(tenantId);
  const currentActorHash = fnv1a64Hex(`actor:${actorId}`);
  const currentDbName = scopedActorDatabaseName(tenantId, actorId);

  activeActorHashesByTenant.set(tenantKey, new Set([currentActorHash]));

  const registry = readScopedOwnerRegistry(resolved.localStorage);
  const discovered = await enumerateBrowserScopedDatabases(resolved.indexedDB);
  const targets = new Set<string>();

  for (const entry of registry) {
    if (entry.expiresAt <= now || entry.actorHash !== currentActorHash) {
      targets.add(entry.dbName);
    }
  }
  for (const dbName of discovered) {
    if (currentDbName !== null && dbName !== currentDbName) {
      targets.add(dbName);
    }
  }

  return await deleteDatabasesAndSyncRegistry(targets, env);
}
