<script lang="ts">
  import { onMount, setContext, type Snippet } from 'svelte';
  import { Plus, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';
  import * as Tooltip from './ui/tooltip/index.js';

  export type FloatButtonPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  export type FloatButtonPlacement = 'top' | 'bottom' | 'left' | 'right';
  export type FloatButtonShape = 'circle' | 'square';

  export interface FloatButtonGroupProps {
    /** Trigger mode to open the button group */
    trigger?: 'click' | 'hover';
    /** Two-way bindable open state */
    open?: boolean;
    /** Default open state */
    defaultOpen?: boolean;
    /** Shape of the main button */
    shape?: FloatButtonShape;
    /** Screen corner position */
    position?: FloatButtonPosition;
    /** Direction to expand child buttons */
    placement?: FloatButtonPlacement;
    /** Primary button style */
    type?: 'default' | 'primary';
    /** Custom main icon snippet */
    icon?: Snippet;
    /** Custom close icon snippet */
    closeIcon?: Snippet;
    /** Tooltip hint */
    tooltip?: string;
    /** Accessible label */
    ariaLabel?: string;
    /** Additional CSS classes */
    class?: string;
    /** Child buttons slot */
    children?: Snippet;
    /** Callback when open state changes */
    onopenchange?: (open: boolean) => void;
  }

  let {
    trigger = 'click',
    defaultOpen = false,
    open = $bindable(defaultOpen),
    shape = 'circle',
    position = 'bottom-right',
    placement,
    type = 'primary',
    icon,
    closeIcon,
    tooltip,
    ariaLabel: ariaLabelProp,
    class: className = '',
    children,
    onopenchange,
  }: FloatButtonGroupProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configProvided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const ariaLabel = $derived(
    ariaLabelProp ?? componentText(i18n, activeLocale, 'floatButton.menuLabel', config.localeMessages),
  );
  const isRtl = $derived(config.direction === 'rtl');
  const tooltipSide = $derived<'left' | 'right'>(
    position.endsWith('left') ? (isRtl ? 'left' : 'right') : (isRtl ? 'right' : 'left'),
  );

  let containerEl: HTMLElement | null = $state(null);
  let triggerBtn: HTMLButtonElement | null = $state(null);

  setContext('svadmin-float-button-group', {
    get shape() { return shape; },
  });

  const resolvedPlacement = $derived<FloatButtonPlacement>(
    placement ?? (position.startsWith('bottom') ? 'top' : 'bottom'),
  );

  function setOpen(next: boolean) {
    if (open === next) return;
    open = next;
    onopenchange?.(next);
  }

  function toggle() {
    setOpen(!open);
  }

  function handleMouseEnter() {
    if (trigger === 'hover') {
      setOpen(true);
    }
  }

  function handleMouseLeave() {
    if (trigger === 'hover') {
      setOpen(false);
    }
  }

  onMount(() => {
    function handleClickOutside(event: MouseEvent) {
      if (trigger === 'click' && open && containerEl && !containerEl.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeydown(event: KeyboardEvent) {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerBtn?.focus();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeydown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeydown);
    };
  });

  const placementContainerClasses: Record<FloatButtonPlacement, string> = {
    top: 'flex-col-reverse',
    bottom: 'flex-col',
    left: 'flex-row-reverse',
    right: 'flex-row',
  };
</script>

{#snippet triggerButton(extraProps: Record<string, unknown> = {})}
  <button
    bind:this={triggerBtn}
    type="button"
    {...extraProps}
    onclick={(event) => {
      (extraProps['onclick'] as ((e: MouseEvent) => void) | undefined)?.(event);
      if (trigger === 'click') toggle();
    }}
    aria-expanded={open}
    aria-label={ariaLabel}
    class={cn(
      'svadmin-float-button-group__trigger relative flex h-11 w-11 items-center justify-center border shadow-md transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      shape === 'circle' ? 'rounded-full' : 'rounded',
      type === 'primary'
        ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
        : 'border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground',
    )}
  >
    <div
      class={cn(
        'svadmin-float-button-group__icon flex items-center justify-center transition-transform duration-200',
        open && 'rotate-90',
      )}
    >
      {#if open}
        {#if closeIcon}
          {@render closeIcon()}
        {:else}
          <X size={20} />
        {/if}
      {:else}
        {#if icon}
          {@render icon()}
        {:else}
          <Plus size={20} />
        {/if}
      {/if}
    </div>
  </button>
{/snippet}

<div
  bind:this={containerEl}
  data-svadmin-component="FloatButtonGroup"
  data-position={position}
  data-placement={resolvedPlacement}
  data-open={open}
  class={cn(
    'svadmin-float-button-group fixed z-60 inline-flex items-center gap-2.5 transition-all select-none',
    placementContainerClasses[resolvedPlacement],
    className,
  )}
  onmouseenter={handleMouseEnter}
  onmouseleave={handleMouseLeave}
  role="region"
  aria-label={ariaLabel}
>
  <!-- Main Trigger Button -->
  {#if tooltip}
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          {@render triggerButton(props as Record<string, unknown>)}
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side={tooltipSide}>{tooltip}</Tooltip.Content>
    </Tooltip.Root>
  {:else}
    {@render triggerButton()}
  {/if}

  <!-- Child Buttons List -->
  {#if open && children}
    <div
      class={cn(
        'svadmin-float-button-group__list flex items-center gap-2 transition-all animate-in fade-in-0 zoom-in-95 duration-150',
        placementContainerClasses[resolvedPlacement],
      )}
    >
      {@render children()}
    </div>
  {/if}
</div>

<style>
  .svadmin-float-button-group[data-position='bottom-right'] { inset-block-end: 1.5rem; inset-inline-end: 1.5rem; }
  .svadmin-float-button-group[data-position='bottom-left'] { inset-block-end: 1.5rem; inset-inline-start: 1.5rem; }
  .svadmin-float-button-group[data-position='top-right'] { inset-block-start: 1.5rem; inset-inline-end: 1.5rem; }
  .svadmin-float-button-group[data-position='top-left'] { inset-block-start: 1.5rem; inset-inline-start: 1.5rem; }
  @media (prefers-reduced-motion: reduce) {
    .svadmin-float-button-group,
    .svadmin-float-button-group__trigger,
    .svadmin-float-button-group__icon,
    .svadmin-float-button-group__list {
      transition: none;
      animation: none;
    }
  }
</style>
