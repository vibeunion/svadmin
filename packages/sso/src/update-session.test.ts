import { describe, expect, test } from 'bun:test';
import { createSSOAuthProvider } from './auth-provider';
import type { SSOSession, TokenStorage } from './auth-provider';

function createMemoryStorage(): TokenStorage {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('SSOAuthProvider.updateSession', () => {
  test('atomically upgrades active session with CAS verification and emits TOKEN_REFRESHED', async () => {
    const storage = createMemoryStorage();
    const provider = createSSOAuthProvider({
      issuer: 'https://auth.example.com',
      clientId: 'admin-console',
      redirectUri: 'https://admin.example.com/callback',
      storage,
      storageKey: 'test_sso',
      autoRefresh: false,
      manualEndpoints: {
        authorization_endpoint: 'https://auth.example.com/authorize',
        token_endpoint: 'https://auth.example.com/token',
        userinfo_endpoint: 'https://auth.example.com/userinfo',
      },
    });

    const events: Array<{ event: string; session: SSOSession | null }> = [];
    provider.onAuthStateChange((event, session) => {
      events.push({ event, session });
    });

    const initial = await provider.updateSession({
      access_token: 'aal1-access',
      refresh_token: 'aal1-refresh',
      token_type: 'Bearer',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
    });
    expect(initial.access_token).toBe('aal1-access');
    expect((await provider.getSession())?.refresh_token).toBe('aal1-refresh');

    const upgraded = await provider.updateSession(
      {
        access_token: 'aal2-access',
        refresh_token: 'aal2-refresh',
      },
      {
        expected: {
          access_token: 'aal1-access',
          refresh_token: 'aal1-refresh',
        },
      },
    );
    expect(upgraded.access_token).toBe('aal2-access');
    expect(upgraded.refresh_token).toBe('aal2-refresh');
    expect(upgraded.token_type).toBe('Bearer');
    expect(events).toHaveLength(2);
    expect(events[1]?.event).toBe('TOKEN_REFRESHED');
    expect(events[1]?.session?.access_token).toBe('aal2-access');

    await expect(
      provider.updateSession(
        { access_token: 'stale-upgrade' },
        { expected: { access_token: 'aal1-access', refresh_token: 'aal1-refresh' } },
      ),
    ).rejects.toThrow(/changed before session update/);

    provider.destroy();
  });
});
