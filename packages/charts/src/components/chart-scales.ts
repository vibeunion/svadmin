import {
  scaleBand,
  scaleLinear,
  scaleLog,
  scalePoint,
  scaleSqrt,
  scaleTime,
  type ScaleBand,
  type ScaleLinear,
  type ScaleLogarithmic,
  type ScalePoint,
  type ScalePower,
  type ScaleTime,
} from 'd3-scale';
import {
  timeDay,
  timeHour,
  timeMinute,
  timeMonth,
  timeSecond,
  timeSunday,
  timeWeek,
  timeYear,
  type CountableTimeInterval,
} from 'd3-time';

export { scaleBand, scaleLinear, scaleLog, scalePoint, scaleSqrt, scaleTime };
export type {
  ScaleBand,
  ScaleLinear,
  ScaleLogarithmic,
  ScalePoint,
  ScalePower,
  ScaleTime,
};

export interface LinearDomainOptions {
  includeZero?: boolean | undefined;
  paddingRatio?: number | undefined;
  min?: number | undefined;
  max?: number | undefined;
  niceCount?: number | undefined;
}

export interface LinearAxisScaleResult {
  scale: ScaleLinear<number, number>;
  domain: [number, number];
  ticks: number[];
  zero: number;
}

function minMaxFinite(values: readonly number[]): { min: number; max: number; count: number } {
  let min = Infinity;
  let max = -Infinity;
  let count = 0;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (v !== undefined && Number.isFinite(v)) {
      if (v < min) min = v;
      if (v > max) max = v;
      count += 1;
    }
  }
  return count > 0 ? { min, max, count } : { min: 0, max: 1, count: 0 };
}

/**
 * 计算涵盖正负值与零基线的整洁线性域（基于 d3-scale `.nice()`）。
 */
export function computeLinearDomain(
  values: readonly number[],
  options: LinearDomainOptions = {},
): [number, number] {
  const {
    includeZero = true,
    paddingRatio = 0,
    min: rawFixedMin,
    max: rawFixedMax,
    niceCount = 5,
  } = options;

  const safeNice = Number.isFinite(niceCount) ? Math.max(2, Math.trunc(niceCount)) : 5;
  const fixedMin = rawFixedMin !== undefined && Number.isFinite(rawFixedMin) ? rawFixedMin : undefined;
  const fixedMax = rawFixedMax !== undefined && Number.isFinite(rawFixedMax) ? rawFixedMax : undefined;

  if (fixedMin !== undefined && fixedMax !== undefined) {
    const lo = Math.min(fixedMin, fixedMax);
    const hi = Math.max(fixedMin, fixedMax);
    return [lo, hi === lo ? lo + 1 : hi];
  }

  const stats = minMaxFinite(values);
  let lo = stats.min;
  let hi = stats.max;

  if (includeZero) {
    lo = Math.min(0, lo);
    hi = Math.max(0, hi);
  }

  if (fixedMin !== undefined) lo = fixedMin;
  if (fixedMax !== undefined) hi = fixedMax;

  if (lo > hi) {
    if (fixedMin !== undefined && fixedMax === undefined) hi = lo + 1;
    else if (fixedMax !== undefined && fixedMin === undefined) lo = hi - 1;
    else [lo, hi] = [hi, lo];
  }

  if (lo === hi) {
    if (lo === 0) {
      hi = 1;
    } else if (lo > 0) {
      lo = includeZero && fixedMin === undefined ? 0 : lo * 0.9;
      hi = hi * 1.1;
    } else {
      hi = includeZero && fixedMax === undefined ? 0 : hi * 0.9;
      lo = lo * 1.1;
    }
  } else if (paddingRatio > 0 && Number.isFinite(paddingRatio)) {
    const span = hi - lo;
    if (fixedMin === undefined && (!includeZero || lo < 0)) lo -= span * paddingRatio;
    if (fixedMax === undefined && (!includeZero || hi > 0)) hi += span * paddingRatio;
  }

  const s = scaleLinear().domain([lo, hi]).nice(safeNice);
  const [niceLo = lo, niceHi = hi] = s.domain();
  return [niceLo, niceHi];
}

/**
 * 构建带 `.nice()` 刻度及零基线像素坐标的线性比例尺。
 */
export function createLinearAxisScale(
  values: readonly number[],
  range: [number, number],
  options: LinearDomainOptions & { tickCount?: number | undefined } = {},
): LinearAxisScaleResult {
  const rawCount = options.tickCount ?? options.niceCount ?? 5;
  const tickCount = Number.isFinite(rawCount) ? Math.max(2, Math.trunc(rawCount)) : 5;
  const domain = computeLinearDomain(values, { ...options, niceCount: tickCount });
  const scale = scaleLinear().domain(domain).range(range);
  const ticks = scale.ticks(tickCount);
  const zeroDomainVal = Math.max(domain[0], Math.min(domain[1], 0));
  return {
    scale,
    domain,
    ticks: ticks.length > 0 ? ticks : [domain[0], domain[1]],
    zero: scale(zeroDomainVal),
  };
}

