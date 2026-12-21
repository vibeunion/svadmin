// Pure locale detection, alias resolution, and table lookup helpers for @svadmin/core/i18n.

import type { I18nParams } from './i18n-types';
import { formatIcuMessage } from './i18n-icu.js';
import { getGlobalPreloadedLocaleSync, resolveExtraLocaleCode } from './locales/loader.js';
import { LOCALE_DISPLAY_NAMES } from './locales/meta.js';

export interface DetectLocaleOptions {
  storageKey?: string;
  queryParam?: string;
  fallback?: string;
  availableLocales?: readonly string[];
}

export const BUILTIN_LOCALE_CODES = Object.keys(LOCALE_DISPLAY_NAMES);
const BUILTIN_BY_LOWER = new Map<string, string>(BUILTIN_LOCALE_CODES.map((code) => [code.toLowerCase(), code]));

export const DETECT_ALIASES: Record<string, string> = {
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

export const EXTRA_LOCALE_PREFIXES = new Set([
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

export function isBuiltinBaseLocale(locale: string): boolean {
  const normalized = locale.trim().toLowerCase().replaceAll('_', '-');
  return (
    !normalized ||
    normalized === 'en' ||
    normalized.startsWith('en-') ||
    normalized === 'zh' ||
    normalized === 'zh-cn' ||
    normalized === 'zh-sg' ||
    normalized.startsWith('zh-hans')
  );
}

export function isExtraLocalePackCandidate(locale: string): boolean {
  if (isBuiltinBaseLocale(locale)) return false;
  const normalized = locale.trim().toLowerCase().replaceAll('_', '-');
  if (EXTRA_LOCALE_PREFIXES.has(normalized) || normalized.startsWith('zh-hant')) return true;
  const [prefix] = normalized.split('-');
  return prefix ? EXTRA_LOCALE_PREFIXES.has(prefix) : false;
}

export function resolveDetectedCandidate(
  registeredLocales: Record<string, Record<string, string>>,
  candidate: string | null | undefined,
  allowedLocales?: readonly string[],
): string | undefined {
  if (!candidate) return undefined;
  const trimmed = candidate.trim();
  if (!trimmed) return undefined;

  const allowedSet = allowedLocales ? new Set(allowedLocales) : undefined;
  const isAllowed = (code: string): boolean => !allowedSet || allowedSet.has(code);

  if (registeredLocales[trimmed] && isAllowed(trimmed)) return trimmed;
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
  for (const key of Object.keys(registeredLocales)) {
    if ((key.toLowerCase() === lower || key.toLowerCase().startsWith(`${prefix}-`)) && isAllowed(key)) {
      return key;
    }
  }
  if (registeredLocales[prefix] && isAllowed(prefix)) return prefix;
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
export function detectLocaleSync(
  registeredLocales: Record<string, Record<string, string>>,
  options?: DetectLocaleOptions,
): string {
  const fallback = options?.fallback ?? 'en';
  // Node 22+ exposes a global navigator, so gate SSR on the browser window instead.
  if (typeof window === 'undefined') return fallback;

  const queryParam = options?.queryParam ?? 'locale';
  const storageKey = options?.storageKey ?? 'svadmin-locale';
  const allowed = options?.availableLocales;

  const urlCandidate = resolveDetectedCandidate(registeredLocales, readUrlLocaleCandidate(queryParam), allowed);
  if (urlCandidate) return urlCandidate;

  const storageCandidate = resolveDetectedCandidate(registeredLocales, readStorageLocaleCandidate(storageKey), allowed);
  if (storageCandidate) return storageCandidate;

  if (typeof navigator !== 'undefined') {
    const navLanguages = [navigator.language, ...(Array.isArray(navigator.languages) ? navigator.languages : [])];
    for (const lang of navLanguages) {
      const resolved = resolveDetectedCandidate(registeredLocales, lang, allowed);
      if (resolved) return resolved;
    }
  }

  return fallback;
}

export function listAvailableLocaleCodes(
  registeredLocales: Record<string, Record<string, string>>,
  extraScopeLocales?: Record<string, Record<string, string>>,
): string[] {
  const registered = Object.keys(registeredLocales);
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

export function translateFromTables(
  registeredLocales: Record<string, Record<string, string>>,
  locale: string,
  key: string,
  params?: I18nParams,
  scopedLocales?: Record<string, Record<string, string>>,
): string {
  const scopedExact = scopedLocales?.[locale]?.[key];
  if (scopedExact !== undefined) {
    return formatIcuMessage(scopedExact, locale, params);
  }
  const localeTable = registeredLocales[locale];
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
    const globalAlias = registeredLocales[aliased]?.[key];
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
    const globalExtra = registeredLocales[extraCanonical]?.[key] ?? getGlobalPreloadedLocaleSync(extraCanonical)?.[key];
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
    const matchedKey = Object.keys(registeredLocales).find(
      (candidate) => candidate === prefix || candidate.startsWith(`${prefix}-`),
    );
    const matchedTable = matchedKey ? registeredLocales[matchedKey] : undefined;
    const matchedMessage = matchedTable?.[key];
    if (matchedMessage !== undefined) {
      return formatIcuMessage(matchedMessage, locale, params);
    }
  }
  const scopedEn = scopedLocales?.['en']?.[key];
  const text = scopedEn ?? registeredLocales['en']?.[key] ?? key;
  return formatIcuMessage(text, locale, params);
}
