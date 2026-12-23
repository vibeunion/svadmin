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
    'group/radio',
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
    class={cn('peer sr-only', !isButton && 'svadmin-sr-only')}
    onchange={(e: Event) => {
      const target = e.currentTarget as HTMLInputElement;
      checked = target.checked;
      if (target.checked && value !== undefined) groupCtx?.selectValue(value);
      onchange?.(target.checked, value);
    }}
  />
  {#if !isButton}
    <span
      class={cn(
        'svadmin-radio-indicator relative box-border inline-flex size-3.5 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-1 motion-reduce:transition-none',
        resolvedDisabled
          ? 'border-border bg-[var(--svadmin-fill-2,var(--muted))]'
          : isChecked
            ? 'border-primary bg-primary'
            : 'border-[var(--svadmin-border-3,var(--border))] bg-card group-hover/radio:border-primary',
      )}
      data-slot="radio-indicator"
      aria-hidden="true"
    >
      <span
        class={cn(
          'size-1.5 rounded-full transition-transform duration-150 motion-reduce:transition-none',
          resolvedDisabled ? 'bg-muted-foreground' : 'bg-primary-foreground',
          isChecked ? 'scale-100' : 'scale-0',
        )}
      ></span>
    </span>
  {/if}
  <span>
    {#if children}{@render children()}{:else}{label ?? ''}{/if}
  </span>
</label>
