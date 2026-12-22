/**
 * Cross-Timezone Lock (`timezone` / `utcOffset` Precedence, Zone Badge, Canonical UTC Epoch / ISO-8601
 * Conversion) and First-Click `anchorDate` Dynamic Rolling-Window Guard for `DateRangePanel` &
 * `DateRangePicker` (`@svadmin/ui` — Horizon-10 `h10-5`).
 */

export interface RangeTimezoneLockOptions {
  /** IANA timezone identifier (e.g. `'Asia/Tokyo'`, `'UTC'`, `'America/New_York'`). */
  readonly timezone?: string | undefined;
  /** Alias matching existing `DateRangeInput` camelCase prop. */
  readonly timeZone?: string | undefined;
  /**
   * Explicit UTC offset in minutes (e.g. `540` for `UTC+09:00`, `-300` for `UTC-05:00`), or in hours
   * when `Math.abs(utcOffset) <= 16` (e.g. `9` -> `+540` min). Takes precedence over `timezone` when both are provided.
   */
  readonly utcOffset?: number | undefined;
}

export interface ResolvedRangeTimezoneLock {
  readonly active: boolean;
  /** Normalized offset in minutes relative to UTC (`+540` for `UTC+09:00`). */
  readonly offsetMinutes: number | null;
  /** Formatted offset string (`"+09:00"`, `"-05:00"`, or `"+00:00"`). */
  readonly formattedOffset: string | null;
  /** IANA timezone string when active and not overridden by numeric `utcOffset`. */
  readonly ianaZone: string | undefined;
  /** Compact header badge label (e.g. `"UTC+09:00"` or `"Asia/Tokyo (UTC+09:00)"`). */
  readonly badgeLabel: string | null;
}

export function normalizeUtcOffsetMinutes(rawOffset: number): number {
  if (!Number.isFinite(rawOffset)) return 0;
  const trunc = Math.trunc(rawOffset);
  // Values in [-16, 16] (non-zero multiples or integer hours like 8, 9, -5) represent hours; larger values represent minutes
  const minutes = Math.abs(trunc) <= 16 ? trunc * 60 : trunc;
  return Math.max(-14 * 60, Math.min(14 * 60, minutes));
}

export function formatUtcOffsetString(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(Math.trunc(offsetMinutes));
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}

export function resolveIanaOffsetMinutes(ianaZone: string, referenceEpochMs: number = Date.now()): number | null {
  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: ianaZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const parts = dtf.formatToParts(new Date(referenceEpochMs));
    const map: Record<string, number> = {};
    for (const part of parts) {
      if (part.type !== 'literal') map[part.type] = Number(part.value);
    }
    const asUtc = Date.UTC(
      map['year'] ?? 1970,
      (map['month'] ?? 1) - 1,
      map['day'] ?? 1,
      map['hour'] ?? 0,
      map['minute'] ?? 0,
      map['second'] ?? 0,
    );
    const diffMin = Math.round((asUtc - referenceEpochMs) / 60_000);
    return diffMin;
  } catch {
    return null;
  }
}

/**
 * Resolves `utcOffset` vs `timezone`/`timeZone` (`utcOffset` wins when both are specified).
 */
export function resolveRangeTimezoneLock(
  options: RangeTimezoneLockOptions,
  referenceEpochMs: number = Date.now(),
): ResolvedRangeTimezoneLock {
  if (typeof options.utcOffset === 'number' && Number.isFinite(options.utcOffset)) {
    const mins = normalizeUtcOffsetMinutes(options.utcOffset);
    const fmt = formatUtcOffsetString(mins);
    return {
      active: true,
      offsetMinutes: mins,
      formattedOffset: fmt,
      ianaZone: undefined,
      badgeLabel: `UTC${fmt}`,
    };
  }
  const zone = (options.timezone ?? options.timeZone)?.trim();
  if (!zone) {
    return {
      active: false,
      offsetMinutes: null,
      formattedOffset: null,
      ianaZone: undefined,
      badgeLabel: null,
    };
  }
  if (zone.toUpperCase() === 'UTC' || zone.toUpperCase() === 'GMT') {
    return {
      active: true,
      offsetMinutes: 0,
      formattedOffset: '+00:00',
      ianaZone: 'UTC',
      badgeLabel: 'UTC+00:00',
    };
  }
  const mins = resolveIanaOffsetMinutes(zone, referenceEpochMs);
  const fmt = mins !== null ? formatUtcOffsetString(mins) : null;
  return {
    active: true,
    offsetMinutes: mins,
    formattedOffset: fmt,
    ianaZone: zone,
    badgeLabel: fmt ? `${zone} (UTC${fmt})` : zone,
  };
}

