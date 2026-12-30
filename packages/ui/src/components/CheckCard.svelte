<script lang="ts">
  import { svadminComponentTokenClasses } from '../recipes.js';
  import { untrack, type Snippet } from 'svelte';
  import { Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import Image from './Image.svelte';
  import { Avatar } from './ui/avatar/index.js';
  import { useCheckCardGroup } from './check-card-context.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';

  export interface CheckCardProps {
    /** Whether the card is selected */
    checked?: boolean;
    /** Default checked state for uncontrolled usage */
    defaultChecked?: boolean;
    /** Value for form/group association */
    value?: unknown;
    /** Title of the card */
    title?: string | Snippet;
    /** Description or secondary text */
    description?: string | Snippet;
    /** Disabled state */
    disabled?: boolean;
    /** Loading state */
    loading?: boolean;
    /** Card size */
    size?: 'default' | 'small' | 'large';
    /** Whether to render outer card border */
    bordered?: boolean;
    /** Optional cover image URL or custom snippet */
    cover?: string | Snippet;
    /** Custom icon, avatar URL, or avatar snippet */
    avatar?: string | Snippet;
    /** Extra content in the header */
    extra?: Snippet;
    /** Card body content */
    children?: Snippet;
    /** Callback when checked state changes */
    onchange?: (checked: boolean) => void;
    /** Additional CSS classes */
    class?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'CheckCard'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'CheckCard'>> | undefined;
    [key: string]: unknown;
  }

  let {
    checked,
    defaultChecked = false,
    value,
    title,
    description,
    disabled = false,
    loading = false,
    size = 'default',
    bordered = true,
    cover,
    avatar,
    extra,
    children,
    onchange,
    class: className = '',
    classNames,
    styles: slotStyles,
    ...restProps
  }: CheckCardProps = $props();

  const config = useComponentConfig();
  const groupCtx = useCheckCardGroup();
  let internalChecked = $state(untrack(() => defaultChecked));
  const effectiveDisabled = $derived(disabled || Boolean(groupCtx?.disabled));
  const effectiveLoading = $derived(loading || Boolean(groupCtx?.loading));
  const effectiveSize = $derived(groupCtx?.size && size === 'default' ? groupCtx.size : size);
  const isChecked = $derived(
    checked !== undefined
      ? checked
      : groupCtx && value !== undefined
        ? groupCtx.isChecked(value)
        : internalChecked,
  );
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'CheckCard',
      props: { checked: isChecked, disabled: effectiveDisabled, loading: effectiveLoading, size: effectiveSize, bordered, title, description },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );

  function handleClick() {
    if (effectiveDisabled || effectiveLoading) return;
    if (groupCtx && value !== undefined && checked === undefined) {
      groupCtx.toggle(value);
      onchange?.(groupCtx.isChecked(value));
      return;
    }
    const next = !isChecked;
    if (checked === undefined) {
      internalChecked = next;
    }
    onchange?.(next);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (effectiveDisabled || effectiveLoading) return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      handleClick();
    }
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  role={groupCtx && !groupCtx.multiple ? 'radio' : 'checkbox'}
  aria-checked={isChecked}
  aria-disabled={effectiveDisabled || effectiveLoading}
  aria-busy={effectiveLoading}
  tabindex={effectiveDisabled || effectiveLoading ? -1 : 0}
  onclick={handleClick}
  onkeydown={handleKeyDown}
  data-svadmin-component="CheckCard"
  data-checked={isChecked ? 'true' : 'false'}
  data-value={value !== undefined ? String(value) : undefined}
  data-size={effectiveSize}
  data-bordered={bordered ? 'true' : 'false'}
  class={cn(
    anatomy.classes.root,
    svadminComponentTokenClasses.checkCard,
    'svadmin-check-card relative flex flex-col justify-between transition-all select-none cursor-pointer rounded-[4px] bg-card text-card-foreground',
    bordered ? 'border' : 'border border-transparent',
    effectiveSize === 'small'
      ? 'p-3 text-xs min-w-[140px]'
      : effectiveSize === 'large'
        ? 'p-5 text-base min-w-[240px]'
        : 'p-4 text-sm min-w-[180px]',
    isChecked
      ? 'border-primary bg-primary/5 shadow-sm'
      : bordered
        ? 'border-border hover:border-primary/50 hover:bg-muted/30'
        : 'hover:bg-muted/30',
    effectiveDisabled && !effectiveLoading && 'bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] border-border cursor-not-allowed hover:border-border hover:bg-[var(--svadmin-fill-2)]',
    effectiveLoading && 'cursor-wait',
    className
  )}
  style={anatomy.styles.root}
  {...restProps}
