/**
 * Horizon-30: Zero-Eval OpenUI Network CIDR, Email/UUID Validation, Shannon Entropy,
 * UTF-8 Byte Budget, Base64URL, Structural DiffKeys & Latency Formatter Stdlib
 * (`@CidrContains`, `@IsValidEmail`, `@IsValidUuid`, `@ShannonEntropy`, `@ByteLength`, `@Base64UrlEncode`, `@DiffKeys`, `@FormatLatency`)
 * — reaching 109 built-in extended zero-eval stdlib functions!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const BASE64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function parseIpv4ToUint32(raw: unknown): number | null {
  const text = String(raw ?? '').trim();
  const parts = text.split('.');
  if (parts.length !== 4) return null;
  let result = 0;
  for (const seg of parts) {
    if (!/^\d{1,3}$/u.test(seg)) return null;
    if (seg.length > 1 && seg.startsWith('0')) return null;
    const octet = Number(seg);
    if (octet < 0 || octet > 255) return null;
    result = ((result << 8) | octet) >>> 0;
  }
  return result >>> 0;
}

export function cidrContainsOpenUI(cidrRaw: unknown, ipRaw: unknown): boolean {
  const cidrText = String(cidrRaw ?? '').trim();
  const slashIdx = cidrText.indexOf('/');
  const baseIpText = slashIdx >= 0 ? cidrText.slice(0, slashIdx) : cidrText;
  const prefixText = slashIdx >= 0 ? cidrText.slice(slashIdx + 1) : '32';
  if (!/^\d{1,2}$/u.test(prefixText)) return false;
  const prefix = Number(prefixText);
  if (prefix < 0 || prefix > 32) return false;

  const baseInt = parseIpv4ToUint32(baseIpText);
  const ipInt = parseIpv4ToUint32(ipRaw);
  if (baseInt === null || ipInt === null) return false;
  if (prefix === 0) return true;
  const mask = (0xffffffff << (32 - prefix)) >>> 0;
  return (baseInt & mask) >>> 0 === (ipInt & mask) >>> 0;
}

export function isValidEmailOpenUI(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const s = raw.trim();
  if (s.length < 3 || s.length > 254 || s.includes(' ')) return false;
  const atIdx = s.indexOf('@');
  if (atIdx <= 0 || atIdx !== s.lastIndexOf('@') || atIdx >= s.length - 3) return false;
  const local = s.slice(0, atIdx);
  const domain = s.slice(atIdx + 1);
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return false;
  }
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/u.test(local)) return false;
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..') || !domain.includes('.')) {
    return false;
  }
  const labels = domain.split('.');
  const tld = labels.at(-1) ?? '';
  if (tld.length < 2 || !/^[A-Za-z]{2,63}$/u.test(tld)) return false;
  return labels.every(
    (lbl) =>
      lbl.length >= 1 &&
      lbl.length <= 63 &&
      !lbl.startsWith('-') &&
      !lbl.endsWith('-') &&
      /^[A-Za-z0-9-]+$/u.test(lbl),
  );
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

export function isValidUuidOpenUI(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  return UUID_RE.test(raw.trim());
}

export function shannonEntropyOpenUI(raw: unknown, decimalsRaw?: unknown): number {
  const s = String(raw ?? '').slice(0, 4096);
  if (s.length === 0) return 0;
  const chars = [...s];
  const len = chars.length;
  const freq = new Map<string, number>();
  for (const ch of chars) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  const decNum = typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
    ? Math.max(0, Math.min(8, Math.trunc(decimalsRaw)))
    : 3;
  const rounded = Number(entropy.toFixed(decNum));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function byteLengthOpenUI(raw: unknown): number {
  if (raw === null || raw === undefined) return 0;
  return new TextEncoder().encode(String(raw)).byteLength;
}

export function base64UrlEncodeOpenUI(raw: unknown): string {
  const text = String(raw ?? '').slice(0, 4096);
  if (!text) return '';
  const bytes = new TextEncoder().encode(text);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] ?? 0;
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? (bytes[i + 1] ?? 0) : 0;
    const b2 = hasB2 ? (bytes[i + 2] ?? 0) : 0;

    out += BASE64URL_ALPHABET[b0 >> 2] ?? '';
    out += BASE64URL_ALPHABET[((b0 & 0x03) << 4) | (b1 >> 4)] ?? '';
    if (hasB1) {
      out += BASE64URL_ALPHABET[((b1 & 0x0f) << 2) | (b2 >> 6)] ?? '';
    }
    if (hasB2) {
      out += BASE64URL_ALPHABET[b2 & 0x3f] ?? '';
    }
  }
  return out;
}

export function diffKeysOpenUI(leftInput: JsonValue | undefined, rightInput: JsonValue | undefined): JsonObject {
  const left =
    leftInput && typeof leftInput === 'object' && !Array.isArray(leftInput)
      ? (leftInput as Record<string, JsonValue>)
      : {};
  const right =
    rightInput && typeof rightInput === 'object' && !Array.isArray(rightInput)
      ? (rightInput as Record<string, JsonValue>)
      : {};

  const leftKeys = Object.keys(left).filter((k) => !FORBIDDEN_KEYS.has(k));
  const rightKeys = Object.keys(right).filter((k) => !FORBIDDEN_KEYS.has(k));
  const leftSet = new Set(leftKeys);
  const rightSet = new Set(rightKeys);

  const added: string[] = [];
  const removed: string[] = [];
  const changed: string[] = [];
  let unchangedCount = 0;

  for (const rk of rightKeys) {
    if (!leftSet.has(rk)) added.push(rk);
  }
  for (const lk of leftKeys) {
    if (!rightSet.has(lk)) {
      removed.push(lk);
    } else if (JSON.stringify(left[lk]) !== JSON.stringify(right[lk])) {
      changed.push(lk);
    } else {
      unchangedCount += 1;
    }
  }

  return {
    added: added.sort(),
    removed: removed.sort(),
    changed: changed.sort(),
    unchangedCount,
  };
}

export function formatLatencyOpenUI(msRaw: unknown, decimalsRaw?: unknown): string {
  const ms =
    typeof msRaw === 'number' && Number.isFinite(msRaw)
      ? msRaw
      : typeof msRaw === 'string' && msRaw.trim() !== ''
        ? Number(msRaw.trim())
        : Number.NaN;
  if (!Number.isFinite(ms) || ms < 0) return '0ms';
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(4, Math.trunc(decimalsRaw)))
      : 2;
  if (ms === 0) return '0ms';
  if (ms < 1) return `${Number((ms * 1000).toFixed(0))}µs`;
  if (ms < 1000) {
    return ms >= 100 ? `${Math.round(ms)}ms` : `${Number(ms.toFixed(Math.min(dec, 1)))}ms`;
  }
  const sec = ms / 1000;
  if (sec < 60) return `${Number(sec.toFixed(dec))}s`;
  const mins = Math.floor(sec / 60);
  const remSec = Math.round(sec % 60);
  return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`;
}

export const BUILTIN_NETWORK_SCHEMA_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@CidrContains',
    description: 'Checks whether an IPv4 address falls inside an IPv4 CIDR block: @CidrContains("10.24.0.0/16", ip).',
    fn: (args) => cidrContainsOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@IsValidEmail',
    description: 'Bounded zero-backtracking RFC-safe email syntax check: @IsValidEmail(text).',
    fn: (args) => isValidEmailOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@IsValidUuid',
    description: 'Checks RFC 4122 / RFC 9562 UUID v1-v8 syntax: @IsValidUuid(text).',
    fn: (args) => isValidUuidOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@ShannonEntropy',
    description: 'Computes Shannon entropy (bits/char) for secret or token anomaly scoring: @ShannonEntropy(text, decimals?).',
    fn: (args) => shannonEntropyOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@ByteLength',
    description: 'Returns exact UTF-8 byte length of a string: @ByteLength(text).',
    fn: (args) => byteLengthOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@Base64UrlEncode',
    description: 'Encodes UTF-8 text into unpadded URL-safe Base64 (RFC 4648 §5): @Base64UrlEncode(text).',
    fn: (args) => base64UrlEncodeOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@DiffKeys',
    description: 'Prototype-safe structural key diff returning { added, removed, changed, unchangedCount }: @DiffKeys(leftObj, rightObj).',
    fn: (args) => diffKeysOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@FormatLatency',
    description: 'Formats millisecond latency into µs / ms / s / m human units: @FormatLatency(ms, decimals?).',
    fn: (args) => formatLatencyOpenUI(args[0], args[1]),
  }),
];
