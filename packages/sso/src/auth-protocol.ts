import {
  createRemoteJWKSet,
  customFetch,
  decodeJwt,
  importJWK,
  jwtVerify,
  type CryptoKey as JoseCryptoKey,
  type JWK,
  type JWTPayload,
  type JWTVerifyGetKey,
} from 'jose';
import { generateChallenge, generateRandomString, generateVerifier } from './auth-helpers';
import { SSOAuthError } from './errors';
import type { SSOSession } from './session-manager';

export { generateRandomString };
export type { JWK, JWTPayload, JWTVerifyGetKey };

export type OIDCVerificationKey = JoseCryptoKey | Uint8Array | JWK | JWTVerifyGetKey;

export interface OIDCIdTokenVerificationOptions {
  /** 期望的 OIDC Issuer（iss 声明） */
  issuer: string | string[];
  /** 期望的受众客户端 ID（aud 声明） */
  audience: string | string[];
  /** 可选期望的 OIDC nonce 声明（防止 ID Token 重放或跨会话注入） */
  nonce?: string;
  /** 远程 JWKS 公钥集 URL（与 key 二选一） */
  jwksUri?: string | URL;
  /** 本地公钥、对称密钥、JWK 或自定义密钥解析函数（与 jwksUri 二选一） */
  key?: OIDCVerificationKey;
  /** 允许的时钟偏移秒数，默认 0 */
  clockTolerance?: number;
  /** 当前时间基准（用于测试或受控时钟） */
  currentDate?: Date;
  /** 允许的 JWS 算法白名单 */
  algorithms?: string[];
  /** 自定义 fetch 实现（供远程 JWKS 请求使用） */
  fetcher?: typeof fetch;
}

export interface TokenStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export type TokenStoragePreference = 'local' | 'session' | TokenStorage | undefined;

export interface OIDCConfig {
  authorization_endpoint: string;
  token_endpoint: string;
  userinfo_endpoint: string;
  end_session_endpoint?: string;
  jwks_uri?: string;
}

type TokenResponse = Record<string, unknown>;

export interface TokenResponseDefaults {
  idToken?: string;
  refreshToken?: string;
  tokenType: string;
}

type TokenStringField = 'access_token' | 'refresh_token' | 'token_type';

const REQUIRED_OIDC_ENDPOINTS = [
  'authorization_endpoint',
  'token_endpoint',
  'userinfo_endpoint',
] as const;

export function isUnknownRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 解析并校验 OIDC discovery 文档中的必需端点及可选 jwks_uri / end_session_endpoint。 */
export function readOIDCConfig(body: unknown): OIDCConfig {
  const discovery = isUnknownRecord(body) ? body : {};
  const missingEndpoints = REQUIRED_OIDC_ENDPOINTS.filter((endpoint) => {
    const value = discovery[endpoint];
    return typeof value !== 'string' || value.length === 0;
  });
  const authorizationEndpoint = discovery['authorization_endpoint'];
  const tokenEndpoint = discovery['token_endpoint'];
  const userinfoEndpoint = discovery['userinfo_endpoint'];
  if (
    missingEndpoints.length > 0 ||
    typeof authorizationEndpoint !== 'string' ||
    typeof tokenEndpoint !== 'string' ||
    typeof userinfoEndpoint !== 'string'
  ) {
    throw new SSOAuthError(
      `OIDC discovery returned incomplete endpoints: missing ${missingEndpoints.join(', ')}`,
      502,
      {
        code: 'invalid_discovery_document',
        body,
      },
    );
  }

  return {
    authorization_endpoint: authorizationEndpoint,
    token_endpoint: tokenEndpoint,
    userinfo_endpoint: userinfoEndpoint,
    ...(typeof discovery['end_session_endpoint'] === 'string'
      && discovery['end_session_endpoint'].length > 0
      ? { end_session_endpoint: discovery['end_session_endpoint'] }
      : {}),
    ...(typeof discovery['jwks_uri'] === 'string'
      && discovery['jwks_uri'].length > 0
      ? { jwks_uri: discovery['jwks_uri'] }
      : {}),
  };
}

/** 使用 `jose.decodeJwt` 解码未验签的 JWT 载荷（仅用于读取非安全关键的过期时间提示或调试）。 */
export function decodeOIDCIdToken(idToken: string): JWTPayload {
  if (typeof idToken !== 'string' || idToken.trim().length === 0) {
    throw new SSOAuthError('ID token must be a non-empty JWT string', 401, {
      code: 'invalid_id_token',
      retryable: false,
    });
  }
  try {
    return decodeJwt(idToken);
  } catch (error) {
    throw new SSOAuthError('Failed to decode ID token payload', 401, {
      code: 'invalid_id_token',
      retryable: false,
      cause: error,
    });
  }
}

