/**
 * @svadmin/sso — OIDC/OAuth2 SSO AuthProvider for svadmin.
 *
 * Uses the Authorization Code Flow with PKCE and supports rotation-safe
 * refresh-token handling for browser applications.
 */

import type { AuthProvider, Identity } from '@svadmin/core';
import { createAuthenticatedFetch as buildAuthenticatedFetch } from './authenticated-fetch';
import { generateNonce, generateState } from './auth-helpers';
import {
  authorizationScheme,
  createOIDCJWKSet,
  createPKCEChallenge,
  getErrorResult,
  getErrorStatus,
  getStorage,
  isUnknownRecord,
  normalizeTokenResponse,
  readOIDCConfig,
  verifyOIDCIdToken,
  type JWTVerifyGetKey,
  type OIDCConfig,
  type OIDCVerificationKey,
  type TokenStorage,
} from './auth-protocol';
import {
  createSSOAuthNetworkError,
  createSSOAuthResponseError,
  isTerminalSessionError,
  SSOAuthError,
} from './errors';
import {
  createSessionManager,
  type AuthStateChangeCallback,
  type GetAccessTokenOptions,
  type RefreshLock,
  type SSOSession,
} from './session-manager';

const DEFAULT_STORAGE_KEY = 'svadmin_sso';

export interface SSOIdTokenVerificationConfig {
  /** 远程 JWKS URL（未指定时优先回退至 SSOConfig.jwksUri 或 OIDC Discovery 的 jwks_uri） */
  jwksUri?: string;
  /** 本地验证密钥、JWK 或自定义密钥解析器 */
  key?: OIDCVerificationKey;
  /** 期望的 iss 声明覆盖（默认使用 SSOConfig.issuer） */
  issuer?: string | string[];
  /** 期望的 aud 声明覆盖（默认使用 SSOConfig.clientId） */
  audience?: string | string[];
  /** 允许的时钟偏移秒数 */
  clockTolerance?: number;
  /** 允许的签名算法列表 */
  algorithms?: string[];
  /** 启用验签时是否要求授权码换取响应必须包含 id_token，默认 true */
  required?: boolean;
  /** 登录跳转时是否自动生成并绑定 OIDC nonce 参数，默认 true */
  useNonce?: boolean;
}

export interface SSOConfig {
  /** OIDC Issuer URL (e.g., 'https://your-tenant.okta.com') */
  issuer: string;
  /** OAuth2 Client ID */
  clientId: string;
  /** Redirect URI after login (e.g., '/callback') */
  redirectUri: string;
  /** OAuth2 scopes. Default: ['openid', 'profile', 'email'] */
  scopes?: string[];
  /** Where to redirect after logout */
  postLogoutRedirectUri?: string;
  /** Optional public RP-initiated logout endpoint override. */
  endSessionEndpoint?: string;
  /** Optional JWKS endpoint URL to enable cryptographic OIDC `id_token` verification via `jose`. */
  jwksUri?: string;
  /** Optional OIDC `id_token` cryptographic & claim verification configuration. */
  idTokenVerification?: SSOIdTokenVerificationConfig;
  /** Token storage backend. Default: 'local' (localStorage) */
  storage?: 'local' | 'session' | TokenStorage;
  /** Storage namespace. Defaults to an issuer/client-specific key. */
  storageKey?: string;
  /** Explicit legacy namespace to migrate after confirming it belongs to this provider. */
  legacyStorageKey?: string;
  /** Custom identity mapper — transform OIDC userinfo to svadmin Identity */
  mapIdentity?: (userinfo: Record<string, unknown>) => Identity;
  /** Auto-refresh tokens before expiry. Default: true */
  autoRefresh?: boolean;
  /** Seconds before expiry to trigger refresh. Default: 60 */
  refreshBuffer?: number;
  /** Additional authorization request parameters, e.g. audience or prompt. */
  authorizationParams?: Record<string, string>;
  /**
   * Atomic authentication coordination lock override. Browsers use Web Locks
   * by default and fail closed when unavailable; non-browser runtimes
   * serialize within the process.
   */
  refreshLock?: RefreshLock;
  /** Injectable fetch implementation for testing and SSR runtimes. */
  fetcher?: typeof fetch;
  /** Trusted permission resolver. Without one, getPermissions() returns null. */
  getPermissions?: SSOPermissionResolver;
  /**
   * Manual OAuth2 endpoints for providers that don't support OIDC discovery
   * (e.g., GitHub). When provided, OIDC auto-discovery is skipped.
   */
  manualEndpoints?: {
    authorization_endpoint: string;
    token_endpoint: string;
    userinfo_endpoint: string;
    end_session_endpoint?: string;
    jwks_uri?: string;
  };
}

