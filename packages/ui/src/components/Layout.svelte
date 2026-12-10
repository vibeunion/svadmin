<script module lang="ts">
/* eslint-disable no-import-assign */
  export type {
    LayoutAIAssistantProps,
    LayoutBgImgItem,
    LayoutProps,
    LayoutWaterMarkProps,
  } from './layout-nav-helpers.svelte.js';
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

/* eslint-disable svelte/no-useless-children-snippet */
  import { setContext, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import { QueryClient, setQueryClientContext, useQueryClient } from '@tanstack/svelte-query';
  import Sidebar from './Sidebar.svelte';
  import Header from './Header.svelte';
  import LayoutKeepAliveViewport, { type PageTransitionPreset } from './LayoutKeepAliveViewport.svelte';
  import LayoutTopNav from './LayoutTopNav.svelte';
  import { DEV } from 'esm-env';
  import { useTranslation } from '@svadmin/core/i18n';

  import { captureAdminContext, getUnsavedChanges, resetUnsavedChanges, type Identity } from '@svadmin/core';
  import { getPath } from '../router-state.svelte.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import { Menu } from '@lucide/svelte';
  import { getComponentRegistry } from '../component-registry.svelte.js';
  import { Button } from './ui/button/index.js';
  import { cn } from '../utils.js';
  import { attachOverflowTooltips } from '../overflow-tooltip.js';
  import { getUiPreferencesScope, uiPreferences } from '../ui-preferences.svelte.js';
  import {
    deriveResourceMenuItems,
    hasActiveMenuDescendant,
    promoteFlatMenuItems,
    resolveActiveParentKeys,
    resolveFirstMenuHref,
  } from './admin-route-helpers.js';
  import { createOnceModuleLoader } from './admin-app-helpers.js';
  import {
    formatBgImgLength,
    isHorizontalScrollableTarget,
    ownsLayoutEvent,
    provideShellVisibility,
    type LayoutProps,
  } from './layout-nav-helpers.svelte.js';
  import type { Tenant } from '../types.js';
  import type { WorkspaceTabStateAdapter } from './workspace-tab-state.js';
  import type { NotificationItem } from './NotificationCenter.svelte';
  import { useOptionalNotificationInbox } from './notification-inbox.svelte.js';

  const i18n = useTranslation();
  const prefs = getUiPreferencesScope() ?? uiPreferences;
  setContext('svadmin-layout-main', true);
  try { useQueryClient(); } catch { setQueryClientContext(new QueryClient()); }
  const shellVisibility = provideShellVisibility();

  $effect(() => {
    if (typeof document === 'undefined') return;
    return attachOverflowTooltips(document);
  });

  let commandOpen = $state(false);
  let shortcutsOpen = $state(false);
  let shortcutsLoaded = $state(false);
  let mobileMenuOpen = $state(false);

  // 非首屏调试与弹层面板采用动态分包：生产构建下 DEV 为 false，可彻底移除 DevTools/devframe 代码。
  const loadDevTools = createOnceModuleLoader(() => import('./DevTools.svelte'));
  const getDevToolsModule = () => (DEV ? loadDevTools() : null);
  const getCommandPaletteModule = createOnceModuleLoader(() => import('./CommandPalette.svelte'));
  const getKeyboardShortcutsModule = createOnceModuleLoader(() => import('./KeyboardShortcuts.svelte'));
  let notificationDrawerLoaded = $state(false);
  const getNotificationDrawerModule = createOnceModuleLoader(() => import('./NotificationDrawer.svelte'));
  const getSplitRailModule = createOnceModuleLoader(() => import('./SplitNavigationRail.svelte'));
  const getLayoutTabBarModule = createOnceModuleLoader(() => import('./LayoutTabBar.svelte'));
  const getSheetModule = createOnceModuleLoader(() => import('./ui/sheet/index.js'));
  const getWatermarkModule = createOnceModuleLoader(() => import('./Watermark.svelte'));
  const getAppFooterModule = createOnceModuleLoader(() => import('./AppFooter.svelte'));
  const getOverflowListModule = createOnceModuleLoader(() => import('./OverflowList.svelte'));
  const getThemeSettingsDrawerModule = createOnceModuleLoader(() => import('./ThemeSettingsDrawer.svelte'));
  let themeSettingsOpen = $state(false);
  let themeSettingsLoaded = $state(false);
  let activeTabStateAdapter = $state<WorkspaceTabStateAdapter | undefined>(undefined);
  let mobileDrawerLoaded = $state(false);
  $effect(() => {
    if (mobileMenuOpen && !mobileDrawerLoaded) {
      mobileDrawerLoaded = true;
    }
  });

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
    pageTitleRender, headerActions, actionsRender, rightContentRender,
    menuDataRender, menuItemRender, subMenuItemRender, bgLayoutImgList,
    showHeader = true, showMenu = true, fixedHeader, fixSiderbar, siderWidth,
    showSearch = true, showThemeToggle = true, headerRender,
    collapsed: collapsedProp, defaultCollapsed = false, onCollapse,
    navigation: navigationProp, navTheme, contentWidth: contentWidthProp,
    flushHeader = false, persistTabs, canOpenTab, activeTabPath,
    showSettingsTrigger = false, showSidebarFooterControls = false,
    tenants, currentTenantId, onTenantSwitch, tenantPlacement = 'auto', devtoolsEnabled = true,
    onUserClick, class: className = '',
  }: LayoutProps & {
    tenants?: Tenant[] | undefined;
    currentTenantId?: string | undefined;
    onTenantSwitch?: ((tenantId: string) => void) | undefined;
    tenantPlacement?: 'sidebar' | 'header' | 'auto' | undefined;
    devtoolsEnabled?: boolean | undefined;
  } = $props();
  const resolvedViewportPath = $derived(activePath ?? getPath());
  let lastObservedRoutePath = untrack(() => activePath ?? getPath());
  $effect(() => {
    const nextPath = resolvedViewportPath;
    if (nextPath !== lastObservedRoutePath) {
      lastObservedRoutePath = nextPath;
      if (mobileMenuOpen) mobileMenuOpen = false;
    }
  });
  const effectiveSearchableSidebar = $derived(searchableSidebar ?? prefs.searchableSidebar);
  const layoutId = $props.id();
  const layoutScope = `svadmin-layout-${layoutId}`;
  const mainContentId = `${layoutScope}-main`;
  const chatScope = `${layoutScope}-chat`;
  const adminContext = captureAdminContext();
  const baseNavigation = $derived(navigationProp ?? prefs.navigation);
  const navigation = $derived(splitMenus && baseNavigation === 'side' ? 'mix' : baseNavigation);
  const effectiveNavigationTheme = $derived(navTheme ?? prefs.navigationTheme);
  const effectiveContentWidth = $derived(contentWidthProp ?? prefs.contentWidth);
  const effectiveShowHeader = $derived(!maximized && showHeader && shellVisibility.showHeader);
  const effectiveShowMenu = $derived(!maximized && showMenu && shellVisibility.showMenu);
  const isSplit = $derived(effectiveShowMenu && navigation === 'split');
  const isRootSwitchedMode = $derived(navigation === 'mix' || navigation === 'split');
  const showSidebar = $derived(effectiveShowMenu && navigation !== 'top');
  const showTopNavigation = $derived(effectiveShowMenu && (navigation === 'top' || navigation === 'mix'));
  const isMixWithHeader = $derived(navigation === 'mix' && effectiveShowHeader && headerRender !== false);
  const devToolsExtraProps = $derived<Record<string, boolean>>(
    devtoolsEnabled !== undefined ? { enabled: devtoolsEnabled } : {},
  );

  // 未提供自定义 menu 时，从已注册资源自动派生导航模型以支撑 top / mix / split 模式。
  const derivedResourceMenu = $derived(deriveResourceMenuItems(adminContext.resources, i18n.t('common.home')));
  const baseMenuSource = $derived(menu !== undefined ? menu : derivedResourceMenu);
  const rawResolvedMenuSource = $derived(menuDataRender ? menuDataRender([...baseMenuSource]) : baseMenuSource);
  const resolvedMenuSource = $derived(flatMenu ? promoteFlatMenuItems(rawResolvedMenuSource) : rawResolvedMenuSource);
  const topLevelMenu = $derived(resolvedMenuSource.filter((item) => !item.meta?.hidden));
  const activeParentKeys = $derived(resolveActiveParentKeys(rawResolvedMenuSource, resolvedViewportPath));
  const effectiveHeaderActions = $derived(headerActions ?? actionsRender ?? rightContentRender);

  let selectedRootKey = $state<string | null>(null);

  // mix / split 模式下当前激活的一级根菜单项
  const activeMixRoot = $derived.by(() => {
    if (!isRootSwitchedMode) return null;
    const currentPath = resolvedViewportPath;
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
    return menu !== undefined || menuDataRender ? resolvedMenuSource : undefined;
  });

  const auth = $derived(adminContext.authProvider);
  let loading = $state(true);
  let identity = $state<Identity | null>(null);
  const taskProvider = $derived(adminContext.taskProvider ?? undefined);
  const TaskQueueComponent = getComponentRegistry()?.TaskQueueDrawer;

  const tabsEnabled = $derived(showTabs ?? prefs.showTabs);
  const footerEnabled = $derived(footer !== false && prefs.showFooter);
  let tabRefreshEpoch = $state<Record<string, number>>({});
  let openTabPaths = $state<string[]>(['/']);

  function resolveTabBeforeClose(paths: string[]): boolean | Promise<boolean> {
    if (beforeTabClose) return beforeTabClose(paths);
    const currentTabPath = activeTabPath ?? resolvedViewportPath;
    if (!getUnsavedChanges() || !paths.includes(currentTabPath)) return true;
    if (typeof window === 'undefined' || typeof window.confirm !== 'function') return true;
    const message = i18n.t('common.unsavedChangesPrompt', {
      defaultValue: i18n.locale.toLowerCase().startsWith('zh')
        ? '当前页面有未保存的更改，确定关闭标签页并丢弃草稿吗？'
        : 'You have unsaved changes. Close this tab and discard your edits?',
    });
    const confirmed = window.confirm(message);
    if (confirmed) resetUnsavedChanges();
    return confirmed;
  }

  function formatMenuHref(targetHref: string | undefined): string {
    if (!targetHref) return '#';
    return adminContext.routerProvider ? adminContext.formatLink(targetHref) : (targetHref.startsWith('/') ? `#${targetHref}` : targetHref);
  }

  const effectiveFixedHeader = $derived(fixedHeader ?? prefs.fixedHeader);
  const effectiveFixSiderbar = $derived(fixSiderbar ?? prefs.fixSiderbar);
  const effectiveMenuWidth = $derived(siderWidth ?? prefs.menuWidth);
  const unfixedLayout = $derived(!effectiveFixedHeader || !effectiveFixSiderbar);
  const effectiveWatermarkText = $derived(
    waterMarkProps?.content !== undefined
      ? waterMarkProps.content
      : typeof watermark === 'string'
        ? watermark
        : (watermark ?? prefs.showWatermark)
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

  const resolvedTenants = $derived(
    tenants ?? (Array.isArray(adminContext.tenant?.meta?.['tenants']) ? (adminContext.tenant.meta['tenants'] as Tenant[]) : undefined),
  );
  const resolvedTenantId = $derived(
    currentTenantId ?? (adminContext.tenant?.tenantId !== undefined ? String(adminContext.tenant.tenantId) : undefined),
  );
  const showTenantInHeader = $derived(
    Boolean(resolvedTenants?.length)
      && effectiveShowHeader
      && headerRender !== false
      && (tenantPlacement === 'header' || (tenantPlacement === 'auto' && (!showSidebar || isMixWithHeader))),
  );
  const showTenantInSidebar = $derived(Boolean(resolvedTenants?.length) && !showTenantInHeader);

  const sidebarProps = $derived({
    identity,
    title,
    siderMenuType,
    ...definedOptions({
      menu: effectiveSidebarMenu,
      rawMenu: rawResolvedMenuSource,
      menuHeader,
      menuFooter,
      menuExtraRender,
      collapsedButtonRender,
      menuItemRender,
      subMenuItemRender,
      menuWidth: siderWidth,
      onUserClick,
      tenants: showTenantInSidebar ? resolvedTenants : undefined,
      currentTenantId: showTenantInSidebar ? resolvedTenantId : undefined,
      onTenantSwitch: showTenantInSidebar ? onTenantSwitch : undefined,
    }),
    routeMode,
    searchable: effectiveSearchableSidebar,
    accordion: prefs.sidebarAccordion,
    loading: menuLoading,
    showSidebarFooterControls,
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

  let internalCollapsed = $state(untrack(() => defaultCollapsed));
  const collapsed = $derived(collapsedProp !== undefined ? collapsedProp : internalCollapsed);
  function handleSidebarCollapseToggle() {
    const next = !collapsed;
    if (collapsedProp === undefined) {
      internalCollapsed = next;
    }
    onCollapse?.(next);
  }
  const sharedInbox = useOptionalNotificationInbox();
  $effect(() => {
    if (sharedInbox?.drawerOpen) notificationDrawerLoaded = true;
  });
  const effectivePageTransitionPreset = $derived<PageTransitionPreset>(
    pageTransitionPreset ?? prefs.pageTransitionPreset,
  );
  const layoutSidebarWidth = $derived(
    !showSidebar ? '0px' : collapsed ? '70px' : `${effectiveMenuWidth}px`,
  );

  // Swipe gesture for mobile menu
  let touchStartX = $state(0);
  let touchEndX = $state(0);
  let touchIgnored = $state(false);

  function handleGlobalKeydown(e: KeyboardEvent) {
    if (!ownsLayoutEvent(e, layoutScope)) return;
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
    if (!showSidebar || !ownsLayoutEvent(e, layoutScope)) return;
    touchIgnored = isHorizontalScrollableTarget(e.target);
    if (touchIgnored) return;
    const touch = e.touches.item(0);
    if (e.touches.length === 1 && touch) {
      touchStartX = touch.clientX;
      touchEndX = touch.clientX;
    }
  }

  function handleTouchMove(e: TouchEvent) {
    if (!showSidebar || touchIgnored || !ownsLayoutEvent(e, layoutScope)) return;
    const touch = e.touches.item(0);
    if (e.touches.length === 1 && touch) {
      touchEndX = touch.clientX;
    }
  }

  function handleTouchEnd(e: TouchEvent) {
    if (!showSidebar || touchIgnored || !ownsLayoutEvent(e, layoutScope)) {
      touchIgnored = false;
      return;
    }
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
        {unfixedLayout}
        {flushHeader}
        activePath={resolvedViewportPath}
        {...(tabsEnabled && openTabPaths.length > 0 ? { activePaths: openTabPaths } : {})}
        refreshEpochs={tabRefreshEpoch}
        maxCached={maxKeepAliveTabs}
        pageTransition={prefs.pageTransition && prefs.motion !== 'reduced'}
        pageTransitionPreset={effectivePageTransitionPreset}
        tabStateAdapter={activeTabStateAdapter}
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
    {#await getWatermarkModule()}
      <div class="relative flex-1 flex flex-col min-h-0 min-w-0" data-svadmin-watermark="pending">
        {@render mainViewport()}
      </div>
    {:then watermarkModule}
      <watermarkModule.default {...definedOptions({ ...(waterMarkProps ?? {}), content: effectiveWatermarkText })} class="flex-1 flex flex-col min-h-0 min-w-0">
        {@render mainViewport()}
      </watermarkModule.default>
    {/await}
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
    data-svadmin-navigation-theme={effectiveNavigationTheme}
    aria-busy="true"
    class={cn('flex h-screen', className)}
    in:fade={{ duration: 150 }}
  >
    <div class="svadmin-layout__desktop-sidebar bg-sidebar/80 p-4 space-y-4" style:width="{effectiveMenuWidth}px">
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
  {#if DEV && devtoolsEnabled !== false}
    <div class="hidden" aria-hidden="true">
      {#await getDevToolsModule()}
        <button type="button" aria-label={i18n.t('devtools.title')}></button>
      {:then devToolsModule}
        {#if devToolsModule}
          <devToolsModule.default docked {...devToolsExtraProps} />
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
    data-svadmin-navigation-theme={effectiveNavigationTheme}
    class={cn('relative flex min-h-screen flex-col bg-background', className)}
    in:fade={{ duration: 150 }}
  >
    {@render viewportRegion()}
  </div>
  {#if DEV && devtoolsEnabled !== false}
    {#await getDevToolsModule()}
      <span class="hidden" aria-hidden="true"></span>
    {:then devToolsModule}
      {#if devToolsModule}
        <devToolsModule.default {...devToolsExtraProps} />
      {/if}
    {/await}
  {/if}
{:else}
  {#snippet topNavBlock(inline: boolean)}
    <LayoutTopNav
      items={topLevelMenu}
      {navigation}
      {title}
      {inline}
      {activeMixRoot}
      {activeParentKeys}
      {...definedOptions({ maxTopNavItems, menuItemRender, subMenuItemRender })}
      {formatMenuHref}
      onSelectRoot={(item) => { selectedRootKey = item.name; }}
      loadOverflowList={getOverflowListModule}
    />
  {/snippet}
  {#snippet inlineTopNav()}
    {@render topNavBlock(true)}
  {/snippet}
  {#snippet layoutHeader()}
    {#if effectiveShowHeader && headerRender !== false}
      {#if typeof headerRender === 'function'}
        {@render headerRender({ title, collapsed })}
      {:else}
        <Header
          {title}
          {...definedOptions({
            siteUrl,
            menu: rawResolvedMenuSource,
            onlock, headerTitleRender, headerContentRender, avatarProps, breadcrumbRender,
            appList, appListTitle,
            notificationItems: notifications, notificationUnreadCount,
            notificationHasMore, notificationLoadingMore, onnotificationloadmore,
            onnotificationread, onnotificationreadall, onnotificationopen,
            topNavigation: showTopNavigation && (navigation === 'top' || navigation === 'mix') ? inlineTopNav : undefined,
            tenants: showTenantInHeader ? resolvedTenants : undefined,
            currentTenantId: showTenantInHeader ? resolvedTenantId : undefined,
            onTenantSwitch: showTenantInHeader ? onTenantSwitch : undefined,
          })}
          fixedHeader={effectiveFixedHeader}
          showBrand={!showSidebar || isMixWithHeader}
          brandHref={formatMenuHref('/')}
          {showFullscreen}
          showBreadcrumbs={showBreadcrumbs && prefs.showBreadcrumbs && !(showTopNavigation && (navigation === 'top' || navigation === 'mix'))}
          {showThemeSettings}
          {showLock}
          {showSearch}
          {showThemeToggle}
          {identity}
          onLogout={handleLogout}
          onNavigate={(targetPath) => { void adminContext.navigate(targetPath); }}
          onSearchClick={() => { commandOpen = true; }}
          onThemeSettingsClick={() => { themeSettingsLoaded = true; themeSettingsOpen = true; }}
        >
          {#snippet children()}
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
            {#if effectiveHeaderActions}{@render effectiveHeaderActions()}{/if}
            {#if taskProvider && TaskQueueComponent}<TaskQueueComponent {taskProvider} />{/if}
          {/snippet}
        </Header>
      {/if}
    {/if}
  {/snippet}
  {#snippet layoutBodyColumns()}
    {#if isSplit}
      <div class="svadmin-layout__split-rail svadmin-show-md-flex fixed inset-y-0 start-0 z-30">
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

    {#if showSidebar}
      <div class="svadmin-layout__desktop-sidebar">
        <Sidebar {collapsed} {...sidebarProps} showBrand={!isMixWithHeader} offsetTop={isMixWithHeader} onToggle={handleSidebarCollapseToggle} />
      </div>
    {/if}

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
      data-svadmin-content-expanded={showSidebar && !collapsed ? 'true' : undefined}
      class={cn(
        'relative z-[1] flex-1 flex flex-col transition-all duration-300',
        unfixedLayout ? 'min-w-0' : 'overflow-hidden',
      )}
      class:svadmin-sidebar-content-expanded={showSidebar && !collapsed}
      class:sidebar-content-expanded={showSidebar && !collapsed}
      class:svadmin-sidebar-content-collapsed={showSidebar && collapsed}
      class:sidebar-content-collapsed={showSidebar && collapsed}
      class:svadmin-sidebar-split-offset={isSplit}
    >
      {#if !isMixWithHeader}
        {@render layoutHeader()}
      {/if}

      {#if showTopNavigation && (!effectiveShowHeader || headerRender === false)}
        {@render topNavBlock(false)}
      {/if}

      {#if tabsEnabled || maximized}
        {#await getLayoutTabBarModule() then tabBarModule}
          <tabBarModule.default
            currentPath={activeTabPath ?? resolvedViewportPath}
            menu={topLevelMenu}
            {pageRoutes}
            maxTabs={maxKeepAliveTabs}
            {maximized}
            scrollManagedExternally={keepAlive}
            onAdapterReady={(adapter) => { activeTabStateAdapter = adapter; }}
            {...definedOptions({ tabStorageKey, tabStorage, persistTabs, canOpenTab })}
            beforeClose={resolveTabBeforeClose}
            onToggleMaximize={() => { maximized = !maximized; }}
            onTabsChange={(paths, keepAlivePaths) => { openTabPaths = keepAlivePaths ?? paths; }}
            onrefresh={(tabPath) => {
              tabRefreshEpoch = { ...tabRefreshEpoch, [tabPath]: (tabRefreshEpoch[tabPath] ?? 0) + 1 };
              onTabRefresh?.(tabPath);
            }}
          />
        {/await}
      {/if}

      {#if typeof pageTitleRender === 'function'}
        <div class="border-b border-border/60 bg-background px-4 py-3 md:px-7.5" data-svadmin-page-title>
          {@render pageTitleRender({ title, path: resolvedViewportPath })}
        </div>
      {/if}

      {@render viewportRegion()}

      {#if footerEnabled}
        <footer data-svadmin-layout-footer class="flex min-h-14 shrink-0 items-center justify-end gap-2 border-t border-border/60 bg-background px-4 empty:hidden">
          {#if typeof footer === 'function'}
            {@render footer()}
          {:else if footer === true}
            {#await getAppFooterModule() then appFooterModule}
              <appFooterModule.default copyright={`© ${new Date().getFullYear()} ${title}`} class="flex-1 border-0 bg-transparent p-0" />
            {/await}
          {/if}
          {#if DEV && devtoolsEnabled !== false}
            {#await getDevToolsModule() then devToolsModule}
              {#if devToolsModule}
                <devToolsModule.default docked {...devToolsExtraProps} />
              {/if}
            {/await}
          {/if}
          {@render aiAssistant?.({ docked: true, scope: chatScope, ownerScope: layoutScope })}
        </footer>
      {:else if DEV && devtoolsEnabled !== false}
        {#await getDevToolsModule() then devToolsModule}
          {#if devToolsModule}
            <devToolsModule.default {...devToolsExtraProps} />
          {/if}
        {/await}
      {/if}
    </div>
  {/snippet}
  <div
    data-svadmin-layout-scope={layoutScope}
    data-svadmin-layout
    data-svadmin-layout-state="ready"
    data-svadmin-navigation={navigation}
    data-svadmin-navigation-theme={effectiveNavigationTheme}
    data-svadmin-content-width={effectiveContentWidth}
    data-svadmin-fixed-header={effectiveFixedHeader ? 'true' : 'false'}
    data-svadmin-fix-siderbar={effectiveFixSiderbar ? 'true' : 'false'}
    data-svadmin-layout-maximized={maximized ? 'true' : undefined}
    style:--svadmin-sidebar-width={layoutSidebarWidth}
    style:--svadmin-custom-menu-width="{effectiveMenuWidth}px"
    aria-busy="false"
    class={cn('relative flex bg-background', isMixWithHeader && 'flex-col', unfixedLayout ? 'min-h-screen' : 'h-screen', className)}
    in:fade={{ duration: 200, delay: 50 }}
  >
    {#if bgLayoutImgList && bgLayoutImgList.length > 0}
      <div class="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true" data-svadmin-bg-layout-imgs>
        {#each bgLayoutImgList as bgImg, idx (bgImg.src + idx)}
          <img
            src={bgImg.src}
            alt=""
            loading="lazy"
            class="absolute"
            style:inset-inline-start={formatBgImgLength(bgImg.left)}
            style:inset-inline-end={formatBgImgLength(bgImg.right)}
            style:inset-block-start={formatBgImgLength(bgImg.top)}
            style:inset-block-end={formatBgImgLength(bgImg.bottom)}
            style:width={formatBgImgLength(bgImg.width)}
            style:height={formatBgImgLength(bgImg.height)}
            style:opacity={bgImg.opacity}
          />
        {/each}
      </div>
    {/if}
    <button
      type="button"
      data-svadmin-skip-link={mainContentId}
      class="absolute start-3 top-3 z-[100] -translate-y-16 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-transform focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      onclick={focusMainContent}
    >
      {i18n.t('common.skipToMainContent')}
    </button>

    {#if isMixWithHeader}
      {@render layoutHeader()}
      <div class={cn('relative flex flex-1 min-w-0', !unfixedLayout && 'min-h-0')}>
        {@render layoutBodyColumns()}
      </div>
    {:else}
      {@render layoutBodyColumns()}
    {/if}
  </div>
  {#await getCommandPaletteModule() then commandPaletteModule}
    <commandPaletteModule.default
      bind:open={commandOpen}
      menu={menu !== undefined || menuDataRender ? rawResolvedMenuSource : []}
      {pageRoutes}
      items={commandItems}
      {...definedOptions({ "onAskAI": aiAssistant ? handleAskAI : undefined })}
    />
  {/await}
  {#if showSettingsTrigger || themeSettingsOpen || themeSettingsLoaded}
    {#await getThemeSettingsDrawerModule() then themeDrawerModule}
      <themeDrawerModule.default bind:open={themeSettingsOpen} showTrigger={false} {showSettingsTrigger} />
    {/await}
  {/if}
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
  @media (min-width: 768px) {
    [data-svadmin-layout] :global([data-svadmin-sidebar][data-sidebar-expanded='true']) {
      --svadmin-sidebar-width: var(--svadmin-custom-menu-width, 240px);
      width: var(--svadmin-custom-menu-width, 240px);
    }
    [data-svadmin-layout][data-svadmin-fix-siderbar='true'] [data-svadmin-content-expanded='true'] {
      margin-inline-start: var(--svadmin-custom-menu-width, 240px);
    }
    [data-svadmin-layout][data-svadmin-fix-siderbar='true'][data-svadmin-navigation='split'] [data-svadmin-content-expanded='true'] {
      margin-inline-start: calc(var(--svadmin-custom-menu-width, 240px) + 4rem);
    }
  }
  :global([data-svadmin-layout][data-svadmin-content-width='fluid']) :global([data-svadmin-main] > div) { max-width: none; }
  :global([data-svadmin-layout][data-svadmin-content-width='wide']) :global([data-svadmin-main] > div) { max-width: 92rem; }
</style>
