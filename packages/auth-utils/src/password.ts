/**
 * Password hashing and verification utilities.
 *
 * Uses Bun's native `Bun.password` fast path when available (Argon2id by default),
 * with seamless cross-runtime `@noble/hashes` Argon2id PHC (`$argon2id$v=19$...`) and
 * PBKDF2-SHA256 (`pbkdf2:...` / `$pbkdf2-sha256$...`) support across Node.js, Edge Workers, Deno, and Browsers.
 *
 * @example
 * ```ts
 * import { hashPassword, verifyPassword } from '@svadmin/auth-utils/password';
 *
 * const hash = await hashPassword('my-password');
 * const valid = await verifyPassword('my-password', hash);
 * ```
 */

import { argon2id, argon2idAsync } from '@noble/hashes/argon2.js';
import { pbkdf2, pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

// ─── Types ────────────────────────────────────────────────────

export interface Argon2idOptions {
  /** Argon2id memory cost in KiB. Default: 19456 (19 MiB per OWASP recommendation) */
  memoryCost?: number;
  /** Argon2id time cost (iterations). Default: 2 */
  timeCost?: number;
  /** Argon2id parallelism (lanes). Default: 1 */
  parallelism?: number;
}

export interface PasswordOptions extends Argon2idOptions {
  /**
   * Algorithm to use. Default: 'auto' (uses Bun.password Argon2id if available, else PBKDF2).
   * - 'argon2id' — native Bun.password when available, or cross-runtime `@noble/hashes` Argon2id PHC
   * - 'bcrypt' — requires Bun runtime
   * - 'pbkdf2' — cross-runtime PBKDF2-SHA256
   * - 'auto' — best available
   */
  algorithm?: 'argon2id' | 'bcrypt' | 'pbkdf2' | 'auto';
}

// ─── Bun detection ────────────────────────────────────────────

interface BunPasswordHashOptions {
  algorithm: 'argon2id' | 'bcrypt';
  memoryCost?: number;
  timeCost?: number;
}

interface BunPasswordApi {
  hash: (password: string, options?: BunPasswordHashOptions) => Promise<string>;
  verify: (password: string, hash: string) => Promise<boolean>;
}

function getBunPasswordApi(): BunPasswordApi | null {
  const runtime: unknown = Reflect.get(globalThis, 'Bun');
  if (runtime === null || typeof runtime !== 'object') return null;

  const passwordApi: unknown = Reflect.get(runtime, 'password');
  if (passwordApi === null || typeof passwordApi !== 'object') return null;
  const hash: unknown = Reflect.get(passwordApi, 'hash');
  const verify: unknown = Reflect.get(passwordApi, 'verify');
  if (typeof hash !== 'function' || typeof verify !== 'function') return null;
  return {
    async hash(password, options) {
      const result: unknown = await Reflect.apply(hash, passwordApi, [password, options]);
      if (typeof result !== 'string') throw new Error('Invalid Bun.password.hash response');
      return result;
    },
    async verify(password, storedHash) {
      const result: unknown = await Reflect.apply(verify, passwordApi, [password, storedHash]);
      if (typeof result !== 'boolean') throw new Error('Invalid Bun.password.verify response');
      return result;
    },
  };
}

// ─── Byte & PHC encoding helpers ──────────────────────────────

const ARGON2_DEFAULT_MEMORY_COST = 19_456;
const ARGON2_DEFAULT_TIME_COST = 2;
const ARGON2_DEFAULT_PARALLELISM = 1;
const ARGON2_MAX_MEMORY_COST = 262_144; // 256 MiB 上限，防止恶意 PHC 参数触发内存拒绝服务
const ARGON2_MAX_TIME_COST = 32;
const ARGON2_MAX_PARALLELISM = 16;
const ARGON2_SALT_LENGTH = 16;
const ARGON2_KEY_LENGTH = 32;

const PBKDF2_ITERATIONS = 310_000; // OWASP recommended
const PBKDF2_MAX_ITERATIONS = 1_000_000;
const PBKDF2_SALT_LENGTH = 32;
const PBKDF2_KEY_LENGTH = 64;

function constantTimeEqualBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < left.byteLength; i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

function toBase64NoPad(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/=+$/, '');
}

