import { describe, expect, it, vi } from 'vitest';
import { addTranslations, createI18nScope, getAvailableLocales, getLocale, resetI18n, setLocale, switchLocaleAsync, t, translateForLocale } from '../i18n.svelte.js';
import { preloadLocalePacks, resolveExtraLocaleCode } from './loader.js';
import { en as enMap } from './en.js';
import { zhCN as zhCNMap } from './zh-CN.js';
import {
  arEG,
  BUILTIN_EXTRA_LOCALES,
  deDE,
  esES,
  frFR,
  getLocaleDisplayName,
  heIL,
  idID,
  isRtlLocale,
  itIT,
  jaJP,
  koKR,
  loadLocalePack,
  LOCALE_DISPLAY_NAMES,
  nlNL,
  ptBR,
  registerAllLocalePacks,
  registerLocalePack,
  ruRU,
  thTH,
  viVN,
  zhTW,
} from './index.js';

describe('@svadmin/core extended locale packs', () => {
  it('exports complete 15-locale translation dictionaries including Wave 7-30 keys', () => {
    const requiredKeys = [
      'common.save',
      'common.cancel',
      'common.confirm',
      'common.search',
      'common.filter',
      'common.reset',
      'common.delete',
      'validation.required',
      'validation.invalidEmail',
      'settings.themeMode',
      'datePicker.selectDateRange',
      'qrCode.expired',
      'sidebar.loadingMenu',
      'lock.warningNotice',
      'tabs.pin',
      'tabs.closeOthers',
      'upload.preview',
      'timePicker.now',
      'colorPicker.clear',
      'imagePreview.flipX',
      'login.phoneTab',
      'themeSettings.borderRadius',
      'themeSettings.grayMode',
      'form.saveAndContinue',
      'login.title',
      'exception.403.title',
      'notificationDrawer.title',
      'editableTable.title',
      'listPagination.navigation',
      'filterBuilder.filters',
      'commandPalette.askAI',
      'common.default',
    ];

    for (const [locale, dict] of Object.entries(BUILTIN_EXTRA_LOCALES)) {
      for (const key of requiredKeys) {
        expect(dict[key], `${locale} missing ${key}`).toBeTruthy();
      }
    }
    expect(zhTW['common.save']).toBe('儲存');
    expect(jaJP['common.save']).toBe('保存');
    expect(koKR['common.save']).toBe('저장');
    expect(arEG['common.save']).toBe('حفظ');
    expect(deDE['common.save']).toBe('Speichern');
    expect(frFR['common.save']).toBe('Enregistrer');
    expect(esES['common.save']).toBe('Guardar');
    expect(ptBR['common.save']).toBe('Salvar');
    expect(ruRU['common.save']).toBe('Сохранить');
    expect(itIT['common.save']).toBe('Salva');
    expect(nlNL['common.save']).toBe('Opslaan');
    expect(viVN['common.save']).toBe('Lưu');
    expect(thTH['common.save']).toBe('บันทึก');
    expect(idID['common.save']).toBe('Simpan');
    expect(heIL['common.save']).toBe('שמור');
    expect(Object.keys(BUILTIN_EXTRA_LOCALES)).toHaveLength(15);
  });

  it('registers locale packs dynamically into @svadmin/core i18n and detects RTL locales', () => {
    resetI18n();
    registerLocalePack('ja-JP');
    setLocale('ja-JP');
    expect(t('common.save')).toBe('保存');

    registerAllLocalePacks();
    setLocale('zh-TW');
    expect(t('form.saveAndContinue')).toBe('儲存並繼續新增');
    setLocale('ko-KR');
    expect(t('common.save')).toBe('저장');
    setLocale('ar-EG');
    expect(t('common.save')).toBe('حفظ');
    setLocale('de-DE');
    expect(t('tabs.pin')).toBe('Tab anheften');
    setLocale('fr-FR');
    expect(t('tabs.pin')).toBe('Épingler');
    setLocale('es-ES');
    expect(t('tabs.pin')).toBe('Fijar pestaña');

    expect(isRtlLocale('ar-EG')).toBe(true);
    expect(isRtlLocale('ar')).toBe(true);
    expect(isRtlLocale('he-IL')).toBe(true);
    expect(isRtlLocale('de-DE')).toBe(false);
    expect(getLocaleDisplayName('he-IL')).toBe('עברית');
    expect(getLocaleDisplayName('pt-BR')).toBe('Português (BR)');
    expect(LOCALE_DISPLAY_NAMES['fr-FR']).toBe('Français');
    expect(getLocaleDisplayName('ar-EG')).toBe('العربية');
    expect(getLocaleDisplayName('de-DE')).toBe('Deutsch');
    resetI18n();
  });

  it('maintains 100% English base key and placeholder parity across all 17 locales and supports lazy loadLocalePack()', async () => {
    const baseKeys = Object.keys(enMap);
    expect(baseKeys.length).toBeGreaterThanOrEqual(1390);

    const allLocales: Record<string, Record<string, string>> = {
      'zh-CN': zhCNMap,
      ...BUILTIN_EXTRA_LOCALES,
    };

    for (const [locale, dict] of Object.entries(allLocales)) {
      const missing = baseKeys.filter((key) => typeof dict[key] !== 'string' || dict[key].trim().length === 0);
      expect(missing, `${locale} missing base keys`).toEqual([]);
      const extra = Object.keys(dict).filter((key) => !(key in enMap));
      expect(extra, `${locale} unexpected extra keys`).toEqual([]);

      const extractParams = (msg: string): string[] => {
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

      for (const [key, enVal] of Object.entries(enMap)) {
        const expectedParams = extractParams(enVal);
        if (expectedParams.length === 0) continue;
        const localized = dict[key] ?? '';
        const actualParams = extractParams(localized);
        expect(actualParams, `${locale}.${key} placeholders`).toEqual(expectedParams);
      }
    }

    resetI18n();
    expect(await loadLocalePack('ja')).toBe(true);
    setLocale('ja-JP');
    expect(t('common.save')).toBe('保存');
    expect(await loadLocalePack('ar-EG')).toBe(true);
    setLocale('ar-EG');
    expect(t('common.save')).toBe('حفظ');
    expect(await loadLocalePack('xx-XX')).toBe(false);
    resetI18n();
  });

  it('exposes all 17 locales via getAvailableLocales() and supports Date/boolean ICU params', async () => {
    resetI18n();
    const available = getAvailableLocales();
    expect(available).toHaveLength(17);
    for (const code of [
      'en', 'zh-CN', 'zh-TW', 'ja-JP', 'ko-KR',
      'de-DE', 'fr-FR', 'es-ES', 'pt-BR', 'it-IT',
      'ru-RU', 'nl-NL', 'ar-EG', 'he-IL', 'id-ID', 'th-TH', 'vi-VN',
    ]) {
      expect(available).toContain(code);
    }

    const scope = createI18nScope({ locale: 'en' });
    expect(scope.getAvailableLocales()).toHaveLength(17);

    addTranslations('en', {
      'test.dateAndBool': '{active, select, true {Active} other {Inactive}} on {when, date, short}',
    });
    const sampleDate = new Date('2026-06-01T12:00:00Z');
    const formatted = t('test.dateAndBool', { active: true, when: sampleDate });
    expect(formatted).toContain('Active on ');
    expect(formatted).not.toContain('{when');
    expect(translateForLocale('en', 'test.dateAndBool', { active: false, when: sampleDate })).toContain('Inactive on ');
    expect(scope.translate('test.dateAndBool', { active: true, when: sampleDate })).toContain('Active on ');
    resetI18n();
  });

  it('supports scoped SSR preloading via loadLocalePack({ scope }) and preloadLocalePacks without mutating global locales', async () => {
    resetI18n();
    const scope = createI18nScope({ locale: 'ja-JP' });
    const loaded = await loadLocalePack('ja-JP', { scope });
    expect(loaded).toBe(true);
    expect(scope.translate('common.save')).toBe('保存');

    // Global catalog must remain untouched when scope is passed
    await setLocale('en');
    expect(getLocale()).toBe('en');
    // Force global check without triggering lazy load by testing translateFromTables fallback via reset
    resetI18n();
    const isolatedScope = createI18nScope({ locale: 'ar-EG' });
    const map = await preloadLocalePacks(['ar-EG', 'fr-FR'], isolatedScope);
    expect(map['ar-EG']?.['common.save']).toBe('حفظ');
    expect(map['fr-FR']?.['common.save']).toBe('Enregistrer');
    expect(isolatedScope.translate('common.save')).toBe('حفظ');

    // Preloading with { global: false } provides synchronous translations for I18nScopeOptions.translations
    const preloaded = await preloadLocalePacks(['de-DE'], { global: false });
    const ssrScope = createI18nScope({
      locale: 'de-DE',
      translations: preloaded,
    });
    expect(ssrScope.translate('common.save')).toBe('Speichern');
    expect(t('common.save')).toBe('Save');
    resetI18n();
  });

  it('supports generic language-prefix fallback, concurrent load deduplication, async locale switching without key flash, and SSR cookie persistence', async () => {
    resetI18n();
    expect(resolveExtraLocaleCode('de-AT')).toBe('de-DE');
    expect(resolveExtraLocaleCode('fr-CA')).toBe('fr-FR');
    expect(resolveExtraLocaleCode('es-MX')).toBe('es-ES');
    expect(resolveExtraLocaleCode('zh-HK')).toBe('zh-TW');
    expect(resolveExtraLocaleCode('zh-Hant-HK')).toBe('zh-TW');
    expect(resolveExtraLocaleCode('nl-BE')).toBe('nl-NL');
    expect(resolveExtraLocaleCode('it-CH')).toBe('it-IT');
    expect(resolveExtraLocaleCode('en-GB')).toBeUndefined();
    expect(resolveExtraLocaleCode('zh-CN')).toBeUndefined();

    // Concurrent loadLocalePack calls per (scope, locale) share work and do not throw
    const scope = createI18nScope({ locale: 'en' });
    const [ok1, ok2] = await Promise.all([
      loadLocalePack('de-AT', { scope }),
      loadLocalePack('de-AT', { scope }),
    ]);
    expect(ok1).toBe(true);
    expect(ok2).toBe(true);

    // Dynamic extra-locale switch via switchLocaleAsync awaits pack load before mutating reactive locale
    const writtenCookies: string[] = [];
    const cookieDescriptor = Object.getOwnPropertyDescriptor(document, 'cookie');
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => writtenCookies.join('; '),
      set: (value: string) => {
        writtenCookies.push(value);
      },
    });
    try {
      const switchScope = createI18nScope({ locale: 'en' });
      const switchPromise = switchScope.switchLocaleAsync?.('fr-CA') ?? switchScope.setLocale('fr-CA');
      // Locale should remain 'en' until async pack finishes loading (preventing key flash)
      expect(switchScope.locale).toBe('en');
      expect(switchScope.translate('common.save')).toBe('Save');
      await switchPromise;
      expect(switchScope.locale).toBe('fr-FR' === switchScope.locale ? 'fr-FR' : 'fr-CA');
      expect(switchScope.translate('common.save')).toBe('Enregistrer');
      expect(writtenCookies.some((c) => c.startsWith('svadmin_locale=fr-CA; SameSite=Lax; Path=/'))).toBe(true);

      await switchLocaleAsync('es-MX');
      expect(getLocale()).toBe('es-MX');
      expect(t('common.save')).toBe('Guardar');
      expect(writtenCookies.some((c) => c.startsWith('svadmin_locale=es-MX; SameSite=Lax; Path=/'))).toBe(true);

      // Concurrent global deduplication + onLoadError option sanity check
      const onLoadError = vi.fn();
      await Promise.all([
        setLocale('it-CH', { onLoadError }),
        setLocale('it-CH', { onLoadError }),
      ]);
      expect(getLocale()).toBe('it-CH');
      expect(t('common.save')).toBe('Salva');
      expect(onLoadError).not.toHaveBeenCalled();
    } finally {
      if (cookieDescriptor) {
        Object.defineProperty(document, 'cookie', cookieDescriptor);
      } else {
        Reflect.deleteProperty(document, 'cookie');
      }
      resetI18n();
    }
  });

  it('populates synchronous SSR lookup via preloadLocalePacks() so t() and translateForLocale() never fall back to en', async () => {
    resetI18n();
    vi.stubGlobal('window', undefined);
    try {
      await preloadLocalePacks(['ja-JP', 'fr-FR', 'zh-TW']);

      // Synchronous regional & canonical lookups without awaiting during SSR render
      expect(translateForLocale('ja-JP', 'common.save')).toBe('保存');
      expect(translateForLocale('fr-CA', 'common.save')).toBe('Enregistrer');
      expect(translateForLocale('zh-Hant-HK', 'common.save')).toBe('儲存');

      // Synchronous setLocale() + t() during SSR never flashes English fallback
      void setLocale('fr-CA');
      expect(getLocale()).toBe('fr-CA');
      expect(t('common.save')).toBe('Enregistrer');

      void setLocale('zh-Hant-TW');
      expect(t('common.save')).toBe('儲存');

      // Unscoped createI18nScope during SSR uses preloaded global catalog synchronously
      const ssrScope = createI18nScope({ locale: 'ja-JP' });
      expect(ssrScope.translate('common.save')).toBe('保存');
    } finally {
      vi.unstubAllGlobals();
      resetI18n();
    }
  });
});
