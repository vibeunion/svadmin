<script module lang="ts">
  export type DurationUnit = 'ms' | 's' | 'm' | 'h' | 'd';

  export interface DurationPresetOption {
    readonly label: string;
    readonly milliseconds: number;
  }

  export const DURATION_UNIT_MULTIPLIERS: Readonly<Record<DurationUnit, number>> = {
    ms: 1,
    s: 1_000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };

  export const DEFAULT_DURATION_PRESETS: readonly DurationPresetOption[] = [
    { label: '500ms', milliseconds: 500 },
    { label: '30s', milliseconds: 30_000 },
    { label: '5m', milliseconds: 300_000 },
    { label: '1h', milliseconds: 3_600_000 },
    { label: '7d', milliseconds: 604_800_000 },
  ];

  export function formatDurationCanonical(msRaw: number): string {
    if (!Number.isFinite(msRaw) || msRaw <= 0) return '0ms';
    let remaining = Math.round(msRaw);
    const parts: string[] = [];
    const units: readonly [DurationUnit, number][] = [
      ['d', 86_400_000],
      ['h', 3_600_000],
      ['m', 60_000],
      ['s', 1_000],
      ['ms', 1],
    ];
    for (const [unit, factor] of units) {
      if (remaining >= factor) {
        const qty = Math.floor(remaining / factor);
        remaining -= qty * factor;
        parts.push(`${qty}${unit}`);
      }
    }
    return parts.join(' ');
  }

  export function parseDurationToMs(input: string | number): number | null {
    if (typeof input === 'number') {
      return Number.isFinite(input) && input >= 0 ? Math.round(input) : null;
    }
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) return null;
    if (/^\d+$/u.test(trimmed)) return Number(trimmed);

    const tokenRe = /(\d+(?:\.\d+)?)\s*(ms|s|m|h|d)\b/gu;
    let total = 0;
    let matchedChars = 0;
    let match = tokenRe.exec(trimmed);
    while (match !== null) {
      const num = Number(match[1]);
      const unit = match[2] as DurationUnit;
      if (!Number.isFinite(num) || num < 0) return null;
      total += num * DURATION_UNIT_MULTIPLIERS[unit];
      matchedChars += match[0].length;
      match = tokenRe.exec(trimmed);
    }
    const stripped = trimmed.replace(/\s+/gu, '');
    if (matchedChars === 0 || stripped.replace(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/gu, '').length > 0) {
      return null;
    }
    return Math.round(total);
  }

  export interface DurationInputProps {
    id?: string | undefined;
    name?: string | undefined;
    /** Duration value in milliseconds. */
    value?: number | undefined;
    defaultUnit?: DurationUnit | undefined;
    minMs?: number | undefined;
    maxMs?: number | undefined;
    presets?: readonly DurationPresetOption[] | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((milliseconds: number, canonical: string) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Clock } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable(30_000),
    defaultUnit = 's',
    minMs = 0,
    maxMs = 31_536_000_000,
    presets = DEFAULT_DURATION_PRESETS,
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'Duration value',
    class: className = '',
    onchange,
  }: DurationInputProps = $props();

  let activeUnit = $state<DurationUnit>(untrack(() => defaultUnit));

  const displayMagnitude = $derived(
    Number((Math.max(0, value) / DURATION_UNIT_MULTIPLIERS[activeUnit]).toFixed(3)),
  );
  const outOfRange = $derived(value < minMs || value > maxMs);
  const canonicalText = $derived(formatDurationCanonical(value));

  function commitMilliseconds(nextMsRaw: number): void {
    if (disabled || readonly || !Number.isFinite(nextMsRaw)) return;
    const clamped = Math.max(minMs, Math.min(maxMs, Math.round(nextMsRaw)));
    value = clamped;
    onchange?.(clamped, formatDurationCanonical(clamped));
  }

  function switchUnit(nextUnit: DurationUnit): void {
    if (disabled) return;
    activeUnit = nextUnit;
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="DurationInput"
  data-unit={activeUnit}
>
  {#if name}
    <input type="hidden" {name} value={String(value)} {disabled} />
  {/if}

  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-36 flex-1 items-center">
      <Clock
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        type="number"
        min="0"
        step="any"
        value={displayMagnitude}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={outOfRange || undefined}
        data-testid="svadmin-duration-magnitude"
        class="svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs tabular-nums text-foreground"
        oninput={(e) => {
          const num = Number((e.currentTarget as HTMLInputElement).value);
          if (Number.isFinite(num) && num >= 0) {
            commitMilliseconds(num * DURATION_UNIT_MULTIPLIERS[activeUnit]);
          }
        }}
      />
    </div>

    <div class="inline-flex items-center rounded-[2px] border border-border bg-muted/40 p-0.5" role="group" aria-label="Duration unit">
      {#each ['ms', 's', 'm', 'h', 'd'] as const as unit (unit)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-duration-unit-{unit}"
          aria-pressed={activeUnit === unit}
          class={cn(
            'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[11px] font-medium transition-colors disabled:cursor-not-allowed',
            activeUnit === unit
              ? 'bg-primary text-primary-foreground'
              : 'bg-transparent text-muted-foreground hover:text-foreground',
          )}
          onclick={() => switchUnit(unit)}
        >
          {unit}
        </button>
      {/each}
    </div>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-duration-preset-{preset.label}"
          class={cn(
            'cursor-pointer rounded-[2px] border border-border px-2 py-0.5 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === preset.milliseconds
              ? 'border-primary bg-primary/12 font-medium text-primary'
              : 'bg-muted/50 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitMilliseconds(preset.milliseconds)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-duration-canonical"
    class={cn('m-0 font-mono text-xs tabular-nums', outOfRange ? 'text-destructive' : 'text-muted-foreground')}
  >
    Canonical: {canonicalText} ({value.toLocaleString('en-US')} ms)
  </p>
</div>
