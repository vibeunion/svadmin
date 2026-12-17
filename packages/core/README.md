# `@svadmin/core`

Headless reactive hooks, typed contracts, and controlled browser persistence primitives for Svelte 5 admin applications.

## Schema Form Validation

Use the existing `useForm.validate` callback with a shared TypeBox schema:

```ts
import { Type, type Static } from 'typebox';
import { createSchemaFormValidator, useForm } from '@svadmin/core';

const Input = Type.Object({
  title: Type.String({ minLength: 1 }),
  quantity: Type.Integer({ minimum: 1 }),
});
type Input = Static<typeof Input>;

const form = useForm({
  resource: 'items',
  defaultValues: { title: '', quantity: 1 } satisfies Input,
  validate: createSchemaFormValidator(Input, {
    message: ({ path }) => path === '/quantity' ? 'Enter a positive integer' : 'Required',
  }),
});
```

Validation does not coerce or strip input. It returns `null` on success or the
first error per field. JSON Pointer paths map to dotted fields (`items.0.name`);
root errors map to `_form`. Use `field(pointer)` and `formField` when an
application uses another naming convention. `references` supports TypeBox refs.
Message callbacks receive only the path and error type, not submitted values.

This adapter prevents invalid form submissions through normal `useForm`
validation. Authorization, domain commands, and server validation remain the
application's responsibility. Root errors require a form-level error display.

## Controlled Browser Storage (`@svadmin/core/browser-storage`)

`@svadmin/core/browser-storage` provides scope-isolated IndexedDB primitives for form crash/expiry recovery and idempotent offline command replay without global transparent query caching:

- **Form Drafts (`defineDraftContract`, `createScopedDraftStore`, `DraftPayloadCipher`)**:
  - Physical per-`(tenantId, actorId)` FNV-1a IndexedDB database partitioning (`svadmin_idb_v1_<tenantHash>_<actorHash>`).
  - Closed TypeBox object schemas (`closeContractSchema` enforcing `additionalProperties: false`), `2000ms` fail-fast `open()` timeout fuse with late-handle auto-close, serial FIFO transaction queue, and `generation` anti-resurrection fences on `remove()`.
  - 4-state `serverRevision` conflict check (`restored` | `conflict` | `missing` | `unavailable`), `0-tick` synchronous `64 KB` `sessionStorage` write-ahead rescue in plaintext mode, and optional WebCrypto AES-GCM encryption via `DraftPayloadCipher`.
- **Offline Command Outbox (`defineOutboxContract`, `createScopedOutboxStore`, `useScopedOutbox`)**:
  - Pairs with `defineCommand` (`CommandExecutionOptions.idempotencyKey` -> `Idempotency-Key` header + `meta.idempotencyKey`) and `@svadmin/ui`'s `<OfflineSyncBanner>`.
  - Single-flight FIFO replay (`executeOrEnqueue`, `syncAll`, `retryOne`), `idempotencyKey` payload coalescing, automatic pause on network/`5xx`/`408`/`429` transport failures or `401` session expiry, and non-retryable `failed` isolation with declarative `diagnostics.safe` messages on terminal `4xx` domain rejections.
- **3-Trigger Auth Lifecycle (`notifyExplicitLogout`, `notifySessionExpired`, `notifyIdentityVerified`)**:
  - Automatically wired into `useLogout`, `useOnError`, and `useGetIdentity`: explicit logout wipes all scoped databases across tabs via `BroadcastChannel`; `401` session expiry preserves `preserve-until-ttl` drafts/outboxes while wiping `wipe-immediately` stores; identity verification on shared workstations purges foreign actor databases immediately.
