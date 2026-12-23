<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  export interface InputGroupProps {
    addBefore?: string | Snippet | undefined;
    addAfter?: string | Snippet | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | 'compact' | undefined;
    compact?: boolean | undefined;
    invalid?: boolean | undefined;
    disabled?: boolean | undefined;
    class?: string | undefined;
    label?: string | undefined;
    children: Snippet;
  }

  let {
    addBefore,
    addAfter,
    size: sizeProp = 'default',
    compact = false,
    invalid = false,
    disabled = false,
    class: className = '',
    label,
    children,
  }: InputGroupProps = $props();

  const size = $derived(compact && sizeProp === 'default' ? 'compact' : sizeProp);
  const hasBefore = $derived(addBefore !== undefined);
  const hasAfter = $derived(addAfter !== undefined);

  const addonSizeClass = $derived(
    size === 'mini' || size === 'small' || size === 'compact'
      ? 'px-2 text-xs'
      : size === 'large'
        ? 'px-3.5 text-sm'
        : 'px-3 text-[13px]',
  );
  const addonToneClass = $derived(
    invalid
      ? 'border-destructive/40 bg-[var(--danger-light-1)] text-destructive'
      : 'border-transparent bg-[var(--svadmin-fill-2)] text-muted-foreground group-focus-within/input-group:border-[var(--ring)] group-focus-within/input-group:text-foreground',
  );
</script>

<div
  class={cn(
    'svadmin-input-group group/input-group flex w-full min-w-0 items-stretch',
    compact && 'svadmin-input-group--compact',
    disabled && 'opacity-60',
    className,
  )}
  data-size={size}
  data-compact={compact ? 'true' : undefined}
  data-invalid={invalid ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-has-before={hasBefore ? 'true' : undefined}
  data-has-after={hasAfter ? 'true' : undefined}
  role="group"
  aria-label={label}
>
  {#if hasBefore}
    <span
      class={cn(
        'svadmin-input-group__addon svadmin-input-group__addon--before inline-flex shrink-0 items-center justify-center rounded-s-[2px] border border-e-0 leading-none whitespace-nowrap transition-colors',
        addonSizeClass,
        addonToneClass,
      )}
      aria-hidden="true"
    >
      {#if typeof addBefore === 'string'}{addBefore}{:else if addBefore}{@render addBefore()}{/if}
    </span>
  {/if}
  <span
    class={cn(
      'svadmin-input-group__control flex min-w-0 flex-1 items-stretch [&>.svadmin-input]:w-full',
      hasBefore && '[&>*:first-child]:rounded-s-none',
      hasAfter && '[&>*:last-child]:rounded-e-none',
      compact &&
        '[&>*:not(:first-child)]:-ms-px [&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none [&>*:hover]:relative [&>*:hover]:z-10 [&>*:focus-within]:relative [&>*:focus-within]:z-10 [&>*:focus]:relative [&>*:focus]:z-10',
    )}
  >
    {@render children()}
  </span>
  {#if hasAfter}
    <span
      class={cn(
        'svadmin-input-group__addon svadmin-input-group__addon--after inline-flex shrink-0 items-center justify-center rounded-e-[2px] border border-s-0 leading-none whitespace-nowrap transition-colors',
        addonSizeClass,
        addonToneClass,
      )}
      aria-hidden="true"
    >
      {#if typeof addAfter === 'string'}{addAfter}{:else if addAfter}{@render addAfter()}{/if}
    </span>
  {/if}
</div>
