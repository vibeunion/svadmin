/**
 * High-Frequency Enterprise B2B Input Micro-Ergonomics & Edge Guards (`@svadmin/ui` — Horizon-8 `h8-7`):
 * 1. `NumericInput` wheel-mutation guard (`changeOnWheel = false` default), intermediate draft sign/dot safety,
 *    and digit-count-preserving caret restoration across thousands-separator formatting;
 * 2. `DateTimeInput` / `DateRangePanel` modular `spinbutton` segment stepping, natural/ISO clipboard range paste parser,
 *    and instant-based cross-midnight `disabledTime` range validation.
 */

export interface NumericWheelDecision {
  /** Whether the wheel event should be prevented from mutating the spinbutton value. */
  readonly blockMutation: boolean;
  /** Step direction (`1` or `-1`) when `changeOnWheel === true` and control is focused & enabled. */
  readonly stepDelta: -1 | 0 | 1;
}

/**
 * Prevents accidental mouse-wheel mutations on focused financial/quantity inputs while scrolling long forms.
 * When `changeOnWheel === false` (the enterprise B2B default), wheel events do NOT step the value and
 * allow the outer scroll container to scroll naturally.
 */
export function evaluateNumericWheelGuard(input: {
  readonly changeOnWheel: boolean;
  readonly isFocused: boolean;
  readonly disabled: boolean;
  readonly readonly: boolean;
  readonly deltaY: number;
}): NumericWheelDecision {
  if (input.disabled || input.readonly || !input.isFocused) {
    return { blockMutation: true, stepDelta: 0 };
  }
  if (!input.changeOnWheel) {
    return { blockMutation: true, stepDelta: 0 };
  }
  if (input.deltaY === 0 || !Number.isFinite(input.deltaY)) {
    return { blockMutation: true, stepDelta: 0 };
  }
  return {
    blockMutation: false,
    stepDelta: input.deltaY < 0 ? 1 : -1,
  };
}

/**
 * Recognizes valid intermediate numeric editing states (`""`, `"-"`, `"."`, `"-."`, `"12."`, `"-0."`)
 * that must be preserved in the draft buffer without coercing to `NaN` or resetting the input.
 */
export function isIntermediateNumericDraft(draft: string): boolean {
  const trimmed = draft.trim();
  return (
    trimmed === '' ||
    trimmed === '-' ||
    trimmed === '+' ||
    trimmed === '.' ||
    trimmed === '-.' ||
    trimmed === '+.' ||
    /^[+-]?\d+\.$/u.test(trimmed) ||
    /^[+-]?\d+\.\d*0$/u.test(trimmed)
  );
}

function isSignificantNumericToken(ch: string): boolean {
  return (ch >= '0' && ch <= '9') || ch === '-' || ch === '.';
}

/**
 * Computes the restored selection caret index after thousands-separator/currency `formatter` runs,
 * anchored by the count of significant numeric tokens (`0-9`, `-`, `.`) preceding the user's cursor.
 * Eliminates cursor-jumps-to-end bugs when editing digits in the middle of `"1,234,567.89"`.
 */
export function computeDigitPreservingCaretOffset(
  rawTextBeforeFormat: string,
  rawCaretOffset: number,
  formattedText: string,
): number {
  const clampedCaret = Math.max(0, Math.min(rawTextBeforeFormat.length, rawCaretOffset));
  let significantBeforeCaret = 0;
  for (let i = 0; i < clampedCaret; i += 1) {
    if (isSignificantNumericToken(rawTextBeforeFormat.charAt(i))) {
      significantBeforeCaret += 1;
    }
  }
  if (significantBeforeCaret === 0) {
    // Place cursor right before the first digit/sign in formattedText (skipping currency prefix)
    for (let i = 0; i < formattedText.length; i += 1) {
      if (isSignificantNumericToken(formattedText.charAt(i))) return i;
    }
    return 0;
  }

  let seen = 0;
  for (let i = 0; i < formattedText.length; i += 1) {
    if (isSignificantNumericToken(formattedText.charAt(i))) {
      seen += 1;
      if (seen === significantBeforeCaret) {
        return i + 1;
      }
    }
  }
  return formattedText.length;
}

export type DateTimeSpinbuttonSegment = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second';

