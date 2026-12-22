/**
 * Lossless Arbitrary-Precision Decimal String Arithmetic & Form Validation Guard
 * (`@svadmin/ui` — Horizon-7 `h7-7`).
 *
 * Eliminates IEEE-754 64-bit float rounding (`0.1 + 0.2 !== 0.3` and `> 2^53 - 1` truncation)
 * for financial ledger, currency, tax-rate, and high-precision quantity fields across
 * `<NumericInput stringMode>` and `<Form>` rules.
 */

const DECIMAL_PATTERN = /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))$/u;

interface ParsedDecimal {
  readonly negative: boolean;
  readonly digits: bigint;
  readonly scale: number;
}

export function isValidDecimalString(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && DECIMAL_PATTERN.test(trimmed);
}

function parseDecimal(raw: string): ParsedDecimal {
  const trimmed = raw.trim();
  const match = DECIMAL_PATTERN.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid decimal string: "${raw}"`);
  }
  const sign = match[1] === '-';
  const intPart = match[2] ?? '0';
  const fracPart = match[3] ?? match[4] ?? '';
  const combined = `${intPart}${fracPart}`.replace(/^0+(?=\d)/u, '') || '0';
  const digits = BigInt(combined);
  return {
    negative: sign && digits !== 0n,
    digits,
    scale: fracPart.length,
  };
}

function formatParsedDecimal(negative: boolean, absDigits: bigint, scale: number, trimTrailingZeros = true): string {
  if (absDigits === 0n) {
    if (!trimTrailingZeros && scale > 0) return `0.${'0'.repeat(scale)}`;
    return '0';
  }
  const rawStr = absDigits.toString();
  let intStr: string;
  let fracStr: string;
  if (scale === 0) {
    intStr = rawStr;
    fracStr = '';
  } else if (rawStr.length <= scale) {
    intStr = '0';
    fracStr = rawStr.padStart(scale, '0');
  } else {
    intStr = rawStr.slice(0, rawStr.length - scale);
    fracStr = rawStr.slice(rawStr.length - scale);
  }
  if (trimTrailingZeros && fracStr.length > 0) {
    fracStr = fracStr.replace(/0+$/u, '');
  }
  const signPrefix = negative ? '-' : '';
  return fracStr.length > 0 ? `${signPrefix}${intStr}.${fracStr}` : `${signPrefix}${intStr}`;
}

function alignDecimals(a: ParsedDecimal, b: ParsedDecimal): {
  readonly left: bigint;
  readonly right: bigint;
  readonly scale: number;
} {
  const scale = Math.max(a.scale, b.scale);
  const leftScaleDiff = scale - a.scale;
  const rightScaleDiff = scale - b.scale;
  const leftAbs = a.digits * 10n ** BigInt(leftScaleDiff);
  const rightAbs = b.digits * 10n ** BigInt(rightScaleDiff);
  return {
    left: a.negative ? -leftAbs : leftAbs,
    right: b.negative ? -rightAbs : rightAbs,
    scale,
  };
}

export function normalizeDecimalString(raw: string, options?: { readonly trimTrailingZeros?: boolean }): string {
  const parsed = parseDecimal(raw);
  return formatParsedDecimal(parsed.negative, parsed.digits, parsed.scale, options?.trimTrailingZeros ?? true);
}

export function compareDecimalStrings(a: string | number, b: string | number): -1 | 0 | 1 {
  const pa = parseDecimal(String(a));
  const pb = parseDecimal(String(b));
  const aligned = alignDecimals(pa, pb);
  if (aligned.left < aligned.right) return -1;
  if (aligned.left > aligned.right) return 1;
  return 0;
}

export function addDecimalStrings(a: string, b: string): string {
  const aligned = alignDecimals(parseDecimal(a), parseDecimal(b));
  const total = aligned.left + aligned.right;
  return formatParsedDecimal(total < 0n, total < 0n ? -total : total, aligned.scale, true);
}

export function subtractDecimalStrings(a: string, b: string): string {
  const aligned = alignDecimals(parseDecimal(a), parseDecimal(b));
  const diff = aligned.left - aligned.right;
  return formatParsedDecimal(diff < 0n, diff < 0n ? -diff : diff, aligned.scale, true);
}

export function multiplyDecimalStrings(a: string, b: string): string {
  const pa = parseDecimal(a);
  const pb = parseDecimal(b);
  const prod = pa.digits * pb.digits;
  const negative = prod !== 0n && pa.negative !== pb.negative;
  return formatParsedDecimal(negative, prod, pa.scale + pb.scale, true);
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
  const parsed = parseDecimal(value);
  if (safeDigits >= parsed.scale) {
    const scaled = parsed.digits * 10n ** BigInt(safeDigits - parsed.scale);
    return formatParsedDecimal(parsed.negative, scaled, safeDigits, false);
  }
  const diff = parsed.scale - safeDigits;
  const divisor = 10n ** BigInt(diff);
  const half = divisor / 2n;
  const rounded = (parsed.digits + half) / divisor;
  return formatParsedDecimal(parsed.negative, rounded, safeDigits, false);
}
