import { describe, expect, it } from 'vitest';
import { addTranslations, createI18nScope, getAvailableLocales, resetI18n, setLocale, t, translateForLocale } from '../i18n.svelte.js';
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

      for (const [key, enVal] of Object.entries(enMap)) {
        const expectedParams = [...enVal.matchAll(/\{[a-zA-Z0-9_]+\}/g)].map((m) => m[0]).sort();
        if (expectedParams.length === 0) continue;
        const localized = dict[key] ?? '';
        const actualParams = [...localized.matchAll(/\{[a-zA-Z0-9_]+\}/g)].map((m) => m[0]).sort();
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
});
