---
title: Configuration
description: Complete configuration reference for svadmin
---

## AdminApp Props

| Prop | Type | Required | Default |
|------|------|----------|---------|
| `dataProvider` | `DataProvider \| Record<string, DataProvider>` | ✅ | — |
| `providerBundle` | `ProviderBundle` | — | — |
| `authProvider` | `AuthProvider` | — | — |
| `accessControlProvider` | `AccessControlProvider` | — | — |
| `auditLogProvider` | `AuditLogProvider` | — | — |
| `organizationProvider` | `OrganizationProvider` | — | — |
| `identityGovernanceProvider` | `IdentityGovernanceProvider` | — | — |
| `sessionProvider` | `SessionProvider` | — | — |
| `credentialProvider` | `CredentialProvider` | — | — |
| `liveProvider` | `LiveProvider` | — | — |
| `chatProvider` | `ChatProvider` | — | — |
| `agentProvider` | `AgentProvider` | — | — |
| `taskProvider` | `TaskProvider` | — | — |
| `tenantAdapter` | `TenantAdapter` | — | — |
| `resources` | `ResourceDefinition[]` | ✅ | — |
| `routerProvider` | `RouterProvider` | — | Hash router |
| `title` | `string` | — | `'Admin'` |
| `defaultTheme` | `'light' \| 'dark' \| 'system'` | — | `'system'` |
| `themeConfig` | `ThemeConfig` | — | — |
| `initialPreferences` | `Partial<UiPreferences>` | — | — |
| `navigation` | `'side' \| 'top' \| 'mix' \| 'split'` | — | `'side'` |
| `keepAliveTabs` | `boolean` | — | `true` |
| `enableLockScreen` | `boolean` | — | `true` |
| `getInitialState` | `() => Promise<Record<string, unknown>> \| Record<string, unknown>` | — | — |
| `access` | `(initialState) => Record<string, boolean>` | — | — |
| `menuLoader` | `(context) => Promise<MenuEntry[]> \| MenuEntry[]` | — | — |
| `pageRoutes` | `Record<string, PageRouteEntry \| Snippet>` | — | — |
| `isolateRouteErrors` | `boolean` | — | `true` |
| `devtoolsEnabled` | `boolean` | — | `DEV` |

`providerBundle.dataProvider` satisfies the required data provider when the top-level `dataProvider` prop is omitted. For incremental migration, top-level provider props override fields with the same name in `providerBundle`. Enterprise providers are tree-scoped; missing providers leave the corresponding built-in settings controls unavailable rather than using demo persistence.

Provider contracts define the UI/backend boundary. The backend must still enforce authorization and tenant scope for every call. Sensitive mutations should implement business persistence and audit persistence atomically on the server; calling `writeAuditEntry()` separately from a remote mutation does not create a distributed transaction.

Enterprise provider methods receive `EnterpriseRequestContext` from the active `AdminApp` tree. `writeAuditEntry()` is fail-closed and requires an `AuditLogProvider`; it is not a replacement for a backend transaction that commits the sensitive mutation and its audit record together.

## Validated Audit Contracts

Wrap remote audit implementations with `withValidatedAuditProvider(transport)`.
`AuditLogTransport.create` and `get` return `Promise<unknown>`; the wrapper
validates input and returned records before exposing `AuditLogProvider`.
Global registration also installs this wrapper. Audit records are append-only:
the old `update` method is removed.

`writeAuditEntry` accepts `AuditDraft`, without caller-supplied `id` or
`timestamp`. It creates a canonical UTC timestamp, snapshots plain JSON data,
waits for the handler, and checks the persistent provider's receipt against the
original input. A provider may add server-generated fields but must preserve
submitted values. Invalid or unconfirmed writes reject with a sanitized
`AuditError`; `writeMayHaveSucceeded` warns against assuming rollback or blindly
retrying. The best-effort `audit` helper logs sanitized failures instead of
providing durable-write acknowledgement.

Migration changes:

- `resource` is optional for login/logout events, not an empty string.
- `tenantId`, `requestId`, `traceId`, `mutationId`, and `outcome` remain explicit
  event fields. `details` is no longer renamed to `data`.
- Optional fields must be omitted, not explicitly set to `undefined`. Nested
  values must be plain JSON; dates, accessors, cycles and nonfinite numbers fail.
- Supabase's audit handler stores the entire validated event in `audit_log.details`,
  alongside the indexed `action`, `resource`, `record_id`, `user_id`, and
  `created_at` columns. Numeric record ID `0` remains `"0"`. Readers of the old
  details-only storage format must migrate; the adapter does not rewrite history.
- Supabase database rejection is not successful delivery. Validated rejections
  produce `WRITE_REJECTED`; malformed receipts, timeouts, and transport failures
  produce `WRITE_OUTCOME_UNKNOWN`.