export type { TokenStorage };

export interface SSOPermissionResolverContext {
  session: SSOSession;
  getAccessToken: (options?: GetAccessTokenOptions) => Promise<string | null>;
  createAuthenticatedFetch: (fetcher?: typeof fetch) => typeof fetch;
}

export type SSOPermissionResolver = (
  context: SSOPermissionResolverContext,
) => Promise<unknown> | unknown;

export interface UpdateSSOSessionOptions {
  /** Optional compare-and-swap precondition against the currently active session. */
  expected?: {
    access_token: string;
    refresh_token?: string;
  };
}

export interface SSOAuthProvider extends AuthProvider {
  getSession: () => Promise<SSOSession | null>;
  updateSession: (
    next: Partial<SSOSession> & Pick<SSOSession, 'access_token'>,
    options?: UpdateSSOSessionOptions,
  ) => Promise<SSOSession>;
  refreshSession: () => Promise<SSOSession | null>;
  getAccessToken: (options?: GetAccessTokenOptions) => Promise<string | null>;
  onAuthStateChange: (callback: AuthStateChangeCallback) => () => void;
  createAuthenticatedFetch: (fetcher?: typeof fetch) => typeof fetch;
  destroy: () => void;
}

/** Create an OIDC/OAuth2 SSO AuthProvider. */
export function createSSOAuthProvider(config: SSOConfig): SSOAuthProvider {
  const scopes = config.scopes ?? ['openid', 'profile', 'email'];
  const refreshBuffer = Math.max(0, config.refreshBuffer ?? 60);
  const storage = getStorage(config.storage);
  const storageKey = config.storageKey
    ?? `${DEFAULT_STORAGE_KEY}:${encodeURIComponent(config.issuer)}:${encodeURIComponent(config.clientId)}`;
  let oidcConfig: OIDCConfig | null = null;

  function getFetcher(): typeof fetch {
    const fetcher = config.fetcher ?? globalThis.fetch;
    if (typeof fetcher !== 'function') {
      throw new SSOAuthError('No fetch implementation found', 0, {
        code: 'fetch_unavailable',
        retryable: false,
      });
    }
    return fetcher.bind(globalThis);
  }

  async function discover(): Promise<OIDCConfig> {
    if (oidcConfig) return oidcConfig;
    if (config.manualEndpoints) {
      oidcConfig = {
        ...config.manualEndpoints,
        ...(config.endSessionEndpoint ? { end_session_endpoint: config.endSessionEndpoint } : {}),
      };
      return oidcConfig;
    }

    const url = `${config.issuer.replace(/\/$/, '')}/.well-known/openid-configuration`;
    let response: Response;
    try {
      response = await getFetcher()(url);
    } catch (error) {
      throw createSSOAuthNetworkError(error, 'OIDC discovery failed');
    }
    if (!response.ok) throw await createSSOAuthResponseError(response, 'OIDC discovery failed');

    let discovered: unknown;
    try {
      discovered = await response.json();
    } catch (error) {
      throw new SSOAuthError('OIDC discovery returned invalid JSON', 502, {
        code: 'invalid_discovery_document',
        retryable: true,
        cause: error,
      });
    }
    const discoveredConfig = readOIDCConfig(discovered);
    oidcConfig = config.endSessionEndpoint
      ? { ...discoveredConfig, end_session_endpoint: config.endSessionEndpoint }
      : discoveredConfig;
    return oidcConfig;
  }

  async function requestToken(
    endpoint: string,
    body: URLSearchParams,
    fallbackMessage: string,
  ): Promise<unknown> {
    let response: Response;
    try {
      response = await getFetcher()(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
    } catch (error) {
      throw createSSOAuthNetworkError(error, fallbackMessage);
    }

    if (!response.ok) throw await createSSOAuthResponseError(response, fallbackMessage);

    try {
      const body: unknown = await response.json();
      return body;
    } catch (error) {
      throw new SSOAuthError(`${fallbackMessage}: invalid JSON response`, 502, {
        code: 'invalid_token_response',
        retryable: true,
        cause: error,
      });
    }
  }

  const verifyIdTokenEnabled = config.jwksUri !== undefined || config.idTokenVerification !== undefined;
  let cachedJwksUri: string | null = null;
  let cachedJwks: JWTVerifyGetKey | null = null;

  /** 当配置了 jwksUri 或 idTokenVerification 时，通过 jose 验证 id_token 的签名与 iss/aud/exp/nonce 声明。 */
  async function verifySessionIdToken(
    idToken: string | undefined,
    endpoints: OIDCConfig,
    expectedNonce: string | undefined,
    requirePresent: boolean,
  ): Promise<void> {
    if (!verifyIdTokenEnabled) return;
    if (!idToken) {
      if (requirePresent && config.idTokenVerification?.required !== false) {
        throw new SSOAuthError('Token response is missing required id_token', 401, {
          code: 'invalid_id_token',
          retryable: false,
        });
      }
      return;
    }

    const verification = config.idTokenVerification;
    const configuredKey = verification?.key;
    const resolvedJwksUri = verification?.jwksUri ?? config.jwksUri ?? endpoints.jwks_uri;
    let keyTarget: OIDCVerificationKey | undefined = configuredKey;

    if (keyTarget === undefined && resolvedJwksUri !== undefined) {
      if (cachedJwks === null || cachedJwksUri !== resolvedJwksUri) {
        cachedJwks = createOIDCJWKSet(resolvedJwksUri, getFetcher());
        cachedJwksUri = resolvedJwksUri;
      }
      keyTarget = cachedJwks;
    }

    await verifyOIDCIdToken(idToken, {
      issuer: verification?.issuer ?? config.issuer,
      audience: verification?.audience ?? config.clientId,
      ...(expectedNonce !== undefined ? { nonce: expectedNonce } : {}),
      ...(keyTarget !== undefined ? { key: keyTarget } : {}),
      ...(verification?.clockTolerance !== undefined ? { clockTolerance: verification.clockTolerance } : {}),
      ...(verification?.algorithms !== undefined ? { algorithms: verification.algorithms } : {}),
      fetcher: getFetcher(),
    });
  }

  async function performRefresh(current: SSOSession): Promise<SSOSession> {
    if (!current.refresh_token) {
      throw new SSOAuthError('Refresh token is unavailable', 401, {
        code: 'session_not_found',
      });
    }

    const endpoints = await discover();
    const response = await requestToken(
      endpoints.token_endpoint,
      new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: config.clientId,
        refresh_token: current.refresh_token,
      }),
      'Token refresh failed',
    );
    const refreshed = normalizeTokenResponse(response, {
      ...(current.id_token === undefined ? {} : { idToken: current.id_token }),
      refreshToken: current.refresh_token,
      tokenType: current.token_type,
    }, 'Token refresh failed');
    if (verifyIdTokenEnabled && isUnknownRecord(response) && typeof response['id_token'] === 'string') {
      await verifySessionIdToken(refreshed.id_token, endpoints, undefined, false);
    }
    return refreshed;
  }

  const sessions = createSessionManager({
    storage,
    storageKey,
    autoRefresh: config.autoRefresh ?? true,
    refreshBuffer,
    ...(config.refreshLock === undefined ? {} : { refreshLock: config.refreshLock }),
    refresh: performRefresh,
    ...(config.legacyStorageKey === undefined ? {} : { legacyStorageKey: config.legacyStorageKey }),
  });

  function assertAuthorizationExchangeCurrent(
    authGeneration: number,
    expectedState: string,
  ): void {
    if (
      sessions.getAuthGeneration() === authGeneration
      && sessions.getLoginState() === expectedState
    ) return;

    throw new SSOAuthError('Authorization exchange was cancelled by a newer session action', 409, {
      code: 'authorization_exchange_cancelled',
      retryable: false,
    });
  }

  async function clearOwnedLoginState(expectedState: string): Promise<void> {
    try {
      await sessions.runAuthMutation(async () => {
        sessions.clearLoginState(expectedState);
      });
    } catch (error) {
      if (!(error instanceof SSOAuthError) || error.code !== 'auth_lock_failed') throw error;
      sessions.clearLoginState(expectedState);
    }
  }

  async function exchangeCode(code: string, expectedState: string): Promise<SSOSession> {
    const authGeneration = sessions.getAuthGeneration();
    const verifier = sessions.getPKCEVerifier();
    const expectedNonce = sessions.getLoginNonce() ?? undefined;
    const endpoints = await discover();
    assertAuthorizationExchangeCurrent(authGeneration, expectedState);
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: config.clientId,
      code,
      redirect_uri: config.redirectUri,
      ...(verifier ? { code_verifier: verifier } : {}),
    });
    const response = await requestToken(endpoints.token_endpoint, body, 'Token exchange failed');
    const session = normalizeTokenResponse(response, { tokenType: 'Bearer' }, 'Token exchange failed');
    await verifySessionIdToken(session.id_token, endpoints, expectedNonce, true);
    assertAuthorizationExchangeCurrent(authGeneration, expectedState);
    return sessions.runAuthMutation(async () => {
      assertAuthorizationExchangeCurrent(authGeneration, expectedState);
      sessions.saveSession(session);
      sessions.clearLoginState(expectedState);
      return session;
    });
  }

  const mapIdentity = config.mapIdentity ?? ((userinfo: Record<string, unknown>): Identity => {
    const id = userinfo['sub'];
    if (typeof id !== 'string' || !id) throw new Error('Invalid userinfo subject');
    const name = userinfo['name'];
    const username = userinfo['preferred_username'];
    const avatar = userinfo['picture'];
    const email = userinfo['email'];
    for (const value of [name, username, avatar, email]) {
      if (value !== undefined && typeof value !== 'string') {
        throw new Error('Invalid userinfo profile field');
      }
    }
    return {
      id,
      ...(typeof name === 'string' ? { name } : typeof username === 'string' ? { name: username } : {}),
      ...(typeof avatar === 'string' ? { avatar } : {}),
      ...(typeof email === 'string' ? { email } : {}),
    };
  });

  const authorizationSource = {
    getAuthorizationHeader: async (options?: GetAccessTokenOptions) => {
      const accessToken = await sessions.getAccessToken(options);
      const session = sessions.getSession();
      return accessToken && session?.access_token === accessToken
        ? `${authorizationScheme(session.token_type)} ${accessToken}`
        : null;
    },
  };

  function createProviderAuthenticatedFetch(fetcher?: typeof fetch): typeof fetch {
    return buildAuthenticatedFetch(
      authorizationSource,
      fetcher ?? getFetcher(),
    );
  }

  const provider: SSOAuthProvider = {
    async login() {
      if (typeof window === 'undefined') {
        return { success: false, error: { message: 'SSO login requires a browser environment' } };
      }

      const state = generateState();
      const useNonce = verifyIdTokenEnabled && config.idTokenVerification?.useNonce !== false;
      const nonce = useNonce
        ? (config.authorizationParams?.['nonce'] ?? generateNonce())
        : undefined;
      try {
        await sessions.runAuthMutation(async () => {
          sessions.beginAuthAttempt();
          sessions.setLoginState('', state, nonce);
        });
        const endpoints = await discover();
        const { verifier, challenge } = await createPKCEChallenge();
        await sessions.runAuthMutation(async () => {
          if (sessions.getLoginState() !== state) {
            throw new SSOAuthError('Login attempt was superseded', 409, {
              code: 'authorization_exchange_cancelled',
              retryable: false,
            });
          }
          sessions.setLoginState(verifier, state, nonce);
        });

        const params = new URLSearchParams({
          response_type: 'code',
          client_id: config.clientId,
          redirect_uri: config.redirectUri,
          scope: scopes.join(' '),
          state,
          code_challenge: challenge,
          code_challenge_method: 'S256',
          ...(nonce !== undefined ? { nonce } : {}),
          ...config.authorizationParams,
        });
        window.location.href = `${endpoints.authorization_endpoint}?${params}`;
        return { success: true };
      } catch (error) {
        try {
          await clearOwnedLoginState(state);
        } catch {
          // Preserve the original authentication error; cleanup failures must not hide the root cause.
        }
        return { success: false, error: getErrorResult(error) };
      }
    },

    async logout() {
      const session = sessions.getSession();
      sessions.beginSignOut();
      try {
        await sessions.runAuthMutation(async () => {
          sessions.clearSession();
        });
      } catch (error) {
        if (!(error instanceof SSOAuthError) || error.code !== 'auth_lock_failed') throw error;
        // Callback commit also fails without a cross-context lock; local sign-out must still clear the session.
        sessions.clearSession();
      }

      try {
        const endSessionEndpoint = config.endSessionEndpoint
          ?? (await discover()).end_session_endpoint;
        if (typeof window !== 'undefined' && endSessionEndpoint) {
          const logoutUrl = new URL(endSessionEndpoint, window.location.href);
          logoutUrl.searchParams.set('client_id', config.clientId);
          logoutUrl.searchParams.delete('id_token_hint');
          if (session?.id_token) logoutUrl.searchParams.set('id_token_hint', session.id_token);
          if (config.postLogoutRedirectUri) {
            logoutUrl.searchParams.set('post_logout_redirect_uri', config.postLogoutRedirectUri);
          }
          window.location.href = logoutUrl.href;
          return { success: true };
        }
      } catch {
        // The local session is cleared; discovery or redirect failures must not restore an authenticated state.
      }

      return {
        success: true,
        redirectTo: config.postLogoutRedirectUri ?? '/',
      };
    },

    async check() {
      let existingSession = sessions.getSession();
      if (!existingSession) {
        try {
          await sessions.clearInvalidSession();
          existingSession = sessions.getSession();
        } catch (error) {
          return { authenticated: false, error: getErrorResult(error) };
        }
      }
      if (typeof window === 'undefined') {
        const now = Math.floor(Date.now() / 1000);
        return existingSession && (
          existingSession.expires_at === undefined || existingSession.expires_at > now
        )
          ? { authenticated: true }
          : { authenticated: false, logout: true };
      }

      const url = new URL(window.location.href);
      const callbackError = url.searchParams.get('error');
      if (callbackError) {
        const callbackState = url.searchParams.get('state');
        const savedState = sessions.getLoginState();
        if (callbackState && savedState && callbackState === savedState) {
          try {
            await clearOwnedLoginState(savedState);
          } catch {
            // Error callbacks still return the IdP's original error; cleanup failures must not hide it.
          }
        }
        return {
          authenticated: false,
          error: {
            message: url.searchParams.get('error_description') ?? callbackError,
            name: callbackError,
          },
        };
      }

      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      if (code) {
        const savedState = sessions.getLoginState();
        if (!state || !savedState || state !== savedState) {
          return { authenticated: false, error: { message: 'State mismatch' } };
        }

        try {
          await exchangeCode(code, savedState);
          url.searchParams.delete('code');
          url.searchParams.delete('state');
          window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
          return { authenticated: true };
        } catch (error) {
          try {
            await clearOwnedLoginState(savedState);
          } catch {
            // Preserve the original token exchange error.
          }
          return { authenticated: false, error: getErrorResult(error) };
        }
      }

      const session = sessions.getSession();
      if (!session) return { authenticated: false, logout: true };

      const now = Math.floor(Date.now() / 1000);
      if (session.expires_at !== undefined && session.expires_at <= now) {
        if (!session.refresh_token) {
          try {
            if (await sessions.getAccessToken()) return { authenticated: true };
            return sessions.getLoginState()
              ? { authenticated: false }
              : { authenticated: false, logout: true };
          } catch (error) {
            return { authenticated: false, error: getErrorResult(error) };
          }
        }

        try {
          return await sessions.refreshSession()
            ? { authenticated: true }
            : { authenticated: false, logout: true };
        } catch (error) {
          return {
            authenticated: false,
            error: getErrorResult(error),
            ...(isTerminalSessionError(error) ? { logout: true } : {}),
          };
        }
      }

      return { authenticated: true };
    },

    async getIdentity(): Promise<Identity | null> {
      if (!sessions.getSession()) return null;
      const authGeneration = sessions.getAuthGeneration();
      try {
        const endpoints = await discover();
        const response = await buildAuthenticatedFetch(
          authorizationSource,
          getFetcher(),
          { requireAuthorization: true },
        )(endpoints.userinfo_endpoint);
        if (!response.ok) return null;
        const userinfo: unknown = await response.json();
        if (!isUnknownRecord(userinfo)) return null;
        if (
          sessions.getAuthGeneration() !== authGeneration
          || !sessions.getSession()
        ) return null;
        return mapIdentity(userinfo);
      } catch {
        return null;
      }
    },

    async getPermissions() {
      const session = sessions.getSession();
      if (!session || !config.getPermissions) return null;
      return config.getPermissions({
        session,
        getAccessToken: (options) => sessions.getAccessToken(options),
        createAuthenticatedFetch: createProviderAuthenticatedFetch,
      });
    },

    getSession: async () => sessions.getSession(),
    async updateSession(next, updateOptions) {
      if (!next || typeof next.access_token !== 'string' || !next.access_token.trim()) {
        throw new SSOAuthError('Updated session requires a non-empty access_token', 400, {
          code: 'invalid_token_response',
          retryable: false,
        });
      }
      const commit = (): SSOSession => {
        const current = sessions.getSession();
        if (updateOptions?.expected) {
          if (!current || current.access_token !== updateOptions.expected.access_token
            || (updateOptions.expected.refresh_token !== undefined
              && current.refresh_token !== updateOptions.expected.refresh_token)) {
            throw new SSOAuthError('Active SSO session changed before session update could commit', 409, {
              code: 'authorization_exchange_cancelled',
              retryable: false,
            });
          }
        }
        const merged: SSOSession = {
          ...(current ?? { token_type: 'Bearer', access_token: next.access_token }),
          ...next,
          access_token: next.access_token,
          token_type: next.token_type ?? current?.token_type ?? 'Bearer',
        };
        sessions.saveSession(merged, 'TOKEN_REFRESHED');
        return merged;
      };
      try {
        return await sessions.runAuthMutation(async () => commit());
      } catch (error) {
        if (error instanceof SSOAuthError && error.code === 'auth_lock_failed') {
          return commit();
        }
        throw error;
      }
    },
    refreshSession: () => sessions.refreshSession(),
    getAccessToken: (options) => sessions.getAccessToken(options),
    onAuthStateChange: (callback) => sessions.onAuthStateChange(callback),
    createAuthenticatedFetch: createProviderAuthenticatedFetch,
    destroy: () => sessions.destroy(),

    async onError(error) {
      const status = getErrorStatus(error);
      if (status === 403) return {};
      if (isTerminalSessionError(error)) return { logout: true, redirectTo: '/login' };
      if (status !== 401) return {};

      const session = sessions.getSession();
      if (!session?.refresh_token) return { logout: true, redirectTo: '/login' };

      try {
        return await sessions.getAccessToken({ forceRefresh: true })
          ? {}
          : { logout: true, redirectTo: '/login' };
      } catch (refreshError) {
        return isTerminalSessionError(refreshError)
          ? { logout: true, redirectTo: '/login' }
          : {};
      }
    },
  };

  return provider;
}

export type {
  AuthStateChangeCallback,
  AuthStateChangeEvent,
  GetAccessTokenOptions,
  RefreshLock,
  SSOSession,
} from './session-manager';
