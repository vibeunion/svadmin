# Dependency Type Repairs

These patches repair declarations against the installed runtime. They do not
disable diagnostics, replace dependency modules with ambient shims, or establish
repository-wide type safety. `check:types:dependencies` must remain enabled.

All non-security, non-template patches are enforced by `bun run check:patches`
to be **strictly `.d.ts` / `.d.cts` / `.d.mts`-only** (`runtime-and-contract=0`).
Runtime compatibility protections now ship directly inside `@svadmin/*` adapter
packages so downstream npm/pnpm consumers receive them without root Bun patches:

- `@refinedev/core@5.0.12` *(isolated to `refine-core` scaffold pack)*: replace
  the unresolved build-time `@definitions/index` alias with the shipped relative
  definitions entry in all three declaration formats.
- `@tanstack/svelte-query@6.4.5` and `@tanstack/svelte-table@9.3.1`: point
  reactive-module declaration imports at the shipped `.svelte.js` modules.
  Extensionless `.svelte` imports caused Svelte checking to invent component
  default exports. Actual component imports are unchanged.
- `vidstack@1.15.7`: switch `dashjs` default import to namespace import in the
  published declaration file (`1.15.7` is still latest).
- `bits-ui@2.22.0` *(mirrored in `create-svadmin` template)*: express the
  Button/Calendar component signatures without expanding `keyof` across their
  DOM-property unions, and refer floating CSS output to installed `csstype`.
- `svelte-toolbelt@0.10.7`: import `Expand` explicitly in the box declarations
  and derive the sleep handle from `ReturnType<typeof setTimeout>`.
- `@xyflow/system@1.0.2`: retain the `NodeBase` constraint when removing
  user-supplied measured dimensions (`Omit<NodeType, 'measured'> & Omit<NodeBase, 'measured'>`)
  so `exactOptionalPropertyTypes` preserves custom literals and generic bounds.
- `@xyflow/svelte@2.1.0` *(pure `.d.ts`)*: replace the ES2024
  `PromiseWithResolvers<boolean>` ambient type in `dist/store/initial-store.svelte.d.ts`
  with `ReturnType<typeof withResolvers<boolean>>`. The ES2022 runtime
  `Promise.withResolvers` fallback now ships inside `@svadmin/flow`
  (`packages/flow/src/internal/with-promise-resolvers.ts`).
- `@supabase/auth-js@2.121.0` *(pure `.d.ts`: only `dist/{main,module}/lib/webauthn.dom.d.ts`)*:
  align WebAuthn DOM JSON declarations under `exactOptionalPropertyTypes`.
  The binary-safe WebAuthn credential and extension serializer now ships inside
  `@svadmin/supabase/webauthn` (`packages/supabase/src/webauthn.ts`).
- `elysia@1.4.34` *(pure `.d.ts`: 8 declaration files, zero `.orig`, zero JS)*:
  guard generic indexes, isolate TypeBox definitions from Standard Schema
  definitions, and fix `CookieOptions.secrets` optionality. Standard Schema
  validation, RFC 6901 issue normalization, `dynamic: true` `compiled.Errors`
  recovery, and mixed model registry loading now ship inside
  `@svadmin/elysia/standard-schema` (`packages/elysia/src/standard-schema.ts`).
- `drizzle-orm@1.0.0-rc.2-63dd281` *(pure `.d.ts`/`.d.cts`: 42 declaration files, zero JS)*:
  restore omitted `ColumnBuilder.config`, role fields, and `getSQL` declarations,
  use module types from `@cloudflare/workers-types` for D1, make mutable column
  builders invariant, remove protected `session` from MySQL union exclusions,
  and fix TS 7.1 `MySql2Session` / `BunMySqlSession` HKT arguments. Upstream
  `1.0.0-rc.6` currently fails `skipLibCheck: false` due to missing
  `*DatabaseBuilders` declarations. PostgreSQL `savepoint`-safe transaction
  dispatch now ships inside `@svadmin/drizzle`
  (`packages/drizzle/src/postgres-transaction.ts`) and is applied automatically
  in `createDrizzleDataProvider`.

Negative type fixtures live in `scripts/fixtures/{bits,drizzle,elysia,flow,supabase}-types`.
Adapter runtime regressions live in `packages/supabase/src/webauthn-contract.test.ts`,
`packages/drizzle/src/postgres-transaction.test.ts`,
`packages/elysia/src/declaration-contract.test.ts` (including standalone Node 22
CommonJS verification), and `packages/flow/src/components/FlowCanvas.test.svelte.ts`.
