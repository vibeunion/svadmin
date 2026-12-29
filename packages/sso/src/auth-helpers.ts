/**
 * Browser & edge OIDC/OAuth2 authentication helpers.
 *
 * Provides unbiased PKCE/state/nonce generation via `oauth4webapi`,
 * OIDC Discovery endpoint resolution, open-redirect-safe returnTo validation,
 * and trustProxy-gated reverse-proxy origin recovery.
 */

import {
  calculatePKCECodeChallenge,
  generateRandomCodeVerifier,
  generateRandomNonce,
  generateRandomState,
} from 'oauth4webapi';

const BASE64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const DUMMY_RETURN_TO_ORIGIN = 'https://svadmin.local';
// 检测所有 ASCII 控制字符（含 \t \n \r \0 及 DEL 0x7F），防止 WHATWG URL 解析折叠导致开放重定向绕过
function hasAsciiControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export interface ForwardedOriginOptions {
  /** 是否显式信任反向代理转发头（X-Forwarded-Host / X-Forwarded-Proto），默认 false */
  trustProxy?: boolean;
}

/**
 * 生成指定长度的无模偏差随机 Base64url 字符串（64 字符字母表，256 % 64 === 0，零偏差拒绝采样）。
 */
export function generateRandomString(length = 43): string {
  if (!Number.isSafeInteger(length) || length <= 0) {
    throw new RangeError('Random string length must be a positive integer');
  }
  const alphabetLen = BASE64URL_ALPHABET.length; // 64
  const unbiasedLimit = 256 - (256 % alphabetLen); // 256
  const chars: string[] = [];
  const buffer = new Uint8Array(length);

  while (chars.length < length) {
    crypto.getRandomValues(buffer);
    for (const byte of buffer) {
      if (byte < unbiasedLimit) {
        const ch = BASE64URL_ALPHABET[byte % alphabetLen];
        if (ch !== undefined) {
          chars.push(ch);
          if (chars.length === length) break;
        }
      }
    }
  }
  return chars.join('');
}

/** Generates a cryptographically random OAuth state value via `oauth4webapi`. */
export function generateState(): string {
  return generateRandomState();
}

/** Generates a cryptographically random OIDC nonce value via `oauth4webapi`. */
export function generateNonce(): string {
  return generateRandomNonce();
}

/** Generates an RFC 7636 PKCE code verifier via `oauth4webapi`. */
export function generateVerifier(): string {
  return generateRandomCodeVerifier();
}

/** Computes the RFC 7636 S256 PKCE code challenge from a code verifier via `oauth4webapi`. */
export async function generateChallenge(verifier: string): Promise<string> {
  return calculatePKCECodeChallenge(verifier);
}

/**
 * 校验登录后的跳转地址（returnTo），严格拦截开放重定向（Open Redirect）绕过攻击。
 * 拒绝控制字符（如 `/\t/evil.com`）、反斜杠（`/\evil.com`）、协议相对路径（`//evil.com`）与外部协议注入。
 */
export function isValidReturnTo(url: string): boolean {
  if (typeof url !== 'string' || url.length === 0) return false;
  if (hasAsciiControlChar(url)) return false;
  if (url.includes('\\')) return false;
  if (!url.startsWith('/') || url.startsWith('//')) return false;

  try {
    const parsed = new URL(url, DUMMY_RETURN_TO_ORIGIN);
    return (
      parsed.origin === DUMMY_RETURN_TO_ORIGIN
      && parsed.pathname.startsWith('/')
      && !parsed.pathname.startsWith('//')
    );
  } catch {
    return false;
  }
}

/**
 * 从反向代理头部恢复公开 Origin。
 * 默认 `trustProxy: false`，忽略不可信客户端伪造的 `X-Forwarded-Host` / `X-Forwarded-Proto`，直接返回 `fallbackUrl.origin`。
 */
export function getForwardedOrigin(
  req: Request,
  fallbackUrl: URL,
  options: ForwardedOriginOptions = {},
): string {
  if (options.trustProxy !== true) {
    return fallbackUrl.origin;
  }

  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.get('host')?.trim() || fallbackUrl.host;
  const fallbackProto = fallbackUrl.protocol.replace(/:$/, '').toLowerCase();
  const rawProto = (forwardedProto || fallbackProto).replace(/:$/, '').toLowerCase();
  const protocol = rawProto === 'http' || rawProto === 'https' ? rawProto : fallbackProto;

  try {
    const candidate = new URL(`${protocol}://${host}`);
    if (
      candidate.username !== ''
      || candidate.password !== ''
      || candidate.pathname !== '/'
      || candidate.search !== ''
      || candidate.hash !== ''
    ) {
      return fallbackUrl.origin;
    }
    return candidate.origin;
  } catch {
    return fallbackUrl.origin;
  }
}

interface OidcDiscoveryDocument {
  authorization_endpoint?: string;
  token_endpoint?: string;
}

/** Resolves the authorization endpoint URL through OIDC Discovery. */
export async function resolveAuthorizeUrl(
  issuer: string,
  overrideUrl = '',
  fetcher: typeof fetch = fetch,
): Promise<string> {
  const normalizedIssuer = issuer.replace(/\/$/, '');
  const normalizedOverride = overrideUrl.trim();

  if (normalizedOverride) return normalizedOverride;

  if (normalizedIssuer) {
    try {
      const response = await fetcher(`${normalizedIssuer}/.well-known/openid-configuration`);
      if (response.ok) {
        const discovery: unknown = await response.json();
        if (
          typeof discovery === 'object'
          && discovery !== null
          && 'authorization_endpoint' in discovery
          && typeof (discovery as OidcDiscoveryDocument).authorization_endpoint === 'string'
          && (discovery as OidcDiscoveryDocument).authorization_endpoint
        ) {
          return (discovery as OidcDiscoveryDocument).authorization_endpoint ?? '';
        }
      }
    } catch {
      // Ignore discovery failures and use the fallback.
    }
  }

  if (normalizedIssuer) return `${normalizedIssuer}/oauth/authorize`;

  return '';
}

/** Resolves the token endpoint URL through OIDC Discovery. */
export async function resolveTokenUrl(
  issuer: string,
  overrideUrlOrFetcher: string | typeof fetch = '',
  fetcherOverride: typeof fetch = fetch,
): Promise<string> {
  const normalizedIssuer = issuer.replace(/\/$/, '');
  const fetcher = typeof overrideUrlOrFetcher === 'function' ? overrideUrlOrFetcher : fetcherOverride;
  const overrideUrl = typeof overrideUrlOrFetcher === 'string' ? overrideUrlOrFetcher : '';
  const normalizedOverride = overrideUrl.trim();

  if (normalizedOverride) return normalizedOverride;
  if (!normalizedIssuer) return '';

  try {
    const response = await fetcher(`${normalizedIssuer}/.well-known/openid-configuration`);
    if (response.ok) {
      const discovery: unknown = await response.json();
      if (
        typeof discovery === 'object'
        && discovery !== null
        && 'token_endpoint' in discovery
        && typeof (discovery as OidcDiscoveryDocument).token_endpoint === 'string'
        && (discovery as OidcDiscoveryDocument).token_endpoint
      ) {
        return (discovery as OidcDiscoveryDocument).token_endpoint ?? '';
      }
    }
  } catch {
    // Ignore discovery failures.
  }

  return `${normalizedIssuer}/oauth/token`;
}
