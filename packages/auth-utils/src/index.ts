/**
 * @svadmin/auth-utils — Zero-dependency auth utility functions.
 *
 * Provides password hashing, session management, and TOTP for MFA.
 * Works on any runtime (Bun, Node.js, Deno, Cloudflare Workers) via Web Crypto API.
 *
 * @example
 * ```ts
 * import { hashPassword, verifyPassword, createSessionManager, generateSecret, verifyTOTP } from '@svadmin/auth-utils';
 * ```
 */

// Password
export {
  hashPassword,
  verifyPassword,
  hashArgon2id,
  hashArgon2idSync,
  verifyArgon2id,
  verifyArgon2idSync,
  hashPbkdf2Phc,
  verifyPbkdf2Phc,
} from './password';
export type { Argon2idOptions, PasswordOptions } from './password';

// Session
export { createSessionManager } from './session';
export type { SessionManager, SessionPayload, SessionOptions } from './session';

// TOTP
export { generateSecret, generateTOTP, verifyTOTP, generateQRUri, parseQRUri } from './totp';
export type { ParsedQRUri, TOTPOptions } from './totp';
