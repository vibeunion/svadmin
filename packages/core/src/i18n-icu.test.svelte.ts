import { describe, expect, it } from 'vitest';
import { addTranslations, resetI18n, setLocale, t } from './i18n.svelte.js';

describe('ICU MessageFormat integration in @svadmin/core/i18n', () => {
  it('formats nested select and plural messages via t()', () => {
    resetI18n();
    addTranslations('en', {
      'test.assignSummary': '{role, select, admin {Admin assigned {count, plural, =0 {no tasks} one {# task} other {# tasks}}} other {Member assigned {count, plural, one {# task} other {# tasks}}}}',
    });
    setLocale('en');
    expect(t('test.assignSummary', { role: 'admin', count: 0 })).toBe('Admin assigned no tasks');
    expect(t('test.assignSummary', { role: 'user', count: 3 })).toBe('Member assigned 3 tasks');
  });
});
