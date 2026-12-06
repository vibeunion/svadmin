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

export interface CalendarDateBounds {
  min?: string | undefined;
  max?: string | undefined;
  disabledDate?: ((iso: string) => boolean) | undefined;
  weekStartsOn?: 0 | 1 | undefined;
}

export function pad2(input: number): string {
  return String(input).padStart(2, '0');
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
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

export function isIsoDateDisabled(iso: string, bounds?: CalendarDateBounds): boolean {
  if (!bounds) return false;
  const minDay = bounds.min ? bounds.min.slice(0, 10) : undefined;
  const maxDay = bounds.max ? bounds.max.slice(0, 10) : undefined;
  if (minDay && iso < minDay) return true;
  if (maxDay && iso > maxDay) return true;
  return Boolean(bounds.disabledDate?.(iso));
}

export function buildCalendarDays(year: number, month: number, bounds?: CalendarDateBounds): CalendarDayCell[] {
  const first = new Date(year, month, 1);
  const startDay = bounds?.weekStartsOn ?? 1;
  const offset = (first.getDay() - startDay + 7) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  const todayIso = toIsoDate(new Date());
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

export function weekdayLabelsFromStart(locale: string, dayStartOfWeek: 0 | 1 = 1): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  // 2024-01-07 是星期日，2024-01-01 是星期一
  const baseDay = dayStartOfWeek === 0 ? 7 : 1;
  return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(2024, 0, baseDay + i, 12)));
}