>
  {#if cover}
    <div
      class={cn(
        'svadmin-check-card__cover overflow-hidden rounded-t-[3px] bg-muted',
        effectiveSize === 'small' ? '-mx-3 -mt-3 mb-2' : effectiveSize === 'large' ? '-mx-5 -mt-5 mb-4' : '-mx-4 -mt-4 mb-3',
      )}
      data-check-card-cover
    >
      {#if typeof cover === 'string'}
        <Image src={cover} alt={typeof title === 'string' ? title : ''} height={144} fit="cover" class="block w-full" />
      {:else}
        {@render cover()}
      {/if}
    </div>
  {/if}
  {#if effectiveLoading}
    <Loader2 class={cn('absolute end-3 top-3 h-4 w-4 animate-spin text-muted-foreground', anatomy.classes.indicator)} style={anatomy.styles.indicator} aria-hidden="true" />
  {/if}
  <!-- Active checkmark ribbon in the top-right corner -->
  {#if isChecked}
    <div
      data-slot="check-card-indicator"
      class={cn('absolute top-0 end-0 w-0 h-0 border-t-[22px] border-s-[22px] border-t-primary border-s-transparent rounded-se-[3px]', anatomy.classes.indicator)}
      style={anatomy.styles.indicator}
      aria-hidden="true"
    >
      <svg
        class="absolute -top-[21px] -start-[11px] w-2.5 h-2.5 text-primary-foreground"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="3.5"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    </div>
  {/if}

  <!-- Header: Avatar + Title + Extra -->
  {#if title || avatar || extra}
    <div data-slot="check-card-header" class={cn('flex items-start justify-between gap-2.5 mb-1.5', anatomy.classes.header)} style={anatomy.styles.header}>
      <div class="flex items-center gap-2.5 min-w-0">
        {#if avatar}
          <div class={cn('shrink-0 flex items-center justify-center', anatomy.classes.avatar)} style={anatomy.styles.avatar} data-slot="check-card-avatar" data-check-card-avatar>
            {#if typeof avatar === 'string'}
              <Avatar
                src={avatar}
                alt={typeof title === 'string' ? title : ''}
                fallback={typeof title === 'string' ? title.charAt(0).toUpperCase() : '?'}
                size={effectiveSize === 'large' ? 'default' : 'sm'}
              />
            {:else}
              {@render avatar()}
            {/if}
          </div>
        {/if}
        {#if typeof title === 'function'}
          {@render title()}
        {:else if title}
          <span data-slot="check-card-title" class={cn('font-semibold text-foreground truncate leading-snug', anatomy.classes.title)} style={anatomy.styles.title}>
            {title}
          </span>
        {/if}
      </div>
      {#if extra}
        <div data-slot="check-card-extra" class={cn('shrink-0 text-muted-foreground text-xs', anatomy.classes.extra)} style={anatomy.styles.extra}>
          {@render extra()}
        </div>
      {/if}
    </div>
  {/if}

  <!-- Description -->
  {#if typeof description === 'function'}
    <div data-slot="check-card-description" class={cn('text-xs text-muted-foreground leading-relaxed line-clamp-2 mt-0.5', anatomy.classes.description)} style={anatomy.styles.description}>
      {@render description()}
    </div>
  {:else if description}
    <p data-slot="check-card-description" class={cn('text-xs text-muted-foreground leading-relaxed line-clamp-2 mt-0.5', anatomy.classes.description)} style={anatomy.styles.description}>
      {description}
    </p>
  {/if}

  <!-- Body Content -->
  {#if children}
    <div class="mt-2 text-xs text-foreground/90">
      {@render children()}
    </div>
  {/if}
</div>
