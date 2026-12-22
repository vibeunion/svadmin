/**
 * 显式 IANA 时区（`timeZone`）UTC <-> 挂钟时间双向转换器与企业财年/滚动业务区间预设生成器。
 * 零第三方日期库依赖，基于原生 `Intl.DateTimeFormat` 精确处理夏令时（DST）与跨时区偏移。
 */
import type { DateRangePreset } from './components/DateRangeInput.svelte';

export interface ZonedCivilParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** 校验给定 IANA 时区标识符是否被当前 JS 运行时支持。 */
export function isValidIanaTimeZone(timeZone: string | undefined): boolean {
  if (!timeZone || !timeZone.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timeZone.trim() }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

/** 提取指定 UTC 毫秒时间戳在目标 IANA 时区下的日历字段。 */
export function extractZonedCivilParts(utcMs: number, timeZone?: string): ZonedCivilParts {
  const date = new Date(utcMs);
  if (!timeZone || !isValidIanaTimeZone(timeZone)) {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
    };
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const lookup = (type: Intl.DateTimeFormatPartTypes, fallback: number): number => {
    const hit = parts.find((p) => p.type === type)?.value;
    const parsed = hit ? Number.parseInt(hit, 10) : Number.NaN;
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  return {
    year: lookup('year', date.getUTCFullYear()),
    month: lookup('month', date.getUTCMonth() + 1),
    day: lookup('day', date.getUTCDate()),
    hour: lookup('hour', 0) % 24,
    minute: lookup('minute', 0),
    second: lookup('second', 0),
  };
}

/** 计算指定 UTC 时间点在目标 IANA 时区相对于 UTC 的分钟偏移（如 `Asia/Shanghai` 返回 `+480`）。 */
export function getTimeZoneOffsetMinutes(utcMs: number, timeZone: string): number {
  const p = extractZonedCivilParts(utcMs, timeZone);
  const asUtcMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const truncatedUtc = Math.floor(utcMs / 1000) * 1000;
  return Math.round((asUtcMs - truncatedUtc) / 60_000);
}

/**
 * 将 UTC ISO 字符串（或毫秒时间戳）转换为目标 IANA 时区下的本地挂钟 ISO 字符串
 * （例如 `'2026-06-15T18:30:00Z'` 在 `'Asia/Shanghai'` 下转为 `'2026-06-16T02:30:00'`）。
 */
export function utcIsoToZonedDateTime(
  utcInput: string | number | Date,
  timeZone: string,
  options?: { dateOnly?: boolean | undefined; includeSeconds?: boolean | undefined; includeOffset?: boolean | undefined },
): string | null {
  const ms =
    utcInput instanceof Date
      ? utcInput.getTime()
      : typeof utcInput === 'number'
        ? utcInput
        : Date.parse(utcInput);
  if (!Number.isFinite(ms)) return null;

  const p = extractZonedCivilParts(ms, timeZone);
  const datePart = `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
  if (options?.dateOnly) return datePart;

  const includeSec = options?.includeSeconds ?? true;
  const timePart = includeSec
    ? `${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`
    : `${pad2(p.hour)}:${pad2(p.minute)}`;

  if (!options?.includeOffset || !isValidIanaTimeZone(timeZone)) {
    return `${datePart}T${timePart}`;
  }

  const offsetMin = getTimeZoneOffsetMinutes(ms, timeZone);
  const sign = offsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(offsetMin);
  const offH = pad2(Math.floor(absMin / 60));
  const offM = pad2(absMin % 60);
  return `${datePart}T${timePart}${sign}${offH}:${offM}`;
}

/**
 * 将目标 IANA 时区下的挂钟日期时间（`'YYYY-MM-DD'` 或 `'YYYY-MM-DDTHH:mm[:ss]'`）
 * 精确反解为标准 UTC ISO 字符串（`'YYYY-MM-DDTHH:mm:ss.000Z'`），两轮迭代收敛夏令时切换边界。
 */
export function zonedDateTimeToUtcIso(zonedCivilIso: string, timeZone: string): string | null {
  const match = zonedCivilIso
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!match) {
    const parsed = Date.parse(zonedCivilIso);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 0;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;
  const second = match[6] !== undefined ? Number(match[6]) : 0;

  const targetWallUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  if (!isValidIanaTimeZone(timeZone)) {
    return new Date(targetWallUtc).toISOString();
  }

  // 两步不动点迭代消除 DST 跳变误差
  let guess = targetWallUtc - getTimeZoneOffsetMinutes(targetWallUtc, timeZone) * 60_000;
  guess = targetWallUtc - getTimeZoneOffsetMinutes(guess, timeZone) * 60_000;
  return new Date(guess).toISOString();
}

export interface BusinessDateRangePresetsOptions {
  /** 锚点参考时间（默认当前时刻，便于单元测试确定性断言） */
  referenceDate?: Date | string | number | undefined;
  /** 计算“今天”与月初/季初边界所使用的 IANA 时区（例如 `'America/New_York'` 或 `'Asia/Singapore'`） */
  timeZone?: string | undefined;
  /** 财年起始月份（1-12，默认 `1` 即自然年；例如 `4` 表示 4 月 1 日开启新财年） */
  fiscalYearStartMonth?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | undefined;
  /** 文案语言（默认 `'en'`，支持 `'zh-CN'` / `'zh'`） */
  locale?: string | undefined;
  /** 输出模式：`'civil-date'` 输出 `YYYY-MM-DD`，`'utc-instant'` 输出带时区对齐起止的 UTC ISO 字符串 */
  outputMode?: 'civil-date' | 'utc-instant' | undefined;
}

function formatCivilYmd(year: number, month1: number, day: number): string {
  const d = new Date(Date.UTC(year, month1 - 1, day));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function addCivilDays(year: number, month1: number, day: number, deltaDays: number): string {
  const d = new Date(Date.UTC(year, month1 - 1, day + deltaDays));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/**
 * 生成企业级业务与财年区间快捷预设（今日、近 7/30/90 天、本月至今 MTD、本财季至今 FQTD、本财年至今 FYTD、上一财季）。
 */
export function createBusinessDateRangePresets(
  options?: BusinessDateRangePresetsOptions,
): DateRangePreset[] {
  const refMs =
    options?.referenceDate instanceof Date
      ? options.referenceDate.getTime()
      : typeof options?.referenceDate === 'number'
        ? options.referenceDate
        : typeof options?.referenceDate === 'string'
          ? Date.parse(options.referenceDate)
          : Date.now();
  const safeMs = Number.isFinite(refMs) ? refMs : Date.now();
  const tz = options?.timeZone;
  const parts = extractZonedCivilParts(safeMs, tz);
  const fyStartMonth = options?.fiscalYearStartMonth ?? 1;
  const isZh = (options?.locale ?? 'en').trim().toLowerCase().startsWith('zh');
  const mode = options?.outputMode ?? 'civil-date';

  const toOutRange = (startYmd: string, endYmd: string): { start: string; end: string } => {
    if (mode === 'utc-instant' && tz && isValidIanaTimeZone(tz)) {
      return {
        start: zonedDateTimeToUtcIso(`${startYmd}T00:00:00`, tz) ?? `${startYmd}T00:00:00.000Z`,
        end: zonedDateTimeToUtcIso(`${endYmd}T23:59:59`, tz) ?? `${endYmd}T23:59:59.000Z`,
      };
    }
    return { start: startYmd, end: endYmd };
  };

  const todayYmd = formatCivilYmd(parts.year, parts.month, parts.day);
  const last7Start = addCivilDays(parts.year, parts.month, parts.day, -6);
  const last30Start = addCivilDays(parts.year, parts.month, parts.day, -29);
  const mtdStart = formatCivilYmd(parts.year, parts.month, 1);

  // 计算当前所属财年与财季（FQ1..FQ4）
  const fyStartYear = parts.month >= fyStartMonth ? parts.year : parts.year - 1;
  const monthsIntoFy = (parts.month - fyStartMonth + 12) % 12;
  const fiscalQuarter = Math.floor(monthsIntoFy / 3) + 1; // 1..4
  const fqStartOffsetMonths = (fiscalQuarter - 1) * 3;
  const fqStartAbsMonth0 = fyStartMonth - 1 + fqStartOffsetMonths;
  const fqStartYear = fyStartYear + Math.floor(fqStartAbsMonth0 / 12);
  const fqStartMonth1 = (fqStartAbsMonth0 % 12) + 1;
  const fqtdStart = formatCivilYmd(fqStartYear, fqStartMonth1, 1);
  const fytdStart = formatCivilYmd(fyStartYear, fyStartMonth, 1);

  // 上一完整财季（Previous Fiscal Quarter）
  const prevFqStartDate = new Date(Date.UTC(fqStartYear, fqStartMonth1 - 1 - 3, 1));
  const prevFqEndDate = new Date(Date.UTC(fqStartYear, fqStartMonth1 - 1, 0));
  const prevFqStart = formatCivilYmd(
    prevFqStartDate.getUTCFullYear(),
    prevFqStartDate.getUTCMonth() + 1,
    prevFqStartDate.getUTCDate(),
  );
  const prevFqEnd = formatCivilYmd(
    prevFqEndDate.getUTCFullYear(),
    prevFqEndDate.getUTCMonth() + 1,
    prevFqEndDate.getUTCDate(),
  );

  const qPrefix = fyStartMonth === 1 ? 'Q' : 'FQ';
  const yLabel = fyStartMonth === 1 ? (isZh ? '本年至今 (YTD)' : 'Year to Date (YTD)') : (isZh ? '本财年至今 (FYTD)' : 'Fiscal YTD (FYTD)');

  return [
    {
      label: isZh ? '今天' : 'Today',
      value: toOutRange(todayYmd, todayYmd),
    },
    {
      label: isZh ? '近 7 天' : 'Last 7 Days',
      value: toOutRange(last7Start, todayYmd),
    },
    {
      label: isZh ? '近 30 天' : 'Last 30 Days',
      value: toOutRange(last30Start, todayYmd),
    },
    {
      label: isZh ? '本月至今 (MTD)' : 'Month to Date (MTD)',
      value: toOutRange(mtdStart, todayYmd),
    },
    {
      label: isZh ? `本季至今 (${qPrefix}${fiscalQuarter})` : `Quarter to Date (${qPrefix}${fiscalQuarter})`,
      value: toOutRange(fqtdStart, todayYmd),
    },
    {
      label: isZh ? '上一季度' : `Previous ${fyStartMonth === 1 ? 'Quarter' : 'Fiscal Quarter'}`,
      value: toOutRange(prevFqStart, prevFqEnd),
    },
    {
      label: yLabel,
      value: toOutRange(fytdStart, todayYmd),
    },
  ];
}
