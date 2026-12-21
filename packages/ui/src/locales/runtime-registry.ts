/**
 * Zero-dictionary lightweight locale runtime registry (`< 1 KB`).
 *
 * Keeps `component-messages.ts` free of the 14 non-en/zh dictionary tables in initial
 * startup bundles while allowing `@svadmin/ui/locales` (or `registerComponentLocalePack`)
 * to plug all 16 enterprise locale packs in synchronously.
 */

export type LocaleDirection = 'ltr' | 'rtl';

export interface ComponentLocalePack {
  readonly code: string;
  readonly direction: LocaleDirection;
  readonly messages: Readonly<Record<string, string>>;
}

export const SUPPORTED_COMPONENT_LOCALES = Object.freeze([
  'en-US',
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'ko-KR',
  'de-DE',
  'fr-FR',
  'es-ES',
  'pt-BR',
  'it-IT',
  'ru-RU',
  'ar-EG',
  'vi-VN',
  'th-TH',
  'id-ID',
  'tr-TR',
] as const);

export type SupportedComponentLocale = (typeof SUPPORTED_COMPONENT_LOCALES)[number];

const RTL_LANG_PREFIXES = new Set(['ar', 'he', 'fa', 'ur', 'dv', 'ps', 'yi']);

export const LANGUAGE_BASE_MAP: Readonly<Record<string, string>> = Object.freeze({
  ja: 'ja-jp',
  ko: 'ko-kr',
  de: 'de-de',
  fr: 'fr-fr',
  es: 'es-es',
  pt: 'pt-br',
  it: 'it-it',
  ru: 'ru-ru',
  ar: 'ar-eg',
  vi: 'vi-vn',
  th: 'th-th',
  id: 'id-id',
  tr: 'tr-tr',
  'zh-hk': 'zh-tw',
  'zh-mo': 'zh-tw',
  'zh-hant': 'zh-tw',
});

const registeredPacks = new Map<string, ComponentLocalePack>();
const builtinPacks = new Map<string, Readonly<Record<string, string>>>();

export function normalizeLocaleTag(locale: string): string {
  return locale.trim().replace(/_/gu, '-').toLowerCase();
}

export function isRtlLocale(locale: string): boolean {
  const norm = normalizeLocaleTag(locale);
  const custom = registeredPacks.get(norm);
  if (custom) return custom.direction === 'rtl';
  const primary = norm.split('-')[0] ?? '';
  return RTL_LANG_PREFIXES.has(primary);
}

export function resolveLocaleDirection(locale: string): LocaleDirection {
  return isRtlLocale(locale) ? 'rtl' : 'ltr';
}

export function registerBuiltinLocaleDictionaries(
  packs: Readonly<Record<string, Readonly<Record<string, string>>>>,
): void {
  for (const [code, messages] of Object.entries(packs)) {
    builtinPacks.set(normalizeLocaleTag(code), messages);
  }
}

export function registerComponentLocalePack(
  code: string,
  messages: Readonly<Record<string, string>>,
  options: { readonly direction?: LocaleDirection } = {},
): ComponentLocalePack {
  const norm = normalizeLocaleTag(code);
  const existing = registeredPacks.get(norm);
  const pack: ComponentLocalePack = {
    code,
    direction: options.direction ?? (RTL_LANG_PREFIXES.has(norm.split('-')[0] ?? '') ? 'rtl' : 'ltr'),
    messages: { ...(existing?.messages ?? {}), ...messages },
  };
  registeredPacks.set(norm, pack);
  return pack;
}

export function getRegisteredLocalePack(locale: string): ComponentLocalePack | undefined {
  const norm = normalizeLocaleTag(locale);
  const custom = registeredPacks.get(norm);
  if (custom) return custom;

  const canonical = LANGUAGE_BASE_MAP[norm] ?? LANGUAGE_BASE_MAP[norm.split('-')[0] ?? ''] ?? norm;
  const customCanonical = registeredPacks.get(canonical);
  if (customCanonical) return customCanonical;

  const messages = builtinPacks.get(canonical);
  if (!messages) return undefined;
  return {
    code: canonical,
    direction: isRtlLocale(canonical) ? 'rtl' : 'ltr',
    messages,
  };
}

export function lookupRegisteredLocaleMessage(locale: string, key: string): string | undefined {
  const norm = normalizeLocaleTag(locale);
  if (!norm || norm === 'en' || norm === 'en-us' || norm === 'en-gb' || norm === 'zh' || norm === 'zh-cn' || norm === 'zh-hans') {
    return registeredPacks.get(norm)?.messages[key];
  }
  return getRegisteredLocalePack(norm)?.messages[key];
}
