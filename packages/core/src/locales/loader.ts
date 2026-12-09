import { addTranslations } from '../i18n.svelte.js';
import {
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleMetadata,
  isRtlLocale,
  LOCALE_DISPLAY_NAMES,
  LOCALE_METADATA,
  RTL_LOCALES,
  type ExtraLocaleCode,
  type LocaleCode,
  type LocaleDirection,
  type LocaleMetadata,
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
};

const dictionaryCache = new Map<ExtraLocaleCode, Promise<Record<string, string>>>();

/** Resolve any short or regional language tag to a built-in extra locale pack code. */
export function resolveExtraLocaleCode(locale: string): ExtraLocaleCode | undefined {
  return LOCALE_ALIASES[locale.trim().toLowerCase()];
}

/**
 * Dynamically import and register a built-in extra locale pack on demand.
 * Safe to invoke repeatedly and keeps extra dictionaries out of initial startup bundles.
 */
export async function loadLocalePack(locale: string): Promise<boolean> {
  const canonical = resolveExtraLocaleCode(locale);
  if (!canonical) return false;
  let pending = dictionaryCache.get(canonical);
  if (!pending) {
    pending = LOCALE_LOADERS[canonical]();
    dictionaryCache.set(canonical, pending);
  }
  const dict = await pending;
  addTranslations(canonical, dict);
  if (canonical !== locale) {
    addTranslations(locale, dict);
  }
  return true;
}

export {
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleMetadata,
  isRtlLocale,
  LOCALE_DISPLAY_NAMES,
  LOCALE_METADATA,
  RTL_LOCALES,
  type ExtraLocaleCode,
  type LocaleCode,
  type LocaleDirection,
  type LocaleMetadata,
};
