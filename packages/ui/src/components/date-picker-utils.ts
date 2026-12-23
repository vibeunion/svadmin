import { DEFAULT_ISO_DATE_ADAPTER, getDateAdapter } from './date-adapter.js';

export interface DatePreset {
  label: string;
  value: string | (() => string);
}

/** 解析快捷预设值；支持惰性函数，在悬浮预览与点击时按需求值。 */
export function resolveDatePresetValue(preset: DatePreset): string {
  return typeof preset.value === 'function' ? preset.value() : preset.value;
}

export function resolveDatePresetPreviewKey(
  previewIso: string | null,
  viewMode: 'day' | 'month' | 'year' | 'quarter',
): string | null {
  if (!previewIso) return null;
  if (viewMode === 'month') return previewIso.slice(0, 7);
  if (viewMode === 'year') return previewIso.slice(0, 4);
  if (viewMode === 'quarter') {
    const quarterMatch = /^(\d{4})-Q([1-4])/i.exec(previewIso);
    if (quarterMatch) return `${quarterMatch[1]}-Q${quarterMatch[2]}`;
    const monthMatch = /^(\d{4})-(\d{2})/.exec(previewIso);
    if (!monthMatch || !monthMatch[1] || !monthMatch[2]) return null;
    return `${monthMatch[1]}-Q${Math.floor((Number(monthMatch[2]) - 1) / 3) + 1}`;
  }
  return previewIso.slice(0, 10);
}

export interface CalendarDayCell {
  date: Date;
  iso: string;
  day: number;
  outside: boolean;
  today: boolean;
  disabled: boolean;
}

export interface CalendarWeekRow {
  weekNumber: number;
  weekKey: string;
  days: CalendarDayCell[];
}

export interface DisabledDateContext {
  readonly from?: string | null | undefined;
  readonly anchorDate?: string | null | undefined;
  readonly selectingType?: 'start' | 'end' | undefined;
  readonly timeZone?: string | undefined;
}

export interface CalendarDateBounds {
  min?: string | undefined;
  max?: string | undefined;
  disabledDate?: ((iso: string, info?: DisabledDateContext) => boolean) | undefined;
  from?: string | null | undefined;
  selectingType?: 'start' | 'end' | undefined;
  timeZone?: string | undefined;
  weekStartsOn?: 0 | 1 | 6 | undefined;
}

/** Resolve locale convention first day of week: 6 = Saturday (Arabic), 0 = Sunday (US/CA/JP/TW/HE), 1 = Monday (ISO/CN/EU). */
export function getDefaultWeekStartsOn(locale: string): 0 | 1 | 6 {
  const customStart = getDateAdapter().getWeekStartsOn?.(locale);
  if (customStart === 0 || customStart === 1 || customStart === 6) return customStart;
  const normalized = locale.trim().toLowerCase();
  if (!normalized) return 0;
  if (normalized === 'ar' || normalized.startsWith('ar-')) return 6;
  if (
    normalized === 'en'
    || normalized === 'en-us'
    || normalized === 'en-ca'
    || normalized === 'ja'
    || normalized.startsWith('ja-')
    || normalized === 'zh-tw'
    || normalized === 'zh-hk'
    || normalized === 'zh-mo'
    || normalized === 'he'
    || normalized.startsWith('he-')
  ) {
    return 0;
  }
  return 1;
}

export function pad2(input: number): string {
  return String(input).padStart(2, '0');
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** 获取指定 IANA 时区下的当前公历日期与时间。 */
export function formatNowInTimeZone(
  timeZone?: string,
  showSecond = false,
  now: Date = new Date(),
): { readonly dateIso: string; readonly timeStr: string } {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(now);
      const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
      const yyyy = get('year');
      const mm = get('month');
      const dd = get('day');
      const hh = get('hour');
      const min = get('minute');
      const ss = get('second');
      if (yyyy && mm && dd) {
        return {
          dateIso: `${yyyy}-${mm}-${dd}`,
          timeStr: showSecond ? `${hh || '00'}:${min || '00'}:${ss || '00'}` : `${hh || '00'}:${min || '00'}`,
        };
      }
    } catch {
      // 非法时区标识符回退至本地时间
    }
  }
  const hh = pad2(now.getHours());
  const min = pad2(now.getMinutes());
  const ss = pad2(now.getSeconds());
  return {
    dateIso: toIsoDate(now),
    timeStr: showSecond ? `${hh}:${min}:${ss}` : `${hh}:${min}`,
  };
}