These checks validate data contracts, not backend authorization, retention,
append-only database enforcement, or atomic business/audit persistence.

## Resource Definition

```typescript
interface ResourceDefinition {
  name: string;               // URL segment (e.g. 'posts')
  label: string;              // Display name (e.g. 'Blog Posts')
  icon?: string;              // Sidebar icon
  primaryKey?: string;        // Default: 'id'
  fields: FieldDefinition[];
  defaultSort?: Sort;
  pageSize?: number;          // Default: 10
  canCreate?: boolean;        // Default: true
  canEdit?: boolean;
  canDelete?: boolean;
  canShow?: boolean;
  meta?: Record<string, unknown> & {
    dataProviderName?: string;  // For multi-provider setups
  };
}
```

## Field Definition

```typescript
interface FieldDefinition {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'date' | 'select' | 'multiselect'
    | 'tags' | 'textarea' | 'richtext' | 'image' | 'images' | 'json'
    | 'relation' | 'color' | 'url' | 'email' | 'phone';
  required?: boolean;
  searchable?: boolean;
  sortable?: boolean;
  width?: string;
  showInList?: boolean;
  showInForm?: boolean;
  showInCreate?: boolean;
  showInEdit?: boolean;
  showInShow?: boolean;
  options?: { label: string; value: string | number }[];
  defaultValue?: unknown;
  resource?: string;       // Related resource (relations)
  optionLabel?: string;
  optionValue?: string;
  validate?: (value: unknown) => string | null;
}
```

## Theme Configuration

Use `themeConfig` to select the color preset and layout style. The UI default
layout is `clean-flat`; `default` is an explicit opt-out.

```svelte
<AdminApp
  {dataProvider}
  {resources}
  defaultTheme="system"
  themeConfig={{
    colorPreset: 'default',
    layoutPreset: 'clean-flat',
  }}
/>
```

`ThemeConfig` supports the following options:

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `strategy` | `'standard' \| 'dark-first'` | `'standard'` | Controls whether dark mode adds `.dark` or light mode adds `.light` |
| `colorPreset` | `ColorPreset \| string` | `'default'` | Built-in or registered color preset; persisted or explicit selections still take precedence |
| `layoutPreset` | `'default' \| 'clean-flat'` | `'clean-flat'` | Layout treatment for the application shell. `'default'` opts out |
| `cssOverrides` | `Record<string, string>` | — | CSS variables injected on `<html>` |
| `disableColorScheme` | `boolean` | `false` | Skip the built-in `color-scheme` attribute |

Nine color presets are built in. The built-in preset is the default:

| Theme | ID | Preview color |
|-------|----|---------------|
| Default | `default` | `#165DFF` |
| Neutral | `neutral` | `#71717a` |
| Indigo | `indigo` | `#4f46e5` |
| Blue | `blue` | `#3b82f6` |
| Green | `green` | `#22c55e` |
| Rose | `rose` | `#f43f5e` |
| Orange | `orange` | `#f97316` |
| Violet | `violet` | `#8b5cf6` |
| Stripe | `stripe` | `#635bff` |

The built-in accent preset id is `default`. Persisted or configured ids that no
longer exist (for example ids saved by older releases) are normalized to
`default` at runtime, so a stale value degrades to the built-in palette instead
of leaving the document with an unknown `data-theme` and no tokens. Bump the
preset id in your own `themeConfig` when you rename a registered preset.

Use `registerColorPreset()` to add a custom preset, or use
`setColorTheme()`/`getColorThemes()` for runtime selection.

`registerColorTheme({ name, label, color })` derives a full 10-step OKLCH scale
from one brand hex and registers light/dark tokens (primary, ring, sidebar,
chart-1…5) with contrast-checked foregrounds. Persist or share palettes with
`exportColorThemes()` and `importColorThemes(document)`. The document is
versioned and validated: non-color values, unknown CSS variables, duplicate
names, and unsupported versions are rejected before anything is registered.

Design-tool tokens are supported too: `parseDtcgTheme(document)` reads DTCG
(`$value` / `$type`, nested groups, `{alias}` references), and
`presetFromDtcg({ name, color, document })` merges them over a generated
palette. `auditThemeContrast(preset)` returns WCAG AA/AAA ratios for the pairs
that decide readability; `bun run check:theme-contrast` fails when generated
palettes regress or the committed snapshot drifts.

Icon names in `MenuItem.icon` and resource definitions resolve through the icon
registry. `@lucide/svelte` supplies the defaults; add or override names with
`registerIcons()` from `@svadmin/ui/icons`, and observe unknown names with
`setIconMissHandler()` instead of silently rendering nothing. Sprite sheets and
remote SVG sets use `registerIconSources()` and render through `<Icon name>`:

