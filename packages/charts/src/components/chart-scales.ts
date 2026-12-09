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
    min: fixedMin,
    max: fixedMax,
    niceCount = 5,
  } = options;

  const finite = values.filter(Number.isFinite);
  if (fixedMin !== undefined && fixedMax !== undefined) {
    const lo = Math.min(fixedMin, fixedMax);
    const hi = Math.max(fixedMin, fixedMax);
    const s = scaleLinear().domain([lo, hi === lo ? lo + 1 : hi]).nice(Math.max(2, niceCount));
    const d = s.domain();
    return [d[0] ?? lo, d[1] ?? hi];
  }

  let lo = finite.length > 0 ? Math.min(...finite) : 0;
  let hi = finite.length > 0 ? Math.max(...finite) : 1;

  if (includeZero) {
    lo = Math.min(0, lo);
    hi = Math.max(0, hi);
  }

  if (fixedMin !== undefined) lo = fixedMin;
  if (fixedMax !== undefined) hi = fixedMax;

  if (lo === hi) {
    if (lo === 0) {
      hi = 1;
    } else if (lo > 0) {
      lo = includeZero ? 0 : lo * 0.9;
      hi = hi * 1.1;
    } else {
      hi = includeZero ? 0 : hi * 0.9;
      lo = lo * 1.1;
    }
  } else if (paddingRatio > 0) {
    const span = hi - lo;
    if (!includeZero || lo < 0) lo -= span * paddingRatio;
    if (!includeZero || hi > 0) hi += span * paddingRatio;
  }

  const s = scaleLinear().domain([lo, hi]).nice(Math.max(2, niceCount));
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
  const tickCount = Math.max(2, options.tickCount ?? options.niceCount ?? 5);
  const domain = computeLinearDomain(values, { ...options, niceCount: tickCount });
  const scale = scaleLinear().domain(domain).range(range);
  const ticks = scale.ticks(tickCount);
  const zeroDomainVal = Math.max(domain[0], Math.min(domain[1], 0));
  return {
    scale,
    domain,
    ticks,
    zero: scale(zeroDomainVal),
  };
}

/**
 * 基于 `d3-time` 为时间区间生成合适粒度的时间刻度。
 */
export function generateTimeTicks(domain: readonly [Date, Date], count = 6): Date[] {
  const [start, end] = domain;
  const startMs = start.getTime();
  const endMs = end.getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return [];
  const lo = startMs <= endMs ? start : end;
  const hi = startMs <= endMs ? end : start;
  const spanMs = Math.max(1, hi.getTime() - lo.getTime());
  const safeCount = Math.max(2, count);
  const targetStepMs = spanMs / safeCount;

  const intervals: Array<[number, CountableTimeInterval]> = [
    [1000, timeSecond],
    [60_000, timeMinute],
    [3_600_000, timeHour],
    [86_400_000, timeDay],
    [7 * 86_400_000, timeWeek],
    [30 * 86_400_000, timeMonth],
    [365 * 86_400_000, timeYear],
  ];

  let chosen: CountableTimeInterval = timeDay;
  for (const [unitMs, interval] of intervals) {
    if (targetStepMs >= unitMs * 0.7) {
      chosen = interval;
    }
  }

  const rawTicks = chosen.range(chosen.ceil(lo), new Date(hi.getTime() + 1));
  if (rawTicks.length <= safeCount) {
    return rawTicks.length > 0 ? rawTicks : [lo, hi];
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
  const valid = dates.filter((d) => Number.isFinite(d.getTime()));
  const minDate = valid.length > 0 ? new Date(Math.min(...valid.map((d) => d.getTime()))) : new Date();
  const maxDate = valid.length > 0
    ? new Date(Math.max(...valid.map((d) => d.getTime())))
    : new Date(minDate.getTime() + 86_400_000);
  const safeMax = maxDate.getTime() === minDate.getTime()
    ? new Date(minDate.getTime() + 86_400_000)
    : maxDate;
  const scale = scaleTime().domain([minDate, safeMax]).range(range).nice(Math.max(2, tickCount));
  const [d0 = minDate, d1 = safeMax] = scale.domain();
  return {
    scale,
    domain: [d0, d1],
    ticks: generateTimeTicks([d0, d1], tickCount),
  };
}

export { timeDay, timeMonth, timeSunday, timeWeek, timeYear };
