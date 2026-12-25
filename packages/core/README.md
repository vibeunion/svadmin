# `@svadmin/core`

Headless reactive hooks (80 `use*` hooks), TypeBox 1.x closed resource/command/draft contracts, 3-tier perceptual OKLCH theme derivation, 16 enterprise locale packs, W3C WebMCP page-tool bridges, and controlled IndexedDB persistence primitives for Svelte 5 admin applications.

## Install

```bash
bun add @svadmin/core @tanstack/svelte-query typebox svelte
```

## Key Subpath Exports

- `@svadmin/core` — 80 reactive hooks (`useList`, `useOne`, `useForm`, `useTable`, `useCreate`, `useUpdate`, `useDelete`, `useStepsForm`, `useScopedOutbox`, `useAgentTool`, `useRequest`, `useCan`, `useLogin`, etc.), `DataProvider` / `AuthProvider` / `AccessControlProvider` contracts, and `ResourceTypeMap`.
- `@svadmin/core/resource-contract` & `./schema-form` — `defineResource`, `defineCommand`, `defineDraftContract`, and `validateSchemaFormValue` powered by TypeBox 1.x (`typebox`).
- `@svadmin/core/webmcp` & `./agent-tool` — W3C WebMCP (`document.modelContext`) tool registration separating safe `fill` draft prefill from confirmation-gated `submit` mutations.
- `@svadmin/core/browser-storage` — Controlled, user/tenant-scoped IndexedDB draft and offline outbox storage.
- `@svadmin/core/color-algorithm` & `./theme` — Perceptual OKLCH color scale derivation, W3C DTCG import/export, and contrast clamping.
- `@svadmin/core/locales/*` — 16 built-in enterprise locale bundles (including RTL `ar-EG` and `he-IL`).

## TypeBox 1.x Schema Form Validation

```ts
import { Type, type Static } from 'typebox';
import { defineResource, useForm } from '@svadmin/core';

const ItemRecord = Type.Object({
  id: Type.String(),
  title: Type.String({ minLength: 1 }),
  quantity: Type.Integer({ minimum: 1 }),
});
const ItemCreate = Type.Object({
  title: Type.String({ minLength: 1 }),
  quantity: Type.Integer({ minimum: 1 }),
});
type ItemCreate = Static<typeof ItemCreate>;

export const itemsContract = defineResource('items', {
  record: ItemRecord,
  create: ItemCreate,
  update: Type.Partial(ItemCreate),
});

const form = useForm({
  resource: itemsContract,
  action: 'create',
  defaultValues: { title: '', quantity: 1 } satisfies ItemCreate,
});
```

License: MIT