function fromBase64NoPad(encoded: string): Uint8Array | null {
  if (encoded.length === 0 || !/^[A-Za-z0-9+/]+$/.test(encoded) || encoded.length % 4 === 1) {
    return null;
  }
  const padded = encoded.length % 4 === 0
    ? encoded
    : `${encoded}${'='.repeat(4 - (encoded.length % 4))}`;
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function parseHexStrict(hex: unknown): Uint8Array<ArrayBuffer> | null {
  if (typeof hex !== 'string' || hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const parsed = hexToBytes(hex);
  const out = new Uint8Array(parsed.byteLength);
  out.set(parsed);
  return out;
}

// ─── Cross-runtime Argon2id PHC (`@noble/hashes/argon2.js`) ──

interface ParsedArgon2Phc {
  version: number;
  m: number;
  t: number;
  p: number;
  salt: Uint8Array;
  expectedHash: Uint8Array;
}

function resolveArgon2Options(opts?: Argon2idOptions): { m: number; t: number; p: number } {
  const p = opts?.parallelism ?? ARGON2_DEFAULT_PARALLELISM;
  const m = opts?.memoryCost ?? ARGON2_DEFAULT_MEMORY_COST;
  const t = opts?.timeCost ?? ARGON2_DEFAULT_TIME_COST;
  if (!Number.isSafeInteger(p) || p < 1 || p > ARGON2_MAX_PARALLELISM) {
    throw new Error(`[auth-utils] Argon2id parallelism must be between 1 and ${ARGON2_MAX_PARALLELISM}`);
  }
  if (!Number.isSafeInteger(m) || m < 8 * p || m > ARGON2_MAX_MEMORY_COST) {
    throw new Error(`[auth-utils] Argon2id memoryCost must be between ${8 * p} and ${ARGON2_MAX_MEMORY_COST} KiB`);
  }
  if (!Number.isSafeInteger(t) || t < 1 || t > ARGON2_MAX_TIME_COST) {
    throw new Error(`[auth-utils] Argon2id timeCost must be between 1 and ${ARGON2_MAX_TIME_COST}`);
  }
  return { m, t, p };
}

/** 解析并校验标准 PHC 字符串 `$argon2id$v=19$m=...,t=...,p=...$<salt>$<hash>`。 */
function parseArgon2idPhc(phc: string): ParsedArgon2Phc | null {
  const parts = phc.split('$');
  if (parts.length !== 6 || parts[0] !== '' || parts[1] !== 'argon2id') {
    return null;
  }
  const [, , versionPart, paramsPart, saltPart, hashPart] = parts;
  if (!versionPart || !paramsPart || !saltPart || !hashPart) {
    return null;
  }

  let version: number;
  if (versionPart === 'v=19') version = 0x13;
  else if (versionPart === 'v=16') version = 0x10;
  else return null;

  let m: number | undefined;
  let t: number | undefined;
  let p: number | undefined;
  for (const kv of paramsPart.split(',')) {
    const eqIndex = kv.indexOf('=');
    if (eqIndex <= 0) return null;
    const key = kv.slice(0, eqIndex);
    const valStr = kv.slice(eqIndex + 1);
    if (!/^\d+$/.test(valStr)) return null;
    const val = Number(valStr);
    if (!Number.isSafeInteger(val)) return null;
    if (key === 'm' && m === undefined) m = val;
    else if (key === 't' && t === undefined) t = val;
    else if (key === 'p' && p === undefined) p = val;
    else return null;
  }

  if (m === undefined || t === undefined || p === undefined) return null;
  if (p < 1 || p > ARGON2_MAX_PARALLELISM) return null;
  if (m < 8 * p || m > ARGON2_MAX_MEMORY_COST) return null;
  if (t < 1 || t > ARGON2_MAX_TIME_COST) return null;

  const salt = fromBase64NoPad(saltPart);
  const expectedHash = fromBase64NoPad(hashPart);
  if (!salt || salt.byteLength < 8 || salt.byteLength > 64) return null;
  if (!expectedHash || expectedHash.byteLength < 16 || expectedHash.byteLength > 128) return null;

  return { version, m, t, p, salt, expectedHash };
}

/**
 * 使用 `@noble/hashes` 生成跨运行时兼容的 Argon2id PHC 字符串（与 `Bun.password` 完全互通）。
 */
export async function hashArgon2id(password: string, opts?: Argon2idOptions): Promise<string> {
  const { m, t, p } = resolveArgon2Options(opts);
  const salt = crypto.getRandomValues(new Uint8Array(ARGON2_SALT_LENGTH));
  const derived = await argon2idAsync(utf8ToBytes(password), salt, {
    m,
    t,
    p,
    dkLen: ARGON2_KEY_LENGTH,
    version: 0x13,
  });
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${toBase64NoPad(salt)}$${toBase64NoPad(derived)}`;
}

/** 同步版 `@noble/hashes` Argon2id PHC 哈希生成。 */
export function hashArgon2idSync(password: string, opts?: Argon2idOptions): string {
  const { m, t, p } = resolveArgon2Options(opts);
  const salt = crypto.getRandomValues(new Uint8Array(ARGON2_SALT_LENGTH));
  const derived = argon2id(utf8ToBytes(password), salt, {
    m,
    t,
    p,
    dkLen: ARGON2_KEY_LENGTH,
    version: 0x13,
  });
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${toBase64NoPad(salt)}$${toBase64NoPad(derived)}`;
}

/**
 * 使用 `@noble/hashes` 验证 `$argon2id$v=...` PHC 哈希（可在 Node.js、Workers、浏览器及 Bun 中独立验证 `Bun.password` 产物）。
 */
export async function verifyArgon2id(password: string, phcHash: string): Promise<boolean> {
  const parsed = parseArgon2idPhc(phcHash);
  if (!parsed) return false;

  try {
    const derived = await argon2idAsync(utf8ToBytes(password), parsed.salt, {
      m: parsed.m,
      t: parsed.t,
      p: parsed.p,
      dkLen: parsed.expectedHash.byteLength,
      version: parsed.version,
    });
    return constantTimeEqualBytes(derived, parsed.expectedHash);
  } catch {
    return false;
  }
}

/** 同步版 `@noble/hashes` Argon2id PHC 校验。 */
export function verifyArgon2idSync(password: string, phcHash: string): boolean {
  const parsed = parseArgon2idPhc(phcHash);
  if (!parsed) return false;

  try {
    const derived = argon2id(utf8ToBytes(password), parsed.salt, {
      m: parsed.m,
      t: parsed.t,
      p: parsed.p,
      dkLen: parsed.expectedHash.byteLength,
      version: parsed.version,
    });
    return constantTimeEqualBytes(derived, parsed.expectedHash);
  } catch {
    return false;
  }
}

// ─── Cross-runtime PBKDF2-SHA256 (`@noble/hashes/pbkdf2.js` + Web Crypto) ──

async function derivePbkdf2Sha256(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  dkLen: number,
): Promise<Uint8Array> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const key = await globalThis.crypto.subtle.importKey(
      'raw',
      new Uint8Array(utf8ToBytes(password)),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const derived = await globalThis.crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      key,
      dkLen * 8,
    );
    return new Uint8Array(derived);
  }
  return pbkdf2Async(sha256, utf8ToBytes(password), salt, { c: iterations, dkLen });
}

