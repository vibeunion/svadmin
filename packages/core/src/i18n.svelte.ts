// Minimal i18n — simple key-value translation

import { createContext } from 'svelte';
import type { I18nParams, I18nProvider, I18nScope, I18nScopeOptions } from './i18n-types';
import { en } from './locales/en.js';
import { zhCN } from './locales/zh-CN.js';
import { LOCALE_DISPLAY_NAMES } from './locales/meta.js';
import { formatIcuMessage } from './i18n-icu.js';
import { setSchemaValidationTranslator } from './schema-validation.js';
export type { I18nParams, I18nParamValue, I18nProvider, I18nScope, I18nScopeOptions } from './i18n-types';
export { formatIcuMessage } from './i18n-icu.js';

const baseLocales: Record<string, Record<string, string>> = {
  'zh-CN': zhCN,
  en,
};

let locales = $state(structuredClone(baseLocales));
const initialLocales = structuredClone(baseLocales);
/** Detect best locale from browser language; server rendering always starts in English. */
function detectLocale(): string {
  // Node 22+ exposes a global navigator, so gate SSR on the browser window instead.
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'en';
  const browserLang = navigator.language || navigator.languages?.[0] || 'zh-CN';
  if (locales[browserLang]) return browserLang;
  const [prefix = browserLang] = browserLang.split('-');
  for (const key of Object.keys(locales)) {
    if (key === browserLang || key.startsWith(prefix + '-')) return key;
  }
  if (locales[prefix]) return prefix;
  return 'en';
}

let currentLocale = $state(detectLocale());
const [readI18nScopeContext, writeI18nScopeContext] = createContext<I18nScope>();

const BUILTIN_LOCALE_CODES = Object.keys(LOCALE_DISPLAY_NAMES);

function listAvailableLocaleCodes(): string[] {
  const registered = Object.keys(locales);
  const seen = new Set(BUILTIN_LOCALE_CODES);
  const merged = [...BUILTIN_LOCALE_CODES];
  for (const code of registered) {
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
): string {
  const localeTable = locales[locale];
  const exactMessage = localeTable?.[key];
  if (exactMessage !== undefined) {
    return formatIcuMessage(exactMessage, locale, params);
  }
  const [prefix] = locale.split('-');
  if (prefix) {
    const matchedKey = Object.keys(locales).find(
      (candidate) => candidate === prefix || candidate.startsWith(`${prefix}-`),
    );
    const matchedTable = matchedKey ? locales[matchedKey] : undefined;
    const matchedMessage = matchedTable?.[key];
    if (matchedMessage !== undefined) {
      return formatIcuMessage(matchedMessage, locale, params);
    }
  }
  const text = locales['en']?.[key] ?? key;
  return formatIcuMessage(text, locale, params);
}

/** 按指定 locale 同步翻译文案，不修改全局单例 currentLocale（供 ConfigProvider 局部覆盖使用）。 */
export function translateForLocale(
  locale: string,
  key: string,
  params?: I18nParams,
): string {
  maybeLazyLoadLocale(locale);
  return translateFromTables(locale, key, params);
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
  const initialLocale = options.locale ?? initialProviderLocale ?? detectLocale();
  let scopeLocale = $state(initialLocale);
  let scopeProvider = $state.raw<I18nProvider | undefined>(options.provider);
  let onLocaleChange = $state.raw<((locale: string) => void) | undefined>(options.onLocaleChange);
  let ownerControlsLocale = options.locale !== undefined;

  function synchronizeProviderLocale(locale: string): void {
    if (scopeProvider && scopeProvider.getLocale() !== locale) {
      scopeProvider.setLocale(locale);
    }
  }

  if (options.locale !== undefined) {
    synchronizeProviderLocale(options.locale);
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
      return scopeProvider?.translate(key, params) ?? translateFromTables(locale, key, params);
    },
    setLocale(locale) {
      maybeLazyLoadLocale(locale);
      const providerLocale = scopeProvider?.getLocale();
      const changed = scopeLocale !== locale || (scopeProvider !== undefined && providerLocale !== locale);

      scopeLocale = locale;
      synchronizeProviderLocale(locale);
      if (changed) onLocaleChange?.(locale);
    },
    setProvider(provider) {
      if (scopeProvider === provider) return;
      scopeProvider = provider;
      // Provider replacement is owner configuration, not a tree locale action.
      scopeLocale = provider?.getLocale() || detectLocale();
    },
    getAvailableLocales() {
      return scopeProvider?.getAvailableLocales?.() ?? listAvailableLocaleCodes();
    },
    updateOwner(nextOptions) {
      const providerChanged = scopeProvider !== nextOptions.provider;
      const clearedControlledLocale = ownerControlsLocale && nextOptions.locale === undefined;
      scopeProvider = nextOptions.provider;
      onLocaleChange = nextOptions.onLocaleChange;
      ownerControlsLocale = nextOptions.locale !== undefined;

      if (nextOptions.locale !== undefined) {
        scopeLocale = nextOptions.locale;
        synchronizeProviderLocale(nextOptions.locale);
      } else if (providerChanged || clearedControlledLocale) {
        scopeLocale = scopeProvider?.getLocale() || detectLocale();
      }
    },
  };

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

function maybeLazyLoadLocale(locale: string): void {
  if (locale === 'en' || locale === 'zh-CN' || locales[locale]) return;
  void import('./locales/loader.js')
    .then((mod) => mod.loadLocalePack(locale))
    .catch(() => undefined);
}

function setLegacyLocale(locale: string): void {
  maybeLazyLoadLocale(locale);
  i18nProvider?.setLocale(locale);
  currentLocale = locale;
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

export function setLocale(locale: string): void {
  maybeLazyLoadLocale(locale);
  const scope = readCurrentI18nScope();
  if (scope) {
    scope.setLocale(locale);
    return;
  }
  setLegacyLocale(locale);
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

export function addTranslations(locale: string, translations: Record<string, string>): void {
  locales = { ...locales, [locale]: { ...locales[locale], ...translations } };
}

export function resetI18n(): void {
  currentLocale = detectLocale();
  locales = structuredClone(initialLocales);
  i18nProvider = undefined;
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
    ? (locale: string) => scope.setLocale(locale)
    : setLegacyLocale;
  const availableLocales = scope
    ? () => scope.getAvailableLocales()
    : getLegacyAvailableLocales;

  return {
    get t() { return translate; },
    get locale() { return scope?.locale ?? getLegacyLocale(); },
    setLocale: changeLocale,
    getAvailableLocales: availableLocales,
  };
}
