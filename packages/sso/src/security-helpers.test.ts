import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { calculatePKCECodeChallenge } from 'oauth4webapi';
import {
  createPKCEChallenge,
  createSSOAuthProvider,
  decodeOIDCIdToken,
  generateChallenge,
  generateNonce,
  generateRandomString,
  generateState,
  generateVerifier,
  getForwardedOrigin,
  isValidReturnTo,
  SSOAuthError,
  verifyOIDCIdToken,
  type TokenStorage,
} from './index';

function createMemoryStorage(): TokenStorage & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('isValidReturnTo open-redirect hardening', () => {
  test('accepts safe same-origin relative paths', () => {
    expect(isValidReturnTo('/')).toBe(true);
    expect(isValidReturnTo('/dashboard')).toBe(true);
    expect(isValidReturnTo('/users/42?tab=roles&filter=active#permissions')).toBe(true);
  });

  test.each([
    '',
    '//evil.com',
    '///evil.com',
    '/\\evil.com',
    '/\\t/evil.com',
    '/\t/evil.com',
    '/\n/evil.com',
    '/\r/evil.com',
    '/admin\u0000/evil.com',
    '/admin\u001F/evil.com',
    '/admin\u007F/evil.com',
    'https://evil.com/callback',
    'http://evil.com',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    ' /dashboard',
  ])('rejects open-redirect vector: %j', (candidate) => {
    expect(isValidReturnTo(candidate)).toBe(false);
  });
});

describe('getForwardedOrigin trustProxy gating', () => {
  const fallbackUrl = new URL('http://internal.service.local:3000/auth/callback');

  test('ignores X-Forwarded-Host and X-Forwarded-Proto by default (trustProxy: false)', () => {
    const spoofedReq = new Request(fallbackUrl.href, {
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'attacker.evil.com',
        host: 'attacker-host.evil.com',
      },
    });

    expect(getForwardedOrigin(spoofedReq, fallbackUrl)).toBe('http://internal.service.local:3000');
    expect(getForwardedOrigin(spoofedReq, fallbackUrl, { trustProxy: false })).toBe(
      'http://internal.service.local:3000',
    );
  });

  test('honors X-Forwarded-Host and X-Forwarded-Proto only when trustProxy is true', () => {
    const proxiedReq = new Request(fallbackUrl.href, {
      headers: {
        'x-forwarded-proto': 'https, http',
        'x-forwarded-host': 'admin.example.com:8443, proxy.internal',
      },
    });

    expect(getForwardedOrigin(proxiedReq, fallbackUrl, { trustProxy: true })).toBe(
      'https://admin.example.com:8443',
    );
  });

  test('falls back safely if forwarded headers contain path/credential injection even with trustProxy: true', () => {
    const malformedReq = new Request(fallbackUrl.href, {
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'evil.com/phishing?next=1',
      },
    });

    expect(getForwardedOrigin(malformedReq, fallbackUrl, { trustProxy: true })).toBe(
      'http://internal.service.local:3000',
    );
  });
});

describe('PKCE and unbiased random generators', () => {
  test('matches RFC 7636 Appendix B S256 test vector and oauth4webapi parity', async () => {
    const rfcVerifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    expect(await generateChallenge(rfcVerifier)).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');

    const { verifier, challenge } = await createPKCEChallenge();
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43,}$/);
    expect(challenge).toBe(await calculatePKCECodeChallenge(verifier));
    expect(challenge).toBe(await generateChallenge(verifier));

    expect(generateVerifier()).toMatch(/^[A-Za-z0-9_-]{43,}$/);
    expect(generateState()).toMatch(/^[A-Za-z0-9_-]{43,}$/);
    expect(generateNonce()).toMatch(/^[A-Za-z0-9_-]{43,}$/);
    expect(generateRandomString(64)).toMatch(/^[A-Za-z0-9_-]{64}$/);
    expect(() => generateRandomString(0)).toThrow(RangeError);
  });
});

