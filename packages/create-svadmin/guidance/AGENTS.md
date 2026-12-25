# svadmin UI Generation Rules

Read `DESIGN.md` before creating, revising, or reviewing any UI. It is the
authority for visual language, page hierarchy, feedback ownership, and
acceptance checks in this project.

## 默认 Schema 与校验

- AI 新生成的业务代码默认使用 TypeBox 1.x：从 `typebox` 导入 `Type` 和
  `Static`，从 `typebox/value` 导入 `Value`。不要使用旧的 `@sinclair/typebox`
  包名，也不要把 Zod 的 `parse` / `safeParse` API 用在 TypeBox Schema 上。
- 除非用户明确要求，否则不要为新业务代码安装或引入 `zod`、`zod/*`、
  Zod resolver，也不要另建一套 Zod Schema。第三方 SDK 的间接 Zod 依赖
  不代表业务项目选择了 Zod。
- 复用已有 TypeBox 资源契约，通过 `Static<typeof Schema>` 推导业务类型，
  使用资源契约的校验入口；独立边界校验使用 `Value.Check` / `Value.Errors`。
  新资源先使用 `create-svadmin add resource`、`generate` / `infer` 或
  `svadmin_generateResource` 生成，再按真实接口收紧契约。
- 已有业务代码使用 Zod 时，先遵循用户要求确认迁移范围；不要为了新增功能
  擅自迁移无关模块，或把依赖的 Zod 包 alias / override 为 TypeBox。

## Product-first generation

Read `PRODUCT.md` before converting a schema, API, or feature list into pages. Build the product brief, workflows, resources, actions, surfaces, and menu in that order. Resources are data contracts; they are not automatic pages or menu entries.

- Keep one primary purpose and one dominant next action per surface.
- Give every core workflow a serving surface or contextual entry.
- Declare loading, empty, error, forbidden, and success states before writing markup.
- Menu count is determined by actual business needs. Never apply a fixed global cap; use roles, task frequency, placement, grouping, and context to keep it legible.
- Run `svadmin vibe review ./svadmin.product.json` before generating UI and `svadmin vibe plan ./svadmin.product.json --role <role-id>` to inspect role-specific navigation.
- Treat review warnings as prompts for product judgment. Do not silently delete business-required workflows or menu entries to make a count pass.

## Platform entrypoints

Before generating or modifying application code, read these stable files
instead of scanning the repository:

- `svadmin.ai.json` — provider capability matrix, resource fields/operations,
  project commands, and forbidden internal imports.
- `src/svadmin.config.ts` — the application composition entrypoint. Add resources
  and plugins here; do not reintroduce ad-hoc provider wiring in `App.svelte`.
- `src/resources.ts` — the generated `ResourceDefinition[]` consumed by the config.

Keep `svadmin.ai.json` and `src/svadmin.config.ts` consistent when you add a
provider or resource. `create-svadmin doctor` fails when the manifest is missing,
invalid, or declares a provider package that `package.json` does not depend on.

Use `npx @svadmin/create add resource <name> --write` to scaffold a
`src/features/<name>/` module (contract + definition + public `index.ts`). Keep
business code inside `src/features/<module>/` and expose it through the module's
`index.ts`; do not add new pages under `src/pages`.

## Required workflow

### Default-first page composition

- Select the page family using the coverage matrix in `DESIGN.md` before
  generating markup. Keep resource-driven `ListPage`, `CreatePage`, `EditPage`,
  and `ShowPage`; never nest complete titled pages.
- For custom business pages, use `PagePattern` with `kind="list"`, `"form"`,
  `"detail"`, `"workspace"`, or `"dashboard"` only when the installed
  `@svadmin/ui` exports it. Otherwise compose the documented `ContentPageShell`
  and `WorkspaceLayout`; do not invent imports or bypass permission checks.
- Use `ConfigurationPage` for settings when available. Provide business-owned
  pending, dirty, failure, and confirmed-success states. A layout supplies
  neither persistence nor access control.
- Start from the matching composition example, not a blank canvas. Keep
  presentation unframed, use existing semantic tokens, and inspect rendered
  long labels, dense data, empty results, and errors before calling it complete.
- Start with `AdminApp`, a provider bundle, and schema-backed resources. Its
  default layout is clean-flat; the default color preset is `default`
  (`#165DFF`) unless the user has saved another selection. Keep explicit theme
  overrides only for intentional changes.
- Keep the built-in list/create/edit/show routes unless the business workflow
  needs a different composition. Do not replace CRUD with static demo tables.
- Use `ResourceOverview` for a permission-aware resource entry page.
- Use `DashboardPage` with `metrics`, `actions`, `secondary`, and default snippets
  for dashboards; use `PageSection`, `WorkspaceLayout`, `FilterToolbar`,
  `SettingsGroup`, and `SettingsFieldRow` for other page compositions.
