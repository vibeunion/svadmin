/**
 * `@svadmin/core/big-decimal` — 基于 `decimal.js` 的任意精度十进制字符串算术引擎。
 *
 * 专为金融级高精金额、量化费率（18~64 位小数）、科学计数法（如 `1e-7`）及 64/128 位雪花 ID
 * （超出 `Number.MAX_SAFE_INTEGER` $2^{53}-1$）的 `InputNumber` / `NumericInput` `stringMode`
 * 步进、舍入与上下界截断设计，彻底消除 IEEE-754 浮点误差并严格限制指数展开上界。
 */
import Decimal from 'decimal.js';

const MAX_BIG_DECIMAL_SCALE = 64;
const MAX_ABS_EXPONENT = MAX_BIG_DECIMAL_SCALE * 2;
const DECIMAL_SYNTAX_PATTERN = /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/u;

/** 独立高精度 Decimal 构造器：128 位有效数字 + Half-Away-From-Zero 舍入，禁用自动科学计数法输出。 */
const HighPrecisionDecimal = Decimal.clone({
  precision: 128,
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: -1000,
  toExpPos: 1000,
  maxE: MAX_ABS_EXPONENT,
  minE: -MAX_ABS_EXPONENT,
});

export interface ParsedBigDecimal {
  /** 放大 `10^scale` 后的带符号精确整数值。 */
  readonly unscaled: bigint;
  /** 小数位数（`0 <= scale <= MAX_BIG_DECIMAL_SCALE`）。 */
  readonly scale: number;
}

function pow10(exp: number): bigint {
  if (exp <= 0) return 1n;
  return 10n ** BigInt(exp);
}

function decimalToParsed(dec: Decimal, minScale = 0): ParsedBigDecimal | null {
  if (!dec.isFinite()) return null;
  if (dec.isZero()) {
    return { unscaled: 0n, scale: Math.min(MAX_BIG_DECIMAL_SCALE, Math.max(0, minScale)) };
  }
  const dp = dec.decimalPlaces();
  const clampedScale = Math.min(MAX_BIG_DECIMAL_SCALE, Math.max(minScale, dp));
  const rounded = dp > MAX_BIG_DECIMAL_SCALE
    ? dec.toDecimalPlaces(MAX_BIG_DECIMAL_SCALE, Decimal.ROUND_HALF_UP)
    : dec;
  const fixed = rounded.toFixed(clampedScale);
  const negative = fixed.startsWith('-');
  const unsigned = negative ? fixed.slice(1) : fixed;
  const digits = unsigned.replace('.', '').replace(/^0+(?=\d)/u, '') || '0';
  const unscaledAbs = BigInt(digits);
  return {
    unscaled: negative && unscaledAbs !== 0n ? -unscaledAbs : unscaledAbs,
    scale: clampedScale,
  };
}

function parsedToDecimal(parsed: ParsedBigDecimal): Decimal {
  if (parsed.unscaled === 0n) return new HighPrecisionDecimal(0);
  const negative = parsed.unscaled < 0n;
  const absDigits = (negative ? -parsed.unscaled : parsed.unscaled).toString(10);
  if (parsed.scale <= 0) {
    return new HighPrecisionDecimal(`${negative ? '-' : ''}${absDigits}`);
  }
  const padded = absDigits.padStart(parsed.scale + 1, '0');
  const splitIdx = padded.length - parsed.scale;
  const intPart = padded.slice(0, splitIdx) || '0';
  const fracPart = padded.slice(splitIdx);
  return new HighPrecisionDecimal(`${negative ? '-' : ''}${intPart}.${fracPart}`);
}

/**
 * 将十进制字符串（含科学计数法 `1e-7`）、有限数值或 `bigint` 解析为无损 `ParsedBigDecimal`；
 * 非法输入或超出指数安全边界时返回 `null`。
 */
export function parseBigDecimal(input: string | number | bigint | null | undefined): ParsedBigDecimal | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'bigint') {
    return { unscaled: input, scale: 0 };
  }
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    if (Object.is(input, -0) || input === 0) return { unscaled: 0n, scale: 0 };
    return parseBigDecimal(String(input));
  }

  const trimmed = input.trim().replace(/^\u2212/u, '-');
  if (!trimmed || trimmed.length > 256) return null;

  const match = DECIMAL_SYNTAX_PATTERN.exec(trimmed);
  if (!match) return null;

  const fracPart = match[3] ?? match[4] ?? '';
  const expRaw = match[5];
  const exp = expRaw !== undefined ? Number.parseInt(expRaw, 10) : 0;
  if (!Number.isFinite(exp) || Math.abs(exp) > MAX_ABS_EXPONENT) return null;

  try {
    const dec = new HighPrecisionDecimal(trimmed);
    if (!dec.isFinite() || Math.abs(dec.e) > MAX_ABS_EXPONENT) return null;
    const targetScale = Math.max(0, Math.min(MAX_BIG_DECIMAL_SCALE, fracPart.length - exp));
    return decimalToParsed(dec, targetScale);
  } catch {
    return null;
  }
}

/**
 * 按指定小数位执行半远离零（Half-Away-From-Zero）精确舍入。
 */
export function roundBigDecimal(parsed: ParsedBigDecimal, targetPrecision: number): ParsedBigDecimal {
  const precision = Math.min(MAX_BIG_DECIMAL_SCALE, Math.max(0, Math.trunc(targetPrecision)));
  if (parsed.scale === precision) return parsed;
  if (parsed.scale < precision) {
    return {
      unscaled: parsed.unscaled * pow10(precision - parsed.scale),
      scale: precision,
    };
  }
  const rounded = parsedToDecimal(parsed).toDecimalPlaces(precision, Decimal.ROUND_HALF_UP);
  return decimalToParsed(rounded, precision) ?? { unscaled: 0n, scale: precision };
}

