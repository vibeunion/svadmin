/**
 * TOTP (Time-based One-Time Password) utilities for MFA.
 *
 * Implements RFC 6238 (TOTP) backed by `otpauth` with strict RFC 4648 Base32 secret validation.
 *
 * @example
 * ```ts
 * import { generateSecret, generateTOTP, verifyTOTP, generateQRUri } from '@svadmin/auth-utils/totp';
 *
 * // Setup: generate a secret and show QR code
 * const secret = generateSecret();
 * const qrUri = generateQRUri(secret, 'user@example.com', 'MyApp');
 *
 * // Verify user's code
 * const valid = await verifyTOTP('123456', secret);
 * ```
 */

import * as OTPAuth from 'otpauth';

// ─── Types ────────────────────────────────────────────────────

export interface TOTPOptions {
  /** Number of digits. Default: 6 */
  digits?: number;
  /** Time step in seconds. Default: 30 */
  period?: number;
  /** HMAC algorithm. Default: 'SHA-1' (per RFC 6238) */
  algorithm?: 'SHA-1' | 'SHA-256' | 'SHA-512';
  /** Number of time steps to check before/after current. Default: 1 */
  window?: number;
  /** Optional timestamp in milliseconds for deterministic generation/verification. Default: Date.now() */
  timestamp?: number;
}

export interface ParsedQRUri {
  secret: string;
  accountName: string;
  issuer: string;
  digits: number;
  period: number;
  algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512';
}

const VALID_BASE32_PADDING_LENGTHS = new Set([1, 3, 4, 6]);

/**
 * 严格校验并解码 RFC 4648 Base32 密钥字符串。
 * 绝不静默剥离 `!@#$`、`0189`、空格等非法字符；遇到非法字符、错误填充或空密钥立即显式抛出异常。
 */
function parseStrictBase32Secret(encoded: string): OTPAuth.Secret {
  if (typeof encoded !== 'string' || encoded.length === 0) {
    throw new Error('[auth-utils] Invalid Base32 secret: secret must not be empty');
  }
  const normalized = encoded.toUpperCase();
  if (!/^[A-Z2-7]+=*$/.test(normalized)) {
    throw new Error('[auth-utils] Invalid Base32 secret: contains invalid RFC 4648 Base32 characters');
  }

  const paddingStart = normalized.indexOf('=');
  if (paddingStart !== -1) {
    const padLength = normalized.length - paddingStart;
    if (normalized.length % 8 !== 0 || !VALID_BASE32_PADDING_LENGTHS.has(padLength)) {
      throw new Error('[auth-utils] Invalid Base32 secret: malformed padding');
    }
  }

  const secret = OTPAuth.Secret.fromBase32(normalized);
  if (secret.buffer.byteLength === 0) {
    throw new Error('[auth-utils] Invalid Base32 secret: decoded secret has zero bytes');
  }
  return secret;
}

function toOtpAuthAlgorithm(algorithm: TOTPOptions['algorithm']): 'SHA1' | 'SHA256' | 'SHA512' {
  switch (algorithm ?? 'SHA-1') {
    case 'SHA-1':
      return 'SHA1';
    case 'SHA-256':
      return 'SHA256';
    case 'SHA-512':
      return 'SHA512';
    default:
      throw new Error(`[auth-utils] Unsupported TOTP algorithm: ${String(algorithm)}`);
  }
}

function fromOtpAuthAlgorithm(algorithm: string): 'SHA-1' | 'SHA-256' | 'SHA-512' {
  switch (algorithm.toUpperCase()) {
    case 'SHA1':
    case 'SHA-1':
      return 'SHA-1';
    case 'SHA256':
    case 'SHA-256':
      return 'SHA-256';
    case 'SHA512':
    case 'SHA-512':
      return 'SHA-512';
    default:
      throw new Error(`[auth-utils] Unsupported otpauth URI algorithm: ${algorithm}`);
  }
}

