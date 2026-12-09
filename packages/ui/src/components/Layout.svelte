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
  import { setContext, type Snippet } from 'svelte';
  import { fade } from 'svelte/transition';
  import Sidebar from './Sidebar.svelte';
  import Header, { type LayoutAvatarProps } from './Header.svelte';
  import LayoutKeepAliveViewport, { type PageTransitionPreset } from './LayoutKeepAliveViewport.svelte';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import OverflowList from './OverflowList.svelte';
  import Watermark from './Watermark.svelte';
  import { DEV } from 'esm-env';
  import { useTranslation } from '@svadmin/core/i18n';

  import { captureAdminContext, type AppListItem, type Identity, type MenuItem } from '@svadmin/core';
  import { getPath } from '../router-state.svelte.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import { Menu } from '@lucide/svelte';
  import { getComponentRegistry } from '../component-registry.svelte.js';
  import { Button } from './ui/button/index.js';
  import { cn } from '../utils.js';
  import { attachOverflowTooltips } from '../overflow-tooltip.js';
  import { uiPreferences } from '../ui-preferences.svelte.js';
  import AppFooter from './AppFooter.svelte';
  import type { CommandPaletteCustomItem, CommandPaletteRouteItem } from './CommandPalette.svelte';
  import {
    deriveResourceMenuItems,
    hasActiveMenuDescendant,
    promoteFlatMenuItems,
    resolveActiveParentKeys,
    resolveFirstMenuHref,
  } from './admin-route-helpers.js';
  import type { NotificationItem } from './NotificationCenter.svelte';
  import { useOptionalNotificationInbox } from './notification-inbox.svelte.js';

  const i18n = useTranslation();
  setContext('svadmin-layout-main', true);

  $effect(() => {
    if (typeof document === 'undefined') return;
    return attachOverflowTooltips(document);
  });

  let commandOpen = $state(false);
  let shortcutsOpen = $state(false);
  let shortcutsLoaded = $state(false);
  let mobileMenuOpen = $state(false);

  // 非首屏调试与弹层面板采用动态分包：生产构建下 DEV 为 false，可彻底移除 DevTools/devframe 代码。
  function onceLoader<T>(load: () => Promise<T>): () => Promise<T> {
    let cached: Promise<T> | null = null;
    return () => (cached ??= load());
  }
  const loadDevTools = onceLoader(() => import('./DevTools.svelte'));
  const getDevToolsModule = () => (DEV ? loadDevTools() : null);
  const getCommandPaletteModule = onceLoader(() => import('./CommandPalette.svelte'));
  const getKeyboardShortcutsModule = onceLoader(() => import('./KeyboardShortcuts.svelte'));
  let notificationDrawerLoaded = $state(false);
  const getNotificationDrawerModule = onceLoader(() => import('./NotificationDrawer.svelte'));
  const getSplitRailModule = onceLoader(() => import('./SplitNavigationRail.svelte'));
  const getLayoutTabBarModule = onceLoader(() => import('./LayoutTabBar.svelte'));
  const getSheetModule = onceLoader(() => import('./ui/sheet/index.js'));
  let mobileDrawerLoaded = $state(false);
  $effect(() => {
    if (mobileMenuOpen && !mobileDrawerLoaded) {
      mobileDrawerLoaded = true;
    }
  });

  export interface LayoutWaterMarkProps {
    content?: string | string[] | undefined;
    opacity?: number | undefined;
    gap?: [number, number] | undefined;
    rotate?: number | undefined;
    fontSize?: number | undefined;
    fontColor?: string | undefined;
    image?: string | undefined;
  }

  export interface LayoutProps {
    children: Snippet;
    title?: string;
    menu?: MenuItem[];
    siteUrl?: string;
    routeMode?: 'hash' | 'path' | 'auto';
    aiAssistant?: Snippet<[LayoutAIAssistantProps]>;
    notifications?: NotificationItem[];
    notificationUnreadCount?: number;
    notificationHasMore?: boolean;
    notificationLoadingMore?: boolean;
    onnotificationloadmore?: () => void | Promise<void>;
    onnotificationread?: (item: NotificationItem) => void | Promise<void>;
    onnotificationreadall?: () => void | Promise<void>;
    onnotificationopen?: (item: NotificationItem) => void | Promise<void>;
    appList?: readonly AppListItem[];
    appListTitle?: string;
    pageRoutes?: readonly CommandPaletteRouteItem[];
    commandItems?: CommandPaletteCustomItem[];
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
    tabStorageKey?: string;
    tabStorage?: 'session' | 'local';
    renderRoute?: Snippet<[string]>;
    menuLoading?: boolean;
    onTabRefresh?: (path: string) => void;
    footer?: Snippet | boolean;
    watermark?: string | boolean;
    waterMarkProps?: LayoutWaterMarkProps;
    searchableSidebar?: boolean;
    siderMenuType?: 'sub' | 'group';
    flatMenu?: boolean;
    layout?: boolean;
    activePath?: string;
    authRechecking?: boolean;
    authRecheckingLabel?: string;
    collapsedButtonRender?: Snippet<[{ collapsed: boolean; toggle: () => void }]> | false;
    menuHeader?: Snippet<[{ collapsed: boolean }]>;
    menuFooter?: Snippet<[{ collapsed: boolean }]>;
    menuExtraRender?: Snippet<[{ collapsed: boolean }]>;
    headerTitleRender?: Snippet<[{ title: string }]> | string;
    headerContentRender?: Snippet;
    avatarProps?: LayoutAvatarProps;
    breadcrumbRender?: Snippet<[{ path: string }]> | false;
    pageTitleRender?: Snippet<[{ title: string; path: string }]> | false;
    headerActions?: Snippet;
    actionsRender?: Snippet;
    rightContentRender?: Snippet;
    class?: string;
  }

  let {
    children,
    title = 'Admin',
    menu,
    siteUrl,
    routeMode = 'auto',
    aiAssistant,
    notifications, notificationUnreadCount, notificationHasMore = false, notificationLoadingMore = false,
    onnotificationloadmore, onnotificationread, onnotificationreadall, onnotificationopen,
    appList, appListTitle, pageRoutes = [], commandItems = [],
    showFullscreen = false, showBreadcrumbs = true, showThemeSettings = true, showLock = false, onlock,
    showTabs, keepAlive = false, maxKeepAliveTabs = 12, maxTopNavItems, splitMenus = false,
    maximized = $bindable(false), pageTransitionPreset, beforeTabClose, tabStorageKey, tabStorage,
    renderRoute, menuLoading = false, onTabRefresh, footer, watermark, waterMarkProps,
    searchableSidebar, siderMenuType = 'sub', flatMenu = false, layout = true, activePath,
    authRechecking = false, authRecheckingLabel, collapsedButtonRender, menuHeader, menuFooter,
    menuExtraRender, headerTitleRender, headerContentRender, avatarProps, breadcrumbRender,
    pageTitleRender, headerActions, actionsRender, rightContentRender, class: className = '',
  }: LayoutProps = $props();
  const resolvedViewportPath = $derived(activePath ?? getPath());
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
  const derivedResourceMenu = $derived(deriveResourceMenuItems(adminContext.resources, i18n.t('common.home')));
  const rawResolvedMenuSource = $derived(menu && menu.length > 0 ? menu : derivedResourceMenu);
  const resolvedMenuSource = $derived(flatMenu ? promoteFlatMenuItems(rawResolvedMenuSource) : rawResolvedMenuSource);
  const topLevelMenu = $derived(resolvedMenuSource.filter((item) => !item.meta?.hidden));
  const activeParentKeys = $derived(resolveActiveParentKeys(rawResolvedMenuSource, resolvedViewportPath));
  const effectiveHeaderActions = $derived(headerActions ?? actionsRender ?? rightContentRender);

  let selectedRootKey = $state<string | null>(null);

  // mix / split 模式下当前激活的一级根菜单项
  const activeMixRoot = $derived.by(() => {
    if (!isRootSwitchedMode) return null;
    const currentPath = getPath();
    // URL 是深链接、后退和外部导航的事实来源。
    for (const item of topLevelMenu) {
      if (hasActiveMenuDescendant(item, currentPath, activeParentKeys)) {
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
    return menu ? (flatMenu ? promoteFlatMenuItems(menu) : menu) : undefined;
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

  function formatMenuHref(targetHref: string | undefined): string {
    if (!targetHref) return '#';
    return adminContext.routerProvider ? adminContext.formatLink(targetHref) : (targetHref.startsWith('/') ? `#${targetHref}` : targetHref);
  }

  const unfixedLayout = $derived(!uiPreferences.fixedHeader || !uiPreferences.fixSiderbar);
  const effectiveWatermarkText = $derived(
    waterMarkProps?.content !== undefined
      ? waterMarkProps.content
      : typeof watermark === 'string'
        ? watermark
        : (watermark ?? uiPreferences.showWatermark)
          ? (identity?.name ?? title)
          : '',
  );
  const hasWatermark = $derived(
    Boolean(waterMarkProps) || (Array.isArray(effectiveWatermarkText) ? effectiveWatermarkText.length > 0 : Boolean(effectiveWatermarkText)),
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

  const sidebarProps = $derived({
    identity,
    title,
    siderMenuType,
    ...definedOptions({ menu: effectiveSidebarMenu, rawMenu: menu, menuHeader, menuFooter, menuExtraRender, collapsedButtonRender }),
    routeMode,
    searchable: effectiveSearchableSidebar,
    accordion: uiPreferences.sidebarAccordion,
    loading: menuLoading,
    onLogout: handleLogout,
  });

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
  const sharedInbox = useOptionalNotificationInbox();
  $effect(() => {
    if (sharedInbox?.drawerOpen) notificationDrawerLoaded = true;
  });
  const effectivePageTransitionPreset = $derived<PageTransitionPreset>(
    pageTransitionPreset ?? uiPreferences.pageTransitionPreset,
  );
  const layoutSidebarWidth = $derived(
    !showSidebar ? '0px' : collapsed ? '70px' : uiPreferences.menuWidth !== 240 ? `${uiPreferences.menuWidth}px` : '252px',
  );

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

{#snippet viewportRegion()}
  {#snippet mainViewport()}
    <div class="relative flex-1 flex flex-col min-h-0 min-w-0" aria-busy={authRechecking}>
      <LayoutKeepAliveViewport
        id={mainContentId}
        {keepAlive}
        activePath={resolvedViewportPath}
        {...(tabsEnabled ? { activePaths: openTabPaths } : {})}
        refreshEpochs={tabRefreshEpoch}
        maxCached={maxKeepAliveTabs}
        pageTransition={uiPreferences.pageTransition && uiPreferences.motion !== 'reduced'}
        pageTransitionPreset={effectivePageTransitionPreset}
        {renderRoute}
      >
        {@render children()}
      </LayoutKeepAliveViewport>
      {#if authRechecking}
        <div class="absolute inset-0 z-20 flex items-center justify-center bg-background/70 backdrop-blur-[1px]" data-svadmin-auth-rechecking role="status" aria-live="polite">
          <div class="space-y-3 text-center">
            <div class="mx-auto h-6 w-6 animate-spin rounded-full border-4 border-muted border-t-primary"></div>
            <p class="text-sm text-muted-foreground">{authRecheckingLabel ?? i18n.t('common.loading')}</p>
          </div>
        </div>
      {/if}
    </div>
  {/snippet}
  {#if hasWatermark}
    <Watermark {...definedOptions({ ...(waterMarkProps ?? {}), content: effectiveWatermarkText })} class="flex-1 flex flex-col min-h-0 min-w-0">
      {@render mainViewport()}
    </Watermark>
  {:else}
    {@render mainViewport()}
  {/if}
{/snippet}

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
{:else if layout === false}
  <div
    data-svadmin-layout-scope={layoutScope}
    data-svadmin-layout
    data-svadmin-layout-mode="bare"
    data-svadmin-layout-state="ready"
    class={cn('relative flex min-h-screen flex-col bg-background', className)}
    in:fade={{ duration: 150 }}
  >
    {@render viewportRegion()}
  </div>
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
    style:--svadmin-sidebar-width={layoutSidebarWidth}
    aria-busy="false"
    class={cn('flex bg-background', unfixedLayout ? 'min-h-screen' : 'h-screen', className)}
    in:fade={{ duration: 200, delay: 50 }}
  >
    <button
      type="button"
      data-svadmin-skip-link={mainContentId}
      class="absolute start-3 top-3 z-[100] -translate-y-16 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-transform focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      onclick={focusMainContent}
    >
      {i18n.t('common.skipToMainContent')}
    </button>

    {#if isSplit}
      <div class="svadmin-layout__split-rail hidden md:flex fixed inset-y-0 start-0 z-30">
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
        <Sidebar {collapsed} {...sidebarProps} onToggle={() => collapsed = !collapsed} />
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
            <Sidebar collapsed={false} {...sidebarProps} onToggle={() => { mobileMenuOpen = false; }} />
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
        {title}
        {...definedOptions({
          siteUrl, menu, onlock, headerTitleRender, headerContentRender, avatarProps, breadcrumbRender,
          appList, appListTitle,
          notificationItems: notifications, notificationUnreadCount,
          notificationHasMore, notificationLoadingMore, onnotificationloadmore,
          onnotificationread, onnotificationreadall, onnotificationopen,
        })}
        {showFullscreen}
        showBreadcrumbs={showBreadcrumbs && uiPreferences.showBreadcrumbs}
        {showThemeSettings}
        {showLock}
        showSearch={true}
        showThemeToggle={true}
        {identity}
        onLogout={handleLogout}
        onNavigate={(targetPath) => { void adminContext.navigate(targetPath); }}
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
          {#if effectiveHeaderActions}
            {@render effectiveHeaderActions()}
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
              {@const isPathActive = hasActiveMenuDescendant(menuItem, getPath(), activeParentKeys)}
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
            {...definedOptions({ tabStorageKey, tabStorage })}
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

      {#if typeof pageTitleRender === 'function'}
        <div class="border-b border-border/60 bg-background px-4 py-3 md:px-7.5" data-svadmin-page-title>
          {@render pageTitleRender({ title, path: getPath() })}
        </div>
      {/if}

      {@render viewportRegion()}

      {#if footerEnabled}
        <footer data-svadmin-layout-footer class="flex min-h-14 shrink-0 items-center justify-end gap-2 border-t border-border/60 bg-background px-4 empty:hidden">
          {#if typeof footer === 'function'}
            {@render footer()}
          {:else if footer === true}
            <AppFooter copyright={`© ${new Date().getFullYear()} ${title}`} class="flex-1 border-0 bg-transparent p-0" />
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
      menu={menu ?? []}
      {pageRoutes}
      items={commandItems}
      {...definedOptions({ "onAskAI": aiAssistant ? handleAskAI : undefined })}
    />
  {/await}
  {#if shortcutsOpen || shortcutsLoaded}
    {#await getKeyboardShortcutsModule() then keyboardShortcutsModule}
      <keyboardShortcutsModule.default bind:open={shortcutsOpen} />
    {/await}
  {/if}
  {#if sharedInbox?.drawerOpen || notificationDrawerLoaded}
    {#await getNotificationDrawerModule() then notificationDrawerModule}
      <notificationDrawerModule.default
        {...definedOptions({
          hasMore: notificationHasMore,
          loadingMore: notificationLoadingMore,
          loadMore: onnotificationloadmore,
          onItemClick: async (item: NotificationItem) => {
            await onnotificationread?.(item);
            await onnotificationopen?.(item);
          },
          onMarkAllRead: onnotificationreadall,
        })}
      />
    {/await}
  {/if}
{/if}

<style>
  [data-svadmin-layout] { height: 100vh; height: 100dvh; }
  [data-svadmin-layout-footer] { padding-block-end: env(safe-area-inset-bottom, 0px); }
  .svadmin-top-navigation {
    display: flex; align-items: center; gap: var(--svadmin-space-1); min-width: 0;
    padding: var(--svadmin-space-2) var(--svadmin-space-5); overflow-x: auto;
    -webkit-overflow-scrolling: touch; overscroll-behavior-x: contain;
    border-block-end: 1px solid var(--border); background: var(--background);
  }
  .svadmin-top-navigation__item {
    flex: 0 0 auto; padding: var(--svadmin-space-2) var(--svadmin-space-3); border-radius: var(--radius-sm);
    color: var(--muted-foreground); font-size: var(--svadmin-text-label); font-weight: 500;
    text-decoration: none; white-space: nowrap;
  }
  .svadmin-top-navigation__item:hover { background: var(--accent); color: var(--accent-foreground); }
  .svadmin-top-navigation__item.is-active { background: var(--accent); color: var(--accent-foreground); font-weight: 600; }
  :global([data-svadmin-layout][data-svadmin-content-width='fluid']) :global([data-svadmin-main] > div) { max-width: none; }
  :global([data-svadmin-layout][data-svadmin-content-width='wide']) :global([data-svadmin-main] > div) { max-width: 92rem; }
</style>
