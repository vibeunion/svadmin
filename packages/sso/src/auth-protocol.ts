import { SSOAuthError } from './errors';
import type { SSOSession } from './session-manager';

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

/** 解析并校验 OIDC discovery 文档中的必需端点。 */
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
  };
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  const payloadStr = parts[1];
  if (!payloadStr) return null;
  const padded = payloadStr + '='.repeat((4 - (payloadStr.length % 4)) % 4);
  const binString = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binString, (value) => value.codePointAt(0) ?? 0);
  const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));
  return isUnknownRecord(payload) ? payload : null;
}

function getAccessTokenExpiry(data: TokenResponse, accessToken: string): number | undefined {
  if (typeof data['expires_in'] === 'number' && Number.isFinite(data['expires_in'])) {
    return Math.floor(Date.now() / 1000) + data['expires_in'];
  }

  try {
    const payload = decodeJwtPayload(accessToken);
    return typeof payload?.['exp'] === 'number' ? payload['exp'] : undefined;
  } catch {
    return undefined;
  }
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

export function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (value) => chars[value % chars.length]).join('');
}

export async function createPKCEChallenge(): Promise<{ verifier: string; challenge: string }> {
  const verifier = generateRandomString(64);
  const hashed = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const bytes = new Uint8Array(hashed);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const challenge = btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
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
