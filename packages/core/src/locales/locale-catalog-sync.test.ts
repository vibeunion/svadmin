import { describe, expect, test } from 'bun:test';
import { arEG } from './ar-EG.js';
import { deDE } from './de-DE.js';
import { enCore } from './en-core.js';
import { enWidgetsPro } from './en-widgets-pro.js';
import { enWidgets } from './en-widgets.js';
import { en } from './en.js';
import { esES } from './es-ES.js';
import { frFR } from './fr-FR.js';
import { heIL } from './he-IL.js';
import { idID } from './id-ID.js';
import { itIT } from './it-IT.js';
import { jaJP } from './ja-JP.js';
import { koKR } from './ko-KR.js';
import {
  getLocaleDirection,
  getLocaleMetadata,
  isRtlLocale,
  LOCALE_DISPLAY_NAMES,
  LOCALE_METADATA,
} from './meta.js';
import { nlNL } from './nl-NL.js';
import { ptBR } from './pt-BR.js';
import { ruRU } from './ru-RU.js';
import { thTH } from './th-TH.js';
import { viVN } from './vi-VN.js';
import { zhCN } from './zh-CN.js';
import { zhTW } from './zh-TW.js';

const CANONICAL_17_LOCALES = [
  'en',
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
  'nl-NL',
  'ar-EG',
  'he-IL',
  'id-ID',
  'th-TH',
  'vi-VN',
] as const;

const EXTENDED_15_PACKS: Record<string, Record<string, string>> = {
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

describe('@svadmin/core 17-locale catalog sync', () => {
  test('exposes all 17 canonical locales with accurate display names and RTL direction metadata', () => {
    const displayLocales = Object.keys(LOCALE_DISPLAY_NAMES);
    const metaLocales = Object.keys(LOCALE_METADATA);
    expect(displayLocales).toHaveLength(17);
    expect(metaLocales).toHaveLength(17);

    for (const code of CANONICAL_17_LOCALES) {
      expect(displayLocales).toContain(code);
      expect(metaLocales).toContain(code);
      const meta = getLocaleMetadata(code);
      expect(meta.code).toBe(code);
      expect(meta.displayName.length).toBeGreaterThan(0);
      const expectedRtl = code === 'ar-EG' || code === 'he-IL';
      expect(isRtlLocale(code)).toBe(expectedRtl);
      expect(getLocaleDirection(code)).toBe(expectedRtl ? 'rtl' : 'ltr');
      expect(meta.direction).toBe(expectedRtl ? 'rtl' : 'ltr');
    }
  });

  test('maintains 0 missing keys and placeholder parity across zh-CN and all 15 extended packs relative to en', () => {
    const canonicalKeys = new Set([
      ...Object.keys(enCore),
      ...Object.keys(enWidgets),
      ...Object.keys(enWidgetsPro),
    ]);
    expect(Object.keys(en)).toHaveLength(canonicalKeys.size);

    const targets: Record<string, Record<string, string>> = {
      'zh-CN': zhCN,
      ...EXTENDED_15_PACKS,
    };

    for (const [locale, dict] of Object.entries(targets)) {
      const missing = [...canonicalKeys].filter(
        (key) => typeof dict[key] !== 'string' || dict[key].trim().length === 0,
      );
      expect(missing, `${locale} missing keys`).toEqual([]);

      const extra = Object.keys(dict).filter((key) => !canonicalKeys.has(key));
      expect(extra, `${locale} extra keys`).toEqual([]);

      const extractPlaceholders = (msg: string): string[] => {
        const names = new Set<string>();
        let depth = 0;
        let current = '';
        let capturingName = false;
        for (let i = 0; i < msg.length; i += 1) {
          const ch = msg[i] ?? '';
          if (ch === '{') {
            depth += 1;
            if (depth === 1) {
              capturingName = true;
              current = '';
            } else {
              capturingName = false;
            }
          } else if (ch === '}') {
            if (depth === 1 && capturingName && /^[a-zA-Z0-9_]+$/.test(current.trim())) {
              names.add(current.trim());
            }
            capturingName = false;
            depth = Math.max(0, depth - 1);
          } else if (capturingName && ch === ',') {
            if (/^[a-zA-Z0-9_]+$/.test(current.trim())) {
              names.add(current.trim());
            }
            capturingName = false;
          } else if (capturingName) {
            current += ch;
          }
        }
        return [...names].sort();
      };

      for (const key of canonicalKeys) {
        const enPlaceholders = extractPlaceholders(en[key] ?? '');
        if (enPlaceholders.length === 0) continue;
        const locPlaceholders = extractPlaceholders(dict[key] ?? '');
        expect(locPlaceholders, `${locale}.${key} placeholders`).toEqual(enPlaceholders);
      }
    }
  });
});
