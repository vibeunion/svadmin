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

export function getLocaleDisplayName(locale: string): string {
  return LOCALE_DISPLAY_NAMES[locale] ?? locale;
}

export function isRtlLocale(locale: string): boolean {
  const normalized = locale.trim().toLowerCase();
  if (!normalized) return false;
  return RTL_LOCALES.has(normalized) || RTL_LOCALES.has(normalized.split('-')[0] ?? '');
}
