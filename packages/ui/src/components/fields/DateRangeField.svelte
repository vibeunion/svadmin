<script module lang="ts">
  export type DateRangeFormat = 'date' | 'time' | 'datetime' | 'iso' | 'week' | 'month' | 'quarter' | 'year';
  export type DateRangeValue =
    | [string | number | Date | null | undefined, string | number | Date | null | undefined]
    | { start?: string | number | Date | null; end?: string | number | Date | null; from?: string | number | Date | null; to?: string | number | Date | null }
    | null
    | undefined;
</script>

<script lang="ts">
  import { Calendar } from '@lucide/svelte';
  import { formatAdminDate, formatAdminTime } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../utils.js';
  import { parseDisplayDate } from './date-display';

  interface Props {
    value?: DateRangeValue;
    startDate?: string | number | Date | null | undefined;
    endDate?: string | number | Date | null | undefined;
    separator?: string;
    locale?: string | undefined;
    format?: DateRangeFormat;
    options?: Intl.DateTimeFormatOptions;
    nullLabel?: string;
    showIcon?: boolean;
    class?: string;
  }

  let {
    value,
    startDate,
    endDate,
    separator = '~',
    locale,
    format = 'date',
    options,
    nullLabel = '—',
    showIcon = false,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const effectiveLocale = $derived(locale ?? i18n.locale ?? 'en');

  const start = $derived.by(() => {
    if (startDate !== undefined) return startDate;
    if (Array.isArray(value)) return value[0];
    if (value && typeof value === 'object') {
      return value.start ?? value.from;
    }
    return undefined;
  });

  const end = $derived.by(() => {
    if (endDate !== undefined) return endDate;
    if (Array.isArray(value)) return value[1];
    if (value && typeof value === 'object') {
      return value.end ?? value.to;
    }
    return undefined;
  });

  function formatDate(val: string | number | Date | null | undefined): string | null {
    if (val == null || val === '') return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (/^\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(trimmed)) {
        return trimmed;
      }
      if (/^\d{4}-(?:W\d{2}|Q[1-4]|\d{2})$/.test(trimmed) || /^\d{4}$/.test(trimmed)) {
        return trimmed;
      }
    }
    const parsed = parseDisplayDate(val);
    if (!parsed) return null;
    const d = parsed.date;

    if (format === 'iso') return parsed.title;
    if (format === 'week') {
      const dt = new Date(Date.UTC(parsed.civil ? d.getUTCFullYear() : d.getFullYear(), parsed.civil ? d.getUTCMonth() : d.getMonth(), parsed.civil ? d.getUTCDate() : d.getDate()));
      const dayNum = dt.getUTCDay() || 7;
      dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
      const weekNo = Math.ceil((((dt.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
      return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
    }
    if (format === 'quarter') {
      const y = parsed.civil ? d.getUTCFullYear() : d.getFullYear();
      const q = Math.floor((parsed.civil ? d.getUTCMonth() : d.getMonth()) / 3) + 1;
      return `${y}-Q${q}`;
    }
    if (format === 'year') {
      return String(parsed.civil ? d.getUTCFullYear() : d.getFullYear());
    }
    if (format === 'month') {
      return new Intl.DateTimeFormat(effectiveLocale, { year: 'numeric', month: 'short', ...(parsed.civil ? { timeZone: 'UTC' } : {}) }).format(d);
    }
    if (options) {
      try {
        return new Intl.DateTimeFormat(effectiveLocale, {
          ...options,
          ...(parsed.civil ? { timeZone: 'UTC' } : {}),
        }).format(d);
      } catch {
        return formatAdminDate(d, { locale: effectiveLocale });
      }
    }
    if (format === 'datetime') {
      if (parsed.civil) {
        return new Intl.DateTimeFormat(effectiveLocale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(d);
      }
      return formatAdminTime(d, { locale: effectiveLocale, dateStyle: 'medium', seconds: false });
    }
    if (format === 'time') {
      if (parsed.civil) {
        return new Intl.DateTimeFormat(effectiveLocale, { timeStyle: 'medium', timeZone: 'UTC' }).format(d);
      }
      return formatAdminTime(d, { locale: effectiveLocale });
    }
    if (parsed.civil) {
      return new Intl.DateTimeFormat(effectiveLocale, { dateStyle: 'medium', timeZone: 'UTC' }).format(d);
    }
    return formatAdminDate(d, { locale: effectiveLocale, dateStyle: 'medium' });
  }

  const startFormatted = $derived(formatDate(start));
  const endFormatted = $derived(formatDate(end));

  const display = $derived.by(() => {
    if (!startFormatted && !endFormatted) return nullLabel;
    if (startFormatted && endFormatted) return `${startFormatted} ${separator} ${endFormatted}`;
    if (startFormatted) return `${startFormatted} ${separator} ${nullLabel}`;
    return `${nullLabel} ${separator} ${endFormatted}`;
  });
</script>

<span class={cn('field-date-range inline-flex items-center gap-1.5 text-sm', className)}>
  {#if showIcon}
    <Calendar class="h-3.5 w-3.5 text-muted-foreground shrink-0" />
  {/if}
  <span>{display}</span>
</span>
