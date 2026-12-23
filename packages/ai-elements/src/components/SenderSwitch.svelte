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
  class={cn('svadmin-sender-switch', checked && 'is-checked', className)}
  style={rootStyle}
  data-svadmin-component="SenderSwitch"
  data-testid="sender-switch"
  onclick={handleToggle}
>
  {#if icon}
    <span class="svadmin-sender-switch__icon" aria-hidden="true">{@render icon()}</span>
  {/if}
  {#if activeLabel}
    <span class="svadmin-sender-switch__label">{activeLabel}</span>
  {/if}
</button>

<style>
  .svadmin-sender-switch {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    height: 1.5rem;
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--background, transparent);
    color: var(--muted-foreground);
    font-size: 0.6875rem;
    line-height: 1;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
  }
  .svadmin-sender-switch.is-checked {
    border-color: var(--primary);
    background: color-mix(in oklch, var(--primary) 14%, transparent);
    color: var(--primary);
  }
  .svadmin-sender-switch:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .svadmin-sender-switch__icon {
    display: inline-flex;
    align-items: center;
  }
  .svadmin-sender-switch__label {
    white-space: nowrap;
  }
</style>
