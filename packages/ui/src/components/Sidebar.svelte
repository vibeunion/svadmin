<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import type { Snippet } from 'svelte';

  import { captureAdminContext, useAccess } from '@svadmin/core';
  import { getLocaleDisplayName, isRtlLocale } from '@svadmin/core/locales/loader';
  import type { AccessMap, Identity, MenuItem } from '@svadmin/core';
  import { getPath } from '../router-state.svelte.js';
  import { hasActiveMenuDescendant, resolveActiveParentKeys, resolveSidebarItemPath, transformSidebarMenuItems } from './admin-route-helpers.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';
  import { svadminComponentTokenClasses } from '../recipes.js';
  import { evaluateSyncAccess, type SyncAccessRequirement } from './custom-route-access.js';
  import { useTranslation } from '@svadmin/core/i18n';

  import { toggleTheme, getResolvedTheme, getColorThemes, getColorTheme, setColorTheme } from '@svadmin/core';
  import { Button } from './ui/button/index.js';
  import TooltipButton from './TooltipButton.svelte';
  import * as Tooltip from './ui/tooltip/index.js';
  import SidebarItem from './SidebarItem.svelte';
  import SvadminLogo from './SvadminLogo.svelte';
  import TenantSwitcher from './TenantSwitcher.svelte';
  import type { Tenant } from '../types.js';

  import { ScrollArea } from './ui/scroll-area/index.js';
  import * as Collapsible from './ui/collapsible/index.js';
  import { Avatar } from './ui/avatar/index.js';
  import {
    LayoutDashboard, Settings,
    ChevronLeft, ChevronRight, ChevronDown, LogOut, Sun, Moon, Palette, Search,
  } from '@lucide/svelte';
  import { resolveIcon } from '../icons.js';
  import { getUiPreferencesScope, uiPreferences, updateUiPreferences } from '../ui-preferences.svelte.js';
  import { componentText } from './component-messages.js';
  import {
    filterSyncAccessibleMenuTree,
    type MenuItemRenderSnippet,
    type SubMenuItemRenderSnippet,
  } from './admin-app-helpers.js';
  import {
    checkSidebarAccess,
    filterCustomMenuByQuery,
    groupSidebarNavItems,
    matchesSearchText,
    resolveVisibleSidebarMenuItems,
    snapshotCustomMenuItems,
    type SidebarNavGroup,
    type SidebarNavItem,
  } from './layout-nav-helpers.svelte.js';

  const i18n = useTranslation();
  const prefs = getUiPreferencesScope() ?? uiPreferences;

  let {
    collapsed,
    identity,
    title,
    onToggle,
    onLogout,
    menu,
    rawMenu,
    routeMode = 'auto',
    searchable = false,
    accordion = false,
    loading = false,
    resizable = true,
    siderMenuType = 'sub',
    menuHeader,
    menuFooter,
    menuExtraRender,
    collapsedButtonRender,
    menuItemRender,
    subMenuItemRender,
    showSidebarFooterControls = true,
    menuWidth,
    onUserClick,
    showBrand = true,
    offsetTop = false,
    tenants, currentTenantId, onTenantSwitch, classNames, styles, style, class: className = '',
  }: {
    collapsed: boolean;
    identity: Identity | null;
    title: string;
    onToggle: () => void;
    onLogout: () => void;
    menu?: MenuItem[];
    rawMenu?: MenuItem[];
    routeMode?: 'hash' | 'path' | 'auto';
    searchable?: boolean;
    accordion?: boolean;
    loading?: boolean;
    resizable?: boolean;
    siderMenuType?: 'sub' | 'group';
    menuHeader?: Snippet<[{ collapsed: boolean }]>;
    menuFooter?: Snippet<[{ collapsed: boolean }]>;
    menuExtraRender?: Snippet<[{ collapsed: boolean }]>;
    collapsedButtonRender?: Snippet<[{ collapsed: boolean; toggle: () => void }]> | false;
    menuItemRender?: MenuItemRenderSnippet | undefined;
    subMenuItemRender?: SubMenuItemRenderSnippet | undefined;
    showSidebarFooterControls?: boolean;
    menuWidth?: number | undefined;
    onUserClick?: (() => void) | undefined;
    showBrand?: boolean;
    offsetTop?: boolean;
    tenants?: Tenant[] | undefined;
    currentTenantId?: string | undefined;
    onTenantSwitch?: ((tenantId: string) => void) | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Sidebar'>> | undefined; styles?: SemanticSlotResolver<SemanticSlotsFor<'Sidebar'>> | undefined; style?: string; class?: string;
  } = $props();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  let asideEl = $state<HTMLElement | null>(null);
  const isRtl = $derived(
    isRtlDirection(asideEl, configActive ? config.direction : undefined) || isRtlLocale(i18n.locale),
  );
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'Sidebar', props: { collapsed, searchable, accordion, loading, resizable, siderMenuType }, baseStyles: { root: ['background-color: var(--sidebar)', style].filter(Boolean).join('; ') }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  const adminContext = captureAdminContext();
  const effectiveTenantId = $derived(
    currentTenantId ?? (adminContext.tenant?.tenantId !== undefined ? String(adminContext.tenant.tenantId) : undefined),
  );
  const syncAccess = useAccess();
  const accessControlProvider = $derived(adminContext.accessControlProvider);

  const effectiveRouteMode = $derived(
    routeMode === 'auto'
      ? (typeof window !== 'undefined' && window.location.hash.startsWith('#/') ? 'hash' : 'path')
      : routeMode
  );

  function formatSidebarLink(path: string): string {
    if (adminContext.routerProvider) return adminContext.formatLink(path);
    return effectiveRouteMode === 'hash' ? `#${path}` : path;
  }

  let customMenuItems = $state.raw<MenuItem[]>([]);

  $effect(() => {
    const configuredMenu = menu?.length ? snapshotCustomMenuItems(menu) : [];
    const provider = accessControlProvider;
    const accessSnapshot: AccessMap = { ...syncAccess };
    if (configuredMenu.length === 0) {
      customMenuItems = [];
      return;
    }
    // 无异步权限提供者时直接同步过滤，避免切换或重渲染期间菜单清空闪烁。
    if (!provider) {
      customMenuItems = transformSidebarMenuItems(
        filterSyncAccessibleMenuTree(configuredMenu, accessSnapshot, true),
      );
      return;
    }

    let cancelled = false;
    void resolveVisibleSidebarMenuItems(
      configuredMenu,
      provider,
      accessSnapshot,
      (res) => adminContext.getProviderMeta(res),
    ).then((visibleItems) => {
      if (!cancelled) customMenuItems = transformSidebarMenuItems(visibleItems);
    });

    return () => { cancelled = true; };
  });

  let navItems = $state.raw<SidebarNavItem[]>([]);

  $effect(() => {
    const homeLabel = i18n.t('common.home');
    const currentResources = adminContext.resources;
    const provider = accessControlProvider;
    const accessSnapshot: AccessMap = { ...syncAccess };
    let cancelled = false;

    Promise.all(currentResources.map(async (r) => {
      try {
        const resAccess = r as typeof r & SyncAccessRequirement;
        if (!evaluateSyncAccess(accessSnapshot, definedOptions({
          access: resAccess.access,
          accessAll: resAccess.accessAll,
          accessAny: resAccess.accessAny,
        }))) {
          return { r, can: false };
        }
        return {
          r,
          can: await checkSidebarAccess(provider, r.name, 'list', adminContext.getProviderMeta(r.name)),
        };
      } catch {
        return { r, can: false };
      }
    })).then(results => {
      if (cancelled) return;
      const items: SidebarNavItem[] = [{ path: '/', label: homeLabel, Icon: LayoutDashboard }];
      for (const { r, can } of results) {
        if (can) {
          items.push(definedOptions({
            path: `/${r.name}`,
            label: r.label,
            Icon: (typeof r.icon === 'string' ? resolveIcon(r.icon, Settings) : r.icon)
              ?? resolveIcon(r.name, Settings)
              ?? Settings,
            group: r.group,
          }));
        }
      }
      navItems = items;
    });

    return () => { cancelled = true; };
  });

  const LOCALE_STORAGE_KEY = 'svadmin-locale';

  function localeName(locale: string): string {
    return getLocaleDisplayName(locale);
  }

  function applyDocumentLocaleDirection(locale: string): void {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
  }

  function selectLocale(locale: string): void {
    i18n.setLocale(locale);
    applyDocumentLocaleDirection(locale);
    if (typeof window !== 'undefined') localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }

  $effect(() => {
    if (typeof window === 'undefined') return;
    const available = i18n.getAvailableLocales();
    if (available.length <= 1) return;
    const storedLocale = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (storedLocale && available.includes(storedLocale)) {
      i18n.setLocale(storedLocale);
      applyDocumentLocaleDirection(storedLocale);
    }
  });

  const path = $derived(getPath());
  const fullMenuSource = $derived(rawMenu ?? menu);
  const activeParentKeys = $derived(resolveActiveParentKeys(fullMenuSource, path));

  function isActive(itemPath: string): boolean {
    if (itemPath === '/') return path === '/';
    return path === itemPath || path.startsWith(itemPath + "/");
  }

  const navGroups = $derived<SidebarNavGroup[]>(groupSidebarNavItems(navItems));

  let menuSearch = $state('');
  let accordionMenuName = $state<string | null>(null);
  let openGroups = $state<Set<string>>(new Set());
  let colorPickerOpen = $state(false);
  let colorPickerRef = $state<HTMLDivElement | null>(null);
  let colorPickerOpenedAt = 0;

  const displayedCustomMenuItems = $derived(
    filterCustomMenuByQuery(customMenuItems, menuSearch, (key) => i18n.t(key)),
  );

  const displayedNavGroups = $derived.by((): SidebarNavGroup[] => {
    const query = menuSearch.trim().toLowerCase();
    if (!query) return navGroups;
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => matchesSearchText(item.label, query) || matchesSearchText(item.path, query) || matchesSearchText(item.group, query),
        ),
      }))
      .filter((group) => group.items.length > 0);
  });

  $effect(() => {
    if (!accordion) return;
    const activeParent = customMenuItems.find((m) => m.children?.length && hasActiveMenuDescendant(m, path, activeParentKeys));
    if (activeParent) accordionMenuName = activeParent.name;
  });

  $effect(() => {
    const activeGroup = navGroups.find((g) => g.name && g.items.some((item) => isActive(item.path)));
    if (!activeGroup?.name) return;
    if (accordion) {
      openGroups = new Set([activeGroup.name]);
    } else if (!openGroups.has(activeGroup.name)) {
      openGroups = new Set([...openGroups, activeGroup.name]);
    }
  });

  let storedDensity = $state<'compact' | 'standard'>('standard');
  const density = $derived<'compact' | 'standard'>(prefs.compactDensity ? 'compact' : storedDensity);

  $effect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('svadmin-sidebar-density');
      if (stored === 'compact' || stored === 'standard') storedDensity = stored;

      const onDensityChange = (e: Event) => {
        const customEvent = e as CustomEvent<'compact' | 'standard'>;
        storedDensity = customEvent.detail;
      };
      window.addEventListener('svadmin-density-change', onDensityChange);
      return () => window.removeEventListener('svadmin-density-change', onDensityChange);
    }
  });

  const pyClass = $derived(density === 'compact' ? 'py-1' : 'py-[7px]');
  const pyClassGroupItem = $derived(density === 'compact' ? 'py-1' : 'py-[6px]');

  $effect(() => {
    if (!colorPickerOpen) return;
    function handleMouseDown(e: MouseEvent) {
      if (Date.now() - colorPickerOpenedAt < 200) return;
      if (colorPickerRef && !colorPickerRef.contains(e.target as Node)) {
        colorPickerOpen = false;
      }
    }
    document.addEventListener('mousedown', handleMouseDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true);
    };
  });

  function startSidebarResize(event: PointerEvent): void {
    if (collapsed || !resizable || typeof window === 'undefined') return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = menuWidth ?? prefs.menuWidth;
    const rtl = isRtl;
    const onMove = (moveEvent: PointerEvent) => {
      const rawDelta = moveEvent.clientX - startX;
      const delta = rtl ? -rawDelta : rawDelta;
      const nextWidth = Math.min(320, Math.max(180, Math.round(startWidth + delta)));
      updateUiPreferences({ menuWidth: nextWidth });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }
</script>

{#snippet languageMenu(collapsed: boolean)}
  {#if i18n.getAvailableLocales().length > 1}
    <select
      aria-label={i18n.t('common.switchLanguage')}
      value={i18n.locale}
      onchange={(event) => selectLocale((event.target as HTMLSelectElement).value)}
      class={collapsed
        ? 'h-8 w-auto min-w-0 max-w-full appearance-none rounded-[2px] border border-transparent bg-muted px-1 text-center text-xs font-medium text-sidebar-foreground outline-none hover:bg-accent focus:border-ring focus:bg-card'
        : 'h-8 w-auto min-w-0 max-w-full rounded-[2px] border border-transparent bg-muted px-2 text-xs font-medium text-sidebar-foreground outline-none hover:bg-accent focus:border-ring focus:bg-card'}
    >
      {#each i18n.getAvailableLocales() as locale (locale)}
        <option value={locale}>{localeName(locale)}</option>
      {/each}
    </select>
  {/if}
{/snippet}



<aside
  data-svadmin-sidebar
  bind:this={asideEl}
  data-sidebar-expanded={!collapsed ? 'true' : undefined}
  aria-label={i18n.t('common.mainNavigation')}
  class={cn(offsetTop ? "fixed top-[var(--svadmin-shell-topbar-h)] bottom-0" : "fixed inset-y-0", svadminComponentTokenClasses.sidebar, "start-0 z-30 flex flex-none shrink-0 grow-0 w-[var(--svadmin-sidebar-width)] flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground print:hidden transition-all duration-300 [.layout-clean-flat[data-theme=default]_&]:border-sidebar-border [.layout-clean-flat[data-theme=default]_&]:bg-sidebar [.layout-clean-flat[data-theme=default]_&]:shadow-none [.layout-clean-flat[data-theme=default]_&>div:first-child]:border-b [.layout-clean-flat[data-theme=default]_&>div:first-child]:border-sidebar-border in-data-[svadmin-fix-siderbar=false]:relative in-data-[svadmin-fix-siderbar=false]:inset-y-auto in-[:is(.svadmin-compact-density,[data-svadmin-density=compact])]:text-[length:var(--svadmin-text-label)]", slotMap.classes.root, className)}
  style={slotMap.styles.root}
  class:svadmin-sidebar-expanded={!collapsed}
  class:svadmin-sidebar-collapsed={collapsed}
>
  {#if showBrand}
    <div class={cn("flex h-[var(--svadmin-shell-topbar-h)] items-center shrink-0", slotMap.classes.header)} style={slotMap.styles.header} class:px-5={!collapsed} class:justify-center={collapsed}>
      {#if !collapsed}
        <a href={formatSidebarLink('/')} class="group flex items-center gap-2.5 min-w-0" title={title} onclick={(e) => { e.preventDefault(); adminContext.navigate('/'); }}>
          <SvadminLogo />
          <span class="font-semibold text-[15px] text-sidebar-foreground truncate">{title}</span>
        </a>
      {:else}
        <a
          href={formatSidebarLink('/')}
          class="group"
          aria-label={title}
          title={title}
          onclick={(e) => { e.preventDefault(); adminContext.navigate('/'); }}
        >
          <SvadminLogo />
        </a>
      {/if}
    </div>
  {/if}

  <ScrollArea class="flex-1 [&_[data-radix-scroll-area-viewport]>div]:flex [&_[data-radix-scroll-area-viewport]>div]:min-h-full [&_[data-radix-scroll-area-viewport]>div]:flex-col">
  {#if tenants && tenants.length > 0}
    <div class="px-2 pb-2" class:pt-2={!showBrand} data-svadmin-sidebar-tenant-switcher>
      <TenantSwitcher {tenants} currentTenantId={effectiveTenantId} {collapsed} {...(onTenantSwitch ? { onSwitch: onTenantSwitch } : {})} />
    </div>
  {/if}
  {#if menuHeader}
    <div class="px-3 pb-2" class:pt-2={!showBrand && !(tenants && tenants.length > 0)} data-svadmin-sidebar-menu-header>
      {@render menuHeader({ collapsed })}
    </div>
  {/if}
  {#if menuExtraRender}
    <div class="px-3 pb-2" data-svadmin-sidebar-menu-extra>
      {@render menuExtraRender({ collapsed })}
    </div>
  {/if}
  {#if searchable && !collapsed}
    <div class="px-[10px] pb-2">
      <div class="relative">
        <Search class="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/45" aria-hidden="true" />
        <input
          type="search"
          bind:value={menuSearch}
          data-svadmin-sidebar-search
          aria-label={componentText(i18n, i18n.locale, 'sidebar.searchPlaceholder')}
          placeholder={componentText(i18n, i18n.locale, 'sidebar.searchPlaceholder')}
          class="svadmin-sidebar-search-input h-8 w-full rounded-[2px] border border-transparent bg-muted ps-8 pe-2 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors hover:bg-accent/70 focus:border-ring focus:bg-card"
        />
      </div>
    </div>
  {/if}
  <nav aria-label={i18n.t('common.menu')} data-sidebar-density={density} data-sider-menu-type={siderMenuType} class={cn(collapsed ? "pb-4 px-2" : "pb-4 px-[10px]", slotMap.classes.nav)} style={slotMap.styles.nav}>
    {#if loading}
      <div class="space-y-2 py-2" data-svadmin-sidebar-loading="true" role="status" aria-label={componentText(i18n, i18n.locale, 'sidebar.loadingMenu')}>
        {#each [1, 2, 3, 4] as row (row)}
          <div class="h-8 w-full animate-pulse rounded-md bg-sidebar-accent/40"></div>
        {/each}
      </div>
    {:else if menu && menu.length > 0}
      <div class="space-y-[2px]">
        {#each displayedCustomMenuItems as item (item.name)}
          {#if siderMenuType === 'group' && !collapsed && item.children && item.children.length > 0}
            <div class="mt-3 first:mt-0" data-svadmin-sidebar-group={item.name}>
              <div class="px-[10px] py-1 text-xs font-semibold text-sidebar-foreground/55 truncate">
                {item.label ?? i18n.t(`menu.${item.name}`)}
              </div>
              <div class="space-y-[2px]">
                {#each item.children as child (child.name)}
                  <SidebarItem item={child} currentPath={resolveSidebarItemPath(child, path, fullMenuSource)} {collapsed} depth={0} {menuItemRender} {subMenuItemRender} />
                {/each}
              </div>
            </div>
          {:else}
            <SidebarItem
              {item}
              currentPath={resolveSidebarItemPath(item, path, fullMenuSource)}
              {collapsed}
              depth={0}
              {menuItemRender}
              {subMenuItemRender}
              accordionOpen={accordion ? accordionMenuName === item.name : undefined}
              onAccordionToggle={accordion ? (name, nextOpen) => {
                accordionMenuName = nextOpen ? name : (accordionMenuName === name ? null : accordionMenuName);
              } : undefined}
            />
          {/if}
        {/each}
      </div>
    {:else}
    {#each displayedNavGroups as group, _i (_i)}
      {#if group.name && !collapsed}
        <Collapsible.Root
          open={Boolean(menuSearch.trim()) || openGroups.has(group.name)}
          onOpenChange={(isOpen) => {
            if (accordion) {
              openGroups = isOpen ? new Set([group.name as string]) : new Set();
              return;
            }
            const next = new Set(openGroups);
            if (isOpen) next.add(group.name as string); else next.delete(group.name as string);
            openGroups = next;
          }}
        >
          <Collapsible.Trigger
            class="svadmin-collapsible-trigger focus-visible:[outline-style:solid] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring supports-[color:color-mix(in_lab,red,red)]:focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] flex w-full items-center justify-between px-[10px] py-[6px] mt-4 mb-[2px] text-xs font-semibold text-sidebar-foreground/55 hover:text-sidebar-foreground transition-colors [.layout-clean-flat[data-theme=default]_&]:text-[length:var(--svadmin-text-caption)] [.layout-clean-flat[data-theme=default]_&]:tracking-normal [.layout-clean-flat[data-theme=default]_&]:normal-case [.layout-clean-flat[data-theme=default]_&]:text-muted-foreground"
          >
            <span>{group.name}</span>
            <ChevronDown class="h-3 w-3 transition-transform duration-200 {openGroups.has(group.name) ? 'rotate-180' : ''}" />
          </Collapsible.Trigger>
          <Collapsible.Content>
            <div class="space-y-[2px]">
              {#each group.items as item, _i (_i)}
                {@const active = isActive(item.path)}
                <a
                  href={formatSidebarLink(item.path)}
                  onclick={(e) => { e.preventDefault(); adminContext.navigate(item.path); }}
                  class="sidebar-menu-item focus-visible:[outline-style:solid] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-ring supports-[color:color-mix(in_lab,red,red)]:focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] flex items-center gap-2.5 rounded-md px-[10px] {pyClassGroupItem} text-[13px] font-medium transition-colors duration-150
                  {active
                    ? 'sidebar-menu-item-active bg-sidebar-accent text-primary'
                    : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'}"
                >
                  <item.Icon class="h-[18px] w-[18px] flex-shrink-0 {active ? 'text-primary' : 'text-sidebar-foreground/50'}" />
                  <span>{item.label}</span>
                </a>
              {/each}
            </div>
          </Collapsible.Content>
        </Collapsible.Root>
      {:else}
        {#each group.items as item, _i (_i)}
          {@const active = isActive(item.path)}
          {#if collapsed}
            <Tooltip.Root>
              <Tooltip.Trigger>
                {#snippet child({ props }: { props: Record<string, unknown> })}
                  <a
                    {...props}
                    href={formatSidebarLink(item.path)}
                    onclick={(e) => { e.preventDefault(); adminContext.navigate(item.path); }}
                    class="sidebar-menu-item focus-visible:[outline-style:solid] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-ring supports-[color:color-mix(in_lab,red,red)]:focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] flex items-center justify-center rounded-md px-2 {pyClass} transition-colors duration-150
                    {active
                      ? 'sidebar-menu-item-active bg-sidebar-accent text-primary'
                      : 'text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'}"
                  >
                    <item.Icon class="h-[18px] w-[18px] flex-shrink-0" />
                  </a>
                {/snippet}
              </Tooltip.Trigger>
              <Tooltip.Content side={isRtl ? 'left' : 'right'}>
                {item.label}
              </Tooltip.Content>
            </Tooltip.Root>
          {:else}
            <a
              href={formatSidebarLink(item.path)}
              onclick={(e) => { e.preventDefault(); adminContext.navigate(item.path); }}
              class="sidebar-menu-item focus-visible:[outline-style:solid] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-ring supports-[color:color-mix(in_lab,red,red)]:focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] flex items-center gap-2.5 rounded-md px-[10px] {pyClass} text-[13px] font-medium transition-colors duration-150
              {active
                ? 'sidebar-menu-item-active bg-sidebar-accent text-primary'
                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'}"
            >
              <item.Icon class="h-[18px] w-[18px] flex-shrink-0 {active ? 'text-primary' : 'text-sidebar-foreground/50'}" />
              <span>{item.label}</span>
            </a>
          {/if}
        {/each}
      {/if}
    {/each}
    {/if}
  </nav>
  {#if menuFooter}
    <div class="px-3 pt-2 pb-1" data-svadmin-sidebar-menu-footer>
      {@render menuFooter({ collapsed })}
    </div>
  {/if}
  </ScrollArea>

  <div class={cn("shrink-0 border-t border-border/40", slotMap.classes.footer)} style={slotMap.styles.footer}>
    {#if showSidebarFooterControls && !collapsed}
      <div class="px-3 pt-3 pb-1">
        <div class="relative" bind:this={colorPickerRef}>
          <button
            class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12px] text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors"
            onclick={() => { if (!colorPickerOpen) colorPickerOpenedAt = Date.now(); colorPickerOpen = !colorPickerOpen; }}
          >
            <Palette class="h-3.5 w-3.5" />
            <span class="flex-1 text-start">{i18n.t('common.toggleTheme')}</span>
            <span
              class="h-3 w-3 rounded-full ring-1 ring-offset-1 ring-offset-sidebar"
              style="background-color: {getColorThemes().find(c => c.id === getColorTheme())?.color ?? 'var(--primary)'}; --tw-ring-color: {getColorThemes().find(c => c.id === getColorTheme())?.color ?? 'var(--primary)'}"
            ></span>
            <!-- The dot previews the user-selected runtime theme swatch; the hex
                 fallback only covers the case where no registered theme matches. -->
          </button>
          {#if colorPickerOpen}
            <div class="absolute bottom-full start-0 mb-1 z-50 w-40 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95">
              {#each getColorThemes() as ct, _i (_i)}
                <button
                  class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
                  onclick={() => { setColorTheme(ct.id as typeof ct.id & import('@svadmin/core').ColorTheme); colorPickerOpen = false; }}
                >
                  <span
                    class="h-3 w-3 rounded-full {getColorTheme() === ct.id ? 'ring-2 ring-offset-1 scale-110' : 'opacity-70'}"
                    style="background-color: {ct.color}; {getColorTheme() === ct.id ? `--tw-ring-color: ${ct.color}` : ''}"
                  ></span>
                  <span class="text-xs">{ct.label}</span>
                </button>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    {/if}

    {#if !collapsed && identity}
      {@const identityRole = String(((identity as Record<string, unknown>)['role'] || (identity as Record<string, unknown>)['roleName']) ?? i18n.t('common.user'))}
      <div class="px-3 pb-3 pt-1" data-svadmin-sidebar-user-card>
        <div class="flex items-center gap-2.5 rounded-lg p-2">
          {#if onUserClick}
            <button type="button" class="flex flex-1 min-w-0 items-center gap-2.5 text-start cursor-pointer hover:opacity-85" onclick={onUserClick}>
              <Avatar
                src={(identity as Record<string, unknown>)['avatar'] as string | undefined}
                alt={identity.name ?? 'User'}
                fallback={identity.name?.charAt(0).toUpperCase() ?? 'U'}
                size="sm"
              />
              <div class="flex-1 min-w-0">
                <p class="truncate text-[13px] font-medium text-sidebar-foreground" title={identity.name}>{identity.name}</p>
                <p class="truncate text-[11px] text-sidebar-foreground/45" title={identityRole}>{identityRole}</p>
              </div>
            </button>
          {:else}
            <Avatar
              src={(identity as Record<string, unknown>)['avatar'] as string | undefined}
              alt={identity.name ?? 'User'}
              fallback={identity.name?.charAt(0).toUpperCase() ?? 'U'}
              size="sm"
            />
            <div class="flex-1 min-w-0">
              <p class="truncate text-[13px] font-medium text-sidebar-foreground" title={identity.name}>{identity.name}</p>
              <p class="truncate text-[11px] text-sidebar-foreground/45" title={identityRole}>{identityRole}</p>
            </div>
          {/if}
          <button
            class="h-7 w-7 flex items-center justify-center rounded-md text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/60 transition-colors"
            aria-label={i18n.t('common.logout')}
            title={i18n.t('common.logout')}
            onclick={onLogout}
          >
            <LogOut class="h-3.5 w-3.5" />
          </button>
        </div>
        {#if showSidebarFooterControls || collapsedButtonRender !== false}
          <div class="mt-1 flex items-center justify-between px-1">
            {#if showSidebarFooterControls}
              <div class="flex items-center gap-0.5">
                {@render languageMenu(false)}
                <TooltipButton tooltip={i18n.t('common.toggleTheme')} variant="ghost" size="icon-sm" onclick={toggleTheme} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground">
                  {#if getResolvedTheme() === 'dark'}
                    <Sun class="h-3.5 w-3.5" />
                  {:else}
                    <Moon class="h-3.5 w-3.5" />
                  {/if}
                </TooltipButton>
                <TooltipButton tooltip={i18n.t('settings.title')} variant="ghost" size="icon-sm" onclick={() => adminContext.navigate('/settings')} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground">
                  <Settings class="h-3.5 w-3.5" />
                </TooltipButton>
              </div>
            {:else}
              <span></span>
            {/if}
            {#if collapsedButtonRender !== false}
              {#if collapsedButtonRender}
                {@render collapsedButtonRender({ collapsed, toggle: onToggle })}
              {:else}
                <TooltipButton tooltip={i18n.t('common.toggleSidebar')} aria-label={i18n.t('common.toggleSidebar')} variant="secondary" size="icon-sm" onclick={onToggle} data-svadmin-sidebar-collapse-btn class="svadmin-sidebar-collapse-btn h-6 w-6 rounded-[2px] p-0 text-sidebar-foreground/70 hover:text-sidebar-foreground">
                  <ChevronLeft class="h-3.5 w-3.5 rtl:rotate-180" />
                </TooltipButton>
              {/if}
            {/if}
          </div>
        {/if}
      </div>
    {:else if collapsed}
      <div class="flex flex-col items-center gap-0.5 px-1 py-3">
        {#if showSidebarFooterControls}
          {@render languageMenu(true)}
          <Tooltip.Root>
            <Tooltip.Trigger>
              {#snippet child({ props }: { props: Record<string, unknown> })}
                <Button {...props} variant="ghost" size="icon" onclick={toggleTheme} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground">
                  {#if getResolvedTheme() === 'dark'}
                    <Sun class="h-3.5 w-3.5" />
                  {:else}
                    <Moon class="h-3.5 w-3.5" />
                  {/if}
                </Button>
              {/snippet}
            </Tooltip.Trigger>
            <Tooltip.Content side={isRtl ? 'left' : 'right'}>{i18n.t('common.toggleTheme')}</Tooltip.Content>
          </Tooltip.Root>
        {/if}
        {#if collapsedButtonRender !== false}
          {#if collapsedButtonRender}
            {@render collapsedButtonRender({ collapsed, toggle: onToggle })}
          {:else}
            <Tooltip.Root>
              <Tooltip.Trigger>
                {#snippet child({ props }: { props: Record<string, unknown> })}
                  <Button {...props} aria-label={i18n.t('common.toggleSidebar')} variant="secondary" size="icon-xs" onclick={onToggle} data-svadmin-sidebar-collapse-btn class="svadmin-sidebar-collapse-btn h-6 w-6 rounded-[2px] p-0 text-sidebar-foreground/70 hover:text-sidebar-foreground">
                    <ChevronRight class="h-3.5 w-3.5 rtl:rotate-180" />
                  </Button>
                {/snippet}
              </Tooltip.Trigger>
              <Tooltip.Content side={isRtl ? 'left' : 'right'}>{i18n.t('common.toggleSidebar')}</Tooltip.Content>
            </Tooltip.Root>
          {/if}
        {/if}
        {#if identity}
          <Tooltip.Root>
            <Tooltip.Trigger>
              {#snippet child({ props }: { props: Record<string, unknown> })}
                <Button {...props} variant="ghost" size="icon" onclick={onLogout} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-destructive">
                  <LogOut class="h-3.5 w-3.5" />
                </Button>
              {/snippet}
            </Tooltip.Trigger>
            <Tooltip.Content side={isRtl ? 'left' : 'right'}>{i18n.t('common.logout')}</Tooltip.Content>
          </Tooltip.Root>
        {/if}
      </div>
    {:else if showSidebarFooterControls || collapsedButtonRender !== false}
      <div class="flex items-center justify-between gap-1 p-3">
        {#if showSidebarFooterControls}
          <div class="flex items-center gap-1">
            {@render languageMenu(false)}
            <TooltipButton tooltip={i18n.t('common.toggleTheme')} aria-label={i18n.t('common.toggleTheme')} variant="ghost" size="icon" onclick={toggleTheme} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground">
              {#if getResolvedTheme() === 'dark'}
                <Sun class="h-3.5 w-3.5" />
              {:else}
                <Moon class="h-3.5 w-3.5" />
              {/if}
            </TooltipButton>
          </div>
        {:else}
          <span></span>
        {/if}
        {#if collapsedButtonRender !== false}
          {#if collapsedButtonRender}
            {@render collapsedButtonRender({ collapsed, toggle: onToggle })}
          {:else}
            <TooltipButton tooltip={i18n.t('common.toggleSidebar')} aria-label={i18n.t('common.toggleSidebar')} variant="ghost" size="icon-sm" onclick={onToggle} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground">
              <ChevronLeft class="h-3.5 w-3.5 rtl:rotate-180" />
            </TooltipButton>
          {/if}
        {/if}
      </div>
    {/if}
  </div>
  {#if resizable && !collapsed}
    <!-- WAI-ARIA 1.2 focusable window splitter pattern uses role="separator" with tabindex and aria-valuenow -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      data-svadmin-sidebar-resize
      role="separator"
      tabindex={0}
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuemin={180}
      aria-valuemax={320}
      aria-valuenow={menuWidth ?? prefs.menuWidth}
      class={cn("absolute inset-y-0 end-0 z-10 w-1.5 cursor-col-resize bg-transparent hover:bg-primary/30 transition-colors focus-visible:bg-primary/40 outline-none", slotMap.classes.rail)} style={slotMap.styles.rail}
      onpointerdown={startSidebarResize}
      onkeydown={(e) => {
        const currentWidth = menuWidth ?? prefs.menuWidth;
        const growKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
        const shrinkKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
        if (e.key === growKey) {
          e.preventDefault();
          updateUiPreferences({ menuWidth: Math.min(320, currentWidth + 8) });
        } else if (e.key === shrinkKey) {
          e.preventDefault();
          updateUiPreferences({ menuWidth: Math.max(180, currentWidth - 8) });
        }
      }}
    ></div>
  {/if}
</aside>
