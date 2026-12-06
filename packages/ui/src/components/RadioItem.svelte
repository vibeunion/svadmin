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
  const isCard = $derived(card || Boolean(groupCtx?.isCard()));
  const isChecked = $derived(
    groupCtx && value !== undefined ? String(groupCtx.getValue()) === String(value) : checked,
  );
</script>

<label
  data-svadmin-component="RadioItem"
  data-checked={isChecked ? 'true' : undefined}
  data-card={isCard ? 'true' : undefined}
  class={cn(
    'inline-flex items-center gap-2 text-sm text-foreground select-none',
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
    class="h-4 w-4 accent-[var(--primary)]"
    onchange={(e: Event) => {
      const target = e.currentTarget as HTMLInputElement;
      checked = target.checked;
      if (target.checked && value !== undefined) groupCtx?.selectValue(value);
      onchange?.(target.checked, value);
    }}
  />
  <span>
    {#if children}{@render children()}{:else}{label ?? ''}{/if}
  </span>
</label>
