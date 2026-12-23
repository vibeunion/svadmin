<script lang="ts">
  import { Grid2X2, List } from '@lucide/svelte';
  import { cn } from '../utils.js';

  interface Props {
    value?: 'table' | 'cards';
    tableLabel?: string;
    cardsLabel?: string;
    disabled?: boolean;
    class?: string;
    onchange?: (value: 'table' | 'cards') => void;
  }

  let {
    value = $bindable('table'),
    tableLabel = 'Table view',
    cardsLabel = 'Card view',
    disabled = false,
    class: className = '',
    onchange,
  }: Props = $props();

  function select(next: 'table' | 'cards'): void {
    if (disabled || next === value) return;
    value = next;
    onchange?.(next);
  }

  const btnBase =
    'inline-flex min-h-7 items-center gap-1 rounded-[2px] border-0 px-2 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer';
</script>

<div
  class={cn(
    'svadmin-view-mode-toggle inline-flex rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] p-0.5',
    className,
  )}
  role="group"
  aria-label="View mode"
>
  <button
    type="button"
    aria-pressed={value === 'table'}
    aria-label={tableLabel}
    {disabled}
    class={cn(
      btnBase,
      value === 'table'
        ? 'bg-card font-semibold text-foreground shadow-xs'
        : 'bg-transparent text-muted-foreground hover:enabled:text-foreground',
    )}
    onclick={() => select('table')}
  >
    <List size={15} aria-hidden="true" />
    <span>{tableLabel}</span>
  </button>
  <button
    type="button"
    aria-pressed={value === 'cards'}
    aria-label={cardsLabel}
    {disabled}
    class={cn(
      btnBase,
      value === 'cards'
        ? 'bg-card font-semibold text-foreground shadow-xs'
        : 'bg-transparent text-muted-foreground hover:enabled:text-foreground',
    )}
    onclick={() => select('cards')}
  >
    <Grid2X2 size={15} aria-hidden="true" />
    <span>{cardsLabel}</span>
  </button>
</div>
