<script lang="ts">
  import { cn } from '../utils.js';

  export type DigitRangeValue = [number | null, number | null];

  interface Props {
    value?: DigitRangeValue | null | undefined;
    id?: string | undefined;
    name?: string | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    disabled?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    startPlaceholder?: string | undefined;
    endPlaceholder?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: DigitRangeValue) => void) | undefined;
  }

  let {
    value = $bindable<DigitRangeValue | null | undefined>([null, null]),
    id,
    name,
    min,
    max,
    step,
    disabled = false,
    invalid = false,
    describedby,
    startPlaceholder = 'Min',
    endPlaceholder = 'Max',
    class: className = '',
    onchange,
  }: Props = $props();

  const pair = $derived<DigitRangeValue>(
    Array.isArray(value)
      ? [
          typeof value[0] === 'number' && !Number.isNaN(value[0]) ? value[0] : null,
          typeof value[1] === 'number' && !Number.isNaN(value[1]) ? value[1] : null,
        ]
      : [null, null],
  );

  function parseNumeric(raw: string): number | null {
    if (raw.trim() === '') return null;
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? null : parsed;
  }

  function updateBound(index: 0 | 1, raw: string) {
    if (disabled) return;
    const parsed = parseNumeric(raw);
    const next: DigitRangeValue = index === 0 ? [parsed, pair[1]] : [pair[0], parsed];
    value = next;
    onchange?.(next);
  }
</script>

<div
  class={cn(
    'svadmin-digit-range flex items-center gap-2',
    invalid && 'rounded-md ring-1 ring-destructive/70 p-0.5',
    className,
  )}
  data-svadmin-component="DigitRangeInput"
>
  {#if name}
    <input type="hidden" {name} value={JSON.stringify(pair)} {disabled} />
  {/if}
  <input
    {id}
    type="number"
    data-slot="digit-range-min"
    class="svadmin-input h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
    value={pair[0] === null ? '' : String(pair[0])}
    placeholder={startPlaceholder}
    {min}
    {max}
    {step}
    {disabled}
    aria-invalid={invalid || undefined}
    aria-describedby={describedby}
    oninput={(e) => updateBound(0, e.currentTarget.value)}
  />
  <span class="text-muted-foreground select-none" aria-hidden="true">~</span>
  <input
    type="number"
    data-slot="digit-range-max"
    class="svadmin-input h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
    value={pair[1] === null ? '' : String(pair[1])}
    placeholder={endPlaceholder}
    {min}
    {max}
    {step}
    {disabled}
    aria-invalid={invalid || undefined}
    aria-describedby={describedby}
    oninput={(e) => updateBound(1, e.currentTarget.value)}
  />
</div>