export function getTodayIsoInTimeZone(timeZone?: string, now: Date = new Date()): string {
  return formatNowInTimeZone(timeZone, false, now).dateIso;
}

export function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

/** 计算给定日期所在的 ISO 8601 周年份与周次（`YYYY-Www`）。 */
export function getIsoWeekInfo(date: Date): { isoYear: number; week: number; key: string } {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const isoYear = utc.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return { isoYear, week, key: `${isoYear}-W${pad2(week)}` };
}

/** 将 `YYYY-Www` 解析为对应 ISO 周的周一本地日期。 */
export function parseIsoWeek(input: string): Date | undefined {
  const match = /^(\d{4})-W(\d{2})$/i.exec(input.trim());
  if (!match) return undefined;
  const year = Number(match[1]);
  const week = Number(match[2]);
  if (!Number.isInteger(year) || !Number.isInteger(week) || week < 1 || week > 53) return undefined;
  const jan4 = new Date(year, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const week1Monday = new Date(year, 0, 4 - (jan4Day - 1));
  const target = new Date(week1Monday);
  target.setDate(week1Monday.getDate() + (week - 1) * 7);
  return Number.isNaN(target.getTime()) ? undefined : target;
}

function buildDisabledDateInfo(bounds?: CalendarDateBounds): DisabledDateContext | undefined {
  if (
    !bounds ||
    (bounds.from === undefined && bounds.timeZone === undefined && bounds.selectingType === undefined)
  ) {
    return undefined;
  }
  return {
    ...(bounds.from !== undefined ? { from: bounds.from, anchorDate: bounds.from } : {}),
    ...(bounds.selectingType !== undefined ? { selectingType: bounds.selectingType } : {}),
    ...(bounds.timeZone !== undefined ? { timeZone: bounds.timeZone } : {}),
  };
}

export function isIsoDateDisabled(iso: string, bounds?: CalendarDateBounds): boolean {
  if (!bounds) return false;
  const minDay = bounds.min ? bounds.min.slice(0, 10) : undefined;
  const maxDay = bounds.max ? bounds.max.slice(0, 10) : undefined;
  if (minDay && iso < minDay) return true;
  if (maxDay && iso > maxDay) return true;
  return Boolean(bounds.disabledDate?.(iso, buildDisabledDateInfo(bounds)));
}

export function buildCalendarDays(year: number, month: number, bounds?: CalendarDateBounds): CalendarDayCell[] {
  const first = new Date(year, month, 1);
  const startDay = bounds?.weekStartsOn ?? 1;
  const offset = (first.getDay() - startDay + 7) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  const todayIso = getTodayIsoInTimeZone(bounds?.timeZone);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const iso = toIsoDate(date);
    return {
      date,
      iso,
      day: date.getDate(),
      outside: date.getMonth() !== month,
      today: iso === todayIso,
      disabled: isIsoDateDisabled(iso, bounds),
    };
  });
}

export function buildCalendarWeeks(year: number, month: number, bounds?: CalendarDateBounds): CalendarWeekRow[] {
  const days = buildCalendarDays(year, month, bounds);
  const weeks: CalendarWeekRow[] = [];
  for (let i = 0; i < days.length; i += 7) {
    const slice = days.slice(i, i + 7);
    const anchor = slice[3]?.date ?? slice[0]?.date ?? new Date(year, month, 1);
    const info = getIsoWeekInfo(anchor);
    weeks.push({ weekNumber: info.week, weekKey: info.key, days: slice });
  }
  return weeks;
}

export function normalizeDateRange(firstIso: string, secondIso: string): [string, string] {
  return firstIso <= secondIso ? [firstIso, secondIso] : [secondIso, firstIso];
}

export function isDateInRange(
  iso: string,
  startIso: string | null | undefined,
  endIso: string | null | undefined,
): { inRange: boolean; isStart: boolean; isEnd: boolean } {
  if (!startIso && !endIso) return { inRange: false, isStart: false, isEnd: false };
  const s = startIso ?? endIso ?? '';
  const e = endIso ?? startIso ?? '';
  const [lo, hi] = normalizeDateRange(s, e);
  return {
    inRange: iso >= lo && iso <= hi,
    isStart: iso === lo,
    isEnd: iso === hi,
  };
}

