import type { I18nScope } from '../i18n-types.js';
import {
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleMeta,
  getLocaleMetadata,
  isRtlLocale,
  LOCALE_DISPLAY_NAMES,
  LOCALE_META,
  LOCALE_METADATA,
  RTL_LOCALES,
  type ExtraLocaleCode,
  type LocaleCode,
  type LocaleDirection,
  type LocaleMetadata,
  type LocaleNumberFormatMeta,
  type WeekStartDay,
} from './meta.js';

const LOCALE_LOADERS: Record<ExtraLocaleCode, () => Promise<Record<string, string>>> = {
  'zh-TW': async () => (await import('./zh-TW.js')).zhTW,
  'ja-JP': async () => (await import('./ja-JP.js')).jaJP,
  'ko-KR': async () => (await import('./ko-KR.js')).koKR,
  'ar-EG': async () => (await import('./ar-EG.js')).arEG,
  'de-DE': async () => (await import('./de-DE.js')).deDE,
  'fr-FR': async () => (await import('./fr-FR.js')).frFR,
  'es-ES': async () => (await import('./es-ES.js')).esES,
  'pt-BR': async () => (await import('./pt-BR.js')).ptBR,
  'ru-RU': async () => (await import('./ru-RU.js')).ruRU,
  'it-IT': async () => (await import('./it-IT.js')).itIT,
  'nl-NL': async () => (await import('./nl-NL.js')).nlNL,
  'vi-VN': async () => (await import('./vi-VN.js')).viVN,
  'th-TH': async () => (await import('./th-TH.js')).thTH,
  'id-ID': async () => (await import('./id-ID.js')).idID,
  'he-IL': async () => (await import('./he-IL.js')).heIL,
};

const LOCALE_ALIASES: Record<string, ExtraLocaleCode> = {
  'zh-tw': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-mo': 'zh-TW',
  'zh-hant': 'zh-TW',
  ja: 'ja-JP',
  'ja-jp': 'ja-JP',
  ko: 'ko-KR',
  'ko-kr': 'ko-KR',
  ar: 'ar-EG',
  'ar-eg': 'ar-EG',
  'ar-sa': 'ar-EG',
  de: 'de-DE',
  'de-de': 'de-DE',
  fr: 'fr-FR',
  'fr-fr': 'fr-FR',
  es: 'es-ES',
  'es-es': 'es-ES',
  pt: 'pt-BR',
  'pt-br': 'pt-BR',
  'pt-pt': 'pt-BR',
  ru: 'ru-RU',
  'ru-ru': 'ru-RU',
  it: 'it-IT',
  'it-it': 'it-IT',
  nl: 'nl-NL',
  'nl-nl': 'nl-NL',
  vi: 'vi-VN',
  'vi-vn': 'vi-VN',
  th: 'th-TH',
  'th-th': 'th-TH',
  id: 'id-ID',
  'id-id': 'id-ID',
  he: 'he-IL',
  'he-il': 'he-IL',
  iw: 'he-IL',
};

const dictionaryCache = new Map<ExtraLocaleCode, Promise<Record<string, string>>>();
const globalResolvedDictionaries = new Map<string, Record<string, string>>();
const globalDictionaryListeners = new Set<(locale: string, dict: Record<string, string>) => void>();
const pendingScopedPackLoads = new WeakMap<I18nScope, Map<string, Promise<PackLoadOutcome>>>();
const pendingGlobalPackLoads = new Map<string, Promise<PackLoadOutcome>>();

/** 供 SSR 同步查表使用的全局预加载词典注册回调。 */
export function registerGlobalLocaleListener(
  listener: (locale: string, dict: Record<string, string>) => void,
): () => void {
  globalDictionaryListeners.add(listener);
  return () => {
    globalDictionaryListeners.delete(listener);
  };
}

/** 同步读取已全局预加载的扩展语言包词典（仅包含非 `global: false` / 非 `scope` 隔离的全局包）。 */
export function getGlobalPreloadedLocaleSync(locale: string): Record<string, string> | undefined {
  const direct = globalResolvedDictionaries.get(locale);
  if (direct) return direct;
  const canonical = resolveExtraLocaleCode(locale);
  return canonical ? globalResolvedDictionaries.get(canonical) : undefined;
}

/** 清理全局同步预加载缓存（供 `resetI18n()` 测试隔离使用）。 */
export function clearGlobalPreloadedLocales(): void {
  globalResolvedDictionaries.clear();
}

interface PackLoadOutcome {
  ok: boolean;
  error?: unknown;
}

export interface LoadLocalePackOptions {
  /** Target I18nScope for request-isolated SSR preloading without mutating global `locales`. */
  scope?: I18nScope;
  /** Explicitly register into the shared global catalog (defaults to `true` when `scope` is omitted). */
  global?: boolean;
  /** Optional error callback invoked if loading or registering the locale pack fails. */
  onLoadError?: (error: unknown, locale: string) => void;
}

export type PreloadLocalePacksTarget = I18nScope | LoadLocalePackOptions;

function isI18nScope(value: unknown): value is I18nScope {
  return (
    typeof value === 'object'
    && value !== null
    && 'translate' in value
    && 'setLocale' in value
    && typeof (value as I18nScope).translate === 'function'
  );
}

function normalizeLoadOptions(target?: PreloadLocalePacksTarget): LoadLocalePackOptions {
  if (!target) return {};
  return isI18nScope(target) ? { scope: target } : target;
}

