<script module lang="ts">
  export type DateRangeFormat = 'date' | 'time' | 'datetime' | 'iso';
  export type DateRangeValue =
    | [string | number | Date | null | undefined, string | number | Date | null | undefined]
    | { start?: string | number | Date | null; end?: string | number | Date | null; from?: string | number | Date | null; to?: string | number | Date | null }
    | null
    | undefined;
</script>

<script lang="ts">
  import { Calendar } from '@lucide/svelte';
  import { formatAdminDate, formatAdminTime } from '@svadmin/core';
  import { cn } from '../../utils.js';
  import { parseDisplayDate } from './date-display';

  interface Props {
    value?: DateRangeValue;
    startDate?: string | number | Date | null | undefined;
    endDate?: string | number | Date | null | undefined;
    separator?: string;
    locale?: string;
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
    locale = 'en-US',
    format = 'date',
    options,
    nullLabel = '—',
    showIcon = false,
    class: className = '',
  }: Props = $props();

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
    if (options) {
      try {
        return new Intl.DateTimeFormat(locale, {
          ...options,
          ...(parsed.civil ? { timeZone: 'UTC' } : {}),
        }).format(d);
      } catch {
        return formatAdminDate(d, { locale });
      }
    }
    if (format === 'datetime') {
      if (parsed.civil) {
        return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(d);
      }
      return formatAdminTime(d, { locale, dateStyle: 'medium', seconds: false });
    }
    if (format === 'time') {
      if (parsed.civil) {
        return new Intl.DateTimeFormat(locale, { timeStyle: 'medium', timeZone: 'UTC' }).format(d);
      }
      return formatAdminTime(d, { locale });
    }
    if (parsed.civil) {
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(d);
    }
    return formatAdminDate(d, { locale, dateStyle: 'medium' });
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
