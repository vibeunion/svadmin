<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import type { Snippet } from 'svelte';

  import { captureAdminContext, useAccess } from '@svadmin/core';
  import { getLocaleDisplayName, isRtlLocale } from '@svadmin/core/locales/loader';
  import type { AccessControlProvider, AccessMap, Action, Identity, MenuItem } from '@svadmin/core';
  import { getPath } from '../router-state.svelte.js';
  import {
    hasActiveMenuDescendant,
    resolveActiveParentKeys,
    resolveSidebarItemPath,
    transformSidebarMenuItems,
  } from './admin-route-helpers.js';
  import { evaluateSyncAccess, extractMenuSyncAccess, type SyncAccessRequirement } from './custom-route-access.js';
  import { useTranslation } from '@svadmin/core/i18n';

  import { toggleTheme, getResolvedTheme, getColorThemes, getColorTheme, setColorTheme } from '@svadmin/core';
  import { Button } from './ui/button/index.js';
  import TooltipButton from './TooltipButton.svelte';
  import * as Tooltip from './ui/tooltip/index.js';
  import SidebarItem from './SidebarItem.svelte';
  import SvadminLogo from './SvadminLogo.svelte';

  import { ScrollArea } from './ui/scroll-area/index.js';
  import * as Collapsible from './ui/collapsible/index.js';
  import { Avatar } from './ui/avatar/index.js';
  import {
    LayoutDashboard, Settings,
    ChevronLeft, ChevronRight, ChevronDown, LogOut, Sun, Moon, Palette, Search,
  } from '@lucide/svelte';
  import { resolveIcon, type IconComponent } from '../icons.js';
  import { uiPreferences, updateUiPreferences } from '../ui-preferences.svelte.js';
  import { componentText } from './component-messages.js';

  const i18n = useTranslation();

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
  } = $props();
  const adminContext = captureAdminContext();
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

  interface NavItem {
    path: string;
    label: string;
    Icon: IconComponent;
    group?: string;
  }

  interface NavGroup {
    name: string | null;
    items: NavItem[];
  }

  async function checkAccess(provider: AccessControlProvider | null, resource: string, action: Action): Promise<boolean> {
    if (!provider) return true;

    const result = await provider.can(definedOptions({
      resource,
      action,
      meta: adminContext.getProviderMeta(resource),
    }));
    return Array.isArray(result) ? (result[0]?.can ?? false) : result.can;
  }

  async function hasCustomMenuAccess(
    menuItem: MenuItem,
    provider: AccessControlProvider | null,
    accessMap: AccessMap,
  ): Promise<boolean> {
    const syncRequirement = extractMenuSyncAccess(menuItem);
    if (syncRequirement && !evaluateSyncAccess(accessMap, syncRequirement)) {
      return false;
    }
    const resource = menuItem.meta?.resource;
    if (!resource) return true;

    try {
      return await checkAccess(provider, resource, menuItem.meta?.action ?? 'list');
    } catch {
      // Permission-provider failures must not expose protected navigation.
      return false;
    }
  }

  function isVisibleCustomMenuItem(candidate: MenuItem | null): candidate is MenuItem {
    return candidate !== null;
  }

  function snapshotCustomMenuItems(menuItems: MenuItem[]): MenuItem[] {
    return menuItems.map((menuItem) => (definedOptions({
      ...menuItem,
      meta: menuItem.meta ? { ...menuItem.meta } : undefined,
      children: menuItem.children ? snapshotCustomMenuItems(menuItem.children) : undefined,
    })));
  }

  async function visibleCustomMenuItem(
    menuItem: MenuItem,
    provider: AccessControlProvider | null,
    accessMap: AccessMap,
  ): Promise<MenuItem | null> {
    if (menuItem.meta?.hidden || !await hasCustomMenuAccess(menuItem, provider, accessMap)) return null;
    if (!menuItem.children) return menuItem;

    const children = await visibleCustomMenuItems(menuItem.children, provider, accessMap);
    if (children.length === 0 && !menuItem.href) return null;
    return { ...menuItem, children };
  }

  async function visibleCustomMenuItems(
    menuItems: MenuItem[],
    provider: AccessControlProvider | null,
    accessMap: AccessMap,
  ): Promise<MenuItem[]> {
    const filteredItems = await Promise.all(
      menuItems.map((menuItem) => visibleCustomMenuItem(menuItem, provider, accessMap)),
    );
    return filteredItems.filter(isVisibleCustomMenuItem);
  }

  let customMenuItems = $state.raw<MenuItem[]>([]);

  $effect(() => {
    const configuredMenu = menu?.length ? snapshotCustomMenuItems(menu) : [];
    const provider = accessControlProvider;
    const accessSnapshot: AccessMap = { ...syncAccess };
    customMenuItems = [];
    if (configuredMenu.length === 0) return;

    let cancelled = false;
    void visibleCustomMenuItems(configuredMenu, provider, accessSnapshot).then((visibleItems) => {
      if (!cancelled) customMenuItems = transformSidebarMenuItems(visibleItems);
    });

    return () => { cancelled = true; };
  });

  let navItems = $state.raw<NavItem[]>([]);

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
        return { r, can: await checkAccess(provider, r.name, 'list') };
      } catch {
        return { r, can: false };
      }
    })).then(results => {
      if (cancelled) return;
      const items: NavItem[] = [{ path: '/', label: homeLabel, Icon: LayoutDashboard }];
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

  const navGroups = $derived.by((): NavGroup[] => {
    const groups: NavGroup[] = [];
    const groupMap = new Map<string | null, NavItem[]>();

    for (const item of navItems) {
      const key = item.group ?? null;
      if (!groupMap.has(key)) {
        groupMap.set(key, []);
        groups.push({ name: key, items: groupMap.get(key) ?? [] });
      }
      (groupMap.get(key) ?? []).push(item);
    }

    return groups;
  });

  let menuSearch = $state('');
  let accordionMenuName = $state<string | null>(null);
  let openGroups = $state<Set<string>>(new Set());
  let colorPickerOpen = $state(false);
  let colorPickerRef = $state<HTMLDivElement | null>(null);
  let colorPickerOpenedAt = 0;

  function matchesSearchText(candidate: string | undefined, query: string): boolean {
    return typeof candidate === 'string' && candidate.toLowerCase().includes(query);
  }

  function filterCustomMenuTree(items: MenuItem[], rawQuery: string): MenuItem[] {
    const query = rawQuery.trim().toLowerCase();
    if (!query) return items;
    const filtered: MenuItem[] = [];
    for (const item of items) {
      const label = item.label ?? i18n.t(`menu.${item.name}`);
      const selfMatches = matchesSearchText(label, query) || matchesSearchText(item.name, query) || matchesSearchText(item.href, query);
      if (item.children?.length) {
        const matchedChildren = filterCustomMenuTree(item.children, rawQuery);
        if (matchedChildren.length > 0 || selfMatches) {
          filtered.push({ ...item, children: selfMatches ? item.children : matchedChildren });
        }
      } else if (selfMatches) {
        filtered.push(item);
      }
    }
    return filtered;
  }

  const displayedCustomMenuItems = $derived(filterCustomMenuTree(customMenuItems, menuSearch));

  const displayedNavGroups = $derived.by((): NavGroup[] => {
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
  const density = $derived<'compact' | 'standard'>(uiPreferences.compactDensity ? 'compact' : storedDensity);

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
    const startWidth = uiPreferences.menuWidth;
    const rtl = isRtlLocale(i18n.locale);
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
        ? 'h-8 w-auto min-w-0 max-w-full appearance-none rounded-md border border-border bg-sidebar px-1 text-center text-[10px] font-semibold text-sidebar-foreground/70 outline-none focus:ring-2 focus:ring-ring'
        : 'h-8 w-auto min-w-0 max-w-full rounded-md border border-border bg-sidebar px-1.5 text-[11px] font-semibold text-sidebar-foreground/70 outline-none focus:ring-2 focus:ring-ring'}
    >
      {#each i18n.getAvailableLocales() as locale (locale)}
        <option value={locale}>{localeName(locale)}</option>
      {/each}
    </select>
  {/if}
{/snippet}



<aside
  data-svadmin-sidebar
  aria-label={i18n.t('common.mainNavigation')}
  class="fixed inset-y-0 start-0 z-30 flex flex-col border-e border-border/40 transition-all duration-300"
  style="background-color: var(--sidebar);"
  class:svadmin-sidebar-expanded={!collapsed}
  class:svadmin-sidebar-collapsed={collapsed}
>
  <div class="flex h-[var(--svadmin-shell-topbar-h)] items-center shrink-0" class:px-5={!collapsed} class:justify-center={collapsed}>
    {#if !collapsed}
      <a href={formatSidebarLink('/')} class="group flex items-center gap-2.5 min-w-0" title={title} onclick={(e) => { e.preventDefault(); adminContext.navigate('/'); }}>
        <SvadminLogo />
        <span class="font-semibold text-[15px] tracking-[-0.01em] text-sidebar-foreground truncate">{title}</span>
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

  <ScrollArea class="flex-1 sidebar-scroll">
  {#if menuHeader}
    <div class="px-3 pb-2" data-svadmin-sidebar-menu-header>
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
          class="h-8 w-full rounded-md border border-border/60 bg-background/80 ps-8 pe-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    </div>
  {/if}
  <nav aria-label={i18n.t('common.menu')} data-sidebar-density={density} data-sider-menu-type={siderMenuType} class={collapsed ? 'pb-4 px-2' : 'pb-4 px-[10px]'}>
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
                  <SidebarItem item={child} currentPath={resolveSidebarItemPath(child, path, fullMenuSource)} {collapsed} depth={0} />
                {/each}
              </div>
            </div>
          {:else}
            <SidebarItem
              {item}
              currentPath={resolveSidebarItemPath(item, path, fullMenuSource)}
              {collapsed}
              depth={0}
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
            class="svadmin-collapsible-trigger flex w-full items-center justify-between px-[10px] py-[6px] mt-4 mb-[2px] text-xs font-semibold text-sidebar-foreground/55 hover:text-sidebar-foreground transition-colors"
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
                  class="sidebar-menu-item flex items-center gap-2.5 rounded-md px-[10px] {pyClassGroupItem} text-[13px] font-medium transition-colors duration-150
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
                    class="sidebar-menu-item flex items-center justify-center rounded-md px-2 {pyClass} transition-colors duration-150
                    {active
                      ? 'sidebar-menu-item-active bg-sidebar-accent text-primary'
                      : 'text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'}"
                  >
                    <item.Icon class="h-[18px] w-[18px] flex-shrink-0" />
                  </a>
                {/snippet}
              </Tooltip.Trigger>
              <Tooltip.Content side="right">
                {item.label}
              </Tooltip.Content>
            </Tooltip.Root>
          {:else}
            <a
              href={formatSidebarLink(item.path)}
              onclick={(e) => { e.preventDefault(); adminContext.navigate(item.path); }}
              class="sidebar-menu-item flex items-center gap-2.5 rounded-md px-[10px] {pyClass} text-[13px] font-medium transition-colors duration-150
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

  <div class="shrink-0 border-t border-border/40">
    {#if !collapsed}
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
      <div class="px-3 pb-3 pt-1">
        <div class="flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-sidebar-accent/40 cursor-pointer">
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
          <button
            class="h-7 w-7 flex items-center justify-center rounded-md text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/60 transition-colors"
            aria-label={i18n.t('common.logout')}
            title={i18n.t('common.logout')}
            onclick={onLogout}
          >
            <LogOut class="h-3.5 w-3.5" />
          </button>
        </div>
        <div class="mt-1 flex items-center justify-between px-1">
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
          {#if collapsedButtonRender !== false}
            {#if collapsedButtonRender}
              {@render collapsedButtonRender({ collapsed, toggle: onToggle })}
            {:else}
              <TooltipButton tooltip={i18n.t('common.toggleSidebar')} aria-label={i18n.t('common.toggleSidebar')} variant="ghost" size="icon-sm" onclick={onToggle} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground">
                <ChevronLeft class="h-3.5 w-3.5" />
              </TooltipButton>
            {/if}
          {/if}
        </div>
      </div>
    {:else if collapsed}
      <div class="flex flex-col items-center gap-0.5 px-1 py-3">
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
          <Tooltip.Content side="right">{i18n.t('common.toggleTheme')}</Tooltip.Content>
        </Tooltip.Root>
        {#if collapsedButtonRender !== false}
          {#if collapsedButtonRender}
            {@render collapsedButtonRender({ collapsed, toggle: onToggle })}
          {:else}
            <Tooltip.Root>
              <Tooltip.Trigger>
                {#snippet child({ props }: { props: Record<string, unknown> })}
                  <Button {...props} aria-label={i18n.t('common.toggleSidebar')} variant="ghost" size="icon" onclick={onToggle} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground">
                    <ChevronRight class="h-3.5 w-3.5" />
                  </Button>
                {/snippet}
              </Tooltip.Trigger>
              <Tooltip.Content side="right">{i18n.t('common.toggleSidebar')}</Tooltip.Content>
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
            <Tooltip.Content side="right">{i18n.t('common.logout')}</Tooltip.Content>
          </Tooltip.Root>
        {/if}
      </div>
    {:else}
      <div class="flex items-center justify-between gap-1 p-3">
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
        {#if collapsedButtonRender !== false}
          {#if collapsedButtonRender}
            {@render collapsedButtonRender({ collapsed, toggle: onToggle })}
          {:else}
            <TooltipButton tooltip={i18n.t('common.toggleSidebar')} aria-label={i18n.t('common.toggleSidebar')} variant="ghost" size="icon-sm" onclick={onToggle} class="h-8 w-8 rounded-md text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground">
              <ChevronLeft class="h-3.5 w-3.5" />
            </TooltipButton>
          {/if}
        {/if}
      </div>
    {/if}
  </div>
  {#if resizable && !collapsed}
    <div
      data-svadmin-sidebar-resize
      role="separator"
      tabindex={0}
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuemin={180}
      aria-valuemax={320}
      aria-valuenow={uiPreferences.menuWidth}
      class="absolute inset-y-0 end-0 z-10 w-1.5 cursor-col-resize bg-transparent hover:bg-primary/30 transition-colors focus-visible:bg-primary/40 outline-none"
      onpointerdown={startSidebarResize}
      onkeydown={(e) => {
        if (e.key === 'ArrowRight') updateUiPreferences({ menuWidth: Math.min(320, uiPreferences.menuWidth + 8) });
        else if (e.key === 'ArrowLeft') updateUiPreferences({ menuWidth: Math.max(180, uiPreferences.menuWidth - 8) });
      }}
    ></div>
  {/if}
</aside>
