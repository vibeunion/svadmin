---
title: 国际化与 RTL 布局
description: 17 种内置语种、按需懒加载、区域元数据工具及 SvelteKit SSR Cookie/Handle 集成
---

`@svadmin/core` 内置 **17 种语言**、ICU MessageFormat 格式化、区域元数据与完整 RTL 镜像布局支持。为控制首屏包体积，核心入口仅默认打入 `en` 与 `zh-CN`，其余 15 个扩展语言包按需懒加载。

## 17 种内置语言

| 语言代码 | 语言名称 | 排版方向 | 货币 | 日期格式 | 周起始日 |
|----------|----------|----------|------|----------|----------|
| `en` | English | LTR | `USD` | `MM/DD/YYYY` | 周日 (`0`) |
| `zh-CN` | 简体中文 | LTR | `CNY` | `YYYY-MM-DD` | 周一 (`1`) |
| `zh-TW` | 繁體中文 | LTR | `TWD` | `YYYY/MM/DD` | 周日 (`0`) |
| `ja-JP` | 日本語 | LTR | `JPY` | `YYYY/MM/DD` | 周日 (`0`) |
| `ko-KR` | 한국어 | LTR | `KRW` | `YYYY.MM.DD` | 周日 (`0`) |
| `ar-EG` | العربية | **RTL** | `EGP` | `DD/MM/YYYY` | 周六 (`6`) |
| `de-DE` | Deutsch | LTR | `EUR` | `DD.MM.YYYY` | 周一 (`1`) |
| `fr-FR` | Français | LTR | `EUR` | `DD/MM/YYYY` | 周一 (`1`) |
| `es-ES` | Español | LTR | `EUR` | `DD/MM/YYYY` | 周一 (`1`) |
| `pt-BR` | Português (BR) | LTR | `BRL` | `DD/MM/YYYY` | 周日 (`0`) |
| `ru-RU` | Русский | LTR | `RUB` | `DD.MM.YYYY` | 周一 (`1`) |
| `it-IT` | Italiano | LTR | `EUR` | `DD/MM/YYYY` | 周一 (`1`) |
| `nl-NL` | Nederlands | LTR | `EUR` | `DD-MM-YYYY` | 周一 (`1`) |
| `vi-VN` | Tiếng Việt | LTR | `VND` | `DD/MM/YYYY` | 周一 (`1`) |
| `th-TH` | ไทย | LTR | `THB` | `DD/MM/YYYY` | 周日 (`0`) |
| `id-ID` | Bahasa Indonesia | LTR | `IDR` | `DD/MM/YYYY` | 周日 (`0`) |
| `he-IL` | עברית | **RTL** | `ILS` | `DD/MM/YYYY` | 周日 (`0`) |

## 按需懒加载（`loadLocalePack` 与 `preloadLocalePacks`）

从 `@svadmin/core/locales/loader` 导入加载器，即可按需动态拉取并缓存扩展语言包：

```typescript
import { loadLocalePack, preloadLocalePacks } from '@svadmin/core/locales/loader';

// 按需加载单个语言包到全局词表
await loadLocalePack('ja-JP');

// 批量预加载（支持短标签与区域别名，如 'ar'、'de'、'he'）
const loaded = await preloadLocalePacks(['ar-EG', 'de-DE', 'he-IL']);
```

### 请求级隔离加载（SSR 安全）

在 SvelteKit SSR 或并发多租户场景下，传入 `{ scope }` 或 `{ global: false }` 可避免修改全局词表造成跨请求串话：

```typescript
import { createI18nScope } from '@svadmin/core';
import { loadLocalePack, preloadLocalePacks } from '@svadmin/core/locales/loader';

// 1. 仅返回字典映射，不写入全局 locales
const translations = await preloadLocalePacks(['ar-EG'], { global: false });

// 2. 注入到独立组件树 I18nScope 中
const scope = createI18nScope({ locale: 'ar-EG', translations });
await loadLocalePack('fr-FR', { scope });
```

## 区域元数据与 RTL 判定工具

从 `@svadmin/core`（或 `@svadmin/core/locales/loader`）直接读取数字格式、货币、周起始日与 RTL 方向元数据：

```typescript
import {
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleMetadata,
  isRtlLocale,
} from '@svadmin/core';

isRtlLocale('ar-EG');          // true
isRtlLocale('he-IL');          // true
isRtlLocale('en');             // false
getLocaleDirection('ar-EG');   // 'rtl'
getLocaleDisplayName('ja-JP'); // '日本語'

const meta = getLocaleMetadata('de-DE');
// { code: 'de-DE', displayName: 'Deutsch', direction: 'ltr', currency: 'EUR',
//   numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 2 },
//   dateFormat: 'DD.MM.YYYY', firstDayOfWeek: 1, ... }
```

所有 `@svadmin/ui`、`@svadmin/charts` 与 `<DevTools>` 组件均基于逻辑 CSS 属性（`ms-*`、`me-*`、`ps-*`、`pe-*`）响应 `<ConfigProvider direction="rtl">` 或 `<html dir="rtl">`，自动翻转固定列、抽屉、弹窗与图表坐标轴。

## SvelteKit SSR Cookie 与 Handle 集成

`@svadmin/sveltekit/ssr` 提供从请求 Cookie 提取语言到客户端无闪屏注水的完整链路：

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

`createSvelteKitHandle` 会自动完成：
1. 读取 `svadmin_locale` Cookie（回退至 `Accept-Language` 与 `defaultLocale`）。
2. 计算 `direction = getLocaleDirection(locale)`（`'ltr'` 或 `'rtl'`）。
3. 通过 `preloadLocalePacks([locale], { global: false })` 安全预加载当前语种词表并写入 `event.locals.svadmin.translations`。
4. 利用 `transformPageChunk` 在服务端直接向 `<html>` 注入 `lang`、`dir` 与 `data-color-scheme`，消除首屏 RTL 闪烁。

### 2. `src/routes/+layout.server.ts` 与 `+layout.svelte`

在 `+layout.server.ts` 中脱水传递 `translations`，并在 `+layout.svelte` 中将注水后的 `translations` 传给 `createI18nScope`：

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

完整 `+layout.server.ts` 与服务端 Form Actions 配置请参阅 [SvelteKit 集成](/zh-cn/providers/sveltekit/)。
