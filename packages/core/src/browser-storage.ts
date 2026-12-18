/**
 * Controlled browser IndexedDB primitives for scoped drafts, idempotent mutation outboxes,
 * and authentication-coupled database lifecycle disposal.
 *
 * Exposed as a pure-TypeScript subpath (`@svadmin/core/browser-storage`) without Svelte runes
 * so both browser runtimes and Node/Bun unit tests can import it directly.
 */
export {
  DEFAULT_IDB_DELETE_TIMEOUT_MS,
  DEFAULT_IDB_OPEN_TIMEOUT_MS,
  SCOPED_IDB_CHANNEL_NAME,
  SCOPED_IDB_PREFIX,
  SCOPED_IDB_STORES,
  SCOPED_IDB_VERSION,
  ScopedIdbError,
  deleteScopedDatabase,
  fnv1a64Hex,
  getScopedDatabaseCoordinator,
  isValidScopeToken,
  normalizeTenantToken,
  resolveScopedEnvironment,
  scopedActorDatabaseName,
  validateScopedIdentity,
} from './idb-engine';
export type {
  BroadcastChannelLike,
  BrowserStorageLike,
  ScopedDatabaseCoordinator,
  ScopedDatabaseEnvironment,
  ScopedIdbErrorCode,
  ScopedIdbStoreName,
  ScopedStorageIdentity,
  TransactionTaskOutcome,
} from './idb-engine';

export {
  SCOPED_DRAFT_WAL_PREFIX,
  SCOPED_IDB_REGISTRY_KEY,
  SCOPED_OUTBOX_WAL_PREFIX,
  clearEmergencyWalForDatabase,
  notifyExplicitLogout,
  notifyIdentityVerified,
  notifySessionExpired,
  readScopedOwnerRegistry,
  registerScopedDatabaseOwner,
} from './browser-storage-lifecycle';
export type {
  ScopedDatabaseOwnerRecord,
  SessionExpiryWipePolicy,
} from './browser-storage-lifecycle';

export {
  DEFAULT_DRAFT_TTL_MS,
  DEFAULT_DRAFT_WAL_MAX_BYTES,
  createScopedDraftStore,
  defineDraftContract,
} from './scoped-draft-store';
export type {
  DraftContract,
  DraftContractOptions,
  DraftPayloadCipher,
  ScopedDraftReadResult,
  ScopedDraftStore,
  ScopedDraftUnavailableReason,
  ScopedDraftWriteResult,
} from './scoped-draft-store';

export {
  DEFAULT_OUTBOX_MAX_ENTRIES,
  DEFAULT_OUTBOX_TTL_MS,
  DEFAULT_OUTBOX_WAL_MAX_BYTES,
  createScopedOutboxStore,
  defineOutboxContract,
} from './scoped-outbox-store';
export type {
  EnqueueOutboxRequest,
  EnqueueOutboxResult,
  OutboxBannerMutation,
  OutboxCommandMap,
  OutboxContract,
  OutboxContractOptions,
  ReplayOutboxOptions,
  ReplayOutboxSummary,
  ScopedOutboxEntry,
  ScopedOutboxStatus,
  ScopedOutboxStore,
} from './scoped-outbox-store';

export {
  commandDefinition,
  executeCommand,
  parseCommandInput,
  parseCommandResponse,
  prepareCommand,
} from './command-contract';
export type { CommandExecutionOptions } from './command-contract';
