---
title: Controlled Browser IndexedDB
description: Scope-isolated IndexedDB form drafts, idempotent command outbox replay, and auth-coupled disposal in @svadmin/core
---

`@svadmin/core` deliberately avoids global transparent IndexedDB query caching. Persisting arbitrary `DataProvider` responses on disk introduces stale RBAC/ReBAC visibility leaks, cross-tenant data residue on shared workstations, unbounded disk growth, and hung UI threads when Safari or WebView IndexedDB connections stall.

Instead, `@svadmin/core` (and the pure-TypeScript `@svadmin/core/browser-storage` subpath) provides **explicit, contract-validated browser persistence primitives** designed for two high-value workflows:

1. **Controlled Form Drafts (`defineDraftContract` + `createScopedDraftStore`)** — Long-form crash and `401` expiry recovery with 4-state server revision conflict detection, a `0-tick` synchronous `sessionStorage` emergency write-ahead log (`<= 64 KB`), and optional WebCrypto AES-GCM payload encryption (`DraftPayloadCipher`).
2. **Idempotent Offline Command Outbox (`defineOutboxContract` + `createScopedOutboxStore` + `useScopedOutbox`)** — Ordered offline mutation queueing paired with `defineCommand` (`Idempotency-Key` transport forwarding) and `@svadmin/ui`'s `<OfflineSyncBanner>`.

## Core Safety Guarantees

Every store created by `@svadmin/core/browser-storage` enforces five runtime invariants:

| Guarantee | Mechanism |
| --- | --- |
| **Physical Scope Partitioning** | Each `(tenantId, actorId)` pair resolves to a distinct FNV-1a hashed IndexedDB database (`svadmin_idb_v1_<tenantHash>_<actorHash>`) housing `drafts` and `outbox` stores. Anonymous or empty `actorId` scopes are rejected (`invalid-identity`) before touching disk. |
| **2000ms Open Fuse & Zombie Cleanup** | `indexedDB.open()` is guarded by a `2000ms` timeout (`1500ms` for `deleteDatabase`) and immediate `onblocked` rejection. If a stalled open request fires `onsuccess` after timing out, the late `IDBDatabase` handle is closed immediately so it cannot block upgrades or wipes. |
| **Serial FIFO Queue & Anti-Resurrection** | Operations on a scope run through a serial FIFO promise chain. Calling `remove()` bumps an in-memory per-key `generation` counter synchronously at tick `0`, causing any queued or in-flight `write()` from an older generation to return `{ ok: false, code: 'superseded' }` before writing. |
| **Closed TypeBox Validation & TTL** | Every envelope and payload is closed via `closeContractSchema` (`additionalProperties: false`) and validated on read and write with `checkExact`. Corrupt, tampered, schema-drifted, or expired records are evicted automatically and reported as `missing`. |
| **3-Trigger Auth Lifecycle** | Built-in [Auth Hooks](/hooks/auth/) wire storage disposal automatically: explicit logout wipes all scoped databases; `401` session expiry preserves `preserve-until-ttl` work for post-login recovery while wiping `wipe-immediately` stores; identity verification wipes foreign actor databases on shared workstations. |

## Controlled Form Drafts

### 1. Define a Closed Draft Contract

Use `defineDraftContract(name, options)` with a TypeBox object schema. `defineDraftContract` closes nested object schemas automatically (`additionalProperties: false`) and configures `ttlMs` (default 7 days), `openTimeoutMs` (default `2000ms`), `onSessionExpiry` (`'preserve-until-ttl'` or `'wipe-immediately'`), and optional `cipher`.

```typescript
import { Type } from 'typebox';
import {
  defineDraftContract,
  createScopedDraftStore,
  type DraftPayloadCipher,
  type ScopedStorageIdentity,
} from '@svadmin/core/browser-storage';

export const WorkReportDraftSchema = Type.Object({
  summary: Type.String({ minLength: 1 }),
  rootCause: Type.String(),
  conclusion: Type.String(),
  attachmentIds: Type.Array(Type.String()),
});

export const workReportDraftContract = defineDraftContract('lab.workReportDraft', {
  schema: WorkReportDraftSchema,
  ttlMs: 7 * 24 * 60 * 60 * 1000,
  onSessionExpiry: 'preserve-until-ttl',
});

export const workReportDrafts = createScopedDraftStore(workReportDraftContract);
```

