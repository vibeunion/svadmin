<script module lang="ts">
  export interface LayoutAIAssistantProps {
    docked: boolean;
    scope: string;
    ownerScope: string;
  }
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

/* eslint-disable svelte/no-useless-children-snippet */
  import type { Snippet } from 'svelte';
  import { fade } from 'svelte/transition';
  import Sidebar from './Sidebar.svelte';
  import Header from './Header.svelte';
  import LayoutKeepAliveViewport, { type PageTransitionPreset } from './LayoutKeepAliveViewport.svelte';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import OverflowList from './OverflowList.svelte';
  import Watermark from './Watermark.svelte';
  import { DEV } from 'esm-env';
  import { useTranslation } from '@svadmin/core/i18n';

  import { captureAdminContext } from '@svadmin/core';
  import type { Identity, MenuItem } from '@svadmin/core';
  import { getPath } from '../router-state.svelte.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import { Menu } from '@lucide/svelte';
  import { getComponentRegistry } from '../component-registry.svelte.js';
  import { Button } from './ui/button/index.js';
  import { cn } from '../utils.js';
  import { attachOverflowTooltips } from '../overflow-tooltip.js';
  import { uiPreferences } from '../ui-preferences.svelte.js';
  import { hasActiveMenuDescendant } from './admin-route-helpers.js';
  import type { NotificationItem } from './NotificationCenter.svelte';

  const i18n = useTranslation();

  $effect(() => {
    if (typeof document === 'undefined') return;
    return attachOverflowTooltips(document);
  });

  let commandOpen = $state(false);
  let shortcutsOpen = $state(false);
  let shortcutsLoaded = $state(false);
  let mobileMenuOpen = $state(false);

  // 非首屏调试与弹层面板采用动态分包：生产构建下 DEV 为 false，可彻底移除 DevTools/devframe 代码。
  let devToolsModulePromise: Promise<typeof import('./DevTools.svelte')> | null = null;
  function getDevToolsModule(): Promise<typeof import('./DevTools.svelte')> | null {
    if (!DEV) return null;
    devToolsModulePromise ??= import('./DevTools.svelte');
    return devToolsModulePromise;
  }

  let commandPaletteModulePromise: Promise<typeof import('./CommandPalette.svelte')> | null = null;
  function getCommandPaletteModule(): Promise<typeof import('./CommandPalette.svelte')> {
    commandPaletteModulePromise ??= import('./CommandPalette.svelte');
    return commandPaletteModulePromise;
  }

  let keyboardShortcutsModulePromise: Promise<typeof import('./KeyboardShortcuts.svelte')> | null = null;
  function getKeyboardShortcutsModule(): Promise<typeof import('./KeyboardShortcuts.svelte')> {
    keyboardShortcutsModulePromise ??= import('./KeyboardShortcuts.svelte');
    return keyboardShortcutsModulePromise;
  }

  let splitRailModulePromise: Promise<typeof import('./SplitNavigationRail.svelte')> | null = null;
  function getSplitRailModule(): Promise<typeof import('./SplitNavigationRail.svelte')> {
    splitRailModulePromise ??= import('./SplitNavigationRail.svelte');
    return splitRailModulePromise;
  }

  let layoutTabBarModulePromise: Promise<typeof import('./LayoutTabBar.svelte')> | null = null;
  function getLayoutTabBarModule(): Promise<typeof import('./LayoutTabBar.svelte')> {
    layoutTabBarModulePromise ??= import('./LayoutTabBar.svelte');
    return layoutTabBarModulePromise;
  }

  let mobileDrawerLoaded = $state(false);
  let sheetModulePromise: Promise<typeof import('./ui/sheet/index.js')> | null = null;
  function getSheetModule(): Promise<typeof import('./ui/sheet/index.js')> {
    sheetModulePromise ??= import('./ui/sheet/index.js');
    return sheetModulePromise;
  }
  $effect(() => {
    if (mobileMenuOpen && !mobileDrawerLoaded) {
      mobileDrawerLoaded = true;
    }
  });

  export interface LayoutProps {
    children: Snippet;
    title?: string;
    menu?: MenuItem[];
    siteUrl?: string;
    routeMode?: 'hash' | 'path' | 'auto';
    aiAssistant?: Snippet<[LayoutAIAssistantProps]>;
    notifications?: NotificationItem[];
    notificationUnreadCount?: number;
    onnotificationread?: (item: NotificationItem) => void | Promise<void>;
    onnotificationreadall?: () => void | Promise<void>;
    onnotificationopen?: (item: NotificationItem) => void | Promise<void>;
    showFullscreen?: boolean;
    showBreadcrumbs?: boolean;
    showThemeSettings?: boolean;
    showLock?: boolean;
    onlock?: () => void;
    showTabs?: boolean;
    keepAlive?: boolean;
    maxKeepAliveTabs?: number;
    maxTopNavItems?: number;
    splitMenus?: boolean;
    maximized?: boolean;
    pageTransitionPreset?: PageTransitionPreset;
    beforeTabClose?: (paths: string[]) => boolean | Promise<boolean>;
    renderRoute?: Snippet<[string]>;
    menuLoading?: boolean;
    onTabRefresh?: (path: string) => void;
    footer?: Snippet | boolean;
    watermark?: string | boolean;
    searchableSidebar?: boolean;
    menuHeader?: Snippet<[{ collapsed: boolean }]>;
    menuFooter?: Snippet<[{ collapsed: boolean }]>;
    headerActions?: Snippet;
    class?: string;
  }

  let {
    children,
    title = 'Admin',
    menu,
    siteUrl,
    routeMode = 'auto',
    aiAssistant,
    notifications,
    notificationUnreadCount,
    onnotificationread,
    onnotificationreadall,
    onnotificationopen,
    showFullscreen = false,
    showBreadcrumbs = true,
    showThemeSettings = true,
    showLock = false,
    onlock,
    showTabs,
    keepAlive = false,
    maxKeepAliveTabs = 12,
    maxTopNavItems,
    splitMenus = false,
    maximized = $bindable(false),
    pageTransitionPreset = 'slide',
    beforeTabClose,
    renderRoute,
    menuLoading = false,
    onTabRefresh,
    footer,
    watermark,
    searchableSidebar,
    menuHeader,
    menuFooter,
    headerActions,
    class: className = '',
  }: LayoutProps = $props();
  const effectiveSearchableSidebar = $derived(searchableSidebar ?? uiPreferences.searchableSidebar);
  const layoutId = $props.id();
  const layoutScope = `svadmin-layout-${layoutId}`;
  const mainContentId = `${layoutScope}-main`;
  const chatScope = `${layoutScope}-chat`;
  const adminContext = captureAdminContext();
  const navigation = $derived(splitMenus && uiPreferences.navigation === 'side' ? 'mix' : uiPreferences.navigation);
  const isSplit = $derived(navigation === 'split');
  const isRootSwitchedMode = $derived(navigation === 'mix' || isSplit);
  const showSidebar = $derived(!maximized && navigation !== 'top');
  const showTopNavigation = $derived(!maximized && (navigation === 'top' || navigation === 'mix'));

  // 未提供自定义 menu 时，从已注册资源自动派生导航模型以支撑 top / mix / split 模式。
  const derivedResourceMenu = $derived.by((): MenuItem[] => {
    const items: MenuItem[] = [{ name: 'home', label: i18n.t('common.home'), icon: 'dashboard', href: '/' }];
    const groupMap = new Map<string, MenuItem[]>();
    for (const resource of adminContext.resources) {
      const leaf: MenuItem = {
        name: resource.name,
        label: resource.label,
        href: `/${resource.name}`,
        ...(typeof resource.icon === 'string' || resource.icon ? { icon: resource.icon } : {}),
        meta: { resource: resource.name, action: 'list' },
      };
      if (resource.group) {
        const list = groupMap.get(resource.group) ?? [];
        list.push(leaf);
        groupMap.set(resource.group, list);
      } else {
        items.push(leaf);
      }
    }
    for (const [groupName, children] of groupMap.entries()) {
      items.push({ name: `group-${groupName}`, label: groupName, icon: 'folder', children });
    }
    return items;
  });

  const resolvedMenuSource = $derived(menu && menu.length > 0 ? menu : derivedResourceMenu);
  const topLevelMenu = $derived(resolvedMenuSource.filter((item) => !item.meta?.hidden));

  let selectedRootKey = $state<string | null>(null);

  // mix / split 模式下当前激活的一级根菜单项
  const activeMixRoot = $derived.by(() => {
    if (!isRootSwitchedMode) return null;
    const currentPath = getPath();
    // URL 是深链接、后退和外部导航的事实来源。
    for (const item of topLevelMenu) {
      if (hasActiveMenuDescendant(item, currentPath)) {
        return item;
      }
    }
    if (selectedRootKey) {
      const match = topLevelMenu.find((m) => m.name === selectedRootKey);
      if (match) return match;
    }
    return topLevelMenu[0] ?? null;
  });

  // 在 mix / split 模式下，侧边栏联动展示当前激活根菜单的子菜单
  const effectiveSidebarMenu = $derived.by(() => {
    if (isRootSwitchedMode && activeMixRoot) {
      if (activeMixRoot.children && activeMixRoot.children.length > 0) {
        return activeMixRoot.children;
      }
      return [activeMixRoot];
    }
    return menu;
  });

  const auth = $derived(adminContext.authProvider);
  let loading = $state(true);
  let identity = $state<Identity | null>(null);
  const taskProvider = $derived(adminContext.taskProvider ?? undefined);
  const TaskQueueComponent = getComponentRegistry()?.TaskQueueDrawer;

  const tabsEnabled = $derived(showTabs ?? uiPreferences.showTabs);
  const footerEnabled = $derived(footer !== false && uiPreferences.showFooter);
  let tabRefreshEpoch = $state<Record<string, number>>({});
  let openTabPaths = $state<string[]>(['/']);
  function resolveFirstMenuHref(item: MenuItem): string | undefined {
    if (item.href) return item.href;
    if (!item.children?.length) return undefined;
    for (const child of item.children) {
      const nested = resolveFirstMenuHref(child);
      if (nested) return nested;
    }
    return undefined;
  }

  function formatMenuHref(targetHref: string | undefined): string {
    if (!targetHref) return '#';
    return adminContext.routerProvider ? adminContext.formatLink(targetHref) : (targetHref.startsWith('/') ? `#${targetHref}` : targetHref);
  }

  const unfixedLayout = $derived(!uiPreferences.fixedHeader || !uiPreferences.fixSiderbar);
  const effectiveWatermarkText = $derived(
    typeof watermark === 'string'
      ? watermark
      : (watermark ?? uiPreferences.showWatermark)
        ? (identity?.name ?? title)
        : '',
  );

  $effect(() => {
    const scopedAuth = auth;
    let cancelled = false;

    identity = null;
    loading = Boolean(scopedAuth);
    if (!scopedAuth) return;

    scopedAuth.getIdentity().then(id => {
      if (!cancelled) {
        identity = id;
        loading = false;
      }
    }).catch(() => {
      if (!cancelled) loading = false;
    });
    return () => { cancelled = true; };
  });

  async function handleLogout() {
    if (!auth) return;
    try {
      const result = await auth.logout();
      if (result.success) {
        await adminContext.navigate(result.redirectTo ?? '/login');
      }
    } catch {
      await adminContext.navigate('/login');
    }
  }

  function focusMainContent() {
    document.getElementById(mainContentId)?.focus();
  }

  function handleAskAI(query: string) {
    if (!aiAssistant || typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('svadmin:ask-ai', {
      detail: { query, scope: chatScope },
    }));
  }

  let collapsed = $state(false);

  // Swipe gesture for mobile menu
  let touchStartX = $state(0);
  let touchEndX = $state(0);
  let touchIgnored = $state(false);

  function isHorizontalScrollableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;
    return Boolean(
      target.closest(
        '[data-slot="table-container"], [data-slot="data-table-shell-viewport"], .svadmin-table-container, .svadmin-scroll-area-horizontal, .svadmin-grouped-table, .svadmin-top-navigation, [role="tablist"], input, textarea, select, [data-slot="slider"]'
      )
    );
  }

  function ownsLayoutEvent(event: Event): boolean {
    const target = event.target instanceof Element ? event.target : document.activeElement;
    const owner = target
      ?.closest<HTMLElement>('[data-svadmin-layout-scope]')
      ?.dataset['svadminLayoutScope'];
    if (owner) return owner === layoutScope;
    return document.querySelectorAll('[data-svadmin-layout-scope]').length === 1;
  }

  function handleGlobalKeydown(e: KeyboardEvent) {
    if (!ownsLayoutEvent(e)) return;
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK')) {
      e.preventDefault();
      commandOpen = true;
    }
    if (e.key === '?' && !(e.target instanceof Element && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName))) {
      e.preventDefault();
      shortcutsLoaded = true;
      shortcutsOpen = true;
    }
  }

  function handleTouchStart(e: TouchEvent) {
    if (!showSidebar || !ownsLayoutEvent(e)) return;
    touchIgnored = isHorizontalScrollableTarget(e.target);
    if (touchIgnored) return;
    const touch = e.touches.item(0);
    if (e.touches.length === 1 && touch) {
      touchStartX = touch.clientX;
      touchEndX = touch.clientX;
    }
  }

  function handleTouchMove(e: TouchEvent) {
    if (!showSidebar || touchIgnored || !ownsLayoutEvent(e)) return;
    const touch = e.touches.item(0);
    if (e.touches.length === 1 && touch) {
      touchEndX = touch.clientX;
    }
  }

  function handleTouchEnd(e: TouchEvent) {
    if (!showSidebar || touchIgnored || !ownsLayoutEvent(e)) {
      touchIgnored = false;
      return;
    }
    // Only trigger swipe-to-open if starting near the left edge (e.g., within 30px)
    // and swiping right by at least 50px
    if (touchStartX < 30 && touchEndX - touchStartX > 50) {
      mobileMenuOpen = true;
    }
  }