/**
 * 将 `ParsedBigDecimal` 格式化为规范十进制字符串。
 * - 指定 `fixedPrecision` 时补齐固定小数位；
 * - 未指定时自动裁掉末尾多余小数零（`-0` 归一化为 `"0"`）。
 */
export function formatBigDecimal(parsed: ParsedBigDecimal, fixedPrecision?: number): string {
  const dec = parsedToDecimal(parsed);
  if (fixedPrecision !== undefined && Number.isFinite(fixedPrecision)) {
    const precision = Math.min(MAX_BIG_DECIMAL_SCALE, Math.max(0, Math.trunc(fixedPrecision)));
    const rounded = dec.toDecimalPlaces(precision, Decimal.ROUND_HALF_UP);
    if (rounded.isZero()) {
      return precision > 0 ? `0.${'0'.repeat(precision)}` : '0';
    }
    return rounded.toFixed(precision);
  }
  if (dec.isZero()) return '0';
  return dec.toFixed();
}

/**
 * 任意精度比较：返回值 `-1`（`left < right`）、`0`（相等）、`1`（`left > right`）；任一输入非法时返回 `null`。
 */
export function compareBigDecimal(
  left: string | number | bigint,
  right: string | number | bigint,
): -1 | 0 | 1 | null {
  const parsedLeft = parseBigDecimal(left);
  const parsedRight = parseBigDecimal(right);
  if (!parsedLeft || !parsedRight) return null;
  const cmp = parsedToDecimal(parsedLeft).comparedTo(parsedToDecimal(parsedRight));
  if (cmp < 0) return -1;
  if (cmp > 0) return 1;
  return 0;
}

/**
 * 任意精度十进制加法（支持正负 `delta`），可选 `precision` 固定小数位输出。
 */
export function addBigDecimal(
  base: string | number | bigint,
  delta: string | number | bigint,
  precision?: number,
): string | null {
  const parsedBase = parseBigDecimal(base);
  const parsedDelta = parseBigDecimal(delta);
  if (!parsedBase || !parsedDelta) return null;
  const sum = parsedToDecimal(parsedBase).plus(parsedToDecimal(parsedDelta));
  const parsedSum = decimalToParsed(sum, Math.max(parsedBase.scale, parsedDelta.scale));
  return parsedSum ? formatBigDecimal(parsedSum, precision) : null;
}

/**
 * 将十进制字符串按给定 `[min, max]` 精确截断，全程不经过 `Number`。
 */
export function clampBigDecimal(
  value: string | number | bigint,
  min?: string | number | bigint | null,
  max?: string | number | bigint | null,
  precision?: number,
): string | null {
  const parsedVal = parseBigDecimal(value);
  if (!parsedVal) return null;
  let current = parsedToDecimal(parsedVal);
  let targetScale = parsedVal.scale;

  if (min !== undefined && min !== null) {
    const parsedMin = parseBigDecimal(min);
    if (parsedMin) {
      const minDec = parsedToDecimal(parsedMin);
      if (current.lessThan(minDec)) {
        current = minDec;
        targetScale = parsedMin.scale;
      }
    }
  }
  if (max !== undefined && max !== null) {
    const parsedMax = parseBigDecimal(max);
    if (parsedMax) {
      const maxDec = parsedToDecimal(parsedMax);
      if (current.greaterThan(maxDec)) {
        current = maxDec;
        targetScale = parsedMax.scale;
      }
    }
  }
  const clamped = decimalToParsed(current, targetScale);
  return clamped ? formatBigDecimal(clamped, precision) : null;
}

export interface StepBigDecimalOptions {
  readonly min?: string | number | bigint | undefined;
  readonly max?: string | number | bigint | undefined;
  readonly precision?: number | undefined;
}

/**
 * 执行一次无损步进（`base + direction * step`）并应用 `[min, max]` 边界截断与可选精度格式化。
 */
export function stepBigDecimal(
  base: string | number | bigint,
  step: string | number | bigint,
  direction: 1 | -1 = 1,
  options: StepBigDecimalOptions = {},
): string | null {
  const parsedBase = parseBigDecimal(base);
  const parsedStep = parseBigDecimal(step);
  if (!parsedBase || !parsedStep || parsedStep.unscaled <= 0n) return null;
  const stepDec = parsedToDecimal(parsedStep);
  const next = direction === -1
    ? parsedToDecimal(parsedBase).minus(stepDec)
    : parsedToDecimal(parsedBase).plus(stepDec);
  const parsedNext = decimalToParsed(next, Math.max(parsedBase.scale, parsedStep.scale));
  if (!parsedNext) return null;
  return clampBigDecimal(formatBigDecimal(parsedNext), options.min, options.max, options.precision);
}

/**
 * 无损执行百分比乘以 100 或除以 100 标度变换（供 `mode="percent"` + `scale="1"` 的 `stringMode` 使用）。
 */
export function scaleBigDecimalBy100(
  value: string | number | bigint,
  direction: 'mul100' | 'div100',
  precision?: number,
): string | null {
  const parsed = parseBigDecimal(value);
  if (!parsed) return null;
  const dec = parsedToDecimal(parsed);
  const scaled = direction === 'mul100' ? dec.times(100) : dec.dividedBy(100);
  const nextScale = direction === 'mul100' ? Math.max(0, parsed.scale - 2) : Math.min(MAX_BIG_DECIMAL_SCALE, parsed.scale + 2);
  const parsedScaled = decimalToParsed(scaled, nextScale);
  return parsedScaled ? formatBigDecimal(parsedScaled, precision) : null;
}