/**
 * 基于 `d3-time` 为时间区间生成合适粒度的时间刻度。
 */
export function generateTimeTicks(domain: readonly [Date, Date], count = 6): Date[] {
  const [start, end] = domain;
  if (!(start instanceof Date) || !(end instanceof Date)) return [];
  const startMs = start.getTime();
  const endMs = end.getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return [];
  const lo = startMs <= endMs ? start : end;
  const hi = startMs <= endMs ? end : start;
  if (lo.getTime() === hi.getTime()) return [lo];

  const safeCount = Number.isFinite(count) ? Math.max(2, Math.trunc(count)) : 6;
  const spanMs = Math.max(1, hi.getTime() - lo.getTime());
  const targetStepMs = spanMs / safeCount;

  if (spanMs < 2000) {
    const subSecondTicks = scaleTime().domain([lo, hi]).ticks(safeCount);
    return subSecondTicks.length >= 2 ? subSecondTicks : [lo, hi];
  }

  const intervals: Array<[number, CountableTimeInterval]> = [
    [1000, timeSecond],
    [60_000, timeMinute],
    [3_600_000, timeHour],
    [86_400_000, timeDay],
    [7 * 86_400_000, timeWeek],
    [30 * 86_400_000, timeMonth],
    [365 * 86_400_000, timeYear],
  ];

  let chosen: CountableTimeInterval = timeSecond;
  for (const [unitMs, interval] of intervals) {
    if (targetStepMs >= unitMs * 0.7) {
      chosen = interval;
    }
  }

  const rawTicks = chosen.range(chosen.ceil(lo), new Date(hi.getTime() + 1));
  if (rawTicks.length < 2) {
    const d3Ticks = scaleTime().domain([lo, hi]).ticks(safeCount);
    return d3Ticks.length >= 2 ? d3Ticks : [lo, hi];
  }
  if (rawTicks.length <= safeCount) {
    return rawTicks;
  }
  const stride = Math.ceil(rawTicks.length / safeCount);
  return rawTicks.filter((_, idx) => idx % stride === 0);
}

/**
 * 构建 `d3-scale` `scaleTime` 比例尺与时间刻度。
 */
export function createTimeAxisScale(
  dates: readonly Date[],
  range: [number, number],
  tickCount = 6,
): { scale: ScaleTime<number, number>; domain: [Date, Date]; ticks: Date[] } {
  const safeTickCount = Number.isFinite(tickCount) ? Math.max(2, Math.trunc(tickCount)) : 6;
  let minMs = Infinity;
  let maxMs = -Infinity;
  for (let i = 0; i < dates.length; i += 1) {
    const d = dates[i];
    if (d instanceof Date) {
      const ms = d.getTime();
      if (Number.isFinite(ms)) {
        if (ms < minMs) minMs = ms;
        if (ms > maxMs) maxMs = ms;
      }
    }
  }

  const minDate = Number.isFinite(minMs) ? new Date(minMs) : new Date(0);
  const maxDate = Number.isFinite(maxMs) ? new Date(maxMs) : new Date(minDate.getTime() + 86_400_000);
  const safeMax = maxDate.getTime() === minDate.getTime()
    ? new Date(minDate.getTime() + 86_400_000)
    : maxDate;
  const scale = scaleTime().domain([minDate, safeMax]).range(range).nice(safeTickCount);
  const [d0 = minDate, d1 = safeMax] = scale.domain();
  return {
    scale,
    domain: [d0, d1],
    ticks: generateTimeTicks([d0, d1], safeTickCount),
  };
}

export type YScaleType = 'linear' | 'log';
export type XAxisType = 'category' | 'time' | 'value';

export interface ValueAxisScaleResult {
  scale: (value: number) => number;
  invert: (px: number) => number;
  domain: [number, number];
  ticks: number[];
  zero: number;
}

/**
 * 构建线性或对数 Y 轴比例尺（统一处理 `includeZero`、`yDomain` 覆盖及零基线像素位置）。
 */
