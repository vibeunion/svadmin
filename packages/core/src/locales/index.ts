import { addTranslations } from '../i18n.svelte.js';
import {
  loadLocalePack,
  preloadLocalePacks,
  resolveExtraLocaleCode,
  type LoadLocalePackOptions,
  type PreloadLocalePacksTarget,
} from './loader.js';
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
import { zhTW } from './zh-TW.js';
import { jaJP } from './ja-JP.js';
import { koKR } from './ko-KR.js';
import { arEG } from './ar-EG.js';
import { deDE } from './de-DE.js';
import { frFR } from './fr-FR.js';
import { esES } from './es-ES.js';
import { ptBR } from './pt-BR.js';
import { ruRU } from './ru-RU.js';
import { itIT } from './it-IT.js';
import { nlNL } from './nl-NL.js';
import { viVN } from './vi-VN.js';
import { thTH } from './th-TH.js';
import { idID } from './id-ID.js';
import { heIL } from './he-IL.js';

export { zhTW, jaJP, koKR, arEG, deDE, frFR, esES, ptBR, ruRU, itIT, nlNL, viVN, thTH, idID, heIL };

export type { ExtraLocaleCode, LocaleCode, LocaleDirection, LocaleMetadata };
export {
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleMetadata,
  isRtlLocale,
  LOCALE_DISPLAY_NAMES,
  LOCALE_METADATA,
  RTL_LOCALES,
};

export const BUILTIN_EXTRA_LOCALES: Record<ExtraLocaleCode, Record<string, string>> = {
  'zh-TW': zhTW,
  'ja-JP': jaJP,
  'ko-KR': koKR,
  'ar-EG': arEG,
  'de-DE': deDE,
  'fr-FR': frFR,
  'es-ES': esES,
  'pt-BR': ptBR,
  'ru-RU': ruRU,
  'it-IT': itIT,
  'nl-NL': nlNL,
  'vi-VN': viVN,
  'th-TH': thTH,
  'id-ID': idID,
  'he-IL': heIL,
};

/** 注册单个内置扩展语言包（15 种扩展语种，含繁中 / 日 / 韩 / 阿 / 德 / 法 / 西 / 葡 / 俄 / 意 / 荷 / 越 / 泰 / 印尼 / 希伯来） */
export function registerLocalePack(locale: ExtraLocaleCode): void {
  addTranslations(locale, BUILTIN_EXTRA_LOCALES[locale]);
}

/** 一次注册所有内置扩展语言包 */
export function registerAllLocalePacks(): void {
  for (const locale of Object.keys(BUILTIN_EXTRA_LOCALES) as ExtraLocaleCode[]) {
    registerLocalePack(locale);
  }
}

export {
  loadLocalePack,
  preloadLocalePacks,
  resolveExtraLocaleCode,
  type LoadLocalePackOptions,
  type PreloadLocalePacksTarget,
};
