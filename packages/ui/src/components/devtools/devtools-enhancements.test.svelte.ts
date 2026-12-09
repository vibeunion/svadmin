import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DevToolsNetworkPanel from './DevToolsNetworkPanel.svelte';
import DevToolsStatePanel from './DevToolsStatePanel.svelte';
import DevToolsTokenPanel from './DevToolsTokenPanel.svelte';
import { attachFetchInterceptor, redactFetchUrl } from './devtools-fetch-interceptor.js';
import {
  DEVTOOLS_SUPPORTED_LOCALES,
  getDevtoolsMessages,
  isDevtoolsRtl,
} from './devtools-i18n.js';

afterEach(() => {
  cleanup();
  document.documentElement.style.removeProperty('--primary');
  document.documentElement.style.removeProperty('--radius');
});

describe('DevTools 17-locale i18n & enhancements', () => {
  it('provides localized labels for all 17 supported locales and RTL detection', () => {
    expect(DEVTOOLS_SUPPORTED_LOCALES).toHaveLength(17);
    for (const loc of DEVTOOLS_SUPPORTED_LOCALES) {
      const m = getDevtoolsMessages(loc);
      expect(m.tabState.length).toBeGreaterThan(0);
      expect(m.tokenTitle.length).toBeGreaterThan(0);
      expect(m.httpTitle.length).toBeGreaterThan(0);
    }
    expect(getDevtoolsMessages('ja-JP').tabTokens).toBe('トークン');
    expect(getDevtoolsMessages('ar-EG').tabAccess).toBe('الصلاحيات');
    expect(isDevtoolsRtl('ar-EG')).toBe(true);
    expect(isDevtoolsRtl('he-IL')).toBe(true);
    expect(isDevtoolsRtl('en')).toBe(false);
  });

  it('edits and resets CSS custom properties live in DevToolsTokenPanel', async () => {
    const view = render(DevToolsTokenPanel, { theme: 'light', colorTheme: 'indigo' });
    const radiusInput = await view.findByTestId('devtools-token-input---radius');
    await fireEvent.change(radiusInput, { target: { value: '12px' } });
    expect(document.documentElement.style.getPropertyValue('--radius')).toBe('12px');

    const resetBtn = await view.findByTestId('devtools-token-reset---radius');
    await fireEvent.click(resetBtn);
    expect(document.documentElement.style.getPropertyValue('--radius')).toBe('');
  });

  it('captures native fetch requests with redacted secrets and renders them in DevToolsNetworkPanel', async () => {
    const records: Parameters<Parameters<typeof attachFetchInterceptor>[0]['onRecord']>[0][] = [];
    const mockFetch: typeof globalThis.fetch = vi.fn(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    ) as unknown as typeof globalThis.fetch;
    const mockGlobal: { fetch: typeof globalThis.fetch } = {
      fetch: mockFetch,
    };

    const detach = attachFetchInterceptor({
      targetGlobal: mockGlobal,
      onRecord: (entry) => records.push(entry),
    });

    await mockGlobal.fetch('https://api.example.test/v1/orders?token=secret123&page=1', { method: 'POST' });
    detach();

    expect(records).toHaveLength(1);
    expect(records[0]?.method).toBe('POST');
    expect(records[0]?.status).toBe(200);
    expect(records[0]?.url).toContain('token=%5BREDACTED%5D');
    expect(records[0]?.url).not.toContain('secret123');
    expect(redactFetchUrl('/auth?apiKey=abc&view=1')).toContain('%5BREDACTED%5D');

    const view = render(DevToolsNetworkPanel, {
      queries: [],
      httpRequests: records,
    });
    const rows = view.getAllByTestId('devtools-http-row');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.textContent).toContain('POST');
    expect(rows[0]?.textContent).toContain('200');
  });

  it('displays live useAccess map and redacted initialState in DevToolsStatePanel', async () => {
    const refresh = vi.fn(async () => ({ user: 'alice' }));
    const view = render(DevToolsStatePanel, {
      path: '/orders',
      theme: 'light',
      colorTheme: 'indigo',
      locale: 'en',
      resources: [{ name: 'orders', label: 'Orders', fields: [] }],
      accessMap: { canDeleteOrder: false, canViewOrders: true },
      initialStateCtrl: {
        initialState: { userName: 'alice', token: 'hidden-jwt-secret' },
        loading: false,
        refresh,
      },
    });

    const accessSection = view.getByTestId('devtools-live-access-map');
    expect(accessSection.textContent).toContain('canDeleteOrder: false');
    expect(accessSection.textContent).toContain('canViewOrders: true');

    const initialJson = view.getByTestId('devtools-initial-state-json');
    expect(initialJson.textContent).toContain('alice');
    expect(initialJson.textContent).not.toContain('hidden-jwt-secret');

    await fireEvent.click(view.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });
});