export function formatDisplayDate(iso: string | null | undefined, format?: string): string {
  if (!iso) return '';
  const adapter = getDateAdapter();
  if (adapter !== DEFAULT_ISO_DATE_ADAPTER) {
    return adapter.format(iso, format);
  }
  if (!format) return iso;
  const [datePart = '', timePart = ''] = iso.split('T');
  const [yyyy = '', mm = '', dd = ''] = datePart.split('-');
  const [hh = '00', min = '00', ss = '00'] = timePart.split(':');
  if (!yyyy || !mm || !dd) return iso;
  return format
    .replace(/YYYY/g, yyyy)
    .replace(/MM/g, mm)
    .replace(/DD/g, dd)
    .replace(/HH/g, hh.slice(0, 2))
    .replace(/mm/g, min.slice(0, 2))
    .replace(/ss/g, ss.slice(0, 2));
}

export function parseFormattedDate(input: string, format?: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const adapter = getDateAdapter();
  if (adapter !== DEFAULT_ISO_DATE_ADAPTER) {
    return adapter.parse(trimmed, format);
  }
  if (/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?)?$/.test(trimmed)) return trimmed;
  const slashMatch = /^(\d{4})[/.](\d{1,2})[/.](\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(trimmed);
  if (slashMatch) {
    const [, y, m, d, h, min, s] = slashMatch;
    const base = `${y}-${pad2(Number(m))}-${pad2(Number(d))}`;
    return h && min ? `${base}T${pad2(Number(h))}:${min}${s ? `:${s}` : ''}` : base;
  }
  if (format) {
    const tokenOrder = [...format.matchAll(/(YYYY|MM|DD|HH|mm|ss)/g)].map((m) => m[1]);
    const nums = trimmed.match(/\d+/g) ?? [];
    if (tokenOrder.length >= 3 && nums.length >= 3) {
      const map: Record<string, string> = {};
      tokenOrder.forEach((tok, idx) => {
        if (tok && nums[idx] !== undefined) map[tok] = nums[idx];
      });
      if (map['YYYY'] && map['MM'] && map['DD']) {
        const dateIso = `${map['YYYY'].padStart(4, '0')}-${pad2(Number(map['MM']))}-${pad2(Number(map['DD']))}`;
        if (map['HH'] && map['mm']) {
          return `${dateIso}T${pad2(Number(map['HH']))}:${pad2(Number(map['mm']))}${map['ss'] ? `:${pad2(Number(map['ss']))}` : ''}`;
        }
        return dateIso;
      }
    }
  }
  return null;
}

export function weekdayLabelsFromStart(locale: string, dayStartOfWeek: 0 | 1 | 6 = 1): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  // 2024-01-07 是星期日
  return Array.from({ length: 7 }, (_, i) =>
    formatter.format(new Date(2024, 0, 7 + ((i + dayStartOfWeek) % 7), 12)),
  );
}

export interface DatePickerShowTimeConfig {
  format?: string | undefined;
  showSecond?: boolean | undefined;
  use12Hours?: boolean | undefined;
  defaultValue?: string | undefined;
}

export interface DatePickerDisabledTimeResult {
  disabledHours?: (() => number[]) | undefined;
  disabledMinutes?: ((selectedHour: number) => number[]) | undefined;
  disabledSeconds?: ((selectedHour: number, selectedMinute: number) => number[]) | undefined;
}

export function resolveShowTimeConfig(
  showTime: boolean | DatePickerShowTimeConfig | undefined,
): { enabled: boolean; showSecond: boolean; use12Hours: boolean; defaultTime: string } {
  if (!showTime) return { enabled: false, showSecond: false, use12Hours: false, defaultTime: '00:00' };
  if (showTime === true) return { enabled: true, showSecond: false, use12Hours: false, defaultTime: '00:00' };
  const showSec = showTime.showSecond ?? Boolean(showTime.format?.includes('s'));
  return {
    enabled: true,
    showSecond: showSec,
    use12Hours: showTime.use12Hours ?? false,
    defaultTime: showTime.defaultValue ?? (showSec ? '00:00:00' : '00:00'),
  };
}

export function resolveDisabledTimeForDate(
  disabledTime: ((date: Date) => DatePickerDisabledTimeResult) | undefined,
  draftDate: string | null,
  viewDate: Date,
): DatePickerDisabledTimeResult {
  if (!disabledTime) return {};
  const target = draftDate ? new Date(`${draftDate}T00:00:00`) : viewDate;
  return disabledTime(Number.isNaN(target.getTime()) ? viewDate : target);
}