describe('jose OIDC id_token verification', () => {
  let originalWindow: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  });

  afterEach(() => {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  });

  test('verifies valid RS256 id_token claims (iss, aud, exp, nonce) via JWKS and JWK and rejects invalid claims', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const publicJwk = await exportJWK(publicKey);
    publicJwk.alg = 'RS256';
    publicJwk.kid = 'oidc-kid-1';
    publicJwk.use = 'sig';

    const otherKeys = await generateKeyPair('RS256');

    const validToken = await new SignJWT({
      nonce: 'nonce-xyz-123',
      email: 'alice@example.com',
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'oidc-kid-1' })
      .setSubject('user-alice')
      .setIssuer('https://idp.example.com')
      .setAudience('svadmin-web')
      .setIssuedAt()
      .setExpirationTime('10m')
      .sign(privateKey);

    const decoded = decodeOIDCIdToken(validToken);
    expect(decoded.sub).toBe('user-alice');

    // 本地 JWK 验证成功
    const verifiedLocal = await verifyOIDCIdToken(validToken, {
      issuer: 'https://idp.example.com',
      audience: 'svadmin-web',
      nonce: 'nonce-xyz-123',
      key: publicJwk,
    });
    expect(verifiedLocal.sub).toBe('user-alice');
    expect(verifiedLocal['email']).toBe('alice@example.com');

    // 远程 JWKS 自定义 fetcher 验证成功
    const jwksFetcher = (async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      expect(url).toBe('https://idp.example.com/.well-known/jwks.json');
      return new Response(JSON.stringify({ keys: [publicJwk] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const verifiedRemote = await verifyOIDCIdToken(validToken, {
      issuer: 'https://idp.example.com',
      audience: 'svadmin-web',
      nonce: 'nonce-xyz-123',
      jwksUri: 'https://idp.example.com/.well-known/jwks.json',
      fetcher: jwksFetcher,
    });
    expect(verifiedRemote.sub).toBe('user-alice');

    // 错误 iss、aud、nonce、过期 exp、错误签名密钥均应抛出 SSOAuthError(invalid_id_token)
    await expect(verifyOIDCIdToken(validToken, {
      issuer: 'https://wrong-idp.example.com',
      audience: 'svadmin-web',
      nonce: 'nonce-xyz-123',
      key: publicJwk,
    })).rejects.toMatchObject({ code: 'invalid_id_token' });

    await expect(verifyOIDCIdToken(validToken, {
      issuer: 'https://idp.example.com',
      audience: 'wrong-client',
      nonce: 'nonce-xyz-123',
      key: publicJwk,
    })).rejects.toMatchObject({ code: 'invalid_id_token' });

    await expect(verifyOIDCIdToken(validToken, {
      issuer: 'https://idp.example.com',
      audience: 'svadmin-web',
      nonce: 'wrong-nonce',
      key: publicJwk,
    })).rejects.toMatchObject({ code: 'invalid_id_token' });

    const expiredToken = await new SignJWT({ nonce: 'nonce-xyz-123' })
      .setProtectedHeader({ alg: 'RS256', kid: 'oidc-kid-1' })
      .setSubject('user-alice')
      .setIssuer('https://idp.example.com')
      .setAudience('svadmin-web')
      .setIssuedAt(Math.floor(Date.now() / 1000) - 600)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(privateKey);

    await expect(verifyOIDCIdToken(expiredToken, {
      issuer: 'https://idp.example.com',
      audience: 'svadmin-web',
      nonce: 'nonce-xyz-123',
      key: publicJwk,
    })).rejects.toBeInstanceOf(SSOAuthError);

    const forgedToken = await new SignJWT({ nonce: 'nonce-xyz-123' })
      .setProtectedHeader({ alg: 'RS256', kid: 'oidc-kid-1' })
      .setSubject('user-alice')
      .setIssuer('https://idp.example.com')
      .setAudience('svadmin-web')
      .setIssuedAt()
      .setExpirationTime('10m')
      .sign(otherKeys.privateKey);

    await expect(verifyOIDCIdToken(forgedToken, {
      issuer: 'https://idp.example.com',
      audience: 'svadmin-web',
      nonce: 'nonce-xyz-123',
      jwksUri: 'https://idp.example.com/.well-known/jwks.json',
      fetcher: jwksFetcher,
    })).rejects.toMatchObject({ code: 'invalid_id_token' });
  });

  test('integrates OIDC nonce + JWKS id_token verification end-to-end in createSSOAuthProvider', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const publicJwk = await exportJWK(publicKey);
    publicJwk.alg = 'RS256';
    publicJwk.kid = 'provider-kid-1';

    const testWindow = {
      location: {
        href: 'https://app.test/',
        origin: 'https://app.test',
      },
      history: {
        replaceState: (_state: unknown, _title: string, url: string) => {
          testWindow.location.href = new URL(url, testWindow.location.href).href;
        },
      },
    };
    Object.defineProperty(globalThis, 'window', {
      value: testWindow,
      configurable: true,
      writable: true,
    });

    const storage = createMemoryStorage();
    let capturedNonce = '';
    let returnMismatchedNonce = false;

    const fetcher = (async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url === 'https://idp.test/.well-known/jwks.json') {
        return new Response(JSON.stringify({ keys: [publicJwk] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === 'https://idp.test/oauth2/token') {
        const idToken = await new SignJWT({
          nonce: returnMismatchedNonce ? 'tampered-nonce' : capturedNonce,
        })
          .setProtectedHeader({ alg: 'RS256', kid: 'provider-kid-1' })
          .setSubject('oidc-user-1')
          .setIssuer('https://idp.test')
          .setAudience('admin-console')
          .setIssuedAt()
          .setExpirationTime('15m')
          .sign(privateKey);
        return new Response(JSON.stringify({
          access_token: 'verified-access-token',
          id_token: idToken,
          token_type: 'Bearer',
          expires_in: 900,
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as typeof fetch;

    const provider = createSSOAuthProvider({
      issuer: 'https://idp.test',
      clientId: 'admin-console',
      redirectUri: 'https://app.test/callback',
      jwksUri: 'https://idp.test/.well-known/jwks.json',
      storage,
      autoRefresh: false,
      fetcher,
      manualEndpoints: {
        authorization_endpoint: 'https://idp.test/oauth2/authorize',
        token_endpoint: 'https://idp.test/oauth2/token',
        userinfo_endpoint: 'https://idp.test/oauth2/userinfo',
      },
    });

    const loginRes = await provider.login({});
    expect(loginRes.success).toBe(true);
    const authorizeUrl = new URL(testWindow.location.href);
    const state = authorizeUrl.searchParams.get('state') ?? '';
    capturedNonce = authorizeUrl.searchParams.get('nonce') ?? '';
    expect(capturedNonce.length).toBeGreaterThanOrEqual(32);

    // 首次测试：返回错误 nonce 的 id_token 应拒绝会话建立
    returnMismatchedNonce = true;
    testWindow.location.href = `https://app.test/callback?code=code-bad&state=${encodeURIComponent(state)}`;
    const rejectedCheck = await provider.check();
    expect(rejectedCheck.authenticated).toBe(false);
    expect(rejectedCheck.error?.name).toBe('invalid_id_token');
    expect(await provider.getSession()).toBeNull();

    // 第二次测试：返回匹配 nonce 与合法 RS256 签名的 id_token 应建立会话
    returnMismatchedNonce = false;
    testWindow.location.href = 'https://app.test/';
    await provider.login({});
    const secondAuthUrl = new URL(testWindow.location.href);
    const secondState = secondAuthUrl.searchParams.get('state') ?? '';
    capturedNonce = secondAuthUrl.searchParams.get('nonce') ?? '';
    testWindow.location.href = `https://app.test/callback?code=code-good&state=${encodeURIComponent(secondState)}`;

    const validCheck = await provider.check();
    expect(validCheck).toEqual({ authenticated: true });
    expect(await provider.getAccessToken()).toBe('verified-access-token');
    provider.destroy();
  });
});
