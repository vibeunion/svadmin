<script lang="ts">
  import type { MenuItem } from '@svadmin/core';
  import { captureAdminContext } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import { cn } from '../utils.js';
  import { getPath } from '../router-state.svelte.js';
  import { hasActiveMenuDescendant, resolveFirstMenuHref } from './admin-route-helpers.js';
  import type { MenuItemRenderSnippet, SubMenuItemRenderSnippet } from './admin-app-helpers.js';

  interface Props {
    items: readonly MenuItem[];
    navigation: 'side' | 'top' | 'mix' | 'split';
    title: string;
    inline?: boolean;
    activeMixRoot?: MenuItem | null;
    activeParentKeys: ReadonlySet<string>;
    maxTopNavItems?: number | undefined;
    menuItemRender?: MenuItemRenderSnippet | undefined;
    subMenuItemRender?: SubMenuItemRenderSnippet | undefined;
    formatMenuHref: (href: string | undefined) => string;
    onSelectRoot?: ((item: MenuItem) => void) | undefined;
    loadOverflowList: () => Promise<typeof import('./OverflowList.svelte')>;
  }

  let {
    items,
    navigation,
    title,
    inline = false,
    activeMixRoot = null,
    activeParentKeys,
    maxTopNavItems,
    menuItemRender,
    subMenuItemRender,
    formatMenuHref,
    onSelectRoot,
    loadOverflowList,
  }: Props = $props();

  const i18n = useTranslation();
  const adminContext = captureAdminContext();
</script>

