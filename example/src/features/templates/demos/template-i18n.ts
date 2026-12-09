import { useTranslation } from '@svadmin/core/i18n';
import { isRtlLocale } from '@svadmin/core/locales/loader';

export function useTemplateI18n() {
  const i18n = useTranslation();
  return {
    get locale(): string {
      return i18n.locale;
    },
    get isZh(): boolean {
      return i18n.locale.toLowerCase().startsWith('zh');
    },
    get isRtl(): boolean {
      return isRtlLocale(i18n.locale);
    },
    get dir(): 'rtl' | 'ltr' {
      return isRtlLocale(i18n.locale) ? 'rtl' : 'ltr';
    },
    text(en: string, zh: string): string {
      return i18n.locale.toLowerCase().startsWith('zh') ? zh : en;
    },
  };
}
