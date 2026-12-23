<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  interface Props {
    readonly checked?: boolean;
    readonly icon?: Snippet;
    readonly checkedChildren?: string;
    readonly unCheckedChildren?: string;
    readonly disabled?: boolean;
    readonly label?: string;
    readonly class?: string;
    readonly style?: string;
    readonly onChange?: (checked: boolean) => void;
  }

  let {
    checked = $bindable(false),
    icon,
    checkedChildren = '',
    unCheckedChildren = '',
    disabled = false,
    label,
    class: className = '',
    style: rootStyle,
    onChange,
  }: Props = $props();

  const activeLabel = $derived(checked ? checkedChildren : unCheckedChildren);
  const ariaLabel = $derived(label ?? (activeLabel || 'Toggle switch'));

  function handleToggle(): void {
    if (disabled) return;
    const next = !checked;
    checked = next;
    onChange?.(next);
  }
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  aria-label={ariaLabel}
  {disabled}
  class={cn(
    'svadmin-sender-switch inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] leading-none transition-colors focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none',
    checked
      ? 'is-checked border-primary bg-primary/14 font-medium text-primary'
      : 'border-border bg-background text-muted-foreground hover:bg-[var(--svadmin-fill-2)] hover:text-foreground',
    disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer',
    className,
  )}
  style={rootStyle}
  data-svadmin-component="SenderSwitch"
  data-testid="sender-switch"
  onclick={handleToggle}
>
  {#if icon}
    <span class="svadmin-sender-switch__icon inline-flex items-center" aria-hidden="true">{@render icon()}</span>
  {/if}
  {#if activeLabel}
    <span class="svadmin-sender-switch__label whitespace-nowrap">{activeLabel}</span>
  {/if}
</button>
