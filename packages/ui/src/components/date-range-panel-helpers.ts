import {
  civilDateTimeToInstant,
  formatCivilDateTime,
  parseDateTimeInstant,
  type DateTimeDisambiguation,
} from '@svadmin/core/date-time';
import { monthLabel } from './component-messages.js';
import { buildCalendarDays, getTodayIsoInTimeZone, pad2, type DisabledDateContext } from './date-picker-utils.js';

export type RangePanelViewMode = 'day' | 'month' | 'quarter' | 'year';

export interface RangePanelUnit {
  key: string;
  label: string;
  year: number;
  month: number;
  disabled: boolean;
}

export function defaultRangeTimeString(showSecond: boolean): string {
  return showSecond ? '00:00:00' : '00:00';
}

export function extractRangeCivilParts(
  raw: string | null | undefined,
  options: { instantMode: boolean; timeZone?: string | undefined; showSecond: boolean },
): { date: string | null; time: string } {
  const { instantMode, timeZone, showSecond } = options;
  if (!raw) return { date: null, time: defaultRangeTimeString(showSecond) };
  let civil = raw;
  if (instantMode && timeZone) {
    const instant = parseDateTimeInstant(raw);
    civil = instant ? (formatCivilDateTime(instant, timeZone) ?? raw) : raw;
  }
  const [datePart, timePart] = civil.split('T');
  const validUnit = datePart && (
    /^\d{4}-\d{2}-\d{2}$/.test(datePart) ||
    /^\d{4}-\d{2}$/.test(datePart) ||
    /^\d{4}-Q[1-4]$/.test(datePart) ||
    /^\d{4}-W\d{2}$/.test(datePart) ||
    /^\d{4}$/.test(datePart)
  );
  let resolvedTime = defaultRangeTimeString(showSecond);
  if (timePart) {
    const clean = timePart.trim();
    if (showSecond) {
      resolvedTime = clean.length >= 8 ? clean.slice(0, 8) : clean.length === 5 ? `${clean}:00` : defaultRangeTimeString(showSecond);
    } else {
      resolvedTime = clean.slice(0, 5);
    }
  }
  return {
    date: validUnit ? datePart : null,
    time: resolvedTime,
  };
}