When storing classified text on shared devices, supply a WebCrypto AES-GCM `DraftPayloadCipher` via `options.cipher`. Enabling `cipher` automatically disables plaintext `sessionStorage` WAL mirroring so unencrypted payloads never touch Web Storage.

### 2. Read with 4-State Revision Conflict Detection

Build a 4-tuple `ScopedStorageIdentity` (`{ tenantId?, actorId, scope, entityId }`) and pass the current `serverRevision` (such as an integer version, ETag, or `updatedAt` timestamp) to `read(identity, serverRevision)`. The store never silently overwrites newer server data:

```typescript
const draftIdentity: ScopedStorageIdentity = {
  tenantId: currentTenantId(),
  actorId: currentUserId(),
  scope: 'work-reports',
  entityId: String(report.id),
};

const result = await workReportDrafts.read(draftIdentity, String(report.revision));

switch (result.status) {
  case 'restored':
    // Exact revision match: safe to hydrate the editor form and mark it dirty.
    hydrateForm(result.value);
    break;
  case 'conflict':
    // Server revision advanced from result.draftRevision to result.serverRevision:
    // prompt the operator to compare, adopt over the new baseline, or discard.
    promptConflictBanner({
      draft: result.value,
      draftRevision: result.draftRevision,
      serverRevision: result.serverRevision,
      savedAt: result.savedAt,
    });
    break;
  case 'missing':
    // No draft exists (or an expired/schema-drifted draft was evicted).
    break;
  case 'unavailable':
    // SSR, private browsing restriction, invalid identity, or 2000ms IndexedDB timeout.
    // The form continues normally in memory without throwing.
    break;
}
```

### 3. Write & Clear with Anti-Resurrection Guarantees

```typescript
// Persist snapshot on debounced input or right before dispatching a mutation
await workReportDrafts.write(draftIdentity, String(report.revision), formSnapshot);

// Clear after a confirmed server write or explicit discard; supersedes older queued writes
await workReportDrafts.remove(draftIdentity);
```

In plaintext mode (no `cipher`), `write()` synchronously mirrors envelopes up to `64 KB` into a scoped `sessionStorage` write-ahead slot (`svadmin:draft-wal:v1:...`) at tick `0` before yielding to IndexedDB. If an immediate refresh or `401` redirect interrupts the tab before `IDBTransaction.oncomplete`, the next `read()` rescues the WAL snapshot into IndexedDB and removes the temporary slot.

## Offline Command Outbox & `OfflineSyncBanner`

For mutations that must survive temporary network loss and replay idempotently without duplicate side effects, combine `defineCommand`, `defineOutboxContract`, `useScopedOutbox`, and `@svadmin/ui`'s `<OfflineSyncBanner>`.

### 1. Bind an Outbox Contract to `defineCommand`

`defineCommand` supports `CommandExecutionOptions.idempotencyKey`, forwarding `headers: { 'Idempotency-Key': key }` and `meta: { idempotencyKey: key }` directly to `DataProvider.custom`. Declarative `diagnostics.safe` mappings ensure terminal business errors surface clean user-facing explanations in `<OfflineSyncBanner>` without leaking raw server internals.

```typescript
import { Type } from 'typebox';
import { defineCommand } from '@svadmin/core';
import { defineOutboxContract } from '@svadmin/core/browser-storage';

const SubmitInspectionInput = Type.Object({
  orderId: Type.String({ minLength: 1 }),
  verdict: Type.Union([Type.Literal('pass'), Type.Literal('fail')]),
  note: Type.String(),
});

const SubmitInspectionOutput = Type.Object({
  acceptedAt: Type.String(),
});

export const submitInspectionCommand = defineCommand('SubmitInspection', {
  url: '/api/inspections/submit',
  method: 'post',
  input: SubmitInspectionInput,
  output: SubmitInspectionOutput,
  diagnostics: {
    safe: {
      INSPECTION_LOCKED: 'This inspection order has already been locked by QA.',
      INSTRUMENT_CALIBRATION_EXPIRED: 'Selected instrument calibration has expired.',
    },
  },
});

export const inspectionOutboxContract = defineOutboxContract('lab.inspectionOutbox', {
  commands: {
    submitInspection: submitInspectionCommand,
  },
  maxEntries: 100,
});
```