async function fetchCachedDictionary(canonical: ExtraLocaleCode): Promise<Record<string, string>> {
  let pending = dictionaryCache.get(canonical);
  if (!pending) {
    pending = LOCALE_LOADERS[canonical]().catch((err: unknown) => {
      dictionaryCache.delete(canonical);
      throw err;
    });
    dictionaryCache.set(canonical, pending);
  }
  return pending;
}

function getPackLoadBucket(scope: I18nScope | undefined): Map<string, Promise<PackLoadOutcome>> {
  if (!scope) return pendingGlobalPackLoads;
  let bucket = pendingScopedPackLoads.get(scope);
  if (!bucket) {
    bucket = new Map();
    pendingScopedPackLoads.set(scope, bucket);
  }
  return bucket;
}

async function commitGlobalDictionary(
  locale: string,
  canonical: ExtraLocaleCode,
  dict: Record<string, string>,
): Promise<void> {
  globalResolvedDictionaries.set(canonical, dict);
  if (canonical !== locale) {
    globalResolvedDictionaries.set(locale, dict);
  }
  if (globalDictionaryListeners.size > 0) {
    for (const listener of [...globalDictionaryListeners]) {
      listener(canonical, dict);
      if (canonical !== locale) {
        listener(locale, dict);
      }
    }
    return;
  }
  const { addTranslations } = await import('../i18n.svelte.js');
  addTranslations(canonical, dict, { global: true });
  if (canonical !== locale) {
    addTranslations(locale, dict, { global: true });
  }
}

async function applyLoadedDictionary(
  locale: string,
  canonical: ExtraLocaleCode,
  dict: Record<string, string>,
  options: LoadLocalePackOptions,
): Promise<void> {
  if (options.scope) {
    options.scope.addTranslations?.(canonical, dict);
    if (canonical !== locale) {
      options.scope.addTranslations?.(locale, dict);
    }
    if (options.global === true) {
      await commitGlobalDictionary(locale, canonical, dict);
    }
    return;
  }

  if (options.global === false) {
    return;
  }

  await commitGlobalDictionary(locale, canonical, dict);
}

/** Resolve any short or regional language tag to a built-in extra locale pack code. */
export function resolveExtraLocaleCode(locale: string): ExtraLocaleCode | undefined {
  const normalized = locale.trim().toLowerCase().replaceAll('_', '-');
  if (!normalized) return undefined;
  const direct = LOCALE_ALIASES[normalized];
  if (direct) return direct;
  if (normalized.startsWith('zh-hant')) return 'zh-TW';
  if (normalized === 'zh' || normalized.startsWith('zh-hans') || normalized === 'zh-cn' || normalized === 'zh-sg') {
    return undefined;
  }
  const [prefix] = normalized.split('-');
  return prefix ? LOCALE_ALIASES[prefix] : undefined;
}

/**
 * Dynamically import and register a built-in extra locale pack on demand.
 * Concurrent calls for the same `(scope, locale)` are deduplicated.
 * When `options.scope` is provided, translations are registered only into that scope
 * without mutating the shared global catalog (safe for concurrent SSR requests).
 */
export async function loadLocalePack(
  locale: string,
  options: LoadLocalePackOptions = {},
): Promise<boolean> {
  const canonical = resolveExtraLocaleCode(locale);
  if (!canonical) return false;

  const bucket = getPackLoadBucket(options.scope);
  const key = `${canonical}::${locale}::${options.global === undefined ? 'auto' : String(options.global)}`;
  let pending = bucket.get(key);
  if (!pending) {
    pending = (async (): Promise<PackLoadOutcome> => {
      try {
        const dict = await fetchCachedDictionary(canonical);
        await applyLoadedDictionary(locale, canonical, dict, options);
        return { ok: true };
      } catch (error) {
        return { ok: false, error };
      } finally {
        bucket.delete(key);
      }
    })();
    bucket.set(key, pending);
  }

  const outcome = await pending;
  if (!outcome.ok && outcome.error !== undefined) {
    options.onLoadError?.(outcome.error, locale);
  }
  return outcome.ok;
}

/**
 * Preload one or more extended locale packs before synchronous SSR rendering.
 * Returns a `{ [locale]: dict }` map that can also be passed as `I18nScopeOptions.translations`.
 */
export async function preloadLocalePacks(
  locales: string | readonly string[],
  scopeOrOptions?: PreloadLocalePacksTarget,
): Promise<Record<string, Record<string, string>>> {
  const list = typeof locales === 'string' ? [locales] : locales;
  const options = normalizeLoadOptions(scopeOrOptions);
  const loaded: Record<string, Record<string, string>> = {};

  await Promise.all(
    list.map(async (locale) => {
      const canonical = resolveExtraLocaleCode(locale);
      if (!canonical) return;
      try {
        const dict = await fetchCachedDictionary(canonical);
        await applyLoadedDictionary(locale, canonical, dict, options);
        loaded[canonical] = dict;
        if (canonical !== locale) {
          loaded[locale] = dict;
        }
      } catch (error) {
        if (options.onLoadError) {
          options.onLoadError(error, locale);
        } else {
          throw error;
        }
      }
    }),
  );

  return loaded;
}

export {
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleMeta,
  getLocaleMetadata,
  isRtlLocale,
  LOCALE_DISPLAY_NAMES,
  LOCALE_META,
  LOCALE_METADATA,
  RTL_LOCALES,
  type ExtraLocaleCode,
  type LocaleCode,
  type LocaleDirection,
  type LocaleMetadata,
  type LocaleNumberFormatMeta,
  type WeekStartDay,
};
