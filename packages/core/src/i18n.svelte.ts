// Minimal i18n — simple key-value translation with ICU MessageFormat & SSR scope isolation

import { createContext, untrack } from 'svelte';
import type { I18nParams, I18nProvider, I18nScope, I18nScopeOptions, SwitchLocaleOptions } from './i18n-types';
import { en } from './locales/en.js';
import { zhCN } from './locales/zh-CN.js';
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
} from './locales/meta.js';
import { formatIcuMessage } from './i18n-icu.js';
import { setSchemaValidationTranslator } from './schema-validation.js';
import { writeSsrCookie } from './ssr-cookies.js';

import {
  clearGlobalPreloadedLocales,
  getGlobalPreloadedLocaleSync,
  registerGlobalLocaleListener,
  resolveExtraLocaleCode,
  type LoadLocalePackOptions,
  type PreloadLocalePacksTarget,
} from './locales/loader.js';

export type { I18nParams, I18nParamValue, I18nProvider, I18nScope, I18nScopeOptions, SwitchLocaleOptions } from './i18n-types';
export type { LoadLocalePackOptions, PreloadLocalePacksTarget } from './locales/loader.js';
export { formatIcuMessage, type IcuFormatOptions } from './i18n-icu.js';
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

export interface DetectLocaleOptions {
  storageKey?: string;
  queryParam?: string;
  fallback?: string;
  availableLocales?: readonly string[];
}

export interface AddTranslationsOptions {
  /** Explicitly register into the shared built-in catalog. */
  global?: boolean;
  /** Restrict registration to the active component-tree I18nScope (for request-isolated SSR overrides). */
  scoped?: boolean;
}

const baseLocales: Record<string, Record<string, string>> = {
  'zh-CN': zhCN,
  en,
};

interface EnsureLocaleResult {
  loaded: boolean;
  error?: unknown;
}

let locales = $state(structuredClone(baseLocales));
const initialLocales = structuredClone(baseLocales);
const pendingLocaleLoads = new Map<string, Promise<EnsureLocaleResult>>();
const pendingScopedLocaleLoads = new WeakMap<I18nScope, Map<string, Promise<EnsureLocaleResult>>>();
const scopeTranslationReaders = new WeakMap<I18nScope, () => Record<string, Record<string, string>>>();
const [readI18nScopeContext, writeI18nScopeContext] = createContext<I18nScope>();

const BUILTIN_LOCALE_CODES = Object.keys(LOCALE_DISPLAY_NAMES);
const BUILTIN_BY_LOWER = new Map<string, string>(
  BUILTIN_LOCALE_CODES.map((code) => [code.toLowerCase(), code]),
);

const DETECT_ALIASES: Record<string, string> = {
  'en-us': 'en',
  'en-gb': 'en',
  'en-au': 'en',
  'zh-cn': 'zh-CN',
  'zh-sg': 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-tw': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-mo': 'zh-TW',
  'zh-hant': 'zh-TW',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-EG',
  'ar-sa': 'ar-EG',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  pt: 'pt-BR',
  'pt-pt': 'pt-BR',
  ru: 'ru-RU',
  it: 'it-IT',
  nl: 'nl-NL',
  vi: 'vi-VN',
  th: 'th-TH',
  id: 'id-ID',
  he: 'he-IL',
  iw: 'he-IL',
};

