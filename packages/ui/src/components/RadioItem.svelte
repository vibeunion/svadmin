<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { RADIO_GROUP_CTX, type RadioGroupContext } from './RadioGroup.svelte';
  import { cn } from '../utils.js';

  let {
    value,
    checked = $bindable(false),
    disabled = false,
    name,
    label,
    card = false,
    class: className = '',
    children,
    onchange,
  }: {
    value?: string | number;
    checked?: boolean;
    disabled?: boolean;
    name?: string;
    label?: string;
    card?: boolean;
    class?: string;
    children?: Snippet;
    onchange?: (checked: boolean, value?: string | number) => void;
  } = $props();

  const groupCtx = getContext<RadioGroupContext | undefined>(RADIO_GROUP_CTX);
  const resolvedName = $derived(name ?? groupCtx?.getName());
  const resolvedDisabled = $derived(disabled || Boolean(groupCtx?.isDisabled()));
  const groupType = $derived(groupCtx?.getType() ?? 'radio');
  const buttonStyle = $derived(groupCtx?.getButtonStyle() ?? 'outline');
  const isButton = $derived(groupType === 'button');
  const isCard = $derived(card || (!isButton && Boolean(groupCtx?.isCard())));
  const isChecked = $derived(
    groupCtx && value !== undefined ? String(groupCtx.getValue()) === String(value) : checked,
  );
</script>

<label
  data-svadmin-component="RadioItem"
  data-checked={isChecked ? 'true' : undefined}
  data-card={isCard ? 'true' : undefined}
  data-button={isButton ? 'true' : undefined}
  class={cn(
    isButton
      ? 'svadmin-radio-group__option svadmin-radio-group__button-option'
      : 'inline-flex items-center gap-2 text-sm text-foreground select-none',
    isButton && isChecked && 'svadmin-radio-group__button-option--checked',
    isButton && isChecked && buttonStyle === 'solid' && 'bg-primary text-primary-foreground',
    isCard && 'rounded-md border border-border px-3 py-2 transition-colors hover:border-primary/60',
    isCard && isChecked && 'border-primary bg-primary/5',
    resolvedDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    className,
  )}
>
  <input
    type="radio"
    name={resolvedName}
    value={value !== undefined ? String(value) : undefined}
    checked={isChecked}
    disabled={resolvedDisabled}
    class={isButton ? 'sr-only' : 'svadmin-sr-only'}
    onchange={(e: Event) => {
      const target = e.currentTarget as HTMLInputElement;
      checked = target.checked;
      if (target.checked && value !== undefined) groupCtx?.selectValue(value);
      onchange?.(target.checked, value);
    }}
  />
  {#if !isButton}
    <span class="svadmin-radio-indicator" data-slot="radio-indicator" aria-hidden="true"></span>
  {/if}
  <span>
    {#if children}{@render children()}{:else}{label ?? ''}{/if}
  </span>
</label>

<style>
  .svadmin-radio-indicator {
    position: relative;
    display: inline-block;
    flex: 0 0 auto;
    width: 14px;
    height: 14px;
    margin: 0;
    box-sizing: border-box;
    border: 2px solid var(--svadmin-border-3, var(--border));
    border-radius: 9999px;
    background: var(--card);
    transition: border-color var(--svadmin-motion-fast) var(--svadmin-motion-easing), background-color var(--svadmin-motion-fast) var(--svadmin-motion-easing);
  }

  .svadmin-radio-indicator::after {
    content: '';
    position: absolute;
    inset: 0;
    margin: auto;
    width: 6px;
    height: 6px;
    border-radius: 9999px;
    background: var(--primary-foreground, #fff);
    transform: scale(0);
    transition: transform var(--svadmin-motion-fast, 0.2s) var(--svadmin-easing-overshoot, cubic-bezier(0.3, 1.3, 0.3, 1));
  }

  label:not(:has(input:disabled)):hover .svadmin-radio-indicator {
    border-color: var(--primary);
  }

  label input:focus-visible + .svadmin-radio-indicator {
    outline: var(--svadmin-focus-width, 2px) solid var(--ring, var(--primary));
    outline-offset: 2px;
  }

  label input:checked + .svadmin-radio-indicator {
    border-color: var(--primary);
    background: var(--primary);
  }

  label input:checked + .svadmin-radio-indicator::after {
    transform: scale(1);
  }

  label input:disabled + .svadmin-radio-indicator {
    background: var(--svadmin-fill-2, var(--muted));
    border-color: var(--border);
  }

  label input:disabled + .svadmin-radio-indicator::after {
    background: var(--muted-foreground);
  }
</style>
