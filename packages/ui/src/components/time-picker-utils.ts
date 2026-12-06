export interface TimeParts {
  hour: number;
  minute: number;
  second: number;
}

export function buildTimeRange(count: number, step = 1): number[] {
  const safeStep = Number.isInteger(step) && step > 0 ? step : 1;
  const out: number[] = [];
  for (let i = 0; i < count; i += safeStep) {
    out.push(i);
  }
  return out;
}

export function padTimeUnit(value: number): string {
  return String(value).padStart(2, '0');
}

export function parseTimeString(raw: string | null | undefined): TimeParts {
  if (!raw) return { hour: 0, minute: 0, second: 0 };
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return { hour: 0, minute: 0, second: 0 };
  const hour = Math.max(0, Math.min(23, Number(match[1] ?? 0)));
  const minute = Math.max(0, Math.min(59, Number(match[2] ?? 0)));
  const second = Math.max(0, Math.min(59, Number(match[3] ?? 0)));
  return { hour, minute, second };
}

export function formatTimeString(parts: TimeParts, showSecond = true): string {
  const base = `${padTimeUnit(parts.hour)}:${padTimeUnit(parts.minute)}`;
  return showSecond ? `${base}:${padTimeUnit(parts.second)}` : base;
}

export function to12HourDisplay(parts: TimeParts): { hour12: number; period: 'AM' | 'PM' } {
  const period: 'AM' | 'PM' = parts.hour >= 12 ? 'PM' : 'AM';
  const mod = parts.hour % 12;
  return { hour12: mod === 0 ? 12 : mod, period };
}

export function to24HourValue(hour12: number, period: 'AM' | 'PM'): number {
  const normalized = hour12 === 12 ? 0 : hour12;
  return period === 'PM' ? normalized + 12 : normalized;
}

export interface DisabledTimeConfig {
  disabledHours?: (() => number[]) | undefined;
  disabledMinutes?: ((selectedHour: number) => number[]) | undefined;
  disabledSeconds?: ((selectedHour: number, selectedMinute: number) => number[]) | undefined;
}

export function isTimeStringDisabled(timeStr: string | null | undefined, config?: DisabledTimeConfig): boolean {
  if (!timeStr || !config) return false;
  const parts = parseTimeString(timeStr);
  if (config.disabledHours?.().includes(parts.hour)) return true;
  if (config.disabledMinutes?.(parts.hour).includes(parts.minute)) return true;
  if (config.disabledSeconds?.(parts.hour, parts.minute).includes(parts.second)) return true;
  return false;
}

export function normalizeTimeRange(start: string, end: string): [string, string] {
  return start <= end ? [start, end] : [end, start];
}
