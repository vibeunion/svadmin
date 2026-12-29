/**
 * Session token management — generate, validate, and parse session tokens.
 *
 * Uses `jose` HS256 compact 3-part JWS tokens (`header.payload.signature`),
 * while preserving backward-compatible verification for legacy 2-part `<base64url>.<hex>` HMAC-SHA256 tokens.
 *
 * @example
 * ```ts
 * import { createSessionManager } from '@svadmin/auth-utils/session';
 *
 * const sessions = createSessionManager('your-secret-key');
 *
 * // Generate a session token
 * const token = await sessions.create({ userId: '123', role: 'admin' });
 *
 * // Validate and parse
 * const payload = await sessions.verify(token);
 * if (payload) console.log(payload.sub);
 * ```
 */

import { jwtVerify, SignJWT } from 'jose';

// ─── Types ────────────────────────────────────────────────────

export interface SessionPayload {
  /** User ID */
  sub: string;
  /** Issued at (unix seconds) */
  iat: number;
  /** Expiration (unix seconds) */
  exp: number;
  /** Custom data */
  [key: string]: unknown;
}

export interface SessionOptions {
  /** Session TTL in seconds. Default: 86400 (24 hours) */
  ttl?: number;
  /** Cookie name. Default: 'svadmin_session' */
  cookieName?: string;
}

export interface SessionManager {
  /** Create a new signed session token */
  create: (data: Record<string, unknown>) => Promise<string>;
  /** Verify and decode a session token. Returns null if invalid/expired. */
  verify: (token: string) => Promise<SessionPayload | null>;
  /** Generate a random session ID (32 bytes, hex) */
  generateId: () => string;
}

// ─── Legacy 2-part Base64url/Hex helpers ──────────────────────

function base64urlDecode(str: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) {
    throw new Error('Invalid base64url payload');
  }
  const padded = str + '='.repeat((4 - (str.length % 4)) % 4);
  const binString = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binString, (m) => m.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < hex.length; index += 2) {
    bytes[index / 2] = Number.parseInt(hex.slice(index, index + 2), 16);
  }
  return bytes;
}

function toBufferBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

function isSessionPayload(value: unknown): value is SessionPayload {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;

  if (!('sub' in value) || !('iat' in value) || !('exp' in value)) return false;
  const payload = value as Record<string, unknown>;
  return (
    typeof payload['sub'] === 'string' &&
    payload['sub'].trim().length > 0 &&
    typeof payload['iat'] === 'number' &&
    Number.isSafeInteger(payload['iat']) &&
    payload['iat'] >= 0 &&
    typeof payload['exp'] === 'number' &&
    Number.isSafeInteger(payload['exp']) &&
    payload['exp'] > 0 &&
    payload['exp'] >= payload['iat']
  );
}

// ─── Factory ──────────────────────────────────────────────────

/**
 * Create a session manager with HS256 JWS signed tokens (plus legacy 2-part token verification).
 *
 * @param secret - Secret key for signing (minimum 32 characters recommended)
 * @param options - Configuration options
 */
export function createSessionManager(
  secret: string,
  options?: SessionOptions,
): SessionManager {
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new Error('[auth-utils] Session secret must be a non-empty string');
  }
  const ttl = options?.ttl ?? 86400;
  const encoder = new TextEncoder();
  const secretBytes = toBufferBytes(encoder.encode(secret));
  let legacyCryptoKey: CryptoKey | null = null;

  async function getLegacyKey(): Promise<CryptoKey> {
    if (legacyCryptoKey) return legacyCryptoKey;
    legacyCryptoKey = await crypto.subtle.importKey(
      'raw',
      secretBytes,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    return legacyCryptoKey;
  }

  /** 验证旧版 2 段式 `<base64url>.<hex>` 会话令牌，确保平滑升级与向后兼容。 */
  async function verifyLegacyTwoPartToken(
    payloadStr: string,
    signatureHex: string,
  ): Promise<SessionPayload | null> {
    try {
      const signatureBytes = hexToBytes(signatureHex);
      if (!signatureBytes) return null;

      const key = await getLegacyKey();
      const validSignature = await crypto.subtle.verify(
        'HMAC',
        key,
        signatureBytes,
        toBufferBytes(encoder.encode(payloadStr)),
      );
      if (!validSignature) return null;

      const payload: unknown = JSON.parse(base64urlDecode(payloadStr));
      if (!isSessionPayload(payload)) return null;

      const now = Math.floor(Date.now() / 1000);
      if (payload.exp <= now) return null;
      return payload;
    } catch {
      return null;
    }
  }

  return {
    async create(data: Record<string, unknown>): Promise<string> {
      // 强制校验 userId 或 sub 非空且非纯空白字符，避免签发无法通过 verify() 的无效令牌
      const rawSubject = 'userId' in data && data['userId'] !== undefined
        ? data['userId']
        : data['sub'];
      if (typeof rawSubject !== 'string' || rawSubject.trim().length === 0) {
        throw new Error('[auth-utils] Session create() requires a non-empty userId or sub');
      }
      const subject = rawSubject.trim();

      const now = Math.floor(Date.now() / 1000);
      const exp = now + ttl;
      const customClaims: Record<string, unknown> = { ...data };
      delete customClaims['sub'];
      delete customClaims['iat'];
      delete customClaims['exp'];

      return new SignJWT(customClaims)
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setSubject(subject)
        .setIssuedAt(now)
        .setExpirationTime(exp)
        .sign(secretBytes);
    },

    async verify(token: string): Promise<SessionPayload | null> {
      if (typeof token !== 'string' || token.length === 0) return null;
      const parts = token.split('.');

      if (parts.length === 3) {
        const [header, payloadPart, signaturePart] = parts;
        if (!header || !payloadPart || !signaturePart) return null;
        try {
          const { payload } = await jwtVerify(token, secretBytes, {
            algorithms: ['HS256'],
          });
          if (!isSessionPayload(payload)) return null;
          const now = Math.floor(Date.now() / 1000);
          if (payload.exp <= now) return null;
          return {
            ...payload,
            sub: payload.sub,
            iat: payload.iat,
            exp: payload.exp,
          };
        } catch {
          return null;
        }
      }

      if (parts.length === 2) {
        const [payloadStr, signatureHex] = parts;
        if (!payloadStr || !signatureHex) return null;
        return verifyLegacyTwoPartToken(payloadStr, signatureHex);
      }

      return null;
    },

    generateId(): string {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    },
  };
}
