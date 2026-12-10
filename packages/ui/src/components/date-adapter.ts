/**
 * Lightweight optional date adapter contract for `DatePicker` / `DateRangeInput`.
 *
 * Defaults to a zero-dependency ISO-8601 implementation. Host apps requiring
 * dayjs, lunar calendars, fiscal weeks, or custom localized parsing can call
 * `registerDateAdapter(adapter)` once at startup without pulling external date
 * libraries into `@svadmin/ui`.
 */

export interface DateAdapter {
  /** Parse a user-entered string into an ISO date (`YYYY-MM-DD`) or datetime (`YYYY-MM-DD HH:mm:ss`), or `null` if invalid. */
  parse: (input: string, format?: string) => string | null;
  /** Format an ISO date/datetime string according to an optional format pattern. */
  format: (iso: string, format?: string) => string;
  /** Validate whether a string represents a valid date in this adapter. */
  isValid?: ((input: string) => boolean) | undefined;
  /** Optional custom week-start day (0 = Sun, 1 = Mon, 6 = Sat) for a locale. */
  getWeekStartsOn?: ((locale?: string) => 0 | 1 | 6) | undefined;
  /** Optional custom ISO/fiscal week number calculation. */
  getWeekNumber?: ((isoDate: string) => number) | undefined;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;

export const DEFAULT_ISO_DATE_ADAPTER: DateAdapter = Object.freeze({
  parse(input: string): string | null {
    const trimmed = input.trim();
    if (!trimmed) return null;
    const slashNormalized = trimmed.replace(/\//g, '-');
    const match = ISO_DATE_RE.exec(slashNormalized);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const probe = new Date(Date.UTC(year, month - 1, day));
    if (
      probe.getUTCFullYear() !== year
      || probe.getUTCMonth() !== month - 1
      || probe.getUTCDate() !== day
    ) {
      return null;
    }
    const base = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (match[4] && match[5]) {
      const hh = Number(match[4]);
      const mm = Number(match[5]);
      const ss = match[6] ? Number(match[6]) : 0;
      if (hh > 23 || mm > 59 || ss > 59) return null;
      return match[6] ? `${base} ${match[4]}:${match[5]}:${match[6]}` : `${base} ${match[4]}:${match[5]}`;
    }
    return base;
  },
  format(iso: string, format?: string): string {
    if (!iso || !format) return iso;
    const match = ISO_DATE_RE.exec(iso.trim());
    if (!match) return iso;
    return format
      .replaceAll('YYYY', match[1] ?? '')
      .replaceAll('MM', match[2] ?? '')
      .replaceAll('DD', match[3] ?? '')
      .replaceAll('HH', match[4] ?? '00')
      .replaceAll('mm', match[5] ?? '00')
      .replaceAll('ss', match[6] ?? '00');
  },
  isValid(input: string): boolean {
    return DEFAULT_ISO_DATE_ADAPTER.parse(input) !== null;
  },
});

let activeDateAdapter: DateAdapter = DEFAULT_ISO_DATE_ADAPTER;

export function registerDateAdapter(adapter: DateAdapter): void {
  activeDateAdapter = adapter;
}

export function getDateAdapter(): DateAdapter {
  return activeDateAdapter;
}

export function resetDateAdapter(): void {
  activeDateAdapter = DEFAULT_ISO_DATE_ADAPTER;
}