export function createValueAxisScale(
  values: readonly number[],
  range: [number, number],
  options: LinearDomainOptions & {
    scaleType?: YScaleType | undefined;
    tickCount?: number | undefined;
  } = {},
): ValueAxisScaleResult {
  const { scaleType = 'linear', tickCount = 5, min, max, includeZero = true, paddingRatio = 0 } = options;
  if (scaleType === 'log') {
    const positives = values.filter((v) => Number.isFinite(v) && v > 0);
    const rawMin = min !== undefined && Number.isFinite(min) && min > 0 ? min : (positives.length > 0 ? Math.min(...positives) : 1);
    const rawMax = max !== undefined && Number.isFinite(max) && max > 0 ? max : (positives.length > 0 ? Math.max(...positives) : 100);
    const lo = Math.max(1e-6, Math.min(rawMin, rawMax));
    const hi = Math.max(lo * 10, Math.max(rawMin, rawMax));
    const logScale = scaleLog().domain([lo, hi]).range(range).nice();
    const [d0 = lo, d1 = hi] = logScale.domain();
    const ticks = logScale.ticks(Math.max(2, Math.trunc(tickCount)));
    const scaleFn = Object.assign(
      (v: number) => logScale(Math.max(d0, Number.isFinite(v) ? v : d0)),
      { invert: (px: number) => logScale.invert(px) },
    );
    return {
      scale: scaleFn,
      invert: (px: number) => logScale.invert(px),
      domain: [d0, d1],
      ticks: ticks.length > 0 ? ticks : [d0, d1],
      zero: range[0],
    };
  }
  const linear = createLinearAxisScale(values, range, { includeZero, paddingRatio, min, max, tickCount });
  const scaleFn = Object.assign(
    (v: number) => linear.scale(Number.isFinite(v) ? v : linear.domain[0]),
    { invert: (px: number) => linear.scale.invert(px) },
  );
  return {
    scale: scaleFn,
    invert: (px: number) => linear.scale.invert(px),
    domain: linear.domain,
    ticks: linear.ticks,
    zero: linear.zero,
  };
}

export interface CartesianXAxisInfo {
  type: XAxisType;
  positionAt: (index: number, label: string, count: number) => number;
  ticks: Array<{ x: number; label: string }>;
}

/**
 * 构建支持 `'category' | 'time' | 'value'` 的通用 X 轴坐标与刻度映射。
 */
export function createCartesianXAxis(
  labels: readonly string[],
  xRange: [number, number],
  options: {
    type?: XAxisType | undefined;
    rtl?: boolean | undefined;
    tickCount?: number | undefined;
    locale?: string | undefined;
    mode?: 'point' | 'band' | undefined;
  } = {},
): CartesianXAxisInfo {
  const { type = 'category', rtl = false, tickCount = 6, locale, mode = 'point' } = options;
  const [rStart, rEnd] = xRange;
  const orderedRange: [number, number] = rtl ? [rEnd, rStart] : [rStart, rEnd];
  const span = orderedRange[1] - orderedRange[0];

  if (type === 'time' && labels.length > 0) {
    const parsed = labels.map((lbl, idx) => {
      const ms = Date.parse(lbl);
      return Number.isFinite(ms) ? new Date(ms) : new Date(idx * 86_400_000);
    });
    const allValid = parsed.every((d) => Number.isFinite(d.getTime()));
    if (allValid && parsed.length > 1) {
      const timeInfo = createTimeAxisScale(parsed, orderedRange, tickCount);
      const fmt = new Intl.DateTimeFormat(locale ?? 'en-US', { month: 'short', day: 'numeric' });
      return {
        type: 'time',
        positionAt: (index: number) => timeInfo.scale(parsed[index] ?? parsed[0] ?? new Date(0)),
        ticks: timeInfo.ticks.map((dt) => ({ x: timeInfo.scale(dt), label: fmt.format(dt) })),
      };
    }
  }

  if (type === 'value' && labels.length > 0) {
    const nums = labels.map((lbl, idx) => {
      const n = Number(lbl);
      return Number.isFinite(n) ? n : idx;
    });
    if (nums.length > 1) {
      const lin = createLinearAxisScale(nums, orderedRange, { includeZero: false, tickCount });
      return {
        type: 'value',
        positionAt: (index: number) => lin.scale(nums[index] ?? index),
        ticks: lin.ticks.map((v) => ({ x: lin.scale(v), label: String(Math.round(v * 100) / 100) })),
      };
    }
  }

  const count = labels.length;
  const posAt = (index: number): number => {
    if (count <= 0) return orderedRange[0] + span / 2;
    if (mode === 'band') {
      const step = span / count;
      return orderedRange[0] + (index + 0.5) * step;
    }
    if (count <= 1) return orderedRange[0] + span / 2;
    return orderedRange[0] + (index / (count - 1)) * span;
  };
  const stride = count <= 16 ? 1 : Math.ceil(count / 8);
  const ticks: Array<{ x: number; label: string }> = [];
  for (let i = 0; i < count; i += stride) {
    ticks.push({ x: posAt(i), label: labels[i] ?? String(i) });
  }
  return {
    type: 'category',
    positionAt: (index: number) => posAt(index),
    ticks,
  };
}

export { timeDay, timeMonth, timeSunday, timeWeek, timeYear };
