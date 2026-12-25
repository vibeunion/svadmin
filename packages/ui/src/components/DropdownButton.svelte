<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { ButtonSize, ButtonVariant } from './ui/button/index.js';

  export type DropdownButtonType =
    | 'default'
    | 'primary'
    | 'outline'
    | 'secondary'
    | 'dashed'
    | 'destructive';

  export type DropdownButtonSize = 'mini' | 'small' | 'default' | 'large';
  export type DropdownButtonAlign = 'start' | 'end';

  export interface DropdownButtonMenuItem {
    readonly key: string;
    readonly label: string;
    readonly disabled?: boolean | undefined;
    readonly danger?: boolean | undefined;
    readonly destructive?: boolean | undefined;
    readonly dividerBefore?: boolean | undefined;
    readonly shortcut?: string | undefined;
    readonly children?: readonly DropdownButtonMenuItem[] | undefined;
  }

  export type DropdownButtonItem = DropdownButtonMenuItem;

  export interface DropdownButtonProps {
    items?: readonly DropdownButtonMenuItem[] | undefined;
    type?: DropdownButtonType | undefined;
    variant?: ButtonVariant | undefined;
    size?: DropdownButtonSize | ButtonSize | undefined;
    align?: DropdownButtonAlign | undefined;
    trigger?: 'click' | 'hover' | undefined;
    popupMaxHeight?: number | string | undefined;
    disabled?: boolean | undefined;
    loading?: boolean | undefined;
    danger?: boolean | undefined;
    open?: boolean | undefined;
    triggerAriaLabel?: string | undefined;
    icon?: Snippet | undefined;
    menu?: Snippet | undefined;
    overlay?: Snippet | undefined;
    onclick?: ((event: MouseEvent) => void) | undefined;
    onClick?: ((event: MouseEvent) => void) | undefined;
    onSelect?: ((key: string, item: DropdownButtonMenuItem) => void) | undefined;
    onselect?: ((key: string) => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    class?: string | undefined;
    style?: string | undefined;
    children?: Snippet | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Loader2, MoreHorizontal } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { hasComponentConfig, resolveSizeToken, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { Button } from './ui/button/index.js';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';

  let {
    items = [],
    type,
    variant,
    size: sizeProp,
    align = 'end',
    trigger = 'click',
    popupMaxHeight,
    disabled: disabledProp,
    loading = false,
    danger = false,
    open = $bindable(false),
    triggerAriaLabel,
    icon,
    menu,
    overlay,
    onclick,
    onClick,
    onSelect,
    onselect,
    onOpenChange,
    class: className = '',
    style,
    children,
  }: DropdownButtonProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const hasConfig = hasComponentConfig();
  const activeLocale = $derived(
    resolveComponentLocale({
      configLocale: hasConfig ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const resolvedAriaLabel = $derived(
    triggerAriaLabel ?? componentText(i18n, activeLocale, 'common.moreActions', config.localeMessages),
  );

  const effectiveDisabled = $derived(Boolean(disabledProp ?? config.componentDisabled ?? false));
  const resolvedSize = $derived<DropdownButtonSize | ButtonSize>(
    sizeProp ?? (resolveSizeToken(undefined, config) as DropdownButtonSize),
  );

  const buttonSize = $derived<ButtonSize>(
    resolvedSize === 'mini' || resolvedSize === 'xs'
      ? 'xs'
      : resolvedSize === 'small' || resolvedSize === 'sm'
        ? 'sm'
        : resolvedSize === 'large' || resolvedSize === 'lg'
          ? 'lg'
          : resolvedSize === 'icon' ||
              resolvedSize === 'icon-xs' ||
              resolvedSize === 'icon-sm' ||
              resolvedSize === 'icon-lg'
            ? resolvedSize
            : 'default',
  );

  const triggerIconSize = $derived<'icon-xs' | 'icon-sm' | 'icon' | 'icon-lg'>(
    resolvedSize === 'mini' || resolvedSize === 'xs' || resolvedSize === 'icon-xs'
      ? 'icon-xs'
      : resolvedSize === 'small' || resolvedSize === 'sm' || resolvedSize === 'icon-sm'
        ? 'icon-sm'
        : resolvedSize === 'large' || resolvedSize === 'lg' || resolvedSize === 'icon-lg'
          ? 'icon-lg'
          : 'icon',
  );

  const buttonVariant = $derived<ButtonVariant>(
    variant !== undefined
      ? variant
      : danger && (type === 'primary' || type === 'default')
        ? 'destructive'
        : type === 'primary' || type === 'default'
          ? 'default'
          : type === 'secondary'
            ? 'secondary'
            : type === 'dashed'
              ? 'dashed'
              : type === 'destructive'
                ? 'destructive'
                : 'outline',
  );

  function handlePrimaryClick(event: MouseEvent): void {
    if (effectiveDisabled || loading) return;
    onclick?.(event);
    onClick?.(event);
  }

  function handleMenuOpenChange(next: boolean): void {
    open = next;
    onOpenChange?.(next);
  }

  function handleItemSelect(item: DropdownButtonMenuItem): void {
    if (item.disabled) return;
    onselect?.(item.key);
    onSelect?.(item.key, item);
    handleMenuOpenChange(false);
  }
</script>

<div
  role="group"
  data-svadmin-component="DropdownButton"
  data-slot="dropdown-button"
  data-size={resolvedSize}
  data-type={type ?? variant ?? 'outline'}
  {style}
  class={cn('svadmin-dropdown-button svadmin-button-group inline-flex items-stretch', className)}
>
  <Button
    type="button"
    variant={buttonVariant}
    size={buttonSize}
    {...(danger ? { status: 'danger' as const } : {})}
    disabled={effectiveDisabled || loading}
    data-slot="dropdown-button-main"
    class="rounded-e-none"
    onclick={handlePrimaryClick}
  >
    {#if loading}
      <Loader2 class="size-3.5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
    {/if}
    {@render children?.()}
  </Button>

  <DropdownMenu.Root bind:open {trigger} onOpenChange={handleMenuOpenChange}>
    <DropdownMenu.Trigger disabled={effectiveDisabled}>
      {#snippet child({ props })}
        <Button
          {...props}
          type="button"
          variant={buttonVariant}
          size={triggerIconSize}
          {...(danger ? { status: 'danger' as const } : {})}
          disabled={effectiveDisabled}
          aria-label={resolvedAriaLabel}
          data-slot="dropdown-button-trigger"
          class={cn(
            '-ms-px rounded-s-none',
            (buttonVariant === 'default' || buttonVariant === 'destructive') &&
              'border-s border-s-primary-foreground/25',
          )}
        >
          {#if icon}
            {@render icon()}
          {:else if children}
            <ChevronDown class="size-3.5 shrink-0" aria-hidden="true" />
          {:else}
            <MoreHorizontal class="size-3.5 shrink-0" aria-hidden="true" />
          {/if}
        </Button>
      {/snippet}
    </DropdownMenu.Trigger>

    <DropdownMenu.Content {align} {...(popupMaxHeight !== undefined ? { popupMaxHeight } : {})} class="min-w-40">
      {#if menu}
        {@render menu()}
      {:else if overlay}
        {@render overlay()}
      {:else}
        {#each items as item (item.key)}
          {#if item.dividerBefore}
            <DropdownMenu.Separator />
          {/if}
          {#if item.children?.length}
            <DropdownMenu.Sub>
              <div data-dropdown-submenu={item.key}>
                <DropdownMenu.SubTrigger disabled={Boolean(item.disabled)}>
                  {item.label}
                </DropdownMenu.SubTrigger>
                <DropdownMenu.SubContent>
                  {#each item.children as subItem (subItem.key)}
                    <DropdownMenu.Item
                      disabled={Boolean(subItem.disabled)}
                      destructive={Boolean(subItem.danger ?? subItem.destructive)}
                      data-dropdown-button-key={subItem.key}
                      onclick={() => handleItemSelect(subItem)}
                    >
                      <span class="flex-1 truncate">{subItem.label}</span>
                      {#if subItem.shortcut}
                        <kbd class="ms-3 font-mono text-[11px] text-muted-foreground">{subItem.shortcut}</kbd>
                      {/if}
                    </DropdownMenu.Item>
                  {/each}
                </DropdownMenu.SubContent>
              </div>
            </DropdownMenu.Sub>
          {:else}
            <DropdownMenu.Item
              disabled={Boolean(item.disabled)}
              destructive={Boolean(item.danger ?? item.destructive)}
              data-dropdown-button-key={item.key}
              onclick={() => handleItemSelect(item)}
            >
              <span class="flex-1 truncate">{item.label}</span>
              {#if item.shortcut}
                <kbd class="ms-3 font-mono text-[11px] text-muted-foreground">{item.shortcut}</kbd>
              {/if}
            </DropdownMenu.Item>
          {/if}
        {/each}
      {/if}
    </DropdownMenu.Content>
  </DropdownMenu.Root>
</div>