/** 使用 `@noble/hashes/pbkdf2.js` 生成标准 PHC 格式 `$pbkdf2-sha256$i=...$<salt>$<hash>`。 */
export async function hashPbkdf2Phc(
  password: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<string> {
  if (!Number.isSafeInteger(iterations) || iterations <= 0 || iterations > PBKDF2_MAX_ITERATIONS) {
    throw new Error(`[auth-utils] PBKDF2 iterations must be between 1 and ${PBKDF2_MAX_ITERATIONS}`);
  }
  const salt = crypto.getRandomValues(new Uint8Array(PBKDF2_SALT_LENGTH));
  const derived = await pbkdf2Async(sha256, utf8ToBytes(password), salt, {
    c: iterations,
    dkLen: PBKDF2_KEY_LENGTH,
  });
  return `$pbkdf2-sha256$i=${iterations}$${toBase64NoPad(salt)}$${toBase64NoPad(derived)}`;
}

/** 使用 `@noble/hashes/pbkdf2.js` 验证 PHC 格式 `$pbkdf2-sha256$i=...$<salt>$<hash>`（同步版本亦可用 pbkdf2）。 */
export async function verifyPbkdf2Phc(password: string, phcHash: string): Promise<boolean> {
  const parts = phcHash.split('$');
  if (parts.length !== 5 || parts[0] !== '' || parts[1] !== 'pbkdf2-sha256') {
    return false;
  }
  const [, , paramPart, saltPart, hashPart] = parts;
  if (!paramPart || !saltPart || !hashPart || !/^i=\d+$/.test(paramPart)) {
    return false;
  }
  const iterations = Number(paramPart.slice(2));
  if (!Number.isSafeInteger(iterations) || iterations <= 0 || iterations > PBKDF2_MAX_ITERATIONS) {
    return false;
  }
  const salt = fromBase64NoPad(saltPart);
  const expected = fromBase64NoPad(hashPart);
  if (!salt || salt.byteLength < 16 || salt.byteLength > 64) return false;
  if (!expected || expected.byteLength < 16 || expected.byteLength > 128) return false;

  const derived = iterations <= 10_000
    ? pbkdf2(sha256, utf8ToBytes(password), salt, { c: iterations, dkLen: expected.byteLength })
    : await pbkdf2Async(sha256, utf8ToBytes(password), salt, { c: iterations, dkLen: expected.byteLength });
  return constantTimeEqualBytes(derived, expected);
}

async function pbkdf2Hash(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(PBKDF2_SALT_LENGTH));
  const derived = await derivePbkdf2Sha256(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEY_LENGTH);
  return `pbkdf2:${PBKDF2_ITERATIONS}:${bytesToHex(salt)}:${bytesToHex(derived)}`;
}