export interface CanonicalZonedInstant {
  readonly epochMs: number;
  readonly isoWithOffset: string;
  readonly utcIso: string;
}

function parseCivilParts(civil: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} | null {
  const m =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?/u.exec(civil.trim());
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    hour: m[4] !== undefined ? Number(m[4]) : 0,
    minute: m[5] !== undefined ? Number(m[5]) : 0,
    second: m[6] !== undefined ? Number(m[6]) : 0,
  };
}

/**
 * Converts a civil date/datetime picked in the locked timezone (`"2026-12-22"` or `"2026-12-22T00:00:00"`)
 * into an unambiguous UTC epoch timestamp and explicit-offset ISO-8601 string, eliminating browser-local drift.
 */
export function convertCivilToZonedInstant(
  civil: string,
  options: RangeTimezoneLockOptions,
  defaultEndOfDay = false,
): CanonicalZonedInstant | null {
  const parts = parseCivilParts(civil);
  if (!parts) return null;
  const hasExplicitTime = /[T\s]\d{2}:\d{2}/u.test(civil);
  const hh = hasExplicitTime ? parts.hour : defaultEndOfDay ? 23 : 0;
  const mm = hasExplicitTime ? parts.minute : defaultEndOfDay ? 59 : 0;
  const ss = hasExplicitTime ? parts.second : defaultEndOfDay ? 59 : 0;

  const naiveUtcMs = Date.UTC(parts.year, parts.month - 1, parts.day, hh, mm, ss);
  const initialLock = resolveRangeTimezoneLock(options, naiveUtcMs);
  let offsetMin = initialLock.offsetMinutes ?? 0;
  let epochMs = naiveUtcMs - offsetMin * 60_000;
  // Re-evaluate once at target instant to handle DST transition boundaries accurately
  if (initialLock.ianaZone && options.utcOffset === undefined) {
    const refined = resolveIanaOffsetMinutes(initialLock.ianaZone, epochMs);
    if (refined !== null && refined !== offsetMin) {
      offsetMin = refined;
      epochMs = naiveUtcMs - offsetMin * 60_000;
    }
  }

  const offsetStr = formatUtcOffsetString(offsetMin);
  const datePart = `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
  const timePart = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;

  return {
    epochMs,
    isoWithOffset: `${datePart}T${timePart}${offsetStr}`,
    utcIso: new Date(epochMs).toISOString(),
  };
}

export interface RangeAnchorSelectionContext {
  readonly anchorDate: string | null;
  readonly selectingType: 'start' | 'end';
}

function parseIsoDayNumber(isoDate: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/u.exec(isoDate.trim());
  if (!m) return null;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000);
}

/**
 * Checks whether `candidateDate` violates the dynamic `maxSpanDays` / `minSpanDays` rolling window
 * relative to the first-clicked `anchorDate`.
 */
export function isDateOutsideAnchorRollingWindow(
  candidateDate: string,
  anchorDate: string | null | undefined,
  limits?: { readonly maxSpanDays?: number | undefined; readonly minSpanDays?: number | undefined },
): boolean {
  if (!anchorDate || !limits) return false;
  const candDay = parseIsoDayNumber(candidateDate);
  const anchorDay = parseIsoDayNumber(anchorDate);
  if (candDay === null || anchorDay === null) return false;
  const spanDays = Math.abs(candDay - anchorDay);
  if (
    typeof limits.maxSpanDays === 'number' &&
    Number.isFinite(limits.maxSpanDays) &&
    limits.maxSpanDays >= 0 &&
    spanDays > limits.maxSpanDays
  ) {
    return true;
  }
  if (
    typeof limits.minSpanDays === 'number' &&
    Number.isFinite(limits.minSpanDays) &&
    limits.minSpanDays > 0 &&
    spanDays < limits.minSpanDays
  ) {
    return true;
  }
  return false;
}
