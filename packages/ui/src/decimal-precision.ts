/**
 * Lossless Arbitrary-Precision Decimal String Arithmetic & Form Validation Guard
 * (`@svadmin/ui` — Horizon-7 `h7-7`, backed by `decimal.js`).
 *
 * Eliminates IEEE-754 64-bit float rounding (`0.1 + 0.2 !== 0.3` and `> 2^53 - 1` truncation),
 * supports scientific notation (`1e-7`, `2.5E+4`), and enforces safe exponent bounds (`|e| <= 1000`).
 */
import Decimal from 'decimal.js';

const DECIMAL_TOKEN_RE = /^[+-]?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/u;
const MAX_DECIMAL_INPUT_LEN = 1024;
const MAX_ABS_EXPONENT = 1000;

/** 高精度无科学计数法输出的 Decimal 实例构造器，防止 20 位默认有效数字截断 64/128/256 位账本金额。 */
const HighPrecisionDecimal = Decimal.clone({
  precision: 256,
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: -(MAX_ABS_EXPONENT + 300),
  toExpPos: MAX_ABS_EXPONENT + 300,
});

interface ParsedSafeDecimal {
  readonly value: Decimal;
  readonly effectiveScale: number;
}

function inspectDecimalToken(raw: string): { valid: boolean; exp: number; rawFracLen: number; sigLen: number } {
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_DECIMAL_INPUT_LEN) {
    return { valid: false, exp: 0, rawFracLen: 0, sigLen: 0 };
  }
  const match = DECIMAL_TOKEN_RE.exec(trimmed);
  if (!match) {
    return { valid: false, exp: 0, rawFracLen: 0, sigLen: 0 };
  }
  const intDigits = (match[1] ?? '').replace(/^0+/u, '');
  const fracDigits = match[2] ?? match[3] ?? '';
  const expRaw = match[4] !== undefined ? Number(match[4]) : 0;
  if (!Number.isSafeInteger(expRaw) || Math.abs(expRaw) > MAX_ABS_EXPONENT) {
    return { valid: false, exp: 0, rawFracLen: 0, sigLen: 0 };
  }
  const estimatedMagnitude = intDigits.length + expRaw;
  const estimatedScale = fracDigits.length - expRaw;
  if (Math.abs(estimatedMagnitude) > MAX_ABS_EXPONENT || Math.abs(estimatedScale) > MAX_ABS_EXPONENT) {
    return { valid: false, exp: 0, rawFracLen: 0, sigLen: 0 };
  }
  return {
    valid: true,
    exp: expRaw,
    rawFracLen: fracDigits.length,
    sigLen: intDigits.length + fracDigits.length,
  };
}

export function isValidDecimalString(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  return inspectDecimalToken(value).valid;
}

function parseSafeDecimal(raw: string): ParsedSafeDecimal {
  const meta = inspectDecimalToken(raw);
  if (!meta.valid) {
    throw new Error(`Invalid or out-of-range decimal string: "${raw}"`);
  }
  const trimmed = raw.trim();
  const Ctor =
    meta.sigLen > 200
      ? HighPrecisionDecimal.clone({ precision: Math.min(MAX_ABS_EXPONENT + 64, meta.sigLen + 64) })
      : HighPrecisionDecimal;
  const value = new Ctor(trimmed);
  if (!value.isFinite()) {
    throw new Error(`Non-finite decimal string: "${raw}"`);
  }
  return {
    value: value.isZero() ? new Ctor(0) : value,
    effectiveScale: Math.max(0, meta.rawFracLen - meta.exp),
  };
}

function formatPlainDecimal(val: Decimal, trimTrailingZeros = true, minScale = 0): string {
  const normalized = val.isZero() ? new HighPrecisionDecimal(0) : val;
  if (!trimTrailingZeros && minScale > 0) {
    const fixed = normalized.toFixed(minScale);
    return fixed.startsWith('-0') && normalized.isZero() ? fixed.slice(1) : fixed;
  }
  const plain = normalized.toFixed();
  if (!trimTrailingZeros || !plain.includes('.')) {
    return plain === '-0' ? '0' : plain;
  }
  const stripped = plain.replace(/\.?0+$/u, '');
  return stripped === '-0' || stripped === '' ? '0' : stripped;
}

export function normalizeDecimalString(raw: string, options?: { readonly trimTrailingZeros?: boolean }): string {
  const parsed = parseSafeDecimal(raw);
  const trim = options?.trimTrailingZeros ?? true;
  return formatPlainDecimal(parsed.value, trim, parsed.effectiveScale);
}

export function compareDecimalStrings(a: string | number, b: string | number): -1 | 0 | 1 {
  const pa = parseSafeDecimal(String(a));
  const pb = parseSafeDecimal(String(b));
  const cmp = pa.value.comparedTo(pb.value);
  return cmp < 0 ? -1 : cmp > 0 ? 1 : 0;
}

export function addDecimalStrings(a: string, b: string): string {
  const pa = parseSafeDecimal(a);
  const pb = parseSafeDecimal(b);
  const neededPrec = Math.max(256, pa.value.precision(true) + pb.value.precision(true) + 32);
  const Ctor = neededPrec > 256 ? HighPrecisionDecimal.clone({ precision: neededPrec }) : HighPrecisionDecimal;
  return formatPlainDecimal(new Ctor(pa.value).plus(pb.value), true);
}

export function subtractDecimalStrings(a: string, b: string): string {
  const pa = parseSafeDecimal(a);
  const pb = parseSafeDecimal(b);
  const neededPrec = Math.max(256, pa.value.precision(true) + pb.value.precision(true) + 32);
  const Ctor = neededPrec > 256 ? HighPrecisionDecimal.clone({ precision: neededPrec }) : HighPrecisionDecimal;
  return formatPlainDecimal(new Ctor(pa.value).minus(pb.value), true);
}

export function multiplyDecimalStrings(a: string, b: string): string {
  const pa = parseSafeDecimal(a);
  const pb = parseSafeDecimal(b);
  const neededPrec = Math.max(256, pa.value.precision(true) + pb.value.precision(true) + 32);
  const Ctor = neededPrec > 256 ? HighPrecisionDecimal.clone({ precision: neededPrec }) : HighPrecisionDecimal;
  return formatPlainDecimal(new Ctor(pa.value).times(pb.value), true);
}

export function clampDecimalString(
  value: string,
  bounds: { readonly min?: string | number | undefined; readonly max?: string | number | undefined },
): string {
  let out = normalizeDecimalString(value, { trimTrailingZeros: false });
  if (bounds.min !== undefined && compareDecimalStrings(out, bounds.min) < 0) {
    out = String(bounds.min);
  }
  if (bounds.max !== undefined && compareDecimalStrings(out, bounds.max) > 0) {
    out = String(bounds.max);
  }
  return out;
}

export function formatDecimalFixed(value: string, fractionDigits: number): string {
  const safeDigits = Math.max(0, Math.min(30, Math.trunc(fractionDigits)));
  const parsed = parseSafeDecimal(value);
  const rounded = parsed.value.toDecimalPlaces(safeDigits, Decimal.ROUND_HALF_UP);
  const normalized = rounded.isZero() ? new HighPrecisionDecimal(0) : rounded;
  return normalized.toFixed(safeDigits);
}