function resolveDetectedCandidate(
  candidate: string | null | undefined,
  allowedLocales?: readonly string[],
): string | undefined {
  if (!candidate) return undefined;
  const trimmed = candidate.trim();
  if (!trimmed) return undefined;

  const allowedSet = allowedLocales ? new Set(allowedLocales) : undefined;
  const isAllowed = (code: string): boolean => !allowedSet || allowedSet.has(code);

  if (locales[trimmed] && isAllowed(trimmed)) return trimmed;
  const lower = trimmed.toLowerCase();
  const builtinExact = BUILTIN_BY_LOWER.get(lower);
  if (builtinExact && isAllowed(builtinExact)) return builtinExact;

  const aliased = DETECT_ALIASES[lower];
  if (aliased && isAllowed(aliased)) return aliased;

  const [prefix = trimmed] = lower.split('-');
  const aliasedPrefix = DETECT_ALIASES[prefix];
  if (aliasedPrefix && isAllowed(aliasedPrefix)) return aliasedPrefix;

  for (const key of BUILTIN_LOCALE_CODES) {
    if ((key.toLowerCase() === lower || key.toLowerCase().startsWith(`${prefix}-`)) && isAllowed(key)) {
      return key;
    }
  }
  for (const key of Object.keys(locales)) {
    if ((key.toLowerCase() === lower || key.toLowerCase().startsWith(`${prefix}-`)) && isAllowed(key)) {
      return key;
    }
  }
  if (locales[prefix] && isAllowed(prefix)) return prefix;
  return undefined;
}

function readUrlLocaleCandidate(queryParam: string): string | undefined {
  if (typeof window === 'undefined' || !window.location) return undefined;
  try {
    const searchVal = new URLSearchParams(window.location.search).get(queryParam);
    if (searchVal) return searchVal;
    const hash = window.location.hash;
    const hashQueryIdx = hash.indexOf('?');
    if (hashQueryIdx !== -1) {
      const hashVal = new URLSearchParams(hash.slice(hashQueryIdx)).get(queryParam);
      if (hashVal) return hashVal;
    }
  } catch {
    // Ignore malformed URLs
  }
  return undefined;
}