- Import components from `@svadmin/ui` and configure single-entry Tailwind CSS v4 (`@import "tailwindcss";` followed by `@import "@svadmin/ui/tailwind.css";` in `src/app.css`, appending `@svadmin/{ui-enterprise,ai-elements,surface,editor,flow,dock}/tailwind.css` only when those companion packages are mounted).
  Never import example files or copy example-only CSS into a consumer.
- Metrics must come from the application's provider. Do not manufacture totals,
  success states, actions, or backend capabilities to fill a layout.
- Verify a generated application without resource-page overrides or custom CSS
  before adding domain-specific presentation. Check list, create, edit, show,
  validation, denied permissions, empty/error/loading states, and mobile layouts.
- Keep the generated Bun dependency overrides and `patches/` together. They
  carry tested upstream declaration fixes; do not remove them or enable
  `skipLibCheck` merely to silence dependency errors. Re-run `bun run check`
  and `bun run build` after upgrading a patched dependency.

1. Name the page's single primary workflow and dominant next action.
2. Inventory every heading, description, notice, metric, badge, and data view.
3. Assign each fact and event to one primary UI surface.
4. Reuse `@svadmin/ui` components and semantic Tailwind tokens before writing
   custom markup or raw colors.
5. Verify loading, empty, partial, error, permission, success, and mobile states.

## Type-safe AI development

- Read the actual provider API and resource models before generating a page.
  Do not invent fields or duplicate server/schema types.
- Define module-level contracts with `defineResource(name, schemas)` and derive
  models from TypeBox `Static<typeof Schema>`. Do not duplicate models or use
  declaration merging as proof of runtime validation.
- Use `useList`, `useOne`, `useShow`, and `useMany` with a resource contract.
  `useTable` also infers query rows and `clientData`; `useInfiniteList` and `useSelect`
  use the same contract. String resources, implicit routes, and data generics are
  rejected by the default entry point. Use getters for reactive query inputs.
- Treat network responses, storage contents, and AI tool arguments as `unknown`
  until validated at their boundary. Resource contracts validate CRUD requests
  and responses automatically, but they do not authorize a mutation.
- Provide the full closed record schema with a required string/number `id`.
  Supply create and update schemas explicitly; missing schemas disable writes.
  Extra fields, nested `any`, open dictionaries, and unsupported schema kinds
  are rejected. Do not coerce values or silently remove unexpected fields.
- Define custom calls with `defineCommand` and use `useCustom` or
  `useCustomMutation`. Inputs and outputs must have schemas; URLs and methods
  cannot be overridden by individual calls.
- Bind `useCreate`, `useUpdate`, `useDelete`, and their `Many` variants to an
  explicit contract to infer mutation inputs and results. A bound mutation
  cannot target another resource. `useUpdate` and `useDelete` require an ID.
- Keep required delete variables in `useDeleteMany` calls; both native batch
  providers and single-record fallbacks receive them.
- Bind forms to a contract and a fixed create/edit action. `defaultValues` and
  `setFieldValue` follow the operation schema, including required fields.
  Edit backfill excludes record-only fields.
- Do not import `@svadmin/core/unsafe` in new application pages. It is reserved
  for reviewed metadata-driven framework boundaries, not compatibility fallback.
- Do not automatically retry an invalid write response: inspect the structured
  `writeMayHaveSucceeded` diagnostic and read back the server state first.
- Never silence a mismatch with `any`, double assertions, `@ts-ignore`, or a
  broader index signature. Fix the source contract or validate and narrow it.
- Run the generated project's `bun run check` and focused tests after each
  change. Cover invalid fields and payloads as well as successful paths.
  Passing runtime tests alone does not prove compile-time type safety.

## Feedback invariant

`one event -> one primary feedback surface`

- Field errors are inline.
- Routine success is a 3-second Toast.
- If success changes the page into a completed state, render that state and set
  `successNotification: false` on the hook or form.
- Persistent notices are only for unresolved context, required action, blocking
  failures, or risk. Use `FeedbackNotice`; it has no success variant.
- The first viewport may contain at most one full-width high-emphasis notice.
- A count or status already shown in a badge, table, progress state, or filename
  must not be repeated in a banner or explanatory paragraph.
- Toasts are keyed by event identity when duplicate delivery is possible. Do not
  deduplicate globally by message text.

## Reject generated UI when

- new business code introduces Zod without an explicit user request, or duplicates
  an existing TypeBox contract with a second validation schema;
- success appears simultaneously in a Toast, heading, description, Alert, badge,
  or result summary;
- the page contains decorative explanation panels or nested cards;
- copy only describes the controls or data immediately below it;
- a resolved success banner remains in the normal reading flow;
- desktop or mobile output overlaps, clips, scrolls horizontally, or pushes the
  primary action out of view.
