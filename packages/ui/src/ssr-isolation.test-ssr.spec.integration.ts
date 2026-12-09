import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ConfigProvider from './components/ConfigProvider.svelte';
import ProDescriptions from './components/ProDescriptions.svelte';
import Access from './components/Access.svelte';
import { createUiPreferencesScope, getUiPreferences } from './ui-preferences.svelte.js';

describe('SSR request-scoped context isolation & smoke tests (@svadmin/ui)', () => {
  it('isolates interleaved SSR ConfigProvider renders by locale and RTL direction', () => {
    const ar = render(ConfigProvider, { props: { locale: 'ar-EG' } });
    const en = render(ConfigProvider, { props: { locale: 'en' } });
    const arAgain = render(ConfigProvider, { props: { locale: 'he-IL' } });

    expect(ar.body).toContain('dir="rtl"');
    expect(ar.body).toContain('lang="ar-EG"');
    expect(en.body).toContain('dir="ltr"');
    expect(en.body).toContain('lang="en"');
    expect(arAgain.body).toContain('dir="rtl"');
    expect(arAgain.body).toContain('lang="he-IL"');
  });

  it('creates isolated UiPreferences scopes without mutating module defaults', () => {
    const reqA = createUiPreferencesScope({ navigation: 'mix', borderRadiusPx: 8 });
    const reqB = createUiPreferencesScope({ navigation: 'top', borderRadiusPx: 2 });

    expect(reqA.navigation).toBe('mix');
    expect(reqB.navigation).toBe('top');
    expect(getUiPreferences().navigation).toBe('side');
  });

  it('renders ProDescriptions and Access cleanly under svelte/server', () => {
    const desc = render(ProDescriptions, {
      props: {
        title: 'SSR Service Summary',
        items: [
          { key: 'region', label: 'Region', value: 'us-east-1' },
          { key: 'status', label: 'Status', value: 'Healthy' },
        ],
      },
    });
    expect(desc.body).toContain('SSR Service Summary');
    expect(desc.body).toContain('us-east-1');

    const acc = render(Access, { props: { accessible: false } });
    expect(acc.body).not.toContain('Denied');
    expect(typeof acc.body).toBe('string');
  });
});
