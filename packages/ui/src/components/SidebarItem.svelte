<script lang="ts">
  import { svadminComponentTokenClasses } from '../recipes.js';
  import { captureAdminContext, type MenuItem } from '@svadmin/core';
  import { isRtlLocale } from '@svadmin/core/locales/loader';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from './component-config.js';
  import * as Collapsible from './ui/collapsible/index.js';
  import * as Tooltip from './ui/tooltip/index.js';
  import { Badge } from './ui/badge/index.js';
  import SidebarItem from './SidebarItem.svelte';
  import type { MenuItemRenderSnippet, SubMenuItemRenderSnippet } from './admin-app-helpers.js';
  import { resolveLocalizedText } from './layout-nav-helpers.svelte.js';
  import { resolveIcon, type IconComponent } from '../icons.js';
  import {
    Settings,
    ChevronDown, ChevronRight, ExternalLink,
    Circle,
  } from '@lucide/svelte';


  let {
    item,
    currentPath,
    collapsed = false,
    depth = 0,
    accordionOpen,
    onAccordionToggle,
    menuItemRender,
    subMenuItemRender,
  }: {
    item: MenuItem;
    currentPath: string;
    collapsed?: boolean;
    depth?: number;
    accordionOpen?: boolean | undefined;
    onAccordionToggle?: ((name: string, nextOpen: boolean) => void) | undefined;
    menuItemRender?: MenuItemRenderSnippet | undefined;
    subMenuItemRender?: SubMenuItemRenderSnippet | undefined;
  } = $props();
  const adminContext = captureAdminContext();
  const i18n = useTranslation();
  const componentConfig = useComponentConfig();
  const componentConfigActive = hasComponentConfig();
  const isRtl = $derived(
    isRtlDirection(typeof document !== 'undefined' ? document.documentElement : null, componentConfigActive ? componentConfig.direction : undefined)
      || isRtlLocale(i18n.locale),
  );

  function getIcon(name?: unknown): IconComponent {
    const fallback = (depth === 0 ? Settings : Circle) as IconComponent;
    if (!name) return fallback;
    if (typeof name !== 'string') return name as IconComponent;
    return resolveIcon(name, Settings as IconComponent) ?? (Settings as IconComponent);
  }

  function getLabel(mi: MenuItem): string {
    if (mi.label !== undefined) return mi.label;
    const translated = i18n.t(`menu.${mi.name}`);
    return translated && translated !== `menu.${mi.name}` ? translated : mi.name;
  }

  function isActive(itemHref: string | undefined): boolean {
    if (!itemHref) return false;
    const baseHref = itemHref.replace(/^#/, '').split(/[?#]/)[0] || '/';
    const baseCurrentPath = currentPath.replace(/^#/, '').split(/[?#]/)[0] || '/';
    if (baseHref === '/') return baseCurrentPath === '/';
    return baseCurrentPath.startsWith(baseHref) && (baseCurrentPath.length === baseHref.length || baseCurrentPath[baseHref.length] === '/');
  }

  function hasActiveChild(menuItem: MenuItem): boolean {
    if (isActive(menuItem.href)) return true;
    return menuItem.children?.some((c: MenuItem) => hasActiveChild(c)) ?? false;
  }

  function isExternalItem(menuItem: MenuItem): boolean {
    return menuItem.target === '_blank' || Boolean(menuItem.href?.startsWith('http'));
  }

  function formatMenuItemHref(menuItem: MenuItem): string | undefined {
    if (!menuItem.href) return undefined;
    return isExternalItem(menuItem) ? menuItem.href : adminContext.formatLink(menuItem.href);
  }

  const hasChildren = $derived(item.children && item.children.length > 0);
  const active = $derived(isActive(item.href));
  const childActive = $derived(hasActiveChild(item));
  const isExternal = $derived(isExternalItem(item));

  const finalHref = $derived(formatMenuItemHref(item));

  let isOpen = $state(false);
  let flyoutOpen = $state(false);
  let openSubFlyouts = $state<Record<number, string | null>>({});
  $effect(() => { if (childActive) isOpen = true; });
  const effectiveOpen = $derived(accordionOpen !== undefined ? accordionOpen : isOpen);
  function handleCollapsibleOpenChange(next: boolean): void {
    isOpen = next;
    onAccordionToggle?.(item.name, next);
  }

  function closeAllFlyouts(): void {
    flyoutOpen = false;
    openSubFlyouts = {};
  }

  function handleNavigationClick(
    event: MouseEvent,
    targetHref: string | undefined,
    external = false,
    closeFlyout = false,
  ): void {
    if (closeFlyout) closeAllFlyouts();
    if (external || !targetHref) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    void adminContext.navigate(targetHref);
  }

  const Icon = $derived(getIcon(item.icon));
  const label = $derived(getLabel(item));
  const soon = $derived(Boolean((item.meta as { soon?: boolean } | undefined)?.soon));
  const soonLabel = $derived(resolveLocalizedText(i18n, 'menu.soon', 'Soon', '即将推出'));

  const isTopLevel = $derived(depth === 0);
  const indentPx = $derived(isTopLevel ? 10 : 10 + depth * 16);
  const menuBase = `${svadminComponentTokenClasses.sidebarItem} sidebar-menu-item relative cursor-pointer [-webkit-tap-highlight-color:transparent] focus-visible:border-ring focus-visible:[outline-style:solid] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-ring supports-[color:color-mix(in_lab,red,red)]:focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)] [.layout-clean-flat_&]:shadow-none [.layout-clean-flat_&:hover]:bg-[color-mix(in_oklch,var(--sidebar-accent)_72%,transparent)] [.layout-clean-flat_&:hover]:text-sidebar-foreground [.layout-clean-flat[data-theme=default]_&]:min-h-10 [.layout-clean-flat[data-theme=default]_&]:my-0.5 [.layout-clean-flat[data-theme=default]_&]:px-3 [.layout-clean-flat[data-theme=default]_&]:rounded-[2px] [.layout-clean-flat[data-theme=default]_&]:text-sidebar-foreground [.layout-clean-flat[data-theme=default]_&]:text-[length:var(--svadmin-text-body)] [.layout-clean-flat[data-theme=default]_&]:font-normal [.layout-clean-flat[data-theme=default]_&:hover]:bg-[var(--svadmin-fill-2,var(--muted))] [.layout-clean-flat[data-theme=default]_&:hover]:text-muted-foreground in-data-[svadmin-navigation-theme=dark]:text-sidebar-foreground in-data-[svadmin-navigation-theme=dark]:hover:bg-sidebar-accent in-data-[svadmin-navigation-theme=dark]:hover:text-sidebar-accent-foreground in-data-[svadmin-navigation-theme=dark-sider]:text-sidebar-foreground in-data-[svadmin-navigation-theme=dark-sider]:hover:bg-[var(--svadmin-menu-dark-hover)] in-data-[svadmin-navigation-theme=dark-sider]:hover:text-[var(--svadmin-text-white,Canvas)]`;
  const menuActiveBase = `${svadminComponentTokenClasses.sidebarItemActive} sidebar-menu-item-active relative [.layout-clean-flat_&]:before:content-none [.layout-clean-flat_&]:bg-sidebar-accent [.layout-clean-flat_&]:text-sidebar-primary [.layout-clean-flat_&]:font-semibold [.layout-clean-flat_&]:shadow-none [.layout-clean-flat_&>svg]:text-sidebar-primary [.layout-clean-flat_&>svg]:opacity-100 [.layout-clean-flat[data-theme=default]_&]:bg-[var(--svadmin-fill-2,var(--muted))] [.layout-clean-flat[data-theme=default]_&]:text-primary [.layout-clean-flat[data-theme=default]_&]:font-medium [.layout-clean-flat[data-theme=default]_&>svg]:text-primary [.layout-clean-flat[data-theme=default]_&]:before:w-0 [.layout-clean-flat[data-theme=default]_&]:before:content-none in-data-[svadmin-navigation-theme=dark]:bg-sidebar-accent in-data-[svadmin-navigation-theme=dark]:text-sidebar-accent-foreground in-data-[svadmin-navigation-theme=dark-sider]:bg-[color-mix(in_srgb,var(--primary)_24%,var(--svadmin-menu-dark-bg))] in-data-[svadmin-navigation-theme=dark-sider]:text-[var(--svadmin-text-white,Canvas)] in-data-[svadmin-navigation-theme=dark-sider]:font-medium in-data-[svadmin-navigation-theme=dark-sider]:[&>svg]:text-[var(--primary-5,var(--primary))]`;
</script>

{#snippet flyoutMenuList(nodes: readonly MenuItem[], flyoutDepth: number)}
  {#each nodes as child (child.name)}
    {#if !child.meta?.hidden}
      {@const childChildren = (child.children ?? []).filter((c) => !c.meta?.hidden)}
      {@const childHasChildren = childChildren.length > 0}
      {@const childExternal = isExternalItem(child)}
      {@const childHref = formatMenuItemHref(child)}
      {@const childIsActive = isActive(child.href) || hasActiveChild(child)}
      {#if childHasChildren}
        {@const subOpen = openSubFlyouts[flyoutDepth] === child.name}
        <div
          class="relative"
          role="none"
          onmouseenter={() => { openSubFlyouts = { ...openSubFlyouts, [flyoutDepth]: child.name }; }}
          onmouseleave={() => {
            if (openSubFlyouts[flyoutDepth] === child.name) {
              openSubFlyouts = { ...openSubFlyouts, [flyoutDepth]: null };
            }
          }}
          onfocusin={() => { openSubFlyouts = { ...openSubFlyouts, [flyoutDepth]: child.name }; }}
        >
          <button
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={subOpen}
            class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors {childIsActive ? 'bg-accent text-accent-foreground font-medium' : 'text-popover-foreground hover:bg-accent/60'}"
            onclick={(e) => {
              if (child.href) {
                handleNavigationClick(e, child.href, childExternal, true);
              } else {
                openSubFlyouts = { ...openSubFlyouts, [flyoutDepth]: subOpen ? null : child.name };
              }
            }}
          >
            <span class="truncate">{getLabel(child)}</span>
            <ChevronRight class="h-3.5 w-3.5 shrink-0 opacity-60 rtl:rotate-180" aria-hidden="true" />
          </button>
          {#if subOpen}
            <div
              role="menu"
              aria-label={getLabel(child)}
              data-svadmin-sidebar-flyout-sub={flyoutDepth + 1}
              class="absolute start-full top-0 z-50 ms-1.5 min-w-44 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
            >
              {@render flyoutMenuList(childChildren, flyoutDepth + 1)}
            </div>
          {/if}
        </div>
      {:else}
        <a
          role="menuitem"
          href={childHref}
          target={childExternal ? '_blank' : undefined}
          rel={childExternal ? 'noopener noreferrer' : undefined}
          onclick={(e) => handleNavigationClick(e, child.href, childExternal, true)}
          class="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors {childIsActive ? 'bg-accent text-accent-foreground font-medium' : 'text-popover-foreground hover:bg-accent/60'}"
        >
          <span class="truncate">{getLabel(child)}</span>
          {#if child.badge !== undefined}
            <Badge variant={child.badgeVariant ?? 'secondary'} class="h-4 px-1 text-[10px]">{child.badge}</Badge>
          {/if}
        </a>
      {/if}
    {/if}
  {/each}
{/snippet}

{#if item.meta?.hidden}
  <!-- hidden -->
{:else if hasChildren && !collapsed}
  {#if isTopLevel}
    <div class="mt-2 first:mt-0">
      <Collapsible.Root open={effectiveOpen} onOpenChange={handleCollapsibleOpenChange}>
        <Collapsible.Trigger
          title={label}
          class="svadmin-collapsible-trigger {menuBase} flex w-full items-center justify-between rounded-md py-[7px] text-[13px] font-medium transition-colors duration-150
          {childActive
            ? 'text-sidebar-foreground'
            : 'text-sidebar-foreground/70 hover:text-sidebar-foreground'}"
          style="padding-inline-start: {indentPx}px; padding-inline-end: 10px"
        >
          <span class="flex items-center gap-2.5 min-w-0">
            {#if subMenuItemRender}
              {@render subMenuItemRender({ item, isActive: active || childActive, collapsed })}
            {:else}
              <Icon class="h-[18px] w-[18px] flex-shrink-0 {childActive ? 'text-primary' : 'text-sidebar-foreground/50'}" />
              <span class="truncate">{label}</span>
            {/if}
          </span>
          <span class="flex items-center gap-1.5 shrink-0">
            {#if item.badge !== undefined}
              <Badge variant={item.badgeVariant ?? 'secondary'} class="h-[18px] px-1.5 text-[10px] font-medium">{item.badge}</Badge>
            {/if}
            <ChevronDown class="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/40 transition-transform duration-200 {effectiveOpen ? 'rotate-180' : ''}" />
          </span>
        </Collapsible.Trigger>
        <Collapsible.Content class="overflow-hidden data-[state=open]:animate-sv-submenu-expand motion-reduce:data-[state=open]:animate-none">
          <div class="relative mt-[2px]">
            <div class="absolute start-[19px] top-0 bottom-0 w-px bg-border/60"></div>
            <div class="space-y-[1px]">
              {#each item.children as child, _i (_i)}
                <SidebarItem item={child} {currentPath} {collapsed} depth={depth + 1} {menuItemRender} {subMenuItemRender} />
              {/each}
            </div>
          </div>
        </Collapsible.Content>
      </Collapsible.Root>
    </div>
  {:else}
    <Collapsible.Root bind:open={isOpen}>
      <Collapsible.Trigger
        title={label}
        class="svadmin-collapsible-trigger {menuBase} flex w-full items-center justify-between rounded-md py-[6px] text-[13px] font-normal transition-colors duration-150
        {childActive
          ? 'text-primary font-medium'
          : 'text-sidebar-foreground/65 hover:text-sidebar-foreground'}"
        style="padding-inline-start: {indentPx}px; padding-inline-end: 10px"
      >
        <span class="flex items-center gap-2.5 min-w-0">
          {#if subMenuItemRender}
            {@render subMenuItemRender({ item, isActive: active || childActive, collapsed })}
          {:else}
            <Circle class="h-[5px] w-[5px] flex-shrink-0 {childActive ? 'fill-primary text-primary' : 'fill-sidebar-foreground/30 text-sidebar-foreground/30'}" />
            <span class="truncate">{label}</span>
          {/if}
        </span>
        <ChevronDown class="h-3 w-3 shrink-0 text-sidebar-foreground/35 transition-transform duration-200 {isOpen ? 'rotate-180' : ''}" />
      </Collapsible.Trigger>
      <Collapsible.Content class="overflow-hidden data-[state=open]:animate-sv-submenu-expand motion-reduce:data-[state=open]:animate-none">
        <div class="space-y-[1px] mt-[1px]">
          {#each item.children as child, _i (_i)}
            <SidebarItem item={child} {currentPath} {collapsed} depth={depth + 1} {menuItemRender} {subMenuItemRender} />
          {/each}
        </div>
      </Collapsible.Content>
    </Collapsible.Root>
  {/if}
{:else if collapsed && hasChildren}
  <div
    class="relative svadmin-sidebar-flyout-host"
    role="none"
    onmouseenter={() => { flyoutOpen = true; }}
    onmouseleave={() => { closeAllFlyouts(); }}
    onfocusin={() => { flyoutOpen = true; }}
    onfocusout={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) closeAllFlyouts();
    }}
    onkeydown={(e) => { if (e.key === 'Escape') closeAllFlyouts(); }}
  >
    <button
      type="button"
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded={flyoutOpen}
      class="{menuBase} flex w-full items-center justify-center rounded-md px-2 py-[7px] transition-colors duration-150
      {active || childActive
        ? `${menuActiveBase} bg-sidebar-accent text-primary`
        : 'text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'}"
      onclick={() => {
        if (item.href && !isExternal) {
          void adminContext.navigate(item.href);
          closeAllFlyouts();
        } else {
          flyoutOpen = !flyoutOpen;
        }
      }}
    >
      {#if subMenuItemRender}
        {@render subMenuItemRender({ item, isActive: active || childActive, collapsed })}
      {:else}
        <Icon class="h-[18px] w-[18px] flex-shrink-0" />
      {/if}
    </button>
    {#if flyoutOpen}
      <div
        role="menu"
        aria-label={label}
        data-svadmin-sidebar-flyout
        class="absolute start-full top-0 z-50 ms-1.5 min-w-44 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
      >
        <div class="px-2 py-1 text-xs font-semibold text-foreground border-b border-border/50 mb-1">
          {label}
        </div>
        {@render flyoutMenuList(item.children ?? [], 0)}
      </div>
    {/if}
  </div>
{:else if collapsed}
  <Tooltip.Root>
    <Tooltip.Trigger>
      {#snippet child({ props }: { props: Record<string, unknown> })}
        <a
          {...props}
          href={finalHref}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          onclick={(e) => handleNavigationClick(e, item.href, isExternal)}
          class="{menuBase} flex items-center justify-center rounded-md px-2 py-[7px] transition-colors duration-150
          {active
            ? `${menuActiveBase} bg-sidebar-accent text-primary`
            : 'text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'}"
        >
          {#if menuItemRender}
            {@render menuItemRender({ item, isActive: active, collapsed })}
          {:else}
            <Icon class="h-[18px] w-[18px] flex-shrink-0" />
          {/if}
        </a>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content side={isRtl ? 'left' : 'right'}>
      {label}
    </Tooltip.Content>
  </Tooltip.Root>
{:else}
  {#if isTopLevel}
    <a
      href={finalHref}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      title={label}
      onclick={(e) => handleNavigationClick(e, item.href, isExternal)}
      class="{menuBase} flex items-center gap-2.5 rounded-md py-[7px] text-[13px] font-medium transition-colors duration-150
      {active
        ? `${menuActiveBase} text-primary bg-sidebar-accent`
        : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'}"
      style="padding-inline-start: {indentPx}px; padding-inline-end: 10px"
    >
      {#if menuItemRender}
        {@render menuItemRender({ item, isActive: active, collapsed })}
      {:else}
        <Icon class="h-[18px] w-[18px] flex-shrink-0 {active ? 'text-primary' : 'text-sidebar-foreground/50'}" />
        <span class="flex-1 truncate">{label}</span>
      {/if}
      {#if item.badge !== undefined}
        <Badge variant={item.badgeVariant ?? 'secondary'} class="h-[18px] px-1.5 text-[10px] font-medium">{item.badge}</Badge>
      {:else if soon}
        <Badge variant="secondary" class="h-[18px] px-1.5 text-[10px] font-medium">{soonLabel}</Badge>
      {/if}
      {#if isExternal}
        <ExternalLink class="h-3 w-3 opacity-40" />
      {/if}
    </a>
  {:else}
    <a
      href={finalHref}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      title={label}
      onclick={(e) => handleNavigationClick(e, item.href, isExternal)}
      class="{menuBase} flex items-center gap-2.5 rounded-md py-[6px] text-[13px] font-normal transition-colors duration-150
      {active
        ? `${menuActiveBase} text-primary font-medium`
        : 'text-sidebar-foreground/65 hover:text-sidebar-foreground'}"
        style="padding-inline-start: {indentPx}px; padding-inline-end: 10px"
    >
      {#if menuItemRender}
        {@render menuItemRender({ item, isActive: active, collapsed })}
      {:else}
        <Circle class="h-[5px] w-[5px] flex-shrink-0 {active ? 'fill-primary text-primary' : 'fill-sidebar-foreground/30 text-sidebar-foreground/30'}" />
        <span class="flex-1 truncate">{label}</span>
      {/if}
      {#if item.badge !== undefined}
        <Badge variant={item.badgeVariant ?? 'secondary'} class="h-[18px] px-1.5 text-[10px] font-medium">{item.badge}</Badge>
      {:else if soon}
        <Badge variant="secondary" class="h-[18px] px-1.5 text-[10px] font-medium">{soonLabel}</Badge>
      {/if}
      {#if isExternal}
        <ExternalLink class="h-3 w-3 opacity-40" />
      {/if}
    </a>
  {/if}
{/if}
