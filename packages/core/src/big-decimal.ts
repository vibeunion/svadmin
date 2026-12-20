/**
 * `@svadmin/core/big-decimal` — 零第三方依赖、基于原生 `BigInt` 的任意精度十进制字符串算术引擎。
 *
 * 专为金融级高精金额、量化费率（18~36 位小数）及 64/128 位雪花 ID（超出 `Number.MAX_SAFE_INTEGER` $2^{53}-1$）
 * 的 `InputNumber` / `NumericInput` `stringMode` 步进、舍入与上下界截断设计，彻底消除 IEEE-754 浮点误差。
 */

const MAX_BIG_DECIMAL_SCALE = 64;
const DECIMAL_PATTERN = /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/u;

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

/**
 * 将十进制字符串、有限数值或 `bigint` 解析为无损 `ParsedBigDecimal`；非法输入返回 `null`。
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

  const match = DECIMAL_PATTERN.exec(trimmed);
  if (!match) return null;

  const signChar = match[1];
  const intPart = match[2] ?? '0';
  const fracPart = match[3] ?? match[4] ?? '';
  const expRaw = match[5];
  const exp = expRaw !== undefined ? Number.parseInt(expRaw, 10) : 0;
  if (!Number.isFinite(exp) || Math.abs(exp) > MAX_BIG_DECIMAL_SCALE * 2) return null;

  const rawDigits = `${intPart}${fracPart}`.replace(/^0+(?=\d)/u, '') || '0';
  let scale = fracPart.length - exp;
  let unscaled = BigInt(rawDigits);

  if (scale < 0) {
    unscaled *= pow10(-scale);
    scale = 0;
  } else if (scale > MAX_BIG_DECIMAL_SCALE) {
    const drop = scale - MAX_BIG_DECIMAL_SCALE;
    const divisor = pow10(drop);
    const half = divisor / 2n;
    unscaled = (unscaled + half) / divisor;
    scale = MAX_BIG_DECIMAL_SCALE;
  }

  if (signChar === '-' && unscaled !== 0n) {
    unscaled = -unscaled;
  }

  return { unscaled, scale };
}

function alignBigDecimals(
  left: ParsedBigDecimal,
  right: ParsedBigDecimal,
): { readonly a: bigint; readonly b: bigint; readonly scale: number } {
  const scale = Math.max(left.scale, right.scale);
  const a = left.scale < scale ? left.unscaled * pow10(scale - left.scale) : left.unscaled;
  const b = right.scale < scale ? right.unscaled * pow10(scale - right.scale) : right.unscaled;
  return { a, b, scale };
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
  const drop = parsed.scale - precision;
  const divisor = pow10(drop);
  const half = divisor / 2n;
  const negative = parsed.unscaled < 0n;
  const absVal = negative ? -parsed.unscaled : parsed.unscaled;
  const roundedAbs = (absVal + half) / divisor;
  return {
    unscaled: negative && roundedAbs !== 0n ? -roundedAbs : roundedAbs,
    scale: precision,
  };
}

/**
 * 将 `ParsedBigDecimal` 格式化为规范十进制字符串。
 * - 指定 `fixedPrecision` 时补齐固定小数位；
 * - 未指定时自动裁掉末尾多余小数零（`-0` 归一化为 `"0"`）。
 */
export function formatBigDecimal(parsed: ParsedBigDecimal, fixedPrecision?: number): string {
  const normalized =
    fixedPrecision !== undefined && Number.isFinite(fixedPrecision)
      ? roundBigDecimal(parsed, fixedPrecision)
      : parsed;

  if (normalized.unscaled === 0n) {
    if (fixedPrecision !== undefined && fixedPrecision > 0) {
      return `0.${'0'.repeat(Math.min(MAX_BIG_DECIMAL_SCALE, Math.trunc(fixedPrecision)))}`;
    }
    return '0';
  }

  const negative = normalized.unscaled < 0n;
  const absDigits = (negative ? -normalized.unscaled : normalized.unscaled).toString(10);
  if (normalized.scale === 0) {
    return `${negative ? '-' : ''}${absDigits}`;
  }

  const padded = absDigits.padStart(normalized.scale + 1, '0');
  const splitIdx = padded.length - normalized.scale;
  const intStr = padded.slice(0, splitIdx) || '0';
  const rawFrac = padded.slice(splitIdx);
  const fracStr = fixedPrecision !== undefined ? rawFrac : rawFrac.replace(/0+$/u, '');

  return fracStr.length > 0
    ? `${negative ? '-' : ''}${intStr}.${fracStr}`
    : `${negative ? '-' : ''}${intStr}`;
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
  const { a, b } = alignBigDecimals(parsedLeft, parsedRight);
  if (a < b) return -1;
  if (a > b) return 1;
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
  const { a, b, scale } = alignBigDecimals(parsedBase, parsedDelta);
  return formatBigDecimal({ unscaled: a + b, scale }, precision);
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
  let current = parseBigDecimal(value);
  if (!current) return null;
  const parsedMin = min !== undefined && min !== null ? parseBigDecimal(min) : null;
  const parsedMax = max !== undefined && max !== null ? parseBigDecimal(max) : null;

  if (parsedMin) {
    const { a, b } = alignBigDecimals(current, parsedMin);
    if (a < b) current = parsedMin;
  }
  if (parsedMax) {
    const { a, b } = alignBigDecimals(current, parsedMax);
    if (a > b) current = parsedMax;
  }
  return formatBigDecimal(current, precision);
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
  const signedStep: ParsedBigDecimal = {
    unscaled: direction === -1 ? -parsedStep.unscaled : parsedStep.unscaled,
    scale: parsedStep.scale,
  };
  const { a, b, scale } = alignBigDecimals(parsedBase, signedStep);
  const stepped = formatBigDecimal({ unscaled: a + b, scale });
  return clampBigDecimal(stepped, options.min, options.max, options.precision);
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
  if (direction === 'mul100') {
    if (parsed.scale >= 2) {
      return formatBigDecimal({ unscaled: parsed.unscaled, scale: parsed.scale - 2 }, precision);
    }
    return formatBigDecimal(
      { unscaled: parsed.unscaled * pow10(2 - parsed.scale), scale: 0 },
      precision,
    );
  }
  return formatBigDecimal({ unscaled: parsed.unscaled, scale: parsed.scale + 2 }, precision);
}