/** 创建支持注入自定义 fetcher 的远程 OIDC JWKS 解析器。 */
export function createOIDCJWKSet(
  jwksUri: string | URL,
  fetcher?: typeof fetch,
): JWTVerifyGetKey {
  let url: URL;
  try {
    url = jwksUri instanceof URL ? jwksUri : new URL(jwksUri);
  } catch (error) {
    throw new SSOAuthError('Invalid OIDC jwksUri', 500, {
      code: 'invalid_id_token_config',
      retryable: false,
      cause: error,
    });
  }
  return createRemoteJWKSet(url, fetcher ? { [customFetch]: fetcher } : undefined);
}

function isJwkRecord(key: OIDCVerificationKey): key is JWK {
  return (
    typeof key === 'object'
    && key !== null
    && !(key instanceof Uint8Array)
    && 'kty' in key
    && typeof (key as { kty?: unknown }).kty === 'string'
  );
}

/**
 * 使用 `jose.jwtVerify` 对 OIDC `id_token` 执行完整的签名验证与声明校验（iss、aud、exp、sub、nonce）。
 */
export async function verifyOIDCIdToken(
  idToken: string,
  options: OIDCIdTokenVerificationOptions,
): Promise<JWTPayload> {
  if (typeof idToken !== 'string' || idToken.trim().length === 0) {
    throw new SSOAuthError('ID token is missing or empty', 401, {
      code: 'invalid_id_token',
      retryable: false,
    });
  }

  let verifyTarget: JoseCryptoKey | Uint8Array | JWTVerifyGetKey;
  if (options.key !== undefined) {
    if (typeof options.key === 'function') {
      verifyTarget = options.key;
    } else if (isJwkRecord(options.key)) {
      try {
        const alg = typeof options.key.alg === 'string'
          ? options.key.alg
          : options.algorithms?.[0];
        verifyTarget = await importJWK(options.key, alg);
      } catch (error) {
        throw new SSOAuthError('Failed to import OIDC verification JWK', 500, {
          code: 'invalid_id_token_config',
          retryable: false,
          cause: error,
        });
      }
    } else {
      verifyTarget = options.key;
    }
  } else if (options.jwksUri !== undefined) {
    verifyTarget = createOIDCJWKSet(options.jwksUri, options.fetcher);
  } else {
    throw new SSOAuthError('ID token verification requires either jwksUri or key', 500, {
      code: 'invalid_id_token_config',
      retryable: false,
    });
  }

  let payload: JWTPayload;
  try {
    if (typeof verifyTarget === 'function') {
      const verified = await jwtVerify(idToken, verifyTarget, {
        issuer: options.issuer,
        audience: options.audience,
        ...(options.clockTolerance !== undefined ? { clockTolerance: options.clockTolerance } : {}),
        ...(options.currentDate !== undefined ? { currentDate: options.currentDate } : {}),
        ...(options.algorithms !== undefined ? { algorithms: options.algorithms } : {}),
      });
      payload = verified.payload;
    } else {
      const verified = await jwtVerify(idToken, verifyTarget, {
        issuer: options.issuer,
        audience: options.audience,
        ...(options.clockTolerance !== undefined ? { clockTolerance: options.clockTolerance } : {}),
        ...(options.currentDate !== undefined ? { currentDate: options.currentDate } : {}),
        ...(options.algorithms !== undefined ? { algorithms: options.algorithms } : {}),
      });
      payload = verified.payload;
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new SSOAuthError(`ID token verification failed: ${reason}`, 401, {
      code: 'invalid_id_token',
      retryable: false,
      cause: error,
    });
  }

  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    throw new SSOAuthError('ID token verification failed: missing required exp claim', 401, {
      code: 'invalid_id_token',
      retryable: false,
    });
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
    throw new SSOAuthError('ID token verification failed: missing required sub claim', 401, {
      code: 'invalid_id_token',
      retryable: false,
    });
  }
  if (options.nonce !== undefined) {
    if (typeof payload['nonce'] !== 'string' || payload['nonce'] !== options.nonce) {
      throw new SSOAuthError('ID token verification failed: nonce mismatch', 401, {
        code: 'invalid_id_token',
        retryable: false,
      });
    }
  }

  return payload;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  if (!token) return null;
  try {
    const decoded: unknown = decodeJwt(token);
    return isUnknownRecord(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

function getAccessTokenExpiry(data: TokenResponse, accessToken: string): number | undefined {
  if (typeof data['expires_in'] === 'number' && Number.isFinite(data['expires_in'])) {
    return Math.floor(Date.now() / 1000) + data['expires_in'];
  }

  const payload = decodeJwtPayload(accessToken);
  return typeof payload?.['exp'] === 'number' ? payload['exp'] : undefined;
}

function createInvalidTokenResponseError(
  fallbackMessage: string,
  field: string,
  body: unknown,
): SSOAuthError {
  return new SSOAuthError(`${fallbackMessage}: invalid ${field}`, 502, {
    code: 'invalid_token_response',
    body,
    retryable: true,
  });
}

function readTokenResponse(body: unknown, fallbackMessage: string): TokenResponse {
  if (isUnknownRecord(body)) {
    return body;
  }
  throw createInvalidTokenResponseError(fallbackMessage, 'response body', body);
}

function requireTokenString(
  response: TokenResponse,
  field: TokenStringField,
  fallbackMessage: string,
): string {
  const token = response[field];
  if (typeof token === 'string' && token.length > 0) return token;
  throw createInvalidTokenResponseError(fallbackMessage, field, response);
}

function readOptionalTokenString(
  response: TokenResponse,
  field: TokenStringField,
  fallback: string | undefined,
  fallbackMessage: string,
): string | undefined {
  return response[field] === undefined
    ? fallback
    : requireTokenString(response, field, fallbackMessage);
}

export function authorizationScheme(tokenType: string): string {
  return tokenType.toLowerCase() === 'bearer' ? 'Bearer' : tokenType;
}

export function normalizeTokenResponse(
  body: unknown,
  defaults: TokenResponseDefaults,
  fallbackMessage: string,
): SSOSession {
  const response = readTokenResponse(body, fallbackMessage);
  const accessToken = requireTokenString(response, 'access_token', fallbackMessage);
  const idToken = typeof response['id_token'] === 'string' ? response['id_token'] : defaults.idToken;
  const refreshToken = readOptionalTokenString(
    response, 'refresh_token', defaults.refreshToken, fallbackMessage,
  );
  const expiresAt = getAccessTokenExpiry(response, accessToken);
  return {
    access_token: accessToken,
    ...(idToken === undefined ? {} : { id_token: idToken }),
    ...(refreshToken === undefined ? {} : { refresh_token: refreshToken }),
    ...(expiresAt === undefined ? {} : { expires_at: expiresAt }),
    token_type: authorizationScheme(
      readOptionalTokenString(
        response,
        'token_type',
        defaults.tokenType,
        fallbackMessage,
      ) ?? defaults.tokenType,
    ),
  };
}

/** 统一委托 auth-helpers（oauth4webapi）生成无偏差 PKCE verifier 与 S256 challenge。 */
export async function createPKCEChallenge(): Promise<{ verifier: string; challenge: string }> {
  const verifier = generateVerifier();
  const challenge = await generateChallenge(verifier);
  return { verifier, challenge };
}

function createMemoryStorage(): TokenStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: (key) => { values.delete(key); },
  };
}

function storageProbe(storage: Storage): boolean {
  const probeKey = `svadmin_sso_probe_${Math.random().toString(36).slice(2)}`;
  try {
    storage.setItem(probeKey, '1');
    storage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

function unavailableStorage(): TokenStorage {
  return {
    getItem: () => null,
    setItem: () => {
      throw new SSOAuthError('Browser storage is unavailable', 0, {
        code: 'storage_unavailable',
        retryable: false,
      });
    },
    removeItem: () => undefined,
  };
}

function safeBrowserStorage(readStorage: () => Storage): Storage | null {
  try {
    const storage = readStorage();
    return storageProbe(storage) ? storage : null;
  } catch {
    return null;
  }
}

export function getStorage(preference: TokenStoragePreference): TokenStorage {
  if (preference && typeof preference === 'object') return preference;
  if (typeof window === 'undefined') return createMemoryStorage();

  const requestedStorage = preference === 'session'
    ? safeBrowserStorage(() => window.sessionStorage)
    : safeBrowserStorage(() => window.localStorage)
      ?? safeBrowserStorage(() => window.sessionStorage);
  if (!requestedStorage) return unavailableStorage();
  return {
    getItem: (key) => requestedStorage.getItem(key),
    setItem: (key, value) => { requestedStorage.setItem(key, value); },
    removeItem: (key) => { requestedStorage.removeItem(key); },
  };
}

export function getErrorResult(error: unknown): { message: string; name?: string } {
  if (error instanceof SSOAuthError) {
    return { message: error.message, name: error.code ?? error.name };
  }
  if (error instanceof Error) return { message: error.message, name: error.name };
  return { message: String(error) };
}

export function getErrorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  if ('statusCode' in error && typeof error.statusCode === 'number') return error.statusCode;
  if ('status' in error && typeof error.status === 'number') return error.status;
  return undefined;
}