async function pbkdf2Verify(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;

  const [, iterStr, saltHex, hashHex] = parts;
  const iterations = Number(iterStr);
  const salt = parseHexStrict(saltHex);
  const expectedHash = parseHexStrict(hashHex);
  if (
    !Number.isSafeInteger(iterations) ||
    iterations <= 0 ||
    iterations > PBKDF2_MAX_ITERATIONS ||
    !salt ||
    salt.length !== PBKDF2_SALT_LENGTH ||
    !expectedHash ||
    expectedHash.length !== PBKDF2_KEY_LENGTH
  ) {
    return false;
  }

  const actualHash = await derivePbkdf2Sha256(password, salt, iterations, PBKDF2_KEY_LENGTH);
  return constantTimeEqualBytes(actualHash, expectedHash);
}

// ─── Public API ───────────────────────────────────────────────

/**
 * Hash a password using the best available algorithm.
 *
 * @returns A string containing the algorithm prefix / PHC string, safe to store in DB.
 */
export async function hashPassword(
  password: string,
  opts?: PasswordOptions,
): Promise<string> {
  const algo = opts?.algorithm ?? 'auto';
  const bunPassword = getBunPasswordApi();

  if (algo === 'pbkdf2') {
    return pbkdf2Hash(password);
  }

  if (bunPassword) {
    const targetAlgo = algo === 'auto' ? 'argon2id' : algo;
    return bunPassword.hash(password, {
      algorithm: targetAlgo,
      ...(targetAlgo === 'argon2id' && opts?.memoryCost !== undefined ? { memoryCost: opts.memoryCost } : {}),
      ...(targetAlgo === 'argon2id' && opts?.timeCost !== undefined ? { timeCost: opts.timeCost } : {}),
    });
  }

  // 非 Bun 运行时下，显式请求 argon2id 自动走 @noble/hashes 跨平台 PHC 实现
  if (algo === 'argon2id') {
    return hashArgon2id(password, opts);
  }

  if (algo === 'auto') {
    return pbkdf2Hash(password);
  }

  throw new Error(`[auth-utils] ${algo} requires Bun.password in the current runtime.`);
}

/**
 * Verify a password against a stored hash across Bun, Node.js, Edge Workers, and Browsers.
 *
 * @returns `true` if the password matches, `false` otherwise.
 */
export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  if (hash.startsWith('pbkdf2:')) {
    return pbkdf2Verify(password, hash);
  }
  if (hash.startsWith('$pbkdf2-sha256$')) {
    return verifyPbkdf2Phc(password, hash);
  }

  const bunPassword = getBunPasswordApi();
  if (bunPassword) {
    return bunPassword.verify(password, hash);
  }

  // 非 Bun 运行时无缝回退至 @noble/hashes Argon2id PHC 验证器
  if (hash.startsWith('$argon2id$')) {
    return verifyArgon2id(password, hash);
  }

  throw new Error(
    `[auth-utils] Cannot verify hash format "${hash.substring(0, 10)}...". ` +
    'bcrypt hashes require Bun.password in the current runtime.',
  );
}
