<script module lang="ts">
  export type DateFieldFormat = 'date' | 'time' | 'datetime' | 'relative' | 'iso' | 'week' | 'month' | 'quarter' | 'year';
</script>

<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../utils.js';
  import { parseDisplayDate } from './date-display';

  interface Props {
    value: string | number | Date | null | undefined;
    locale?: string | undefined;
    format?: DateFieldFormat;
    options?: Intl.DateTimeFormatOptions;
    nullLabel?: string;
    class?: string;
  }

  let {
    value,
    locale,
    format = 'date',
    options,
    nullLabel = '—',
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const effectiveLocale = $derived(locale ?? i18n.locale ?? 'en');

  function formatIsoWeek(d: Date, civil: boolean): string {
    const dt = new Date(Date.UTC(
      civil ? d.getUTCFullYear() : d.getFullYear(),
      civil ? d.getUTCMonth() : d.getMonth(),
      civil ? d.getUTCDate() : d.getDate(),
    ));
    const dayNum = dt.getUTCDay() || 7;
    dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((dt.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function formatRelative(date: Date, loc: string): string {
    const now = Date.now();
    const diffMs = date.getTime() - now;
    const diffSec = Math.round(diffMs / 1000);
    const diffMin = Math.round(diffSec / 60);
    const diffHour = Math.round(diffMin / 60);
    const diffDay = Math.round(diffHour / 24);

    try {
      const rtf = new Intl.RelativeTimeFormat(loc, { numeric: 'auto' });
      if (Math.abs(diffSec) < 60) return rtf.format(diffSec, 'second');
      if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute');
      if (Math.abs(diffHour) < 24) return rtf.format(diffHour, 'hour');
      if (Math.abs(diffDay) < 30) return rtf.format(diffDay, 'day');
    } catch {
      // Fallback
    }
    return new Intl.DateTimeFormat(loc, { dateStyle: 'medium' }).format(date);
  }

  const stringGranular = $derived.by(() => {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    if (/^\d{4}-W\d{2}$/.test(trimmed)) return { text: trimmed, title: trimmed };
    if (/^\d{4}-Q[1-4]$/.test(trimmed)) return { text: trimmed, title: trimmed };
    const monthMatch = /^(\d{4})-(\d{2})$/.exec(trimmed);
    if (monthMatch) {
      const y = Number(monthMatch[1]);
      const m = Number(monthMatch[2]);
      if (m >= 1 && m <= 12) {
        const d = new Date(Date.UTC(y, m - 1, 1));
        try {
          const text = format === 'month' || !options
            ? new Intl.DateTimeFormat(effectiveLocale, { year: 'numeric', month: 'short', timeZone: 'UTC' }).format(d)
            : new Intl.DateTimeFormat(effectiveLocale, { ...options, timeZone: 'UTC' }).format(d);
          return { text, title: trimmed };
        } catch {
          return { text: trimmed, title: trimmed };
        }
      }
    }
    if (/^\d{4}$/.test(trimmed)) return { text: trimmed, title: trimmed };
    return undefined;
  });

  const parsed = $derived(stringGranular ? undefined : parseDisplayDate(value));

  const formatted = $derived.by(() => {
    if (stringGranular) return stringGranular.text;
    if (!parsed) return nullLabel;
    const d = parsed.date;

    if (format === 'iso') return parsed.title;
    if (format === 'week') return formatIsoWeek(d, parsed.civil);
    if (format === 'quarter') {
      const y = parsed.civil ? d.getUTCFullYear() : d.getFullYear();
      const q = Math.floor((parsed.civil ? d.getUTCMonth() : d.getMonth()) / 3) + 1;
      return `${y}-Q${q}`;
    }
    if (format === 'year') {
      return String(parsed.civil ? d.getUTCFullYear() : d.getFullYear());
    }
    if (format === 'relative' && !parsed.civil) return formatRelative(d, effectiveLocale);

    const defaultOptions: Intl.DateTimeFormatOptions =
      options ??
      (format === 'month'
        ? { year: 'numeric', month: 'short' }
        : format === 'datetime'
          ? { dateStyle: 'medium', timeStyle: 'short' }
          : format === 'time'
            ? { timeStyle: 'medium' }
            : { dateStyle: 'medium' });

    try {
      return new Intl.DateTimeFormat(effectiveLocale, {
        ...defaultOptions,
        ...(parsed.civil ? { timeZone: 'UTC' } : {}),
      }).format(d);
    } catch {
      return parsed.title;
    }
  });

  const fullIsoTitle = $derived(stringGranular?.title ?? parsed?.title);
</script>

<span class={cn('field-date text-sm', className)} title={fullIsoTitle}>{formatted}</span>
