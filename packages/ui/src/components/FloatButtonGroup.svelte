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
    trigger?: 'click' | 'hover';
    open?: boolean;
    defaultOpen?: boolean;
    shape?: FloatButtonShape;
    position?: FloatButtonPosition;
    placement?: FloatButtonPlacement;
    type?: 'default' | 'primary';
    icon?: Snippet;
    closeIcon?: Snippet;
    tooltip?: string;
    ariaLabel?: string;
    class?: string;
    children?: Snippet;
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
  const activeLocale = $derived(
    resolveComponentLocale({
      configLocale: configProvided ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const ariaLabel = $derived(
    ariaLabelProp ?? componentText(i18n, activeLocale, 'floatButton.menuLabel', config.localeMessages),
  );
  const isRtl = $derived(config.direction === 'rtl');
  const tooltipSide = $derived<'left' | 'right'>(
    position.endsWith('left') ? (isRtl ? 'left' : 'right') : isRtl ? 'right' : 'left',
  );

  let containerEl: HTMLElement | null = $state(null);
  let triggerBtn: HTMLButtonElement | null = $state(null);

  setContext('svadmin-float-button-group', {
    get shape() { return shape; },
  });

  const resolvedPlacement = $derived<FloatButtonPlacement>(
    placement ?? (position.startsWith('bottom') ? 'top' : 'bottom'),
  );

  const cornerPosClass = $derived(
    position === 'bottom-left'
      ? 'bottom-6 start-6'
      : position === 'top-right'
        ? 'top-6 end-6'
        : position === 'top-left'
          ? 'top-6 start-6'
          : 'bottom-6 end-6',
  );

  function setOpen(next: boolean): void {
    if (open === next) return;
    open = next;
    onopenchange?.(next);
  }

  function toggle(): void {
    setOpen(!open);
  }

  onMount(() => {
    function handleClickOutside(event: MouseEvent): void {
      if (trigger === 'click' && open && containerEl && !containerEl.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeydown(event: KeyboardEvent): void {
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
      'svadmin-float-button-group__trigger relative flex h-11 w-11 items-center justify-center border shadow-md transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none cursor-pointer',
      shape === 'circle' ? 'rounded-full' : 'rounded-md',
      type === 'primary'
        ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
        : 'border-border bg-card text-foreground hover:bg-[var(--svadmin-fill-2)]',
    )}
  >
    <div
      class={cn(
        'svadmin-float-button-group__icon flex items-center justify-center transition-transform duration-200 motion-reduce:transition-none',
        open && 'rotate-90',
      )}
    >
      {#if open}
        {#if closeIcon}{@render closeIcon()}{:else}<X size={20} />{/if}
      {:else}
        {#if icon}{@render icon()}{:else}<Plus size={20} />{/if}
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
    'svadmin-float-button-group fixed z-60 inline-flex items-center gap-2.5 transition-all select-none motion-reduce:transition-none',
    cornerPosClass,
    placementContainerClasses[resolvedPlacement],
    className,
  )}
  onmouseenter={() => {
    if (trigger === 'hover') setOpen(true);
  }}
  onmouseleave={() => {
    if (trigger === 'hover') setOpen(false);
  }}
  role="region"
  aria-label={ariaLabel}
>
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

  {#if open && children}
    <div
      class={cn(
        'svadmin-float-button-group__list flex items-center gap-2 transition-all animate-in fade-in-0 zoom-in-95 duration-150 motion-reduce:animate-none',
        placementContainerClasses[resolvedPlacement],
      )}
    >
      {@render children()}
    </div>
  {/if}
</div>