function readStorageLocaleCandidate(storageKey: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage?.getItem(storageKey) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Synchronously detect best locale from URL, storage, or browser navigator; SSR falls back to English. */
function detectLocaleSync(options?: DetectLocaleOptions): string {
  const fallback = options?.fallback ?? 'en';
  // Node 22+ exposes a global navigator, so gate SSR on the browser window instead.
  if (typeof window === 'undefined') return fallback;

  const queryParam = options?.queryParam ?? 'locale';
  const storageKey = options?.storageKey ?? 'svadmin-locale';
  const allowed = options?.availableLocales;

  const urlCandidate = resolveDetectedCandidate(readUrlLocaleCandidate(queryParam), allowed);
  if (urlCandidate) return urlCandidate;

  const storageCandidate = resolveDetectedCandidate(readStorageLocaleCandidate(storageKey), allowed);
  if (storageCandidate) return storageCandidate;

  if (typeof navigator !== 'undefined') {
    const navLanguages = [
      navigator.language,
      ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    ];
    for (const lang of navLanguages) {
      const resolved = resolveDetectedCandidate(lang, allowed);
      if (resolved) return resolved;
    }
  }

  return fallback;
}

/**
 * Asynchronously detect the preferred locale from URL query, storage, or browser navigator,
 * awaiting lazy dictionary chunk loading when an extended locale pack is selected.
 */
export async function detectLocale(options?: DetectLocaleOptions): Promise<string> {
  const detected = detectLocaleSync(options);
  await ensureLocaleLoaded(detected);
  return detected;
}

let currentLocale = $state(detectLocaleSync());

function listAvailableLocaleCodes(extraScopeLocales?: Record<string, Record<string, string>>): string[] {
  const registered = Object.keys(locales);
  const scoped = extraScopeLocales ? Object.keys(extraScopeLocales) : [];
  const seen = new Set(BUILTIN_LOCALE_CODES);
  const merged = [...BUILTIN_LOCALE_CODES];
  for (const code of [...registered, ...scoped]) {
    if (!seen.has(code)) {
      seen.add(code);
      merged.push(code);
    }
  }
  return merged;
}

function translateFromTables(
  locale: string,
  key: string,
  params?: I18nParams,
  scopedLocales?: Record<string, Record<string, string>>,
): string {
  const scopedExact = scopedLocales?.[locale]?.[key];
  if (scopedExact !== undefined) {
    return formatIcuMessage(scopedExact, locale, params);
  }
  const localeTable = locales[locale];
  const exactMessage = localeTable?.[key];
  if (exactMessage !== undefined) {
    return formatIcuMessage(exactMessage, locale, params);
  }
  const aliased = DETECT_ALIASES[locale.toLowerCase()];
  if (aliased) {
    const scopedAlias = scopedLocales?.[aliased]?.[key];
    if (scopedAlias !== undefined) {
      return formatIcuMessage(scopedAlias, locale, params);
    }
    const globalAlias = locales[aliased]?.[key];
    if (globalAlias !== undefined) {
      return formatIcuMessage(globalAlias, locale, params);
    }
  }
  const extraCanonical = resolveExtraLocaleCode(locale);
  if (extraCanonical) {
    const scopedExtra = scopedLocales?.[extraCanonical]?.[key];
    if (scopedExtra !== undefined) {
      return formatIcuMessage(scopedExtra, locale, params);
    }
    const globalExtra = locales[extraCanonical]?.[key] ?? getGlobalPreloadedLocaleSync(extraCanonical)?.[key];
    if (globalExtra !== undefined) {
      return formatIcuMessage(globalExtra, locale, params);
    }
  }
  const preloadedDirect = getGlobalPreloadedLocaleSync(locale)?.[key];
  if (preloadedDirect !== undefined) {
    return formatIcuMessage(preloadedDirect, locale, params);
  }
  const [prefix] = locale.split('-');
  if (prefix) {
    if (scopedLocales) {
      const scopedPrefixKey = Object.keys(scopedLocales).find(
        (candidate) => candidate === prefix || candidate.startsWith(`${prefix}-`),
      );
      const scopedMatch = scopedPrefixKey ? scopedLocales[scopedPrefixKey]?.[key] : undefined;
      if (scopedMatch !== undefined) {
        return formatIcuMessage(scopedMatch, locale, params);
      }
    }
    const matchedKey = Object.keys(locales).find(
      (candidate) => candidate === prefix || candidate.startsWith(`${prefix}-`),
    );
    const matchedTable = matchedKey ? locales[matchedKey] : undefined;
    const matchedMessage = matchedTable?.[key];
    if (matchedMessage !== undefined) {
      return formatIcuMessage(matchedMessage, locale, params);
    }
  }
  const scopedEn = scopedLocales?.['en']?.[key];
  const text = scopedEn ?? locales['en']?.[key] ?? key;
  return formatIcuMessage(text, locale, params);
}

const EXTRA_LOCALE_PREFIXES = new Set([
  'zh-tw',
  'zh-hk',
  'zh-mo',
  'zh-hant',
  'ja',
  'ko',
  'ar',
  'de',
  'fr',
  'es',
  'pt',
  'ru',
  'it',
  'nl',
  'vi',
  'th',
  'id',
  'he',
  'iw',
]);

function isBuiltinBaseLocale(locale: string): boolean {
  const normalized = locale.trim().toLowerCase().replaceAll('_', '-');
  return (
    !normalized
    || normalized === 'en'
    || normalized.startsWith('en-')
    || normalized === 'zh'
    || normalized === 'zh-cn'
    || normalized === 'zh-sg'
    || normalized.startsWith('zh-hans')
  );
}

function isExtraLocalePackCandidate(locale: string): boolean {
  if (isBuiltinBaseLocale(locale)) return false;
  const normalized = locale.trim().toLowerCase().replaceAll('_', '-');
  if (EXTRA_LOCALE_PREFIXES.has(normalized) || normalized.startsWith('zh-hant')) return true;
  const [prefix] = normalized.split('-');
  return prefix ? EXTRA_LOCALE_PREFIXES.has(prefix) : false;
}

function getScopedLoadMap(scope: I18nScope): Map<string, Promise<EnsureLocaleResult>> {
  let map = pendingScopedLocaleLoads.get(scope);
  if (!map) {
    map = new Map();
    pendingScopedLocaleLoads.set(scope, map);
  }
  return map;
}

async function ensureLocaleLoaded(
  locale: string,
  targetScope?: I18nScope,
  hasScopedLocale?: (loc: string) => boolean,
  onLoadError?: (error: unknown, loc: string) => void,
): Promise<boolean> {
  if (isBuiltinBaseLocale(locale)) {
    return true;
  }
  if (targetScope) {
    if (hasScopedLocale?.(locale) || untrack(() => Boolean(locales[locale]))) {
      return true;
    }
    const scopeMap = getScopedLoadMap(targetScope);
    let pending = scopeMap.get(locale);
    if (!pending) {
      pending = (async (): Promise<EnsureLocaleResult> => {
        let capturedError: unknown;
        let hasError = false;
        try {
          const mod = await import('./locales/loader.js');
          const ok = await mod.loadLocalePack(locale, {
            scope: targetScope,
            onLoadError: (err) => {
              capturedError = err;
              hasError = true;
            },
          });
          return hasError ? { loaded: false, error: capturedError } : { loaded: ok };
        } catch (error) {
          return { loaded: false, error };
        } finally {
          scopeMap.delete(locale);
        }
      })();
      scopeMap.set(locale, pending);
    }
    const result = await pending;
    if (!result.loaded && result.error !== undefined) {
      onLoadError?.(result.error, locale);
    }
    return result.loaded;
  }
  if (untrack(() => Boolean(locales[locale]))) {
    return true;
  }
  let pending = pendingLocaleLoads.get(locale);
  if (!pending) {
    pending = (async (): Promise<EnsureLocaleResult> => {
      let capturedError: unknown;
      let hasError = false;
      try {
        const mod = await import('./locales/loader.js');
        const ok = await mod.loadLocalePack(locale, {
          onLoadError: (err) => {
            capturedError = err;
            hasError = true;
          },
        });
        return hasError ? { loaded: false, error: capturedError } : { loaded: ok };
      } catch (error) {
        return { loaded: false, error };
      } finally {
        pendingLocaleLoads.delete(locale);
      }
    })();
    pendingLocaleLoads.set(locale, pending);
  }
  const result = await pending;
  if (!result.loaded && result.error !== undefined) {
    onLoadError?.(result.error, locale);
  }
  return result.loaded;
}

function maybeLazyLoadLocale(locale: string): void {
  void ensureLocaleLoaded(locale);
}

/** 按指定 locale 同步翻译文案，不修改全局单例 currentLocale（供 ConfigProvider 局部覆盖使用）。 */
export function translateForLocale(
  locale: string,
  key: string,
  params?: I18nParams,
): string {
  const scope = readCurrentI18nScope();
  const scopedTranslations = scope ? scopeTranslationReaders.get(scope)?.() : undefined;
  if (scope) {
    void ensureLocaleLoaded(locale, scope, (loc) => Boolean(scopedTranslations?.[loc]));
  } else {
    maybeLazyLoadLocale(locale);
  }
  if (scope && scope.locale === locale && scope.provider) {
    return scope.provider.translate(key, params);
  }
  return translateFromTables(locale, key, params, scopedTranslations);
}

function readCurrentI18nScope(): I18nScope | undefined {
  try {
    return readI18nScopeContext();
  } catch {
    // Context is only readable while Svelte owns the current render/effect.
    // Public facade calls made outside a component intentionally use legacy state.
    return undefined;
  }
}

/** Create reactive i18n state that can be owned by one AdminApp tree. */
export function createI18nScope(options: I18nScopeOptions = {}): I18nScope {
  const initialProviderLocale = options.provider?.getLocale();
  const initialLocale = options.locale ?? initialProviderLocale ?? detectLocaleSync();
  let scopeLocale = $state(initialLocale);
  let scopeProvider = $state.raw<I18nProvider | undefined>(options.provider);
  let onLocaleChange = $state.raw<((locale: string) => void) | undefined>(options.onLocaleChange);
  let scopeOnLoadError = $state.raw<((error: unknown, locale: string) => void) | undefined>(options.onLoadError);
  let ownerControlsLocale = options.locale !== undefined;
  let switchSeq = 0;
  let localTranslations = $state<Record<string, Record<string, string>>>(
    options.translations ? structuredClone(options.translations) : {},
  );

  function synchronizeProviderLocale(locale: string): void {
    if (scopeProvider && scopeProvider.getLocale() !== locale) {
      void scopeProvider.setLocale(locale);
    }
  }

  function hasScopedLocale(locale: string): boolean {
    return untrack(() => Boolean(localTranslations[locale]));
  }

  function hasScopedOrGlobalLocale(locale: string): boolean {
    if (hasScopedLocale(locale) || untrack(() => Boolean(locales[locale]))) return true;
    const aliased = DETECT_ALIASES[locale.trim().toLowerCase().replaceAll('_', '-')];
    if (aliased && (hasScopedLocale(aliased) || untrack(() => Boolean(locales[aliased])))) {
      return true;
    }
    const extraCanonical = resolveExtraLocaleCode(locale);
    if (
      extraCanonical
      && (hasScopedLocale(extraCanonical)
        || untrack(() => Boolean(locales[extraCanonical]))
        || Boolean(getGlobalPreloadedLocaleSync(extraCanonical)))
    ) {
      return true;
    }
    return false;
  }

  function commitLocaleChange(locale: string): void {
    const providerLocale = scopeProvider?.getLocale();
    const changed = scopeLocale !== locale || (scopeProvider !== undefined && providerLocale !== locale);
    scopeLocale = locale;
    synchronizeProviderLocale(locale);
    writeSsrCookie('svadmin_locale', locale);
    if (changed) onLocaleChange?.(locale);
  }

  async function switchScopeLocale(locale: string, switchOptions?: SwitchLocaleOptions): Promise<void> {
    const onLoadError = switchOptions?.onLoadError ?? scopeOnLoadError;
    const mySeq = ++switchSeq;
    const needsAsyncPackLoad = !scopeProvider
      && isExtraLocalePackCandidate(locale)
      && !hasScopedOrGlobalLocale(locale);

    if (!needsAsyncPackLoad) {
      commitLocaleChange(locale);
      await ensureLocaleLoaded(locale, scope, hasScopedLocale, onLoadError);
      return;
    }

    const loaded = await ensureLocaleLoaded(locale, scope, hasScopedLocale, onLoadError);
    if (mySeq !== switchSeq || !loaded) return;
    commitLocaleChange(locale);
  }

  const scope: I18nScope = {
    get locale() {
      return scopeLocale;
    },
    get provider() {
      return scopeProvider;
    },
    translate(key, params) {
      // Establish the locale dependency even when a provider owns translation.
      const locale = scopeLocale;
      return scopeProvider?.translate(key, params) ?? translateFromTables(locale, key, params, localTranslations);
    },
    setLocale(locale, switchOptions) {
      return switchScopeLocale(locale, switchOptions);
    },
    switchLocaleAsync(locale, switchOptions) {
      return switchScopeLocale(locale, switchOptions);
    },
    setProvider(provider) {
      if (scopeProvider === provider) return;
      scopeProvider = provider;
      // Provider replacement is owner configuration, not a tree locale action.
      scopeLocale = provider?.getLocale() || detectLocaleSync();
    },
    getAvailableLocales() {
      return scopeProvider?.getAvailableLocales?.() ?? listAvailableLocaleCodes(localTranslations);
    },
    updateOwner(nextOptions) {
      const providerChanged = scopeProvider !== nextOptions.provider;
      const clearedControlledLocale = ownerControlsLocale && nextOptions.locale === undefined;
      scopeProvider = nextOptions.provider;
      onLocaleChange = nextOptions.onLocaleChange;
      scopeOnLoadError = nextOptions.onLoadError;
      ownerControlsLocale = nextOptions.locale !== undefined;
      if (nextOptions.translations !== undefined) {
        localTranslations = structuredClone(nextOptions.translations);
      }

      if (nextOptions.locale !== undefined) {
        scopeLocale = nextOptions.locale;
        synchronizeProviderLocale(nextOptions.locale);
        void ensureLocaleLoaded(nextOptions.locale, scope, hasScopedLocale, scopeOnLoadError);
      } else if (providerChanged || clearedControlledLocale) {
        scopeLocale = scopeProvider?.getLocale() || detectLocaleSync();
      }
    },
    addTranslations(locale, translations) {
      localTranslations = {
        ...localTranslations,
        [locale]: { ...localTranslations[locale], ...translations },
      };
    },
  };

  scopeTranslationReaders.set(scope, () => untrack(() => localTranslations));

  if (options.locale !== undefined) {
    synchronizeProviderLocale(options.locale);
    void ensureLocaleLoaded(options.locale, scope, hasScopedLocale, options.onLoadError);
  }

  return scope;
}

/** Attach an i18n scope to the current component tree. */
export function provideI18nScope(scope: I18nScope): I18nScope {
  writeI18nScopeContext(scope);
  return scope;
}

/** Return the current tree scope when called during a Svelte render/effect. */
export function getI18nScope(): I18nScope | undefined {
  return readCurrentI18nScope();
}

let i18nProvider: I18nProvider | undefined;
let legacySwitchSeq = 0;

function hasGlobalLocaleOrAlias(locale: string): boolean {
  if (untrack(() => Boolean(locales[locale]))) return true;
  const aliased = DETECT_ALIASES[locale.trim().toLowerCase().replaceAll('_', '-')];
  if (aliased && untrack(() => Boolean(locales[aliased]))) return true;
  const extraCanonical = resolveExtraLocaleCode(locale);
  return Boolean(
    extraCanonical
    && (untrack(() => Boolean(locales[extraCanonical])) || getGlobalPreloadedLocaleSync(extraCanonical)),
  );
}

async function setLegacyLocale(locale: string, switchOptions?: SwitchLocaleOptions): Promise<void> {
  const mySeq = ++legacySwitchSeq;
  const needsAsyncPackLoad = !i18nProvider
    && isExtraLocalePackCandidate(locale)
    && !hasGlobalLocaleOrAlias(locale);

  if (!needsAsyncPackLoad) {
    void i18nProvider?.setLocale(locale);
    currentLocale = locale;
    writeSsrCookie('svadmin_locale', locale);
    await ensureLocaleLoaded(locale, undefined, undefined, switchOptions?.onLoadError);
    return;
  }

  const loaded = await ensureLocaleLoaded(locale, undefined, undefined, switchOptions?.onLoadError);
  if (mySeq !== legacySwitchSeq || !loaded) return;
  void i18nProvider?.setLocale(locale);
  currentLocale = locale;
  writeSsrCookie('svadmin_locale', locale);
}

function getLegacyLocale(): string {
  // Reading the rune keeps legacy consumers reactive.
  const locale = currentLocale;
  return i18nProvider?.getLocale() ?? locale;
}

function getLegacyAvailableLocales(): string[] {
  return i18nProvider?.getAvailableLocales?.() ?? listAvailableLocaleCodes();
}

function translateLegacy(key: string, params?: I18nParams): string {
  const locale = currentLocale;
  return i18nProvider?.translate(key, params) ?? translateFromTables(locale, key, params);
}

export function setI18nProvider(provider: I18nProvider | undefined): void {
  const scope = readCurrentI18nScope();
  if (scope) {
    scope.setProvider(provider);
    return;
  }
  i18nProvider = provider;
}

export function getI18nProvider(): I18nProvider | undefined {
  const scope = readCurrentI18nScope();
  return scope ? scope.provider : i18nProvider;
}

export function setLocale(locale: string, options?: SwitchLocaleOptions): Promise<void> {
  const scope = readCurrentI18nScope();
  if (scope) {
    return scope.setLocale(locale, options);
  }
  return setLegacyLocale(locale, options);
}

/**
 * 异步切换语言：先完成目标扩展语言包加载后再原子更新响应式 locale，避免切换瞬间出现键值闪烁。
 */
export function switchLocaleAsync(locale: string, options?: SwitchLocaleOptions): Promise<void> {
  const scope = readCurrentI18nScope();
  if (scope) {
    return scope.switchLocaleAsync
      ? scope.switchLocaleAsync(locale, options)
      : scope.setLocale(locale, options);
  }
  return setLegacyLocale(locale, options);
}

export function getLocale(): string {
  return readCurrentI18nScope()?.locale ?? getLegacyLocale();
}

export function getAvailableLocales(): string[] {
  return readCurrentI18nScope()?.getAvailableLocales() ?? getLegacyAvailableLocales();
}

export function t(key: string, params?: I18nParams): string {
  return readCurrentI18nScope()?.translate(key, params) ?? translateLegacy(key, params);
}

setSchemaValidationTranslator((key, params) => t(key, params));

export function addTranslations(
  locale: string,
  translations: Record<string, string>,
  options?: AddTranslationsOptions,
): void {
  if (options?.scoped && !options?.global) {
    const scope = readCurrentI18nScope();
    if (scope?.addTranslations) {
      scope.addTranslations(locale, translations);
      return;
    }
  }
  const existing = untrack(() => locales[locale]);
  if (existing && Object.keys(translations).every((k) => existing[k] === translations[k])) {
    return;
  }
  locales = { ...locales, [locale]: { ...existing, ...translations } };
}

export function resetI18n(): void {
  legacySwitchSeq += 1;
  currentLocale = detectLocaleSync();
  locales = structuredClone(initialLocales);
  i18nProvider = undefined;
  pendingLocaleLoads.clear();
  clearGlobalPreloadedLocales();
}

registerGlobalLocaleListener((locale, dict) => {
  addTranslations(locale, dict, { global: true });
});

export async function preloadLocalePacks(
  localesToLoad: string | readonly string[],
  scopeOrOptions?: PreloadLocalePacksTarget,
): Promise<Record<string, Record<string, string>>> {
  const mod = await import('./locales/loader.js');
  const loaded = await mod.preloadLocalePacks(localesToLoad, scopeOrOptions);
  const isScopeTarget = typeof scopeOrOptions === 'object'
    && scopeOrOptions !== null
    && 'translate' in scopeOrOptions;
  const globalDisabled = !isScopeTarget && (scopeOrOptions as LoadLocalePackOptions | undefined)?.global === false;
  if (!isScopeTarget && !globalDisabled) {
    for (const [loc, dict] of Object.entries(loaded)) {
      addTranslations(loc, dict, { global: true });
    }
  }
  return loaded;
}

export async function loadLocalePack(
  locale: string,
  options?: LoadLocalePackOptions,
): Promise<boolean> {
  const mod = await import('./locales/loader.js');
  return mod.loadLocalePack(locale, options);
}

/**
 * useTranslation — Svelte 5 reactive translation hook
 * Tracks locale changes natively.
 */
export function useTranslation() {
  // Capture context while the component is initializing. Event handlers and
  // async continuations cannot safely call getContext later.
  const scope = readCurrentI18nScope();
  const translate = scope
    ? (key: string, params?: I18nParams) => scope.translate(key, params)
    : translateLegacy;
  const changeLocale = scope
    ? (locale: string, options?: SwitchLocaleOptions) => scope.setLocale(locale, options)
    : setLegacyLocale;
  const changeLocaleAsync = scope
    ? (locale: string, options?: SwitchLocaleOptions) =>
      (scope.switchLocaleAsync ? scope.switchLocaleAsync(locale, options) : scope.setLocale(locale, options))
    : setLegacyLocale;
  const availableLocales = scope
    ? () => scope.getAvailableLocales()
    : getLegacyAvailableLocales;

  return {
    get t() { return translate; },
    get locale() { return scope?.locale ?? getLegacyLocale(); },
    setLocale: changeLocale,
    switchLocaleAsync: changeLocaleAsync,
    getAvailableLocales: availableLocales,
  };
}
