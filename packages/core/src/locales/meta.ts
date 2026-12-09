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
export type WeekStartDay = 0 | 1 | 6;

export interface LocaleNumberFormatMeta {
  readonly decimal: string;
  readonly group: string;
  readonly minimumFractionDigits?: number;
  readonly maximumFractionDigits?: number;
}

export interface LocaleMetadata {
  readonly code: LocaleCode;
  readonly displayName: string;
  readonly direction: LocaleDirection;
  readonly dir: LocaleDirection;
  readonly currency: string;
  readonly numberFormat: LocaleNumberFormatMeta;
  readonly dateFormat: string;
  readonly firstDayOfWeek: WeekStartDay;
  readonly dayStartOfWeek: WeekStartDay;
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

function defineLocaleMeta(input: {
  code: LocaleCode;
  displayName: string;
  direction: LocaleDirection;
  currency: string;
  numberFormat: LocaleNumberFormatMeta;
  dateFormat: string;
  firstDayOfWeek: WeekStartDay;
}): LocaleMetadata {
  return Object.freeze({
    ...input,
    dir: input.direction,
    dayStartOfWeek: input.firstDayOfWeek,
    numberFormat: Object.freeze(input.numberFormat),
  });
}

export const LOCALE_METADATA: Readonly<Record<LocaleCode, LocaleMetadata>> = Object.freeze({
  'zh-CN': defineLocaleMeta({
    code: 'zh-CN',
    displayName: '简体中文',
    direction: 'ltr',
    currency: 'CNY',
    numberFormat: { decimal: '.', group: ',', maximumFractionDigits: 2 },
    dateFormat: 'YYYY-MM-DD',
    firstDayOfWeek: 1,
  }),
  en: defineLocaleMeta({
    code: 'en',
    displayName: 'English',
    direction: 'ltr',
    currency: 'USD',
    numberFormat: { decimal: '.', group: ',', maximumFractionDigits: 2 },
    dateFormat: 'MM/DD/YYYY',
    firstDayOfWeek: 0,
  }),
  'zh-TW': defineLocaleMeta({
    code: 'zh-TW',
    displayName: '繁體中文',
    direction: 'ltr',
    currency: 'TWD',
    numberFormat: { decimal: '.', group: ',', maximumFractionDigits: 2 },
    dateFormat: 'YYYY/MM/DD',
    firstDayOfWeek: 0,
  }),
  'ja-JP': defineLocaleMeta({
    code: 'ja-JP',
    displayName: '日本語',
    direction: 'ltr',
    currency: 'JPY',
    numberFormat: { decimal: '.', group: ',', maximumFractionDigits: 0 },
    dateFormat: 'YYYY/MM/DD',
    firstDayOfWeek: 0,
  }),
  'ko-KR': defineLocaleMeta({
    code: 'ko-KR',
    displayName: '한국어',
    direction: 'ltr',
    currency: 'KRW',
    numberFormat: { decimal: '.', group: ',', maximumFractionDigits: 0 },
    dateFormat: 'YYYY.MM.DD',
    firstDayOfWeek: 0,
  }),
  'ar-EG': defineLocaleMeta({
    code: 'ar-EG',
    displayName: 'العربية',
    direction: 'rtl',
    currency: 'EGP',
    numberFormat: { decimal: '٫', group: '٬', maximumFractionDigits: 2 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 6,
  }),
  'de-DE': defineLocaleMeta({
    code: 'de-DE',
    displayName: 'Deutsch',
    direction: 'ltr',
    currency: 'EUR',
    numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 2 },
    dateFormat: 'DD.MM.YYYY',
    firstDayOfWeek: 1,
  }),
  'fr-FR': defineLocaleMeta({
    code: 'fr-FR',
    displayName: 'Français',
    direction: 'ltr',
    currency: 'EUR',
    numberFormat: { decimal: ',', group: ' ', maximumFractionDigits: 2 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 1,
  }),
  'es-ES': defineLocaleMeta({
    code: 'es-ES',
    displayName: 'Español',
    direction: 'ltr',
    currency: 'EUR',
    numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 2 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 1,
  }),
  'pt-BR': defineLocaleMeta({
    code: 'pt-BR',
    displayName: 'Português (BR)',
    direction: 'ltr',
    currency: 'BRL',
    numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 2 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 0,
  }),
  'ru-RU': defineLocaleMeta({
    code: 'ru-RU',
    displayName: 'Русский',
    direction: 'ltr',
    currency: 'RUB',
    numberFormat: { decimal: ',', group: ' ', maximumFractionDigits: 2 },
    dateFormat: 'DD.MM.YYYY',
    firstDayOfWeek: 1,
  }),
  'it-IT': defineLocaleMeta({
    code: 'it-IT',
    displayName: 'Italiano',
    direction: 'ltr',
    currency: 'EUR',
    numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 2 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 1,
  }),
  'nl-NL': defineLocaleMeta({
    code: 'nl-NL',
    displayName: 'Nederlands',
    direction: 'ltr',
    currency: 'EUR',
    numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 2 },
    dateFormat: 'DD-MM-YYYY',
    firstDayOfWeek: 1,
  }),
  'vi-VN': defineLocaleMeta({
    code: 'vi-VN',
    displayName: 'Tiếng Việt',
    direction: 'ltr',
    currency: 'VND',
    numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 0 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 1,
  }),
  'th-TH': defineLocaleMeta({
    code: 'th-TH',
    displayName: 'ไทย',
    direction: 'ltr',
    currency: 'THB',
    numberFormat: { decimal: '.', group: ',', maximumFractionDigits: 2 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 0,
  }),
  'id-ID': defineLocaleMeta({
    code: 'id-ID',
    displayName: 'Bahasa Indonesia',
    direction: 'ltr',
    currency: 'IDR',
    numberFormat: { decimal: ',', group: '.', maximumFractionDigits: 0 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 0,
  }),
  'he-IL': defineLocaleMeta({
    code: 'he-IL',
    displayName: 'עברית',
    direction: 'rtl',
    currency: 'ILS',
    numberFormat: { decimal: '.', group: ',', maximumFractionDigits: 2 },
    dateFormat: 'DD/MM/YYYY',
    firstDayOfWeek: 0,
  }),
});

export const LOCALE_META = LOCALE_METADATA;

const LOCALE_META_BY_LOWER = new Map<string, LocaleMetadata>(
  Object.values(LOCALE_METADATA).map((entry) => [entry.code.toLowerCase(), entry]),
);

const REGION_ALIASES: Record<string, LocaleCode> = {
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

export function getLocaleDisplayName(locale: string): string {
  return LOCALE_DISPLAY_NAMES[locale] ?? getLocaleMetadata(locale).displayName;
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
  const trimmed = locale.trim();
  const exact = (LOCALE_METADATA as Record<string, LocaleMetadata | undefined>)[trimmed];
  if (exact) return exact;
  const lower = trimmed.toLowerCase();
  const lowerMatch = LOCALE_META_BY_LOWER.get(lower);
  if (lowerMatch) return lowerMatch;
  const aliasCode = REGION_ALIASES[lower] ?? REGION_ALIASES[lower.split('-')[0] ?? ''];
  if (aliasCode) return LOCALE_METADATA[aliasCode];
  const direction = getLocaleDirection(trimmed);
  return Object.freeze({
    code: trimmed as LocaleCode,
    displayName: LOCALE_DISPLAY_NAMES[trimmed] ?? trimmed,
    direction,
    dir: direction,
    currency: 'USD',
    numberFormat: Object.freeze({ decimal: '.', group: ',', maximumFractionDigits: 2 }),
    dateFormat: 'YYYY-MM-DD',
    firstDayOfWeek: 0,
    dayStartOfWeek: 0,
  });
}

export const getLocaleMeta = getLocaleMetadata;