export function resolveInitialLeftMonth(
  startRaw: string | null | undefined,
  options: { instantMode: boolean; timeZone?: string | undefined; showSecond: boolean },
): Date {
  const startDate = extractRangeCivilParts(startRaw, options).date;
  if (startDate) {
    const normalized = /^\d{4}$/.test(startDate) ? `${startDate}-01-01` : /^\d{4}-\d{2}$/.test(startDate) ? `${startDate}-01` : startDate;
    const parsed = new Date(`${normalized}T12:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
    }
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function shiftRangeCalendarMonth(
  year: number,
  monthZeroIndexed: number,
  startDay: number,
  options: {
    min?: string | undefined;
    max?: string | undefined;
    disabledDate?: ((iso: string, info?: DisabledDateContext) => boolean) | undefined;
    from?: string | null | undefined;
    timeZone?: string | undefined;
  },
): ReturnType<typeof buildCalendarDays> {
  const rawDays = buildCalendarDays(year, monthZeroIndexed, {
    ...options,
    weekStartsOn: 0,
  });
  if (startDay === 0) return rawDays;
  const firstOfMonth = new Date(year, monthZeroIndexed, 1);
  const offset = ((firstOfMonth.getDay() - startDay) + 7) % 7;
  const gridStart = new Date(year, monthZeroIndexed, 1 - offset);
  const cells: typeof rawDays = [];
  const todayIso = getTodayIsoInTimeZone(options.timeZone);
  const info: DisabledDateContext | undefined =
    options.from !== undefined || options.timeZone !== undefined
      ? {
          ...(options.from !== undefined ? { from: options.from } : {}),
          ...(options.timeZone !== undefined ? { timeZone: options.timeZone } : {}),
        }
      : undefined;
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    const outside = d.getFullYear() !== year || d.getMonth() !== monthZeroIndexed;
    const disabledDay =
      Boolean(options.min && iso < options.min) ||
      Boolean(options.max && iso > options.max) ||
      Boolean(options.disabledDate?.(iso, info));
    cells.push({
      date: d,
      iso,
      day: d.getDate(),
      outside,
      disabled: disabledDay,
      today: iso === todayIso,
    });
  }
  return cells;
}

export function formatRangePaneHeading(date: Date, viewMode: RangePanelViewMode, isZhLocale: boolean): string {
  if (viewMode === 'month' || viewMode === 'quarter') {
    return isZhLocale ? `${date.getFullYear()}年` : String(date.getFullYear());
  }
  if (viewMode === 'year') {
    const start = Math.floor(date.getFullYear() / 12) * 12;
    return `${start} – ${start + 11}`;
  }
  return isZhLocale
    ? `${date.getFullYear()}年${pad2(date.getMonth() + 1)}月`
    : `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function isRangeUnitDisabled(
  unitKey: string,
  options: {
    disabled?: boolean | undefined;
    min?: string | undefined;
    max?: string | undefined;
    disabledDate?: ((date: string, info?: DisabledDateContext) => boolean) | undefined;
    from?: string | null | undefined;
    timeZone?: string | undefined;
  },
): boolean {
  if (options.disabled) return true;
  const minPrefix = options.min ? options.min.slice(0, unitKey.length) : undefined;
  const maxPrefix = options.max ? options.max.slice(0, unitKey.length) : undefined;
  if (minPrefix && unitKey < minPrefix) return true;
  if (maxPrefix && unitKey > maxPrefix) return true;
  const info: DisabledDateContext | undefined =
    options.from !== undefined || options.timeZone !== undefined
      ? {
          ...(options.from !== undefined ? { from: options.from } : {}),
          ...(options.timeZone !== undefined ? { timeZone: options.timeZone } : {}),
        }
      : undefined;
  return Boolean(options.disabledDate?.(unitKey, info));
}

export function buildRangeUnitsForPane(
  baseYear: number,
  viewMode: RangePanelViewMode,
  options: {
    locale: string;
    isZhLocale: boolean;
    disabled?: boolean | undefined;
    min?: string | undefined;
    max?: string | undefined;
    disabledDate?: ((date: string, info?: DisabledDateContext) => boolean) | undefined;
    from?: string | null | undefined;
    timeZone?: string | undefined;
  },
): RangePanelUnit[] {
  const { locale, isZhLocale, ...disabledOpts } = options;
  if (viewMode === 'year') {
    const startYear = Math.floor(baseYear / 12) * 12;
    return Array.from({ length: 12 }, (_, idx) => {
      const year = startYear + idx;
      const key = String(year);
      return {
        key,
        label: isZhLocale ? `${year}年` : key,
        year,
        month: 0,
        disabled: isRangeUnitDisabled(key, disabledOpts),
      };
    });
  }
  if (viewMode === 'quarter') {
    return Array.from({ length: 4 }, (_, idx) => {
      const key = `${baseYear}-Q${idx + 1}`;
      return {
        key,
        label: isZhLocale ? `第${idx + 1}季度` : `Q${idx + 1}`,
        year: baseYear,
        month: idx * 3,
        disabled: isRangeUnitDisabled(key, disabledOpts),
      };
    });
  }
  return Array.from({ length: 12 }, (_, idx) => {
    const key = `${baseYear}-${pad2(idx + 1)}`;
    return {
      key,
      label: monthLabel(locale, baseYear, idx),
      year: baseYear,
      month: idx,
      disabled: isRangeUnitDisabled(key, disabledOpts),
    };
  });
}

export function composeRangePickerValue(
  dateIso: string,
  timeText: string,
  options: {
    withTime: boolean;
    showSecond: boolean;
    instantMode: boolean;
    timeZone?: string | undefined;
    disambiguation: DateTimeDisambiguation;
  },
): string | null {
  if (!options.withTime) return dateIso;
  const civil = `${dateIso}T${timeText || defaultRangeTimeString(options.showSecond)}`;
  if (options.instantMode) {
    if (!options.timeZone) return null;
    const instant = civilDateTimeToInstant(civil, options.timeZone, options.disambiguation);
    return instant === undefined ? null : new Date(instant).toISOString();
  }
  return civil;
}

export function moveRangeGridDayFocus(el: HTMLElement, iso: string, deltaDays: number): void {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return;
  const next = new Date(y, m - 1, d + deltaDays);
  const nextIso = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
  const panel = el.closest('[data-range-panel-root]');
  const target = panel?.querySelector<HTMLButtonElement>(`button[data-day-iso="${nextIso}"]:not([data-outside="true"])`);
  target?.focus();
}

export function resolveRangeDayKeyDelta(key: string): number | null {
  switch (key) {
    case 'ArrowLeft': return -1;
    case 'ArrowRight': return 1;
    case 'ArrowUp': return -7;
    case 'ArrowDown': return 7;
    default: return null;
  }
}
