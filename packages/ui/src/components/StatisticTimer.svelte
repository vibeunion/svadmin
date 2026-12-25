<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type StatisticTimerType = 'countdown' | 'countup';
  export type StatisticTimerStatus = 'normal' | 'warning' | 'danger' | 'success';

  export interface StatisticTimerFormatInput {
    readonly targetTimestampMs: number;
    readonly nowTimestampMs: number;
    readonly type?: StatisticTimerType | undefined;
    readonly format?: string | undefined;
  }

  export interface StatisticTimerSnapshot {
    readonly remainingOrElapsedMs: number;
    readonly finished: boolean;
    readonly formatted: string;
  }

  function pad2(n: number): string {
    return String(Math.max(0, Math.trunc(n))).padStart(2, '0');
  }

  function pad3(n: number): string {
    return String(Math.max(0, Math.trunc(n))).padStart(3, '0');
  }

  export function computeStatisticTimerSnapshot(
    input: StatisticTimerFormatInput,
  ): StatisticTimerSnapshot {
    const type = input.type ?? 'countdown';
    const fmt = input.format ?? 'HH:mm:ss';
    const rawDiff =
      type === 'countdown'
        ? input.targetTimestampMs - input.nowTimestampMs
        : input.nowTimestampMs - input.targetTimestampMs;
    const clampedMs = Math.max(0, Number.isFinite(rawDiff) ? Math.trunc(rawDiff) : 0);
    const finished = type === 'countdown' && rawDiff <= 0;

    let cursorMs = clampedMs;
    const hasDays = fmt.includes('D');
    const days = hasDays ? Math.floor(cursorMs / 86_400_000) : 0;
    if (hasDays) cursorMs -= days * 86_400_000;

    const hours = Math.floor(cursorMs / 3_600_000);
    cursorMs -= hours * 3_600_000;
    const minutes = Math.floor(cursorMs / 60_000);
    cursorMs -= minutes * 60_000;
    const seconds = Math.floor(cursorMs / 1_000);
    const millis = cursorMs - seconds * 1_000;

    const formatted = fmt
      .replace(/DD/gu, pad2(days))
      .replace(/D/gu, String(days))
      .replace(/HH/gu, pad2(hours))
      .replace(/H/gu, String(hours))
      .replace(/mm/gu, pad2(minutes))
      .replace(/m/gu, String(minutes))
      .replace(/ss/gu, pad2(seconds))
      .replace(/s/gu, String(seconds))
      .replace(/SSS/gu, pad3(millis));

    return {
      remainingOrElapsedMs: clampedMs,
      finished,
      formatted,
    };
  }

  export interface StatisticTimerProps {
    value?: number | Date | string | undefined;
    now?: number | undefined;
    type?: StatisticTimerType | undefined;
    format?: string | undefined;
    title?: string | Snippet | undefined;
    prefix?: string | Snippet | undefined;
    suffix?: string | Snippet | undefined;
    status?: StatisticTimerStatus | undefined;
    paused?: boolean | undefined;
    intervalMs?: number | undefined;
    onFinish?: (() => void) | undefined;
    onfinish?: (() => void) | undefined;
    onChange?: ((ms: number) => void) | undefined;
    onchange?: ((ms: number) => void) | undefined;
    class?: string | undefined;
    valueClass?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { cn } from '../utils.js';

  let {
    value = 0,
    now: explicitNow,
    type = 'countdown',
    format = 'HH:mm:ss',
    title,
    prefix,
    suffix,
    status = 'normal',
    paused = false,
    intervalMs,
    onFinish,
    onfinish,
    onChange,
    onchange,
    class: className = '',
    valueClass = '',
    style,
  }: StatisticTimerProps = $props();

  const mountTimestampMs = untrack(() => Date.now());

  function toTimestampMs(v: number | Date | string): number {
    if (typeof v === 'number') return v;
    if (v instanceof Date) return v.getTime();
    const parsed = Date.parse(v);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  const rawTargetMs = $derived(toTimestampMs(value));
  const targetMs = $derived(
    type === 'countup' && rawTargetMs === 0 && explicitNow === undefined
      ? mountTimestampMs
      : rawTargetMs,
  );
  let liveNowMs = $state(untrack(() => explicitNow ?? Date.now()));
  let finishNotifiedForTarget = $state<number | null>(null);

  $effect(() => {
    if (explicitNow !== undefined) {
      liveNowMs = explicitNow;
      return;
    }
    if (paused || typeof window === 'undefined') return;
    const stepMs = Math.max(50, intervalMs ?? (format.includes('SSS') ? 80 : 1_000));
    liveNowMs = Date.now();
    const timer = window.setInterval(() => {
      liveNowMs = Date.now();
    }, stepMs);
    return () => window.clearInterval(timer);
  });

  const snapshot = $derived(
    computeStatisticTimerSnapshot({
      targetTimestampMs: targetMs,
      nowTimestampMs: explicitNow ?? liveNowMs,
      type,
      format,
    }),
  );

  $effect(() => {
    const ms = snapshot.remainingOrElapsedMs;
    const isDone = snapshot.finished;
    const tgt = targetMs;
    untrack(() => {
      onchange?.(ms);
      onChange?.(ms);
      if (isDone && finishNotifiedForTarget !== tgt) {
        finishNotifiedForTarget = tgt;
        onfinish?.();
        onFinish?.();
      }
    });
  });

  const toneClass = $derived(
    status === 'danger'
      ? 'text-destructive'
      : status === 'warning'
        ? 'text-warning'
        : status === 'success'
          ? 'text-success'
          : 'text-foreground',
  );
</script>

<div
  data-svadmin-component="StatisticTimer"
  data-slot="statistic-timer"
  data-timer-type={type}
  data-timer-status={status}
  data-timer-finished={snapshot.finished ? 'true' : 'false'}
  {style}
  class={cn('svadmin-statistic-timer flex min-w-0 flex-col gap-1', className)}
>
  {#if title}
    <div class="text-xs font-medium text-muted-foreground" data-slot="statistic-timer-title">
      {#if typeof title === 'string'}
        {title}
      {:else}
        {@render title()}
      {/if}
    </div>
  {/if}
  <div
    class={cn(
      'inline-flex flex-wrap items-baseline gap-1.5 font-mono text-xl font-semibold leading-7 tabular-nums',
      toneClass,
      valueClass,
    )}
    role="timer"
    aria-live="off"
    data-slot="statistic-timer-value"
  >
    {#if prefix}
      <span class="font-sans text-sm font-normal text-muted-foreground" data-slot="statistic-timer-prefix">
        {#if typeof prefix === 'string'}
          {prefix}
        {:else}
          {@render prefix()}
        {/if}
      </span>
    {/if}
    <span data-timer-value>{snapshot.formatted}</span>
    {#if suffix}
      <span class="font-sans text-xs font-normal text-muted-foreground" data-slot="statistic-timer-suffix">
        {#if typeof suffix === 'string'}
          {suffix}
        {:else}
          {@render suffix()}
        {/if}
      </span>
    {/if}
  </div>
</div>
