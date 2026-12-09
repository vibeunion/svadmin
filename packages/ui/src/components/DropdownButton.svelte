<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronDown, MoreHorizontal } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { Button, type ButtonSize, type ButtonVariant } from './ui/button/index.js';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';

  export interface DropdownButtonItem {
    key: string;
    label: string;
    disabled?: boolean;
    destructive?: boolean;
    children?: DropdownButtonItem[];
  }

  let {
    items = [],
    variant = 'outline',
    size = 'default',
    trigger = 'click',
    popupMaxHeight,
    disabled = false,
    icon,
    class: className = '',
    children,
    overlay,
    onclick,
    onselect,
  }: {
    items?: DropdownButtonItem[];
    variant?: ButtonVariant;
    size?: ButtonSize;
    trigger?: 'click' | 'hover';
    popupMaxHeight?: number | string;
    disabled?: boolean;
    icon?: Snippet;
    class?: string;
    children?: Snippet;
    overlay?: Snippet;
    onclick?: (event: MouseEvent) => void;
    onselect?: ((key: string) => void) | undefined;
  } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const hasConfig = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: hasConfig ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const moreActionsLabel = $derived(componentText(i18n, activeLocale, 'common.moreActions', config.localeMessages));
</script>

<div class={cn('svadmin-dropdown-button inline-flex items-stretch', className)} data-svadmin-component="DropdownButton">
  <Button {variant} {size} {disabled} class="rounded-e-none border-e-0" {onclick}>
    {@render children?.()}
  </Button>
  <DropdownMenu.Root {trigger}>
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        <Button {variant} {size} {disabled} class="rounded-s-none px-2" aria-label={moreActionsLabel} {...props}>
          {#if icon}
            {@render icon()}
          {:else if children}
            <ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />
          {:else}
            <MoreHorizontal class="h-3.5 w-3.5" aria-hidden="true" />
          {/if}
        </Button>
      {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content align="end" {popupMaxHeight}>
      {#if overlay}
        {@render overlay()}
      {:else}
        {#each items as item (item.key)}
          {#if item.children?.length}
            <DropdownMenu.Sub>
              <div data-dropdown-submenu={item.key}>
                <DropdownMenu.SubTrigger disabled={item.disabled ?? false}>
                  {item.label}
                </DropdownMenu.SubTrigger>
                <DropdownMenu.SubContent>
                  {#each item.children as subItem (subItem.key)}
                    <DropdownMenu.Item
                      disabled={subItem.disabled ?? false}
                      destructive={subItem.destructive ?? false}
                      onclick={() => { onselect?.(subItem.key); }}
                    >
                      {subItem.label}
                    </DropdownMenu.Item>
                  {/each}
                </DropdownMenu.SubContent>
              </div>
            </DropdownMenu.Sub>
          {:else}
            <DropdownMenu.Item
              disabled={item.disabled ?? false}
              destructive={item.destructive ?? false}
              onclick={() => { onselect?.(item.key); }}
            >
              {item.label}
            </DropdownMenu.Item>
          {/if}
        {/each}
      {/if}
    </DropdownMenu.Content>
  </DropdownMenu.Root>
</div>
