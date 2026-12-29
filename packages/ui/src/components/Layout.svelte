<script module lang="ts">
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
  import { isRtlLocale } from '@svadmin/core/locales/loader';
  import { captureAdminContext, type Identity } from '@svadmin/core';
  import { getPath } from '../router-state.svelte.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import { Menu } from '@lucide/svelte';
  import { getComponentRegistry } from '../component-registry.svelte.js';
  import { Button } from './ui/button/index.js';
  import { cn } from '../utils.js';
  import { attachOverflowTooltips } from '../overflow-tooltip.js';
  import { getUiPreferencesScope, uiPreferences } from '../ui-preferences.svelte.js';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from './component-config.js';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { resolveFirstMenuHref } from './admin-route-helpers.js';
  import { formatBgImgLength, provideShellVisibility } from './layout-nav-helpers.svelte.js';
  import {
    buildLayoutHeaderOptionalProps,
    buildLayoutSidebarProps,
    createLayoutLazyModules,
    dispatchLayoutAskAi,
    evaluateLayoutGlobalKeydown,
    formatLayoutMenuHref,
    handleLayoutSwipeEnd,
    handleLayoutSwipeMove,
    handleLayoutSwipeStart,
    observeLayoutAuthIdentity,
    performLayoutLogout,
    resolveLayoutShellState,
    resolveLayoutTabBeforeClose,
    type ExtendedLayoutProps,
    type LayoutTouchSwipeTracker,
  } from './layout-runtime-helpers.js';
  import type { WorkspaceTabStateAdapter } from './workspace-tab-state.js';
  import type { NotificationItem } from './NotificationCenter.svelte';
  import { useOptionalNotificationInbox } from './notification-inbox.svelte.js';

  const i18n = useTranslation();
  const prefs = getUiPreferencesScope() ?? uiPreferences;
  setContext('svadmin-layout-main', true);
  try {
    useQueryClient();
  } catch {
    setQueryClientContext(new QueryClient());
  }
  const shellVisibility = provideShellVisibility();
  $effect(() => (typeof document === 'undefined' ? undefined : attachOverflowTooltips(document)));

  let commandOpen = $state(false);
  let shortcutsOpen = $state(false);
  let shortcutsLoaded = $state(false);
  let mobileMenuOpen = $state(false);
  let notificationDrawerLoaded = $state(false);
  let themeSettingsOpen = $state(false);
  let themeSettingsLoaded = $state(false);
  let activeTabStateAdapter = $state<WorkspaceTabStateAdapter | undefined>(undefined);
  let mobileDrawerLoaded = $state(false);

  const {
    getDevToolsModule, getCommandPaletteModule, getKeyboardShortcutsModule, getNotificationDrawerModule,
    getSplitRailModule, getLayoutTabBarModule, getSheetModule, getWatermarkModule,
    getAppFooterModule, getOverflowListModule, getThemeSettingsDrawerModule,
  } = createLayoutLazyModules(DEV);

  $effect(() => { if (mobileMenuOpen && !mobileDrawerLoaded) mobileDrawerLoaded = true; });

  let {
    children,
    maximized = $bindable(false),
    class: className = '',
    classNames,
    styles,
    style,
    ...p
  }: ExtendedLayoutProps & {
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'AppShell'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'AppShell'>> | undefined;
    style?: string | undefined;
  } = $props();
  const componentConfig = useComponentConfig();
  const componentConfigActive = hasComponentConfig();
  let layoutRootEl = $state<HTMLElement | null>(null);
  const isRtl = $derived(
    isRtlDirection(layoutRootEl, componentConfigActive ? componentConfig.direction : undefined)
      || isRtlLocale(i18n.locale),
  );

  const resolvedViewportPath = $derived(p.activePath ?? getPath());
  let lastObservedRoutePath = untrack(() => p.activePath ?? getPath());
  $effect(() => {
    const nextPath = resolvedViewportPath;
    if (nextPath !== lastObservedRoutePath) {
      lastObservedRoutePath = nextPath;
      if (mobileMenuOpen) mobileMenuOpen = false;
    }
  });

  const layoutId = $props.id();
  const layoutScope = `svadmin-layout-${layoutId}`;
  const mainContentId = `${layoutScope}-main`;
  const chatScope = `${layoutScope}-chat`;
  const adminContext = captureAdminContext();
  let selectedRootKey = $state<string | null>(null);
  const auth = $derived(adminContext.authProvider);
  let loading = $state(true);
  let identity = $state<Identity | null>(null);
  const taskProvider = $derived(adminContext.taskProvider ?? undefined);
  const TaskQueueComponent = getComponentRegistry()?.TaskQueueDrawer;

  const shell = $derived(
    resolveLayoutShellState({
      props: p,
      prefs,
      shellVisibility,
      maximized,
      resolvedViewportPath,
      selectedRootKey,
      identity,
      adminContext,
      homeLabel: i18n.t('common.home'),
    }),
  );

  const title = $derived(shell.title);
  const menu = $derived(p.menu);
  const aiAssistant = $derived(p.aiAssistant);
  const pageRoutes = $derived(p.pageRoutes ?? []);
  const commandItems = $derived(p.commandItems ?? []);
  const showFullscreen = $derived(p.showFullscreen ?? false);
  const showBreadcrumbs = $derived(p.showBreadcrumbs ?? true);
  const showThemeSettings = $derived(p.showThemeSettings ?? true);
  const showLock = $derived(p.showLock ?? false);
  const keepAlive = $derived(p.keepAlive ?? false);
  const maxKeepAliveTabs = $derived(p.maxKeepAliveTabs ?? 12);
  const footer = $derived(p.footer);
  const layout = $derived(p.layout ?? true);
  const authRechecking = $derived(p.authRechecking ?? false);
  const menuDataRender = $derived(p.menuDataRender);
  const menuItemRender = $derived(p.menuItemRender);
  const subMenuItemRender = $derived(p.subMenuItemRender);
  const showSearch = $derived(p.showSearch ?? true);
  const showThemeToggle = $derived(p.showThemeToggle ?? true);
  const headerRender = $derived(p.headerRender);
  const flushHeader = $derived(p.flushHeader ?? false);
  const activeTabPath = $derived(p.activeTabPath);

  const navigation = $derived(shell.navigation);
  const effectiveShowHeader = $derived(shell.effectiveShowHeader);
  const isSplit = $derived(shell.isSplit);
  const showSidebar = $derived(shell.showSidebar);
  const showTopNavigation = $derived(shell.showTopNavigation);
  const isMixWithHeader = $derived(shell.isMixWithHeader);
  const devtoolsEnabled = $derived(shell.devtoolsEnabled);
  const devToolsExtraProps = $derived(shell.devToolsExtraProps);
  const rawResolvedMenuSource = $derived(shell.rawResolvedMenuSource);
  const topLevelMenu = $derived(shell.topLevelMenu);
  const activeMixRoot = $derived(shell.activeMixRoot);
  const tabsEnabled = $derived(shell.tabsEnabled);
  const effectiveFixedHeader = $derived(shell.effectiveFixedHeader);
  const effectiveMenuWidth = $derived(shell.effectiveMenuWidth);
  const unfixedLayout = $derived(shell.unfixedLayout);
  const tenantState = $derived(shell.tenantState);

  let tabRefreshEpoch = $state<Record<string, number>>({});
  let openTabPaths = $state<string[]>(['/']);

  const resolveTabBeforeClose = (paths: string[]) =>
    resolveLayoutTabBeforeClose({
      paths, beforeTabClose: p.beforeTabClose, activeTabPath, resolvedViewportPath, locale: i18n.locale, translate: i18n.t,
    });
  const formatMenuHref = (targetHref: string | undefined) => formatLayoutMenuHref(adminContext, targetHref);

  $effect(() =>
    observeLayoutAuthIdentity(
      auth,
      (nextLoading) => { identity = null; loading = nextLoading; },
      (id) => { identity = id; loading = false; },
      () => { loading = false; },
    ),
  );

  const handleLogout = () => performLayoutLogout(auth, (targetPath) => adminContext.navigate(targetPath));

  const sidebarProps = $derived(
    buildLayoutSidebarProps({
      identity,
      title,
      siderMenuType: p.siderMenuType ?? 'sub',
      effectiveSidebarMenu: shell.effectiveSidebarMenu,
      rawResolvedMenuSource,
      menuHeader: p.menuHeader,
      menuFooter: p.menuFooter,
      menuExtraRender: p.menuExtraRender,
      collapsedButtonRender: p.collapsedButtonRender,
      menuItemRender,
      subMenuItemRender,
      siderWidth: p.siderWidth,
      onUserClick: p.onUserClick,
      showTenantInSidebar: tenantState.showTenantInSidebar,
      resolvedTenants: tenantState.resolvedTenants,
      resolvedTenantId: tenantState.resolvedTenantId,
      onTenantSwitch: p.onTenantSwitch,
      routeMode: p.routeMode ?? 'auto',
      effectiveSearchableSidebar: shell.effectiveSearchableSidebar,
      sidebarAccordion: prefs.sidebarAccordion,
      menuLoading: p.menuLoading ?? false,
      showSidebarFooterControls: p.showSidebarFooterControls ?? false,
      onLogout: handleLogout,
    }),
  );

  const focusMainContent = () => document.getElementById(mainContentId)?.focus();
  const handleAskAI = (query: string) => dispatchLayoutAskAi(Boolean(aiAssistant), query, chatScope);

  let internalCollapsed = $state(untrack(() => p.defaultCollapsed ?? false));
  const collapsed = $derived(p.collapsed !== undefined ? p.collapsed : internalCollapsed);
  const layoutAnatomy = $derived(
    resolveSemanticAnatomy({
      component: 'AppShell',
      props: { navigation, collapsed, maximized, layout },
      baseStyles: { root: style },
      configClassNames: componentConfig.semanticClassNames,
      configStyles: componentConfig.semanticStyles,
      classNames,
      styles,
    }),
  );
  function handleSidebarCollapseToggle() {
    const next = !collapsed;
    if (p.collapsed === undefined) internalCollapsed = next;
    p.onCollapse?.(next);
  }
  const sharedInbox = useOptionalNotificationInbox();
  $effect(() => { if (sharedInbox?.drawerOpen) notificationDrawerLoaded = true; });
  const effectivePageTransitionPreset = $derived<PageTransitionPreset>(p.pageTransitionPreset ?? prefs.pageTransitionPreset);
  const layoutSidebarWidth = $derived(!showSidebar ? '0px' : collapsed ? '70px' : `${effectiveMenuWidth}px`);
  const swipeState: LayoutTouchSwipeTracker = { startX: 0, endX: 0, ignored: false };

  function handleGlobalKeydown(e: KeyboardEvent) {
    const action = evaluateLayoutGlobalKeydown(e, layoutScope);
    if (action === 'command') commandOpen = true;
    else if (action === 'shortcuts') { shortcutsLoaded = true; shortcutsOpen = true; }
  }
  const handleTouchStart = (e: TouchEvent) => handleLayoutSwipeStart(e, showSidebar, layoutScope, swipeState);
  const handleTouchMove = (e: TouchEvent) => handleLayoutSwipeMove(e, showSidebar, layoutScope, swipeState);
  function handleTouchEnd(e: TouchEvent) {
    if (handleLayoutSwipeEnd(e, showSidebar, layoutScope, swipeState)) mobileMenuOpen = true;
  }