function daysInCivilMonth(year: number, month1To12: number): number {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function pad4(n: number): string {
  return String(n).padStart(4, '0');
}

/**
 * Steps a single `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm(:ss)` segment with modular wrap and
 * automatic month-end day clamping (`2026-01-31` + 1 month -> `2026-02-28`).
 */
export function stepDateTimeSpinbuttonSegment(
  currentCivilValue: string,
  segment: DateTimeSpinbuttonSegment,
  delta: number,
): string | null {
  const m =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/u.exec(currentCivilValue.trim());
  if (!m) return null;
  let year = Number(m[1]);
  let month = Number(m[2]);
  let day = Number(m[3]);
  const hasTime = m[4] !== undefined && m[5] !== undefined;
  const hasSeconds = m[6] !== undefined;
  let hour = hasTime ? Number(m[4]) : 0;
  let minute = hasTime ? Number(m[5]) : 0;
  let second = hasSeconds ? Number(m[6]) : 0;

  if (segment === 'year') {
    year = Math.max(1900, Math.min(2199, year + delta));
    day = Math.min(day, daysInCivilMonth(year, month));
  } else if (segment === 'month') {
    month = ((((month - 1 + delta) % 12) + 12) % 12) + 1;
    day = Math.min(day, daysInCivilMonth(year, month));
  } else if (segment === 'day') {
    const maxDay = daysInCivilMonth(year, month);
    day = ((((day - 1 + delta) % maxDay) + maxDay) % maxDay) + 1;
  } else if (segment === 'hour') {
    hour = (((hour + delta) % 24) + 24) % 24;
  } else if (segment === 'minute') {
    minute = (((minute + delta) % 60) + 60) % 60;
  } else if (segment === 'second') {
    second = (((second + delta) % 60) + 60) % 60;
  }

  const datePart = `${pad4(year)}-${pad2(month)}-${pad2(day)}`;
  if (!hasTime && (segment === 'year' || segment === 'month' || segment === 'day')) {
    return datePart;
  }
  const timePart = hasSeconds
    ? `${pad2(hour)}:${pad2(minute)}:${pad2(second)}`
    : `${pad2(hour)}:${pad2(minute)}`;
  return `${datePart}T${timePart}`;
}

export type ParsedClipboardDatePayload =
  | { readonly kind: 'single'; readonly value: string }
  | { readonly kind: 'range'; readonly start: string; readonly end: string };

function normalizeSingleDateToken(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  // ISO-8601 instant -> normalize or preserve YYYY-MM-DD(THH:mm(:ss))
  const slashOrDash =
    /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/u.exec(t);
  if (!slashOrDash) return null;
  const y = Number(slashOrDash[1]);
  const mo = Number(slashOrDash[2]);
  const d = Number(slashOrDash[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > daysInCivilMonth(y, mo)) return null;
  const datePart = `${pad4(y)}-${pad2(mo)}-${pad2(d)}`;
  if (slashOrDash[4] === undefined || slashOrDash[5] === undefined) {
    return datePart;
  }
  const h = Number(slashOrDash[4]);
  const mi = Number(slashOrDash[5]);
  const s = slashOrDash[6] !== undefined ? Number(slashOrDash[6]) : undefined;
  if (h > 23 || mi > 59 || (s !== undefined && s > 59)) return null;
  const timePart = s !== undefined ? `${pad2(h)}:${pad2(mi)}:${pad2(s)}` : `${pad2(h)}:${pad2(mi)}`;
  return `${datePart}T${timePart}`;
}

/**
 * Parses pasted ISO timestamps, slash/dash civil dates, and range strings (`"2026-12-22 22:00 ~ 2026-12-23 06:00"`,
 * `"2026/12/01 - 2026/12/31"`, `"2026-12-01 to 2026-12-15"`, `"2026-12-01 至 2026-12-15"`).
 */
export function parsePastedDateOrRangeText(rawClipboard: string): ParsedClipboardDatePayload | null {
  const trimmed = rawClipboard.trim();
  if (!trimmed || trimmed.length > 128) return null;

  const rangeParts = trimmed.split(/\s+(?:~|to|至|—|–|-)\s+/iu);
  if (rangeParts.length === 2 && rangeParts[0] && rangeParts[1]) {
    const start = normalizeSingleDateToken(rangeParts[0]);
    const end = normalizeSingleDateToken(rangeParts[1]);
    if (start && end) {
      return { kind: 'range', start, end };
    }
  }

  const single = normalizeSingleDateToken(trimmed);
  return single ? { kind: 'single', value: single } : null;
}

export interface CrossMidnightRangeTimeInput {
  readonly startDate: string; // YYYY-MM-DD
  readonly startTime: string; // HH:mm or HH:mm:ss
  readonly endDate: string;   // YYYY-MM-DD
  readonly endTime: string;   // HH:mm or HH:mm:ss
  readonly minDurationMs?: number;
  readonly maxDurationMs?: number;
}

function parseCivilUtcEpochMs(datePart: string, timePart: string): number | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(datePart.trim());
  const tm = /^(\d{2}):(\d{2})(?::(\d{2}))?$/u.exec(timePart.trim());
  if (!dm || !tm) return null;
  const y = Number(dm[1]);
  const mo = Number(dm[2]);
  const d = Number(dm[3]);
  const h = Number(tm[1]);
  const mi = Number(tm[2]);
  const s = tm[3] !== undefined ? Number(tm[3]) : 0;
  if (mo < 1 || mo > 12 || d < 1 || d > daysInCivilMonth(y, mo) || h > 23 || mi > 59 || s > 59) {
    return null;
  }
  return Date.UTC(y, mo - 1, d, h, mi, s);
}

/**
 * Evaluates `(startDate, startTime)` -> `(endDate, endTime)` as full instants rather than isolated
 * `HH:mm` tuples so overnight cross-midnight shifts (`2026-12-22 22:00` -> `2026-12-23 06:00`) pass
 * cleanly while inverted same-day ranges (`2026-12-22 22:00` -> `2026-12-22 06:00`) fail closed.
 */
export function isCrossMidnightRangeTimeAllowed(input: CrossMidnightRangeTimeInput): boolean {
  const startMs = parseCivilUtcEpochMs(input.startDate, input.startTime);
  const endMs = parseCivilUtcEpochMs(input.endDate, input.endTime);
  if (startMs === null || endMs === null) return false;
  const duration = endMs - startMs;
  if (duration < (input.minDurationMs ?? 0)) return false;
  if (input.maxDurationMs !== undefined && duration > input.maxDurationMs) return false;
  return true;
}
