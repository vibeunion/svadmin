<script lang="ts">
  import { captureAdminContext, type MenuItem } from '@svadmin/core';
  import * as Collapsible from './ui/collapsible/index.js';
  import * as Tooltip from './ui/tooltip/index.js';
  import { Badge } from './ui/badge/index.js';
  import SidebarItem from './SidebarItem.svelte';
  import {
    LayoutDashboard, FileText, Users, Settings, Home,
    ChevronDown, ChevronRight, Folder, ExternalLink, Repeat, ClipboardCheck, SlidersHorizontal, AlertTriangle,
    Mail, Map as MapIcon, MessageSquare, Send, ShoppingBag, Star, Briefcase, Building2, Calendar, Bell, Clock, Tag, Trash2, Palette, Layout,
    Download, ListTodo, TrendingUp, Sparkles, Images, Bot, Key, KeyRound, CreditCard, BookOpen, Wrench, Shield,
    Circle,
  } from '@lucide/svelte';


  let {
    item,
    currentPath,
    collapsed = false,
    depth = 0,
    accordionOpen,
    onAccordionToggle,
  }: {
    item: MenuItem;
    currentPath: string;
    collapsed?: boolean;
    depth?: number;
    accordionOpen?: boolean | undefined;
    onAccordionToggle?: ((name: string, nextOpen: boolean) => void) | undefined;
  } = $props();
  const adminContext = captureAdminContext();

  const iconMap: Record<string, typeof LayoutDashboard> = {
    dashboard: LayoutDashboard,
    posts: FileText,
    file: FileText,
    users: Users,
    settings: Settings,
    home: Home,
    folder: Folder,
    repeat: Repeat,
    'clipboard-check': ClipboardCheck,
    'sliders-horizontal': SlidersHorizontal,
    'alert-triangle': AlertTriangle,
    mail: Mail,
    map: MapIcon,
    'message-square': MessageSquare,
    send: Send,
    'shopping-bag': ShoppingBag,
    star: Star,
    briefcase: Briefcase,
    building: Building2,
    calendar: Calendar,
    bell: Bell,
    clock: Clock,
    tag: Tag,
    trash: Trash2,
    palette: Palette,
    layout: Layout,
    download: Download,
    'list-todo': ListTodo,
    'trending-up': TrendingUp,
    sparkles: Sparkles,
    images: Images,
    bot: Bot,
    key: Key,
    'key-round': KeyRound,
    'credit-card': CreditCard,
    'book-open': BookOpen,
    wrench: Wrench,
    shield: Shield,
  };

  function getIcon(name?: unknown): typeof LayoutDashboard {
    if (!name) return depth === 0 ? Settings : Circle;
    if (typeof name !== 'string') return name as typeof LayoutDashboard;
    return iconMap[name] ?? Settings;
  }

  function getLabel(mi: MenuItem): string {
    return mi.label ?? mi.name;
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

  const isTopLevel = $derived(depth === 0);
  const indentPx = $derived(isTopLevel ? 10 : 10 + depth * 16);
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
            <ChevronRight class="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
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
          class="svadmin-collapsible-trigger sidebar-menu-item flex w-full items-center justify-between rounded-md py-[7px] text-[13px] font-medium transition-colors duration-150
          {childActive
            ? 'text-sidebar-foreground'
            : 'text-sidebar-foreground/70 hover:text-sidebar-foreground'}"
          style="padding-left: {indentPx}px; padding-right: 10px"
        >
          <span class="flex items-center gap-2.5 min-w-0">
            <Icon class="h-[18px] w-[18px] flex-shrink-0 {childActive ? 'text-primary' : 'text-sidebar-foreground/50'}" />
            <span class="truncate">{label}</span>
          </span>
          <span class="flex items-center gap-1.5 shrink-0">
            {#if item.badge !== undefined}
              <Badge variant={item.badgeVariant ?? 'secondary'} class="h-[18px] px-1.5 text-[10px] font-medium">{item.badge}</Badge>
            {/if}
            <ChevronDown class="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/40 transition-transform duration-200 {effectiveOpen ? 'rotate-180' : ''}" />
          </span>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <div class="relative mt-[2px]">
            <div class="absolute start-[19px] top-0 bottom-0 w-px bg-border/60"></div>
            <div class="space-y-[1px]">
              {#each item.children as child, _i (_i)}
                <SidebarItem item={child} {currentPath} {collapsed} depth={depth + 1} />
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
        class="svadmin-collapsible-trigger sidebar-menu-item flex w-full items-center justify-between rounded-md py-[6px] text-[13px] font-normal transition-colors duration-150
        {childActive
          ? 'text-primary font-medium'
          : 'text-sidebar-foreground/65 hover:text-sidebar-foreground'}"
        style="padding-left: {indentPx}px; padding-right: 10px"
      >
        <span class="flex items-center gap-2.5 min-w-0">
          <Circle class="h-[5px] w-[5px] flex-shrink-0 {childActive ? 'fill-primary text-primary' : 'fill-sidebar-foreground/30 text-sidebar-foreground/30'}" />
          <span class="truncate">{label}</span>
        </span>
        <ChevronDown class="h-3 w-3 shrink-0 text-sidebar-foreground/35 transition-transform duration-200 {isOpen ? 'rotate-180' : ''}" />
      </Collapsible.Trigger>
      <Collapsible.Content>
        <div class="space-y-[1px] mt-[1px]">
          {#each item.children as child, _i (_i)}
            <SidebarItem item={child} {currentPath} {collapsed} depth={depth + 1} />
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
      class="sidebar-menu-item flex w-full items-center justify-center rounded-md px-2 py-[7px] transition-colors duration-150
      {active || childActive
        ? 'sidebar-menu-item-active bg-sidebar-accent text-primary'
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
      <Icon class="h-[18px] w-[18px] flex-shrink-0" />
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
          class="sidebar-menu-item flex items-center justify-center rounded-md px-2 py-[7px] transition-colors duration-150
          {active
            ? 'sidebar-menu-item-active bg-sidebar-accent text-primary'
            : 'text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'}"
        >
          <Icon class="h-[18px] w-[18px] flex-shrink-0" />
        </a>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content side="right">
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
      class="sidebar-menu-item flex items-center gap-2.5 rounded-md py-[7px] text-[13px] font-medium transition-colors duration-150
      {active
        ? 'sidebar-menu-item-active text-primary bg-sidebar-accent'
        : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'}"
      style="padding-left: {indentPx}px; padding-right: 10px"
    >
      <Icon class="h-[18px] w-[18px] flex-shrink-0 {active ? 'text-primary' : 'text-sidebar-foreground/50'}" />
      <span class="flex-1 truncate">{label}</span>
      {#if item.badge !== undefined}
        <Badge variant={item.badgeVariant ?? 'secondary'} class="h-[18px] px-1.5 text-[10px] font-medium">{item.badge}</Badge>
      {:else if soon}
        <Badge variant="secondary" class="h-[18px] px-1.5 text-[10px] font-medium">Soon</Badge>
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
      class="sidebar-menu-item flex items-center gap-2.5 rounded-md py-[6px] text-[13px] font-normal transition-colors duration-150
      {active
        ? 'sidebar-menu-item-active text-primary font-medium'
        : 'text-sidebar-foreground/65 hover:text-sidebar-foreground'}"
      style="padding-left: {indentPx}px; padding-right: 10px"
    >
      <Circle class="h-[5px] w-[5px] flex-shrink-0 {active ? 'fill-primary text-primary' : 'fill-sidebar-foreground/30 text-sidebar-foreground/30'}" />
      <span class="flex-1 truncate">{label}</span>
      {#if item.badge !== undefined}
        <Badge variant={item.badgeVariant ?? 'secondary'} class="h-[18px] px-1.5 text-[10px] font-medium">{item.badge}</Badge>
      {:else if soon}
        <Badge variant="secondary" class="h-[18px] px-1.5 text-[10px] font-medium">Soon</Badge>
      {/if}
      {#if isExternal}
        <ExternalLink class="h-3 w-3 opacity-40" />
      {/if}
    </a>
  {/if}
{/if}