</script>

<svelte:window 
  onkeydown={handleGlobalKeydown}
  ontouchstart={handleTouchStart}
  ontouchmove={handleTouchMove}
  ontouchend={handleTouchEnd}
/>
{#if loading}
  <div
    data-svadmin-layout-scope={layoutScope}
    data-svadmin-layout
    data-svadmin-layout-state="loading"
    aria-busy="true"
    class={cn('flex h-screen', className)}
    in:fade={{ duration: 150 }}
  >
    <div class="svadmin-layout__desktop-sidebar w-[252px] bg-sidebar/80 p-4 space-y-4">
      <Skeleton class="h-8 w-32" />
      <div class="space-y-2 mt-6">
        {#each Array(5) as _, _i (_i)}
          <Skeleton class="h-9 w-full rounded-lg" />
        {/each}
      </div>
    </div>
    <div class="flex-1 p-8 space-y-6">
      <Skeleton class="h-8 w-48" />
      <div class="space-y-3">
        {#each Array(4) as _, _i (_i)}
          <Skeleton class="h-12 w-full" />
        {/each}
      </div>
    </div>
  </div>
  {#if DEV}
    <div class="hidden" aria-hidden="true">
      {#await getDevToolsModule()}
        <button type="button" aria-label={i18n.t('devtools.title')}></button>
      {:then devToolsModule}
        {#if devToolsModule}
          <devToolsModule.default docked />
        {/if}
      {/await}
    </div>
  {/if}
{:else}
  <div
    data-svadmin-layout-scope={layoutScope}
    data-svadmin-layout
    data-svadmin-layout-state="ready"
    data-svadmin-navigation={navigation}
    data-svadmin-content-width={uiPreferences.contentWidth}
    data-svadmin-fixed-header={uiPreferences.fixedHeader ? 'true' : 'false'}
    data-svadmin-fix-siderbar={uiPreferences.fixSiderbar ? 'true' : 'false'}
    data-svadmin-layout-maximized={maximized ? 'true' : undefined}
    aria-busy="false"
    class={cn('flex bg-background', unfixedLayout ? 'min-h-screen' : 'h-screen', className)}
    in:fade={{ duration: 200, delay: 50 }}
  >
    <button
      type="button"
      data-svadmin-skip-link={mainContentId}
      class="absolute left-3 top-3 z-[100] -translate-y-16 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-transform focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      onclick={focusMainContent}
    >
      {i18n.t('common.skipToMainContent')}
    </button>

    {#if isSplit}
      <div class="svadmin-layout__split-rail hidden md:flex fixed inset-y-0 left-0 z-30">
        {#await getSplitRailModule() then splitRailModule}
          <splitRailModule.default
            items={topLevelMenu}
            activeRootName={activeMixRoot?.name ?? null}
            label={title}
            onSelectRoot={(item) => {
              selectedRootKey = item.name;
              const targetHref = resolveFirstMenuHref(item);
              if (targetHref) void adminContext.navigate(targetHref);
            }}
          />
        {/await}
      </div>
    {/if}

    <!-- Desktop sidebar -->
    {#if showSidebar}
      <div class="svadmin-layout__desktop-sidebar">
        <Sidebar
          {collapsed}
          {identity}
          {title}
          {...definedOptions({ "menu": effectiveSidebarMenu })}
          {routeMode}
          searchable={effectiveSearchableSidebar}
          accordion={uiPreferences.sidebarAccordion}
          loading={menuLoading}
          {...definedOptions({ menuHeader, menuFooter })}
          onToggle={() => collapsed = !collapsed}
          onLogout={handleLogout}
        />
      </div>
    {/if}

    <!-- Mobile sidebar via Sheet -->
    {#if mobileMenuOpen || mobileDrawerLoaded}
      {#await getSheetModule() then Sheet}
        <Sheet.Root
          bind:open={mobileMenuOpen}
          side="left"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${layoutScope}-mobile-navigation-title`}
        >
          <Sheet.Title id={`${layoutScope}-mobile-navigation-title`} class="sr-only">{title}</Sheet.Title>
          <div class="md:hidden">
            <Sidebar
              collapsed={false}
              {identity}
              {title}
              {...definedOptions({ "menu": effectiveSidebarMenu })}
              {routeMode}
              searchable={effectiveSearchableSidebar}
              accordion={uiPreferences.sidebarAccordion}
              loading={menuLoading}
              {...definedOptions({ menuHeader, menuFooter })}
              onToggle={() => { mobileMenuOpen = false; }}
              onLogout={handleLogout}
            />
          </div>
        </Sheet.Root>
      {/await}
    {/if}

    <div
      class={cn(
        'flex-1 flex flex-col transition-all duration-300',
        unfixedLayout ? 'min-w-0' : 'overflow-hidden',
      )}
      class:svadmin-sidebar-content-expanded={showSidebar && !collapsed}
      class:sidebar-content-expanded={showSidebar && !collapsed}
      class:svadmin-sidebar-content-collapsed={showSidebar && collapsed}
      class:sidebar-content-collapsed={showSidebar && collapsed}
      class:svadmin-sidebar-split-offset={isSplit}
    >
      <!-- Header with mobile hamburger -->
      {#if !maximized}
      <Header
        {...definedOptions({ "siteUrl": siteUrl })}
        {...definedOptions({ "menu": menu })}
        {showFullscreen}
        showBreadcrumbs={showBreadcrumbs && uiPreferences.showBreadcrumbs}
        {showThemeSettings}
        {showLock}
        {...definedOptions({ "onlock": onlock })}
        showSearch={true}
        showThemeToggle={true}
        {identity}
        onLogout={handleLogout}
        onNavigate={(targetPath) => { void adminContext.navigate(targetPath); }}
        notificationItems={notifications ?? []}
        {...(notificationUnreadCount === undefined ? {} : { notificationUnreadCount })}
        {...(onnotificationread ? { onnotificationread } : {})}
        {...(onnotificationreadall ? { onnotificationreadall } : {})}
        {...(onnotificationopen ? { onnotificationopen } : {})}
        onSearchClick={() => { commandOpen = true; }}
      >
        {#snippet children()}
          <!-- Mobile hamburger -->
          <Button
            type="button"
            variant="outline"
            size="sm"
            class="md:hidden gap-1.5 px-2.5"
            aria-label={i18n.t('common.menu')}
            onclick={() => { mobileMenuOpen = true; }}
          >
            <Menu class="h-5 w-5" />
            <span class="text-xs">{i18n.t('common.menu')}</span>
          </Button>
        {/snippet}
        {#snippet rightActions()}
          {#if headerActions}
            {@render headerActions()}
          {/if}
          {#if taskProvider}
            {#if TaskQueueComponent}
              <TaskQueueComponent {taskProvider} />
            {/if}
          {/if}
        {/snippet}
      </Header>
      {/if}

      {#if showTopNavigation}
        <nav class="svadmin-top-navigation" aria-label={title} data-svadmin-top-nav>
          <OverflowList items={topLevelMenu} {...(maxTopNavItems !== undefined ? { maxVisible: maxTopNavItems } : {})} overflowLabel="•••">
            {#snippet item(menuItem)}
              {@const isMixActive = navigation === 'mix' && activeMixRoot?.name === menuItem.name}
              {@const isPathActive = hasActiveMenuDescendant(menuItem, getPath())}
              {@const active = navigation === 'mix' ? isMixActive : isPathActive}
              {@const targetHref = resolveFirstMenuHref(menuItem)}
              {#if navigation === 'top' && menuItem.children && menuItem.children.length > 0}
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger>
                    {#snippet child({ props }: { props: Record<string, unknown> })}
                      <button type="button" class="svadmin-top-navigation__item" class:is-active={active} {...props}>
                        {menuItem.label ?? i18n.t(`menu.${menuItem.name}`)}
                      </button>
                    {/snippet}
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content align="start">
                    {#each menuItem.children as childItem (childItem.name)}
                      {#if childItem.children && childItem.children.length > 0}
                        <DropdownMenu.Sub>
                          <DropdownMenu.SubTrigger>
                            {childItem.label ?? i18n.t(`menu.${childItem.name}`)}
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
                  class="svadmin-top-navigation__item"
                  class:is-active={active}
                  href={formatMenuHref(targetHref)}
                  onclick={(event) => {
                    event.preventDefault();
                    if (navigation === 'mix') {
                      selectedRootKey = menuItem.name;
                    }
                    if (targetHref) {
                      void adminContext.navigate(targetHref);
                    }
                  }}
                >
                  {menuItem.label ?? i18n.t(`menu.${menuItem.name}`)}
                </a>
              {/if}
            {/snippet}
          </OverflowList>
        </nav>
      {/if}

      {#if tabsEnabled || maximized}
        {#await getLayoutTabBarModule() then tabBarModule}
          <tabBarModule.default
            currentPath={getPath()}
            menu={topLevelMenu}
            maxTabs={maxKeepAliveTabs}
            {maximized}
            {...(beforeTabClose ? { beforeClose: beforeTabClose } : {})}
            onToggleMaximize={() => { maximized = !maximized; }}
            onTabsChange={(paths) => { openTabPaths = paths; }}
            onrefresh={(tabPath) => {
              tabRefreshEpoch = { ...tabRefreshEpoch, [tabPath]: (tabRefreshEpoch[tabPath] ?? 0) + 1 };
              onTabRefresh?.(tabPath);
            }}
          />
        {/await}
      {/if}

      {#snippet mainViewport()}
        <LayoutKeepAliveViewport
          id={mainContentId}
          {keepAlive}
          activePath={getPath()}
          activePaths={tabsEnabled ? openTabPaths : [getPath() || '/']}
          refreshEpochs={tabRefreshEpoch}
          maxCached={maxKeepAliveTabs}
          pageTransition={uiPreferences.pageTransition && uiPreferences.motion !== 'reduced'}
          {pageTransitionPreset}
          {renderRoute}
        >
          {@render children()}
        </LayoutKeepAliveViewport>
      {/snippet}

      {#if effectiveWatermarkText}
        <Watermark content={effectiveWatermarkText} class="flex-1 flex flex-col min-h-0 min-w-0">
          {@render mainViewport()}
        </Watermark>
      {:else}
        {@render mainViewport()}
      {/if}

      {#if footerEnabled}
        <footer data-svadmin-layout-footer class="flex min-h-14 shrink-0 items-center justify-end gap-2 border-t border-border/60 bg-background px-4 empty:hidden">
          {#if typeof footer === 'function'}
            {@render footer()}
          {/if}
          {#if DEV}
            {#await getDevToolsModule() then devToolsModule}
              {#if devToolsModule}
                <devToolsModule.default docked />
              {/if}
            {/await}
          {/if}
          {@render aiAssistant?.({ docked: true, scope: chatScope, ownerScope: layoutScope })}
        </footer>
      {/if}
    </div>
  </div>
  {#await getCommandPaletteModule() then commandPaletteModule}
    <commandPaletteModule.default
      bind:open={commandOpen}
      {...definedOptions({ "onAskAI": aiAssistant ? handleAskAI : undefined })}
    />
  {/await}
  {#if shortcutsOpen || shortcutsLoaded}
    {#await getKeyboardShortcutsModule() then keyboardShortcutsModule}
      <keyboardShortcutsModule.default bind:open={shortcutsOpen} />
    {/await}
  {/if}
{/if}

<style>
  [data-svadmin-layout] {
    height: 100vh;
    height: 100dvh;
  }
  [data-svadmin-layout-footer] {
    padding-block-end: env(safe-area-inset-bottom, 0px);
  }
  .svadmin-top-navigation {
    display: flex;
    align-items: center;
    gap: var(--svadmin-space-1);
    min-width: 0;
    padding: var(--svadmin-space-2) var(--svadmin-space-5);
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
    border-block-end: 1px solid var(--border);
    background: var(--background);
  }
  .svadmin-top-navigation__item {
    flex: 0 0 auto;
    padding: var(--svadmin-space-2) var(--svadmin-space-3);
    border-radius: var(--radius-sm);
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-label);
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
  }
  .svadmin-top-navigation__item:hover {
    background: var(--accent);
    color: var(--accent-foreground);
  }
  .svadmin-top-navigation__item.is-active {
    background: var(--accent);
    color: var(--accent-foreground);
    font-weight: 600;
  }
  :global([data-svadmin-layout][data-svadmin-content-width='fluid']) :global([data-svadmin-main] > div) {
    max-width: none;
  }
  :global([data-svadmin-layout][data-svadmin-content-width='wide']) :global([data-svadmin-main] > div) {
    max-width: 92rem;
  }
</style>