```svelte
<script>
  import { Icon, registerIconSources } from '@svadmin/ui';
  registerIconSources({ report: { type: 'sprite', url: '/icons/sprite.svg', symbolPrefix: 'ui-' } });
</script>

<Icon name="report" label="Report" />
```

Schema forms declare layout without host components: `layout: { type: 'grid',
columns: 2 }` on a field, or `{ type: 'section', title }` / `{ type: 'steps',
step, title }` on the first field of each group. `resolveSchemaFormLayout(schema)`
exposes the resulting plan; layout never changes validation or submitted data.

## App defaults

`ConfigProvider` is the app-level place to set defaults once. Descendants read them
through `useComponentConfig()`, and later changes flow through like `locale` and
`componentSize`.

| Prop | Purpose |
|------|---------|
| `componentDefaults` | Statically typed defaults for `Button`, `Input`, `Table` (`AutoTable`), `Form` (`AutoForm`), `Empty` (`EmptyState`), and `Pagination` (`ListPagination`). An explicit prop wins, and unknown component keys are not accepted as an untyped global prop injector. Select, Badge, and Tag follow `componentSize` and `density`. |
| `cssOverrides` | Scoped CSS custom property overrides (`Record<string, string>`) applied inside the `ConfigProvider` subtree. |
| `localeMessages` | Scoped component UI copy overrides merged before `@svadmin/core` translations. |
| `empty` | Default empty-state title, description, and image. |
| `pagination` | Default page size, page-size options, summary, simple mode, and jumper. |
| `getPopupContainer` | Element or selector where popups and overlays mount. The callback receives the trigger or anchor node for Dropdown, Popover, Dialog, Sheet, and Tooltip, so `node?.closest(...)` can see the source tree. The default is `document.body`. |

```svelte
<ConfigProvider
  componentDefaults={{ Button: { variant: 'outline' } }}
  empty={{ title: 'Nothing here', description: 'Create the first record.' }}
  pagination={{ pageSize: 20, showJumper: true }}
  getPopupContainer={(node) => node?.closest('.workspace') ?? document.body}
>
  <AdminApp {dataProvider} {resources} />
</ConfigProvider>
```

## Custom routes and direct URLs

Resource list, create, edit, show, and clone routes already pass through
`ResourceAccessGuard`. A `pageRoutes` entry does not. When the route omits
`access`, `AdminApp` inherits the most specific menu item whose `href` matches
the current path and uses that item's `meta.resource` and `meta.action`
(`list` when the action is omitted). A more specific menu item without
`meta.resource` stays public. `access: false` keeps the route public even when
a parent menu item is protected.

```svelte
<AdminApp
  {dataProvider}
  {resources}
  {accessControlProvider}
  menu={[
    { name: 'reports', label: 'Reports', href: '/reports', meta: { resource: 'reports', action: 'list' } },
  ]}
  pageRoutes={[
    { path: '/reports', component: ReportsPage },
    { path: '/reports/:id', component: ReportPage, access: { resource: 'reports', action: 'show', idParam: 'id' } },
  ]}
/>
```

Opening `#/reports` checks `reports:list`. Opening `#/reports/42` checks
`reports:show` for id `42`. These checks only affect presentation. The backend
still has to enforce the same policy.

## Internationalization (I18n)

`@svadmin/core` includes a lightweight internationalization system via the `useTranslation` hook. In components, keep the returned object intact and access its properties in markup so Svelte reads the latest values during render:

```svelte
<script>
  import { useTranslation, addTranslations } from '@svadmin/core';

  const i18n = useTranslation();

  addTranslations('ja-JP', { 'common.test': 'テスト' });
</script>

<h1>{i18n.t('common.save')}</h1>
<p>Current language: {i18n.locale}</p>
<button onclick={() => i18n.setLocale('ja-JP')}>Switch to Japanese</button>
```

## Zero-FOUC Theme Hydration & Tailwind CSS v4 Entries

- **Default Layout Preset**: `DEFAULT_ADMIN_LAYOUT_PRESET` defaults to `'clean-flat'` (`@svadmin/ui`); set `themeConfig={{ layoutPreset: 'classic' }}` only when framed legacy controls are explicitly required.
- **Zero-FOUC Hydration**: Use `@svadmin/ui/zero-fouc-theme` and `@svadmin/ui/ui-preferences` in `app.html` / root layout initialization so persisted color presets, dark/light mode, density, and RTL direction apply before first paint.
- **7 Self-Contained `./tailwind.css` Entries**: Always import `@svadmin/ui/tailwind.css` in `src/app.css`, and append `@svadmin/{ui-enterprise,ai-elements,surface,editor,flow,dock}/tailwind.css` for any mounted companion packages.