### 2. Connect `useScopedOutbox` to `<OfflineSyncBanner>`

Call `useScopedOutbox(contract, getIdentity, options?)` during component initialization. It tracks browser `online`/`offline` state, persists mutations before attempting live dispatch via `executeOrEnqueue`, halts ordered FIFO replay on transient network/`5xx`/`408`/`429` or `401` errors, and marks deterministic `4xx` rejections (`400`, `403`, `409`, `422`) as non-retryable `failed` items.

```svelte
<script lang="ts">
  import { useGetIdentity, useInvalidate, useScopedOutbox } from '@svadmin/core';
  import { OfflineSyncBanner } from '@svadmin/ui';
  import { inspectionOutboxContract } from './inspectionOutbox';

  const identity = useGetIdentity();
  const invalidate = useInvalidate();

  const outbox = useScopedOutbox(
    inspectionOutboxContract,
    () => {
      const actorId = identity.data?.id;
      if (actorId === undefined) return null;
      return {
        actorId: String(actorId),
        scope: 'inspections',
        entityId: 'queue',
      };
    },
    {
      onSynced: async () => {
        await invalidate({ resource: 'inspections', invalidates: ['list', 'detail'] });
      },
    },
  );

  async function submitInspection(
    orderId: string,
    revision: number,
    verdict: 'pass' | 'fail',
    note: string,
  ) {
    await outbox.executeOrEnqueue({
      command: 'submitInspection',
      idempotencyKey: `inspection:${orderId}:r${revision}`,
      payload: { orderId, verdict, note },
      resource: 'inspections',
      action: 'submit',
    });
  }
</script>

<OfflineSyncBanner
  isOnline={outbox.isOnline}
  isSyncing={outbox.isSyncing}
  pendingMutations={outbox.pendingMutations}
  onsync={outbox.syncAll}
  onretry={outbox.retryOne}
/>
```

Re-enqueueing an existing `idempotencyKey` coalesces the updated payload in place while preserving its deterministic `Idempotency-Key` header across retries.

## Auth-Coupled 3-Trigger Disposal Lifecycle

When you use `@svadmin/core`'s `useLogout`, `useOnError`, and `useGetIdentity`, browser storage lifecycle notifications run automatically:

1. **Explicit Logout (`notifyExplicitLogout(tenantId?, actorId?)`)**: Triggered when `useLogout()` succeeds. Broadcasts a `BroadcastChannel` (`svadmin:idb-lifecycle`) close signal so sibling tabs release open `IDBDatabase` handles, physically deletes the actor's `svadmin_idb_v1_*` databases, and sweeps emergency WAL keys (`svadmin:draft-wal:v1:*` and `svadmin:outbox-wal:v1:*`).
2. **Session Expiry (`notifySessionExpired(tenantId?)`)**: Triggered when `useOnError()` handles an unauthenticated (`401`) logout transition. Immediately wipes databases configured with `onSessionExpiry: 'wipe-immediately'` and expired databases while preserving `'preserve-until-ttl'` drafts and outbox queues so the same operator recovers unsaved work after re-authenticating.
3. **Identity Verification (`notifyIdentityVerified(tenantId, actorId)`)**: Triggered when `useGetIdentity()` validates an authenticated user. Purges any database belonging to a different `actorId` or past its TTL, guaranteeing zero cross-account residue on shared laboratory or operations terminals.

Custom authentication flows outside `@svadmin/core` hooks can invoke `notifyExplicitLogout`, `notifySessionExpired`, and `notifyIdentityVerified` directly from `@svadmin/core/browser-storage`.

## Choosing the Right Persistence Tool

- Need lightweight JSON preferences (theme, collapsed panels) across tabs? Use [`useLocalStorage`](/hooks/browser/).
- Need debounced server-side updates while editing an existing record online? Use [`useForm({ autoSave })`](/components/autosave/).
- Need crash/`401`-resilient local form drafts with revision conflict checks or idempotent offline mutation replay? Use `@svadmin/core/browser-storage` (`createScopedDraftStore` and `useScopedOutbox` with [`OfflineSyncBanner`](/components/enterprise/)).
