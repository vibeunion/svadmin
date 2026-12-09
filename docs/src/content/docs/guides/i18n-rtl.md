---
title: Internationalization & RTL
description: 17 built-in locales, lazy dictionary loading, locale metadata helpers, and SvelteKit SSR cookie/handle integration
---

`@svadmin/core` ships full i18n, ICU MessageFormat formatting, locale metadata, and RTL layout support across **17 built-in locales**, keeping the initial client bundle small by eagerly bundling `en` and `zh-CN` while lazy-loading the remaining 15 locale packs on demand.

## 17 Supported Locales

| Code | Language | Direction | Currency | Date Format | Week Starts |
|------|----------|-----------|----------|-------------|-------------|
| `en` | English | LTR | `USD` | `MM/DD/YYYY` | Sunday (`0`) |
| `zh-CN` | 简体中文 | LTR | `CNY` | `YYYY-MM-DD` | Monday (`1`) |
| `zh-TW` | 繁體中文 | LTR | `TWD` | `YYYY/MM/DD` | Sunday (`0`) |
| `ja-JP` | 日本語 | LTR | `JPY` | `YYYY/MM/DD` | Sunday (`0`) |
| `ko-KR` | 한국어 | LTR | `KRW` | `YYYY.MM.DD` | Sunday (`0`) |
| `ar-EG` | العربية | **RTL** | `EGP` | `DD/MM/YYYY` | Saturday (`6`) |
| `de-DE` | Deutsch | LTR | `EUR` | `DD.MM.YYYY` | Monday (`1`) |
| `fr-FR` | Français | LTR | `EUR` | `DD/MM/YYYY` | Monday (`1`) |
| `es-ES` | Español | LTR | `EUR` | `DD/MM/YYYY` | Monday (`1`) |
| `pt-BR` | Português (BR) | LTR | `BRL` | `DD/MM/YYYY` | Sunday (`0`) |
| `ru-RU` | Русский | LTR | `RUB` | `DD.MM.YYYY` | Monday (`1`) |
| `it-IT` | Italiano | LTR | `EUR` | `DD/MM/YYYY` | Monday (`1`) |
| `nl-NL` | Nederlands | LTR | `EUR` | `DD-MM-YYYY` | Monday (`1`) |
| `vi-VN` | Tiếng Việt | LTR | `VND` | `DD/MM/YYYY` | Monday (`1`) |
| `th-TH` | ไทย | LTR | `THB` | `DD/MM/YYYY` | Sunday (`0`) |
| `id-ID` | Bahasa Indonesia | LTR | `IDR` | `DD/MM/YYYY` | Sunday (`0`) |
| `he-IL` | עברית | **RTL** | `ILS` | `DD/MM/YYYY` | Sunday (`0`) |

## Lazy Loading (`loadLocalePack` & `preloadLocalePacks`)

Import from `@svadmin/core/locales/loader` to dynamically load one or more extended locale packs on demand with deduplicated caching:

```typescript
import { loadLocalePack, preloadLocalePacks } from '@svadmin/core/locales/loader';

// Load a single locale pack into the global catalog
await loadLocalePack('ja-JP');

// Preload multiple packs (supports regional aliases like 'ar', 'de', 'he')
const loaded = await preloadLocalePacks(['ar-EG', 'de-DE', 'he-IL']);
```

### Request-Isolated SSR Loading

For SvelteKit SSR or multi-tenant rendering, pass `{ scope }` or `{ global: false }` so loaded dictionaries never leak across concurrent requests:

```typescript
import { createI18nScope } from '@svadmin/core';
import { loadLocalePack, preloadLocalePacks } from '@svadmin/core/locales/loader';

// 1. Preload into a request-scoped map without touching global tables
const translations = await preloadLocalePacks(['ar-EG'], { global: false });

// 2. Or bind directly to a component-tree I18nScope
const scope = createI18nScope({ locale: 'ar-EG', translations });
await loadLocalePack('fr-FR', { scope });
```

## Locale Metadata & RTL Helpers

Query formatting, currency, week-start, and RTL direction metadata from `@svadmin/core` (or `@svadmin/core/locales/loader`):

```typescript
import {
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleMetadata,
  isRtlLocale,
} from '@svadmin/core';

isRtlLocale('ar-EG');        // true
isRtlLocale('he-IL');        // true
isRtlLocale('en');           // false
getLocaleDirection('ar-EG'); // 'rtl'
getLocaleDisplayName('ja-JP'); // '日本語'

const meta = getLocaleMetadata('de-DE');
// { code: 'de-DE', displayName: 'Deutsch', direction: 'ltr', currency: 'EUR',
//   numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 2 },
//   dateFormat: 'DD.MM.YYYY', firstDayOfWeek: 1, ... }
```

All `@svadmin/ui`, `@svadmin/charts`, and `<DevTools>` components inherit `dir="rtl"` / `dir="ltr"` via `<ConfigProvider>` or `<html dir="rtl">`, flipping logical spacing (`ms-*`, `me-*`, `ps-*`, `pe-*`), table pinning, drawers, and chart axes automatically.

## SvelteKit SSR Cookie & Handle Integration

`@svadmin/sveltekit/ssr` wires cookie-driven locale detection, RTL HTML injection, and request-isolated dictionary hydration end-to-end:

### 1. `src/hooks.server.ts`

```typescript
import type { Handle } from '@sveltejs/kit';
import { createSvelteKitHandle } from '@svadmin/sveltekit/ssr';

const svadminHandle = createSvelteKitHandle();

export const handle: Handle = async ({ event, resolve }) => {
  if (event.url.pathname === '/api/health') {
    return resolve(event);
  }
  return svadminHandle({ event, resolve });
};
```

`createSvelteKitHandle`:
1. Reads `svadmin_locale` cookie (falling back to `Accept-Language` and `defaultLocale`).
2. Computes `direction = getLocaleDirection(locale)` (`'ltr'` or `'rtl'`).
3. Preloads the active locale pack safely via `preloadLocalePacks([locale], { global: false })` into `event.locals.svadmin.translations`.
4. Injects `lang`, `dir`, and `data-color-scheme` directly onto `<html>` via `transformPageChunk` so SSR HTML renders with zero RTL flash.

### 2. `src/routes/+layout.server.ts` & `+layout.svelte`

Dehydrate `translations` from `locals.svadmin` in `+layout.server.ts` and pass the hydrated `translations` into `createI18nScope` inside `+layout.svelte`:

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import { createI18nScope, provideI18nScope, setLocale } from '@svadmin/core';
  import { hydrateAdminState } from '@svadmin/sveltekit/ssr';
  import type { LayoutData } from './$types';

  let { data, children }: { data: LayoutData; children?: import('svelte').Snippet } = $props();

  const hydrated = hydrateAdminState(data?.adminState);
  const hydratedTranslations =
    (hydrated.meta['translations'] as Record<string, Record<string, string>> | undefined)
    ?? data?.translations;

  const i18nScope = createI18nScope({
    locale: hydrated.locale,
    ...(hydratedTranslations ? { translations: hydratedTranslations } : {}),
  });
  provideI18nScope(i18nScope);
  void setLocale(hydrated.locale);
</script>

{@render children?.()}
```

See [SvelteKit Integration](/providers/sveltekit/) for the complete `+layout.server.ts` and Form Actions setup.