</script>

{#snippet viewportRegion()}
  {#snippet mainViewport()}
    <div class={cn('relative flex-1 flex flex-col min-h-0 min-w-0', layoutAnatomy.classes.main)} style={layoutAnatomy.styles.main} aria-busy={authRechecking}>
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
        renderRoute={p.renderRoute}
      >
        {@render children()}
      </LayoutKeepAliveViewport>
      {#if authRechecking}
        <div class="absolute inset-0 z-20 flex items-center justify-center bg-background/70 backdrop-blur-[1px]" data-svadmin-auth-rechecking role="status" aria-live="polite">
          <div class="space-y-3 text-center">
            <div class="mx-auto h-6 w-6 animate-spin rounded-full border-4 border-muted border-t-primary"></div>
            <p class="text-sm text-muted-foreground">{p.authRecheckingLabel ?? i18n.t('common.loading')}</p>
          </div>
        </div>
      {/if}
    </div>
  {/snippet}
  {#if shell.hasWatermark}
    {#await getWatermarkModule()}
      <div class="relative flex-1 flex flex-col min-h-0 min-w-0" data-svadmin-watermark="pending">
        {@render mainViewport()}
      </div>
    {:then watermarkModule}
      <watermarkModule.default {...definedOptions({ ...(p.waterMarkProps ?? {}), content: shell.effectiveWatermarkText })} class="flex-1 flex flex-col min-h-0 min-w-0">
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
    data-svadmin-navigation-theme={shell.effectiveNavigationTheme}
    aria-busy="true"
    class={cn('flex h-screen data-[svadmin-navigation-theme=dark]:[--svadmin-nav-afg:var(--primary-foreground)] data-[svadmin-navigation-theme=system]:[--svadmin-nav-afg:var(--primary-foreground)]', layoutAnatomy.classes.root, className)}
    style={layoutAnatomy.styles.root}
    in:fade={{ duration: 150 }}
  >
    <div class="svadmin-layout__desktop-sidebar max-md:[display:none] md:block bg-sidebar/80 p-4 space-y-4" style:width="{effectiveMenuWidth}px">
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
    data-svadmin-navigation-theme={shell.effectiveNavigationTheme}
    class={cn('relative flex min-h-screen flex-col bg-background data-[svadmin-navigation-theme=dark]:[--svadmin-nav-afg:var(--primary-foreground)] data-[svadmin-navigation-theme=system]:[--svadmin-nav-afg:var(--primary-foreground)]', layoutAnatomy.classes.root, className)}
    style={layoutAnatomy.styles.root}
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
      activeParentKeys={shell.activeParentKeys}
      {...definedOptions({ maxTopNavItems: p.maxTopNavItems, menuItemRender, subMenuItemRender })}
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
          {...buildLayoutHeaderOptionalProps({
            siteUrl: p.siteUrl,
            rawResolvedMenuSource,
            onlock: p.onlock,
            headerTitleRender: p.headerTitleRender,
            headerContentRender: p.headerContentRender,
            avatarProps: p.avatarProps,
            breadcrumbRender: p.breadcrumbRender,
            appList: p.appList,
            appListTitle: p.appListTitle,
            notifications: p.notifications,
            notificationUnreadCount: p.notificationUnreadCount,
            notificationHasMore: p.notificationHasMore ?? false,
            notificationLoadingMore: p.notificationLoadingMore ?? false,
            onnotificationloadmore: p.onnotificationloadmore,
            onnotificationread: p.onnotificationread,
            onnotificationreadall: p.onnotificationreadall,
            onnotificationopen: p.onnotificationopen,
            showTopNavigation,
            navigation,
            inlineTopNav,
            showTenantInHeader: tenantState.showTenantInHeader,
            resolvedTenants: tenantState.resolvedTenants,
            resolvedTenantId: tenantState.resolvedTenantId,
            onTenantSwitch: p.onTenantSwitch,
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
          {...(classNames ? { classNames } : {})}
          {...(styles ? { styles } : {})}
        >
          {#snippet children()}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground md:hidden"
              aria-label={i18n.t('common.menu')}
              onclick={() => { mobileMenuOpen = true; }}
            >
              <Menu class="h-4 w-4" aria-hidden="true" />
              <span class="sr-only">{i18n.t('common.menu')}</span>
            </Button>
          {/snippet}
          {#snippet rightActions()}
            {#if shell.effectiveHeaderActions}{@render shell.effectiveHeaderActions()}{/if}
            {#if taskProvider && TaskQueueComponent}<TaskQueueComponent {taskProvider} />{/if}
          {/snippet}
        </Header>
      {/if}
    {/if}
  {/snippet}
  {#snippet layoutBodyColumns()}
    {#if isSplit}
      <div class="svadmin-layout__split-rail fixed inset-y-0 start-0 z-30 max-md:[display:none] md:flex">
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
      <div class="svadmin-layout__desktop-sidebar max-md:[display:none] md:block md:group-data-[svadmin-navigation=split]/layout:group-data-[svadmin-fix-siderbar=true]/layout:[&_[data-svadmin-sidebar]]:start-16 md:group-data-[svadmin-navigation=split]/layout:group-data-[svadmin-fix-siderbar=false]/layout:[&_[data-svadmin-sidebar]]:start-auto md:group-data-[svadmin-navigation=split]/layout:group-data-[svadmin-fix-siderbar=false]/layout:[&_[data-svadmin-sidebar]]:ms-16">
        <Sidebar {collapsed} {...sidebarProps} showBrand={!isMixWithHeader} offsetTop={isMixWithHeader} onToggle={handleSidebarCollapseToggle} />
      </div>
    {/if}

    {#if mobileMenuOpen || mobileDrawerLoaded}
      {#await getSheetModule() then Sheet}
        <Sheet.Root
          bind:open={mobileMenuOpen}
          side={isRtl ? 'right' : 'left'}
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
      data-svadmin-content-collapsed={showSidebar && collapsed ? 'true' : undefined}
      class={cn(
        'relative z-[1] flex-1 min-w-0 flex flex-col transition-all duration-300',
        !unfixedLayout && 'overflow-hidden',
        'group-data-[svadmin-fix-siderbar=false]/layout:ms-0 group-data-[svadmin-fix-siderbar=false]/layout:me-0 md:group-data-[svadmin-fix-siderbar=true]/layout:data-[svadmin-content-expanded=true]:[margin-inline-start:var(--svadmin-custom-menu-width,240px)] md:group-data-[svadmin-fix-siderbar=true]/layout:group-data-[svadmin-navigation=split]/layout:data-[svadmin-content-expanded=true]:[margin-inline-start:calc(var(--svadmin-custom-menu-width,240px)+4rem)] md:group-data-[svadmin-fix-siderbar=true]/layout:group-data-[svadmin-navigation=split]/layout:data-[svadmin-content-collapsed=true]:[margin-inline-start:calc(70px+4rem)] md:group-data-[svadmin-fix-siderbar=false]/layout:data-[svadmin-content-expanded=true]:ms-0 md:group-data-[svadmin-fix-siderbar=false]/layout:data-[svadmin-content-collapsed=true]:ms-0',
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
            {...definedOptions({ tabStorageKey: p.tabStorageKey, tabStorage: p.tabStorage, persistTabs: p.persistTabs, canOpenTab: p.canOpenTab })}
            beforeClose={resolveTabBeforeClose}
            onToggleMaximize={() => { maximized = !maximized; }}
            onTabsChange={(paths, keepAlivePaths) => { openTabPaths = keepAlivePaths ?? paths; }}
            onrefresh={(tabPath) => {
              tabRefreshEpoch = { ...tabRefreshEpoch, [tabPath]: (tabRefreshEpoch[tabPath] ?? 0) + 1 };
              p.onTabRefresh?.(tabPath);
            }}
          />
        {/await}
      {/if}

      {#if typeof p.pageTitleRender === 'function'}
        <div class="border-b border-border/60 bg-background px-4 py-3 md:px-7.5" data-svadmin-page-title>
          {@render p.pageTitleRender({ title, path: resolvedViewportPath })}
        </div>
      {/if}

      {@render viewportRegion()}

      {#if shell.footerEnabled}
        <footer data-svadmin-layout-footer class={cn('print:hidden flex min-h-14 shrink-0 items-center justify-end gap-2 border-t border-border/60 bg-background px-4 pb-[env(safe-area-inset-bottom,0px)] empty:hidden', layoutAnatomy.classes.footer)} style={layoutAnatomy.styles.footer}>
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
    bind:this={layoutRootEl}
    data-svadmin-layout-scope={layoutScope}
    data-svadmin-layout
    data-svadmin-layout-state="ready"
    data-svadmin-navigation={navigation}
    data-svadmin-navigation-theme={shell.effectiveNavigationTheme}
    data-svadmin-content-width={shell.effectiveContentWidth}
    data-svadmin-fixed-header={effectiveFixedHeader ? 'true' : 'false'}
    data-svadmin-fix-siderbar={shell.effectiveFixSiderbar ? 'true' : 'false'}
    data-svadmin-layout-maximized={maximized ? 'true' : undefined}
    style:--svadmin-sidebar-width={layoutSidebarWidth}
    style:--svadmin-custom-menu-width="{effectiveMenuWidth}px"
    aria-busy="false"
    class={cn(
      'group/layout relative flex bg-background data-[svadmin-navigation-theme=dark]:[--svadmin-nav-afg:var(--primary-foreground)] data-[svadmin-navigation-theme=system]:[--svadmin-nav-afg:var(--primary-foreground)]',
      isMixWithHeader && 'flex-col',
      unfixedLayout ? 'min-h-screen' : 'h-screen h-dvh',
      'data-[svadmin-fixed-header=false]:h-auto data-[svadmin-fixed-header=false]:min-h-screen data-[svadmin-fixed-header=false]:min-h-dvh data-[svadmin-fix-siderbar=false]:h-auto data-[svadmin-fix-siderbar=false]:min-h-screen data-[svadmin-fix-siderbar=false]:min-h-dvh [.layout-clean-flat_&_[data-svadmin-main]]:bg-background [.layout-clean-flat_&_[data-svadmin-main]]:text-[var(--svadmin-text)] [.layout-clean-flat_&_[data-svadmin-sidebar]]:text-sidebar-foreground [&.layout-clean-flat[data-theme=default]_[data-svadmin-main]]:bg-background [&.layout-clean-flat[data-theme=default]_[data-svadmin-main]]:text-foreground [.layout-clean-flat_&]:[&_[data-svadmin-main]>div]:min-w-0 [.layout-clean-flat_&]:[&_[data-svadmin-main]_section]:min-w-0 [.layout-clean-flat_&]:[&_[data-svadmin-main]_[data-slot=card-content]]:min-w-0 [.layout-clean-flat_&_[data-svadmin-main]_:is(h1,h2,h3)]:max-w-full [.layout-clean-flat_&_[data-svadmin-main]_:is(h1,h2,h3)]:[overflow-wrap:anywhere] [.layout-clean-flat_&_[data-svadmin-main]_:is(h1,h2,h3)]:tracking-normal max-md:[.layout-clean-flat_&_[data-svadmin-main]_h1]:text-xl md:[&_[data-svadmin-sidebar][data-sidebar-expanded=true]]:[--svadmin-sidebar-width:var(--svadmin-custom-menu-width,240px)] md:[&_[data-svadmin-sidebar][data-sidebar-expanded=true]]:w-[var(--svadmin-custom-menu-width,240px)] data-[svadmin-content-width=fluid]:[&_[data-svadmin-main]>div]:max-w-none data-[svadmin-content-width=wide]:[&_[data-svadmin-main]>div]:max-w-[92rem]',
      layoutAnatomy.classes.root,
      className,
    )}
    style={layoutAnatomy.styles.root}
    in:fade={{ duration: 200, delay: 50 }}
  >
    {#if p.bgLayoutImgList && p.bgLayoutImgList.length > 0}
      <div class="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true" data-svadmin-bg-layout-imgs>
        {#each p.bgLayoutImgList as bgImg, idx (bgImg.src + idx)}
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
      class="absolute start-3 top-3 z-[100] -translate-y-[calc(100%+var(--svadmin-space-4))] rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-transform focus:translate-y-0 focus-visible:translate-y-0 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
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
  {#if (p.showSettingsTrigger ?? false) || themeSettingsOpen || themeSettingsLoaded}
    {#await getThemeSettingsDrawerModule() then themeDrawerModule}
      <themeDrawerModule.default bind:open={themeSettingsOpen} showTrigger={false} showSettingsTrigger={p.showSettingsTrigger ?? false} />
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
          hasMore: p.notificationHasMore ?? false,
          loadingMore: p.notificationLoadingMore ?? false,
          loadMore: p.onnotificationloadmore,
          onItemClick: async (item: NotificationItem) => {
            await p.onnotificationread?.(item);
            await p.onnotificationopen?.(item);
          },
          onMarkAllRead: p.onnotificationreadall,
        })}
      />
    {/await}
  {/if}
{/if}
