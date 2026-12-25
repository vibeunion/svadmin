<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type CheckableTagSize = 'mini' | 'small' | 'default' | 'large' | 'compact';
  export type CheckableTagTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

  export interface CheckableTagProps {
    checked?: boolean | undefined;
    defaultChecked?: boolean | undefined;
    disabled?: boolean | undefined;
    bordered?: boolean | undefined;
    size?: CheckableTagSize | undefined;
    tone?: CheckableTagTone | undefined;
    value?: string | number | undefined;
    icon?: Snippet | undefined;
    onChange?: ((checked: boolean, value?: string | number) => void) | undefined;
    onchange?: ((checked: boolean, value?: string | number) => void) | undefined;
    onclick?: ((event: MouseEvent) => void) | undefined;
    class?: string | undefined;
    style?: string | undefined;
    ariaLabel?: string | undefined;
    children?: Snippet | undefined;
  }
</script>

<script lang="ts">
  import { Check } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { cn } from '../utils.js';
  import { resolveSizeToken, useComponentConfig } from './component-config.js';

  let {
    checked = $bindable<boolean | undefined>(undefined),
    defaultChecked = false,
    disabled: disabledProp,
    bordered = true,
    size: sizeProp,
    tone = 'primary',
    value,
    icon,
    onChange,
    onchange,
    onclick,
    class: className = '',
    style,
    ariaLabel,
    children,
  }: CheckableTagProps = $props();

  const config = useComponentConfig();
  let internalChecked = $state(untrack(() => defaultChecked));

  const isControlled = $derived(checked !== undefined);
  const effectiveChecked = $derived(checked !== undefined ? checked : internalChecked);
  const effectiveDisabled = $derived(Boolean(disabledProp ?? config.componentDisabled ?? false));
  const resolvedSize = $derived<CheckableTagSize>(
    sizeProp ?? (resolveSizeToken(undefined, config) as CheckableTagSize),
  );

  const sizeClass = $derived(
    resolvedSize === 'mini'
      ? 'min-h-5 px-1.5 text-xs gap-1'
      : resolvedSize === 'small' || resolvedSize === 'compact'
        ? 'min-h-[22px] px-2 text-xs gap-1'
        : resolvedSize === 'large'
          ? 'min-h-8 px-3 text-sm gap-1.5'
          : 'min-h-6 px-2.5 text-xs gap-1',
  );

  const checkedToneClass = $derived.by(() => {
    switch (tone) {
      case 'success':
        return 'border-success/40 bg-success/15 text-success hover:bg-success/20';
      case 'warning':
        return 'border-warning/40 bg-warning/15 text-warning hover:bg-warning/20';
      case 'danger':
        return 'border-destructive/40 bg-destructive/15 text-destructive hover:bg-destructive/20';
      case 'info':
        return 'border-info/40 bg-info/15 text-info hover:bg-info/20';
      case 'neutral':
        return 'border-foreground/30 bg-foreground text-background hover:opacity-90';
      case 'primary':
      default:
        return 'border-primary bg-primary text-primary-foreground hover:opacity-92';
    }
  });

  function handleClick(event: MouseEvent): void {
    onclick?.(event);
    if (event.defaultPrevented || effectiveDisabled) return;
    const next = !effectiveChecked;
    if (!isControlled) {
      internalChecked = next;
    } else if (!onChange && !onchange) {
      checked = next;
    }
    if (value !== undefined) {
      onChange?.(next, value);
      onchange?.(next, value);
    } else {
      onChange?.(next);
      onchange?.(next);
    }
  }
</script>

<span
  class="inline-flex"
  data-svadmin-component="CheckableTag"
  data-checked={effectiveChecked ? 'true' : 'false'}
>
  <button
    type="button"
    role="checkbox"
    aria-checked={effectiveChecked}
    aria-label={ariaLabel}
    disabled={effectiveDisabled}
    data-slot="checkable-tag"
    data-checked={effectiveChecked ? 'true' : 'false'}
    data-size={resolvedSize}
    data-tone={tone}
    {style}
    class={cn(
      'inline-flex shrink-0 cursor-pointer select-none items-center justify-center rounded-[var(--border-radius-small,2px)] border font-medium transition-colors focus-visible:outline-[length:var(--svadmin-focus-width,2px)] focus-visible:outline-offset-[var(--svadmin-focus-offset,2px)] focus-visible:outline-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground/60',
      sizeClass,
      effectiveChecked
        ? checkedToneClass
        : cn(
            'bg-muted/60 text-foreground hover:bg-muted',
            bordered ? 'border-border' : 'border-transparent',
          ),
      className,
    )}
    onclick={handleClick}
  >
    {#if icon}
      {@render icon()}
    {:else if effectiveChecked}
      <Check class="size-3 shrink-0" aria-hidden="true" />
    {/if}
    {@render children?.()}
  </button>
</span>