function createTotp(
  secret: string,
  opts?: TOTPOptions,
  identity?: { accountName: string; issuer: string },
): OTPAuth.TOTP {
  const digits = opts?.digits ?? 6;
  const period = opts?.period ?? 30;
  if (!Number.isSafeInteger(digits) || digits < 4 || digits > 10) {
    throw new Error('[auth-utils] TOTP digits must be an integer between 4 and 10');
  }
  if (!Number.isSafeInteger(period) || period <= 0) {
    throw new Error('[auth-utils] TOTP period must be a positive integer');
  }

  const parsedSecret = parseStrictBase32Secret(secret);
  return new OTPAuth.TOTP({
    issuer: identity?.issuer ?? '',
    label: identity?.accountName ?? '',
    issuerInLabel: Boolean(identity?.issuer),
    algorithm: toOtpAuthAlgorithm(opts?.algorithm),
    digits,
    period,
    secret: parsedSecret,
  });
}

// ─── Public API ───────────────────────────────────────────────

/**
 * Generate a random TOTP secret (default 20 bytes, RFC 4648 Base32 encoded without padding).
 */
export function generateSecret(byteLength = 20): string {
  if (!Number.isSafeInteger(byteLength) || byteLength <= 0) {
    throw new Error('[auth-utils] Secret byteLength must be a positive integer');
  }
  return new OTPAuth.Secret({ size: byteLength }).base32;
}

/**
 * Generate a TOTP code for the current (or specified) time.
 *
 * @param secret - Strict RFC 4648 Base32-encoded secret
 * @param opts - TOTP options
 * @returns The TOTP code string
 */
export async function generateTOTP(
  secret: string,
  opts?: TOTPOptions,
): Promise<string> {
  const totp = createTotp(secret, opts);
  return totp.generate(
    opts?.timestamp !== undefined ? { timestamp: opts.timestamp } : undefined,
  );
}

/**
 * Verify a TOTP code against the secret.
 *
 * Checks the current time step ± window using `OTPAuth.TOTP.validate`.
 *
 * @param code - The code to verify
 * @param secret - Strict RFC 4648 Base32-encoded secret
 * @param opts - TOTP options
 * @returns `true` if the code is valid
 */
export async function verifyTOTP(
  code: string,
  secret: string,
  opts?: TOTPOptions,
): Promise<boolean> {
  const totp = createTotp(secret, opts);
  const window = opts?.window ?? 1;
  if (!Number.isSafeInteger(window) || window < 0) {
    throw new Error('[auth-utils] TOTP window must be a non-negative integer');
  }
  if (typeof code !== 'string' || !/^\d+$/.test(code) || code.length !== totp.digits) {
    return false;
  }

  const delta = totp.validate({
    token: code,
    window,
    ...(opts?.timestamp !== undefined ? { timestamp: opts.timestamp } : {}),
  });
  return delta !== null;
}

/**
 * Generate an `otpauth://totp/...` URI for QR code provisioning via `OTPAuth.TOTP`.
 *
 * @param secret - Strict RFC 4648 Base32-encoded secret
 * @param accountName - User identifier (e.g., email)
 * @param issuer - App name displayed in authenticator
 * @param opts - TOTP options
 */
export function generateQRUri(
  secret: string,
  accountName: string,
  issuer: string,
  opts?: TOTPOptions,
): string {
  const totp = createTotp(secret, opts, { accountName, issuer });
  return totp.toString();
}

/**
 * Parse and validate an `otpauth://totp/...` URI via `OTPAuth.URI.parse`.
 */
export function parseQRUri(uri: string): ParsedQRUri {
  if (typeof uri !== 'string' || uri.trim().length === 0) {
    throw new Error('[auth-utils] Invalid otpauth URI: URI must be a non-empty string');
  }
  const parsed = OTPAuth.URI.parse(uri);
  if (!(parsed instanceof OTPAuth.TOTP)) {
    throw new Error('[auth-utils] Unsupported otpauth URI: expected otpauth://totp/');
  }
  return {
    secret: parsed.secret.base32,
    accountName: parsed.label,
    issuer: parsed.issuer,
    digits: parsed.digits,
    period: parsed.period,
    algorithm: fromOtpAuthAlgorithm(parsed.algorithm),
  };
}
