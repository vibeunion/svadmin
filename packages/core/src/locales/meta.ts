export type ExtraLocaleCode =
  | 'zh-TW'
  | 'ja-JP'
  | 'ko-KR'
  | 'ar-EG'
  | 'de-DE'
  | 'fr-FR'
  | 'es-ES'
  | 'pt-BR'
  | 'ru-RU'
  | 'it-IT'
  | 'nl-NL'
  | 'vi-VN'
  | 'th-TH'
  | 'id-ID'
  | 'he-IL';

export type LocaleCode = 'zh-CN' | 'en' | ExtraLocaleCode;
export type LocaleDirection = 'ltr' | 'rtl';

export interface LocaleMetadata {
  readonly code: LocaleCode;
  readonly displayName: string;
  readonly direction: LocaleDirection;
}

export const RTL_LOCALES = new Set<string>(['ar', 'ar-eg', 'ar-sa', 'he', 'he-il', 'fa', 'ur']);

export const LOCALE_DISPLAY_NAMES: Readonly<Record<string, string>> = Object.freeze({
  'zh-CN': '简体中文',
  en: 'English',
  'zh-TW': '繁體中文',
  'ja-JP': '日本語',
  'ko-KR': '한국어',
  'ar-EG': 'العربية',
  'de-DE': 'Deutsch',
  'fr-FR': 'Français',
  'es-ES': 'Español',
  'pt-BR': 'Português (BR)',
  'ru-RU': 'Русский',
  'it-IT': 'Italiano',
  'nl-NL': 'Nederlands',
  'vi-VN': 'Tiếng Việt',
  'th-TH': 'ไทย',
  'id-ID': 'Bahasa Indonesia',
  'he-IL': 'עברית',
});

export const LOCALE_METADATA: Readonly<Record<LocaleCode, LocaleMetadata>> = Object.freeze({
  'zh-CN': { code: 'zh-CN', displayName: '简体中文', direction: 'ltr' },
  en: { code: 'en', displayName: 'English', direction: 'ltr' },
  'zh-TW': { code: 'zh-TW', displayName: '繁體中文', direction: 'ltr' },
  'ja-JP': { code: 'ja-JP', displayName: '日本語', direction: 'ltr' },
  'ko-KR': { code: 'ko-KR', displayName: '한국어', direction: 'ltr' },
  'ar-EG': { code: 'ar-EG', displayName: 'العربية', direction: 'rtl' },
  'de-DE': { code: 'de-DE', displayName: 'Deutsch', direction: 'ltr' },
  'fr-FR': { code: 'fr-FR', displayName: 'Français', direction: 'ltr' },
  'es-ES': { code: 'es-ES', displayName: 'Español', direction: 'ltr' },
  'pt-BR': { code: 'pt-BR', displayName: 'Português (BR)', direction: 'ltr' },
  'ru-RU': { code: 'ru-RU', displayName: 'Русский', direction: 'ltr' },
  'it-IT': { code: 'it-IT', displayName: 'Italiano', direction: 'ltr' },
  'nl-NL': { code: 'nl-NL', displayName: 'Nederlands', direction: 'ltr' },
  'vi-VN': { code: 'vi-VN', displayName: 'Tiếng Việt', direction: 'ltr' },
  'th-TH': { code: 'th-TH', displayName: 'ไทย', direction: 'ltr' },
  'id-ID': { code: 'id-ID', displayName: 'Bahasa Indonesia', direction: 'ltr' },
  'he-IL': { code: 'he-IL', displayName: 'עברית', direction: 'rtl' },
});

export function getLocaleDisplayName(locale: string): string {
  return LOCALE_DISPLAY_NAMES[locale] ?? locale;
}

export function isRtlLocale(locale: string): boolean {
  const normalized = locale.trim().toLowerCase();
  if (!normalized) return false;
  return RTL_LOCALES.has(normalized) || RTL_LOCALES.has(normalized.split('-')[0] ?? '');
}

export function getLocaleDirection(locale: string): LocaleDirection {
  return isRtlLocale(locale) ? 'rtl' : 'ltr';
}

export function getLocaleMetadata(locale: string): LocaleMetadata {
  const existing = (LOCALE_METADATA as Record<string, LocaleMetadata | undefined>)[locale];
  if (existing) return existing;
  return {
    code: locale as LocaleCode,
    displayName: getLocaleDisplayName(locale),
    direction: getLocaleDirection(locale),
  };
}
