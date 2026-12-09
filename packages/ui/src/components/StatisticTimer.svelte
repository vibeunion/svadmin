<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { cn } from '../utils.js';

  let {
    type = 'countdown',
    value = 0,
    format = 'HH:mm:ss',
    title,
    prefix,
    suffix,
    class: className = '',
    onfinish,
    onchange,
    onChange,
  }: {
    type?: 'countdown' | 'countup';
    value?: number | Date;
    format?: string;
    title?: string | Snippet;
    prefix?: Snippet;
    suffix?: Snippet;
    class?: string;
    onfinish?: () => void;
    onchange?: (remainingMs: number) => void;
    onChange?: (remainingMs: number) => void;
  } = $props();

  function resolveTargetMs(): number {
    return value instanceof Date ? value.getTime() : Number(value) || 0;
  }

  let now = $state(Date.now());
  let finished = false;
  const startMs = untrack(() => Date.now());

  const diffMs = $derived.by(() => {
    const target = resolveTargetMs();
    if (type === 'countup') {
      return Math.max(0, now - (target > 0 ? target : startMs));
    }
    return Math.max(0, target - now);
  });

  $effect(() => {
    const target = resolveTargetMs();
    const timerType = type;
    const tickMs = format.includes('SSS') ? 50 : 1000;
    const currentNow = Date.now();
    finished = false;
    now = currentNow;
    if (timerType === 'countdown' && target > 0 && target <= currentNow) {
      finished = true;
      untrack(() => onfinish?.());
    }
    const id = setInterval(() => {
      const tickNow = Date.now();
      now = tickNow;
      const remaining = timerType === 'countdown' ? Math.max(0, target - tickNow) : Math.max(0, tickNow - (target > 0 ? target : startMs));
      onchange?.(remaining);
      onChange?.(remaining);
      if (timerType === 'countdown' && remaining <= 0 && !finished) {
        finished = true;
        onfinish?.();
      }
    }, tickMs);
    return () => clearInterval(id);
  });

  function formatDuration(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    const millis = Math.floor(ms % 1000);
    const pad = (n: number, len = 2) => String(n).padStart(len, '0');
    return format
      .replace('DD', String(days))
      .replace('HH', pad(type === 'countdown' && !format.includes('DD') ? days * 24 + hours : hours))
      .replace('mm', pad(minutes))
      .replace('ss', pad(seconds))
      .replace('SSS', pad(millis, 3));
  }
</script>

<div class={cn('svadmin-statistic-timer inline-flex flex-col gap-1', className)} data-svadmin-component="StatisticTimer" data-timer-type={type}>
  {#if title}
    <div class="text-xs text-muted-foreground">
      {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
    </div>
  {/if}
  <div class="flex items-baseline gap-1 text-2xl font-semibold tabular-nums text-foreground">
    {#if prefix}<span class="text-base font-normal text-muted-foreground">{@render prefix()}</span>{/if}
    <span data-timer-value>{formatDuration(diffMs)}</span>
    {#if suffix}<span class="text-base font-normal text-muted-foreground">{@render suffix()}</span>{/if}
  </div>
</div>
