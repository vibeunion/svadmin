import { describe, expect, it } from 'vitest';
import { BUILTIN_EXTRA_LOCALES } from '../../../core/src/locales/index.js';
import { componentMessageCatalog } from './component-messages.js';

describe('componentMessageCatalog 15-locale parity', () => {
  it('defines every component message key and core account/settings keys across all extra locale packs', () => {
    const requiredKeys = Object.keys(componentMessageCatalog);
    const coreSpotKeys = [
      'common.save',
      'common.pageOf',
      'safeDelete.title',
      'virtualTable.totalRows',
      'settings.themeMode',
      'account.getStarted',
      'taskCenter.title',
      'spreadsheet.title',
    ];
    for (const [locale, messages] of Object.entries(BUILTIN_EXTRA_LOCALES)) {
      const missing = [...requiredKeys, ...coreSpotKeys].filter((key) => {
        const value = messages[key];
        return typeof value !== 'string' || value.trim().length === 0;
      });
      expect(missing, `${locale} missing keys`).toEqual([]);
    }
  });
});