export function resolveNextDayGridDate(
  currentIso: string,
  viewDate: Date,
  key: string,
  shiftKey: boolean,
): Date | null {
  const parts = currentIso.split('-').map(Number);
  const y = parts[0] ?? viewDate.getFullYear();
  const m = (parts[1] ?? viewDate.getMonth() + 1) - 1;
  const d = parts[2] ?? 1;
  if (key === 'ArrowLeft') return new Date(y, m, d - 1, 12);
  if (key === 'ArrowRight') return new Date(y, m, d + 1, 12);
  if (key === 'ArrowUp') return new Date(y, m, d - 7, 12);
  if (key === 'ArrowDown') return new Date(y, m, d + 7, 12);
  if (key === 'PageUp') return shiftKey ? new Date(y - 1, m, d, 12) : new Date(y, m - 1, d, 12);
  if (key === 'PageDown') return shiftKey ? new Date(y + 1, m, d, 12) : new Date(y, m + 1, d, 12);
  if (key === 'Home') return new Date(viewDate.getFullYear(), viewDate.getMonth(), 1, 12);
  if (key === 'End') return new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0, 12);
  return null;
}

export function resolveNextSubGridIndex(
  currentIndex: number,
  length: number,
  cols: number,
  key: string,
): number | null {
  if (currentIndex < 0 || length === 0) return null;
  if (key === 'ArrowLeft') return Math.max(0, currentIndex - 1);
  if (key === 'ArrowRight') return Math.min(length - 1, currentIndex + 1);
  if (key === 'ArrowUp') return Math.max(0, currentIndex - cols);
  if (key === 'ArrowDown') return Math.min(length - 1, currentIndex + cols);
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  return null;
}

export function initialPickerViewDate(input: string | null | undefined): Date {
  if (!input) return new Date();
  const weekMonday = parseIsoWeek(input);
  if (weekMonday) return weekMonday;
  const qMatch = /^(\d{4})-Q([1-4])$/i.exec(input.trim());
  if (qMatch) {
    return new Date(Number(qMatch[1]), (Number(qMatch[2]) - 1) * 3, 1);
  }
  const parsed = new Date(input.length === 4 ? `${input}-01-01` : input.length === 7 ? `${input}-01` : input);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function isRangeUnitDisabled(
  startIso: string,
  endIso: string,
  unitKey: string,
  bounds?: CalendarDateBounds,
): boolean {
  const minDay = bounds?.min ? bounds.min.slice(0, 10) : undefined;
  const maxDay = bounds?.max ? bounds.max.slice(0, 10) : undefined;
  if (minDay && endIso < minDay) return true;
  if (maxDay && startIso > maxDay) return true;
  if (bounds?.disabledDate) {
    const info = buildDisabledDateInfo(bounds);
    return Boolean(
      bounds.disabledDate(unitKey, info)
      || (bounds.disabledDate(startIso, info) && bounds.disabledDate(endIso, info)),
    );
  }
  return false;
}

export function buildPickerMonths(
  year: number,
  activeValue: string | null | undefined,
  formatMonthLabel: (year: number, monthIndex: number) => string,
  bounds?: CalendarDateBounds,
) {
  return Array.from({ length: 12 }, (_, month) => {
    const key = `${year}-${pad2(month + 1)}`;
    const lastDay = new Date(year, month + 1, 0).getDate();
    return {
      month,
      key,
      label: formatMonthLabel(year, month),
      selected: activeValue === key,
      disabled: isRangeUnitDisabled(`${key}-01`, `${key}-${pad2(lastDay)}`, key, bounds),
    };
  });
}

export function buildPickerYears(
  centerYear: number,
  activeValue: string | null | undefined,
  bounds?: CalendarDateBounds,
) {
  const start = Math.floor(centerYear / 12) * 12;
  return Array.from({ length: 12 }, (_, index) => {
    const year = start + index;
    const key = String(year);
    return {
      year,
      key,
      selected: activeValue === key,
      disabled: isRangeUnitDisabled(`${key}-01-01`, `${key}-12-31`, key, bounds),
    };
  });
}

export function buildPickerQuarters(
  year: number,
  activeValue: string | null | undefined,
  bounds?: CalendarDateBounds,
) {
  return Array.from({ length: 4 }, (_, index) => {
    const key = `${year}-Q${index + 1}`;
    const startMonth = index * 3 + 1;
    const endMonth = startMonth + 2;
    const lastDay = new Date(year, endMonth, 0).getDate();
    return {
      index,
      key,
      label: `Q${index + 1}`,
      selected: activeValue === key,
      disabled: isRangeUnitDisabled(`${year}-${pad2(startMonth)}-01`, `${year}-${pad2(endMonth)}-${pad2(lastDay)}`, key, bounds),
    };
  });
}
