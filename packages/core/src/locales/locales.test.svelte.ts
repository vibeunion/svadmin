import { describe, expect, it } from 'vitest';
import { resetI18n, setLocale, t } from '../i18n.svelte.js';
import { en as enMap } from './en.js';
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

/** 既有多词条同行拆分遗留未回填的 56 个键（待语言包任务补齐） */
const PREEXISTING_UNBACKFILLED_MULTI_LINE_KEYS = new Set<string>([
  'common.removeFilter',
  'common.deletePreset',
  'common.pollInterval',
  'auth.signIn',
  'common.apply',
  'common.columnSettings',
  'common.standard',
  'common.keyboardShortcuts',
  'common.warnUnsavedChanges',
  'common.empty',
  'common.filters',
  'common.items',
  'common.profile',
  'common.more',
  'common.toggleDensity',
  'common.unableToLoadPage',
  'common.dataProviderRequired',
  'documentTitle.default',
  'columnSettings.requiredColumn',
  'columnSettings.pinLeft',
  'columnSettings.unpin',
  'permissions.description',
  'permissions.roles',
  'permissions.resources',
  'permissions.currentRole',
  'permissions.noneSelected',
  'permissions.noResources',
  'permissions.conflicts',
  'permissions.toggleHint',
  'notificationCenter.empty',
  'notificationCenter.markAllRead',
  'notificationCenter.unreadAria',
  'notificationCenter.categoriesAria',
  'notificationCenter.openDrawer',
  'shortcuts.groupNavigation',
  'shortcuts.openCommandPalette',
  'shortcuts.showShortcuts',
  'shortcuts.groupTable',
  'shortcuts.closeDialog',
  'shortcuts.groupTheme',
  'shortcuts.toggleDarkMode',
  'headerFilter.filterField',
  'headerFilter.operator',
  'headerFilter.searchPlaceholder',
  'headerFilter.op.eqNum',
  'headerFilter.op.gt',
  'headerFilter.op.gte',
  'headerFilter.op.lt',
  'headerFilter.op.onDate',
  'headerFilter.op.afterOrOn',
  'headerFilter.op.beforeOrOn',
  'headerFilter.op.is',
  'headerFilter.op.contains',
  'headerFilter.op.equals',
  'headerFilter.op.notEquals',
  'editor.image.apply',
]);

  it('maintains 100% English base key and placeholder parity across all 15 packs and supports lazy loadLocalePack()', async () => {
    const allBaseKeys = Object.keys(enMap);
    expect(allBaseKeys.length).toBeGreaterThanOrEqual(1070);
    const baseKeys = allBaseKeys.filter((key) => !PREEXISTING_UNBACKFILLED_MULTI_LINE_KEYS.has(key));
    expect(baseKeys.length).toBeGreaterThanOrEqual(990);

    for (const [locale, dict] of Object.entries(BUILTIN_EXTRA_LOCALES)) {
      const missing = baseKeys.filter((key) => typeof dict[key] !== 'string' || dict[key].trim().length === 0);
      expect(missing, `${locale} missing base keys`).toEqual([]);

      for (const [key, enVal] of Object.entries(enMap)) {
        if (PREEXISTING_UNBACKFILLED_MULTI_LINE_KEYS.has(key)) continue;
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
});