<nav class={cn('svadmin-top-navigation print:hidden flex min-w-0 items-center gap-1 overflow-x-auto overscroll-x-contain', inline ? 'svadmin-top-navigation--inline flex-auto border-b-0 bg-transparent p-0' : 'border-b border-border bg-background px-5 py-2 in-data-[svadmin-navigation=mix]:not-in-data-[svadmin-navigation-theme=dark]:bg-[color-mix(in_srgb,var(--background)_94%,var(--card))] in-data-[svadmin-navigation=top]:not-in-data-[svadmin-navigation-theme=dark]:bg-[color-mix(in_srgb,var(--background)_94%,var(--card))] in-data-[svadmin-navigation-theme=dark]:border-[var(--svadmin-menu-dark-border)] in-data-[svadmin-navigation-theme=dark]:bg-[var(--svadmin-menu-dark-bg)] in-data-[svadmin-navigation-theme=dark]:text-[var(--svadmin-menu-dark-fg)]')} aria-label={title} data-svadmin-top-nav>
  {#snippet topNavItem(menuItem: MenuItem)}
    {@const isMixActive = navigation === 'mix' && activeMixRoot?.name === menuItem.name}
    {@const isPathActive = hasActiveMenuDescendant(menuItem, getPath(), activeParentKeys)}
    {@const active = navigation === 'mix' ? isMixActive : isPathActive}
    {@const targetHref = resolveFirstMenuHref(menuItem)}
    {#if navigation === 'top' && menuItem.children && menuItem.children.length > 0}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props }: { props: Record<string, unknown> })}
            <button type="button" class={cn("svadmin-top-navigation__item shrink-0 whitespace-nowrap rounded-[2px] px-3 py-1.5 text-sm no-underline transition-colors hover:bg-[var(--svadmin-fill-2,var(--accent))] hover:text-accent-foreground in-data-[svadmin-navigation-theme=dark]:text-sidebar-foreground in-data-[svadmin-navigation-theme=dark]:hover:bg-sidebar-accent in-data-[svadmin-navigation-theme=dark]:hover:text-sidebar-accent-foreground", active ? "is-active bg-[var(--svadmin-fill-2,var(--accent))] font-semibold text-accent-foreground in-data-[svadmin-navigation-theme=dark]:bg-sidebar-accent in-data-[svadmin-navigation-theme=dark]:text-sidebar-accent-foreground" : "font-medium text-muted-foreground")} {...props}>
              {#if subMenuItemRender}
                {@render subMenuItemRender({ item: menuItem, isActive: active, collapsed: false })}
              {:else}
                {menuItem.label ?? i18n.t(`menu.${menuItem.name}`)}
              {/if}
            </button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="start">
          {#each menuItem.children as childItem (childItem.name)}
            {#if childItem.children && childItem.children.length > 0}
              <DropdownMenu.Sub>
                <DropdownMenu.SubTrigger>
                  {#if subMenuItemRender}
                    {@render subMenuItemRender({ item: childItem, isActive: hasActiveMenuDescendant(childItem, getPath(), activeParentKeys), collapsed: false })}
                  {:else}
                    {childItem.label ?? i18n.t(`menu.${childItem.name}`)}
                  {/if}
                </DropdownMenu.SubTrigger>
                <DropdownMenu.SubContent>
                  {#each childItem.children as grandChild (grandChild.name)}
                    <DropdownMenu.Item onclick={() => {
                      const h = resolveFirstMenuHref(grandChild);
                      if (h) void adminContext.navigate(h);
                    }}>
                      {grandChild.label ?? i18n.t(`menu.${grandChild.name}`)}
                    </DropdownMenu.Item>
                  {/each}
                </DropdownMenu.SubContent>
              </DropdownMenu.Sub>
            {:else}
              <DropdownMenu.Item onclick={() => { if (childItem.href) void adminContext.navigate(childItem.href); }}>
                {childItem.label ?? i18n.t(`menu.${childItem.name}`)}
              </DropdownMenu.Item>
            {/if}
          {/each}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    {:else}
      <a
        class={cn("svadmin-top-navigation__item shrink-0 whitespace-nowrap rounded-[2px] px-3 py-1.5 text-sm no-underline transition-colors hover:bg-[var(--svadmin-fill-2,var(--accent))] hover:text-accent-foreground in-data-[svadmin-navigation-theme=dark]:text-sidebar-foreground in-data-[svadmin-navigation-theme=dark]:hover:bg-sidebar-accent in-data-[svadmin-navigation-theme=dark]:hover:text-sidebar-accent-foreground", active ? "is-active bg-[var(--svadmin-fill-2,var(--accent))] font-semibold text-accent-foreground in-data-[svadmin-navigation-theme=dark]:bg-sidebar-accent in-data-[svadmin-navigation-theme=dark]:text-sidebar-accent-foreground" : "font-medium text-muted-foreground")}
        href={formatMenuHref(targetHref)}
        onclick={(event) => {
          event.preventDefault();
          if (navigation === 'mix') {
            onSelectRoot?.(menuItem);
          }
          if (targetHref) {
            void adminContext.navigate(targetHref);
          }
        }}
      >
        {#if menuItemRender}
          {@render menuItemRender({ item: menuItem, isActive: active, collapsed: false })}
        {:else}
          {menuItem.label ?? i18n.t(`menu.${menuItem.name}`)}
        {/if}
      </a>
    {/if}
  {/snippet}
  {#await loadOverflowList()}
    {@const visibleFallback = maxTopNavItems !== undefined && items.length > maxTopNavItems ? items.slice(0, maxTopNavItems) : items}
    <div class="svadmin-overflow-list flex items-center gap-1 min-w-0" data-svadmin-component="OverflowList">
      {#each visibleFallback as menuItem (menuItem.name)}
        <div class="shrink-0" data-svadmin-overflow-item>
          {@render topNavItem(menuItem)}
        </div>
      {/each}
      {#if items.length > visibleFallback.length}
        <button type="button" data-svadmin-overflow-trigger class="svadmin-overflow-trigger">•••</button>
      {/if}
    </div>
  {:then overflowListModule}
    <overflowListModule.default items={[...items]} {...(maxTopNavItems !== undefined ? { maxVisible: maxTopNavItems } : {})} overflowLabel="•••" item={topNavItem} />
  {/await}
</nav>
