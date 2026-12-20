<script module lang="ts">
  export type { AdminPageRoute } from './admin-app-helpers.js';

  const loadTwoFactorAuthPage = () => import('./TwoFactorAuthPage.svelte');
  const loadRegisterPage = () => import('./RegisterPage.svelte');
  const loadRegisterResultPage = () => import('./RegisterResultPage.svelte');
  const loadForgotPasswordPage = () => import('./ForgotPasswordPage.svelte');
  const loadUpdatePasswordPage = () => import('./UpdatePasswordPage.svelte');
</script>

<script lang="ts">
  import { definedReactiveOptions, definedOptions } from '@svadmin/core/options';

  // Host applications import `@svadmin/ui/tailwind.css` once at the root entry to avoid duplicate stylesheet injection.
  import { onDestroy, onMount, setContext, untrack } from 'svelte';
  import type {
    AccessMap, AuthProvider, MenuItem, ProviderBundle, RouterProvider,
  } from '@svadmin/core';
  import {
    captureAdminContext, createHashRouterProvider, createI18nScope,
    getPromiseQueue, getToastDismissQueue, getToastQueue, getToasts,
    provideAccess, provideAdminContext, provideDictProvider, provideI18nScope, provideInitialState,
    provideModels, registerThemeOwner, unregisterThemeOwner, updateThemeOwner, useAccess,
  } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { isRtlLocale, loadLocalePack } from '@svadmin/core/locales/loader';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import { setComponentRegistry, type ComponentRegistry } from '../component-registry.svelte.js';
  import type { Tenant } from '../types.js';
  import Layout from './Layout.svelte';
  import AutoTable from './LazyAutoTable.svelte';
  import { matchRoute } from '@svadmin/core/router';
  import { resolveAdminThemeConfig } from '../default-theme.js';
  import AutoForm from './LazyAutoForm.svelte';
  import ShowPage from './LazyShowPage.svelte';
  import { filterAccessibleMenuTree } from './admin-menu-loader.js';
  import {
    applyInitialUiPreferences,
    createUiPreferencesScope,
    getUiPreferencesScope,
    provideUiPreferencesScope,
    uiPreferences,
  } from '../ui-preferences.svelte.js';
  import LoginPage from './LazyLoginPage.svelte';
  import NotificationHost from './NotificationHost.svelte';
  import Sidebar from './Sidebar.svelte';
  import Header from './Header.svelte';
  import TaskQueueDrawer from './LazyTaskQueueDrawer.svelte';
  import ErrorPage from './ErrorPage.svelte';
  import SystemPageShell from './SystemPageShell.svelte';
  import LazyPage from './LazyPage.svelte';
  import AdminAppRouteOutlet from './AdminAppRouteOutlet.svelte';
  import {
    deriveResourceMenuItems,
    isPublicAuthOrSystemRoute,
    isRegisterResultPath,
    resolveAdminDocumentTitle,
  } from './admin-route-helpers.js';
  import {
    createOnceModuleLoader,
    createTabRouteParamsCache,
    filterSyncAccessibleMenuTree,
    isMatchedMenuLayoutFalse,
    resolveStandaloneErrorStatus,
    type AdminAppProps,
  } from './admin-app-helpers.js';
  import { checkAdminRouteTabPermission } from './layout-nav-helpers.svelte.js';
  import { bindNotificationRoot, provideNotificationController } from '../notifications.svelte.js';
  import { provideNotificationInbox } from './notification-inbox.svelte.js';
  import { bindConfirmDialogRoot, provideConfirmDialogController } from '../confirm-dialog.svelte.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import { provideRouterState } from '../router-state.svelte.js';

  let {
    mfaEnrollmentProvider,
    notificationPreferencesProvider,
    memberDirectoryProvider,
    dataProvider,
    providerBundle,
    providers,
    authProvider,
    accessControlProvider,
    liveProvider,
    auditLogProvider,
    notificationProvider,
    chatProvider,
    agentProvider,
    taskProvider,
    routerProvider,
    tenantAdapter,
    organizationProvider,
    identityGovernanceProvider,
    sessionProvider,
    credentialProvider,
    storageProvider,
    getInitialState,
    initialStateLoadingFallback,
    getDict,
    access,
    models,
    tenant,
    resources,
    locale = $bindable(),
    i18nProvider,
    title = 'Admin',
    defaultTheme,
    themeConfig: userThemeConfig,
    dashboard,
    aiAssistant,
    notifications, notificationUnreadCount, notificationHasMore, notificationLoadingMore, onnotificationloadmore,
    onnotificationread, onnotificationreadall, onnotificationopen,
    appList, appListTitle,
    loginPage, loginDefaults, loginLayout, loginBrandTitle, loginBrandDescription, loginProps,
    components: userComponents, resourcePages, menu, pageRoutes, siteUrl, routeMode,
    queryClient: providedQueryClient, queryClientDefaultOptions,
    footer, watermark, waterMarkProps, showTabs, keepAliveTabs, pageTransitionPreset,
    beforeTabClose, maxKeepAliveTabs, maxTopNavItems, splitMenus, tabStorageKey, tabStorage, onTabRefresh,
    showFullscreen, searchableSidebar, siderMenuType, flatMenu,
    collapsedButtonRender, menuHeader, menuFooter, menuExtraRender,
    headerTitleRender, headerContentRender, avatarProps, breadcrumbRender, pageTitleRender,
    headerActions, actionsRender, rightContentRender,
    menuDataRender, menuItemRender, subMenuItemRender, bgLayoutImgList,
    showHeader, showMenu, fixedHeader, fixSiderbar, siderWidth, showSearch, showThemeToggle, headerRender, onCollapse,
    showSettingsTrigger, showSidebarFooterControls, onUserClick,
    tenants, currentTenantId, onTenantSwitch, tenantPlacement, devtoolsEnabled,
    initialPreferences, menuLoader, enableLockScreen = false, lockIdleMinutes = 0, onUnlock,
    isolateRouteErrors = true, routeErrorFallback,
  }: AdminAppProps & {
    tenants?: Tenant[] | undefined;
    currentTenantId?: string | undefined;
    onTenantSwitch?: ((tenantId: string) => void) | undefined;
    tenantPlacement?: 'sidebar' | 'header' | 'auto' | undefined;
    devtoolsEnabled?: boolean | undefined;
  } = $props();

  // Default component registry
  const defaultComponents: ComponentRegistry = {
    Layout, Sidebar, Header,
    LoginPage: LoginPage as unknown as ComponentRegistry['LoginPage'],
    AutoTable,
    AutoForm: AutoForm as unknown as ComponentRegistry['AutoForm'],
    ShowPage,
    TaskQueueDrawer, ErrorPage,
    Button, Input, Badge, Skeleton,
  };

  const resolvedProviderBundle = $derived(providerBundle ?? providers);
  const resolvedDataProvider = $derived(dataProvider ?? resolvedProviderBundle?.dataProvider);
  const resolvedAuthProvider = $derived(authProvider ?? resolvedProviderBundle?.authProvider ?? undefined);
  const resolvedAccessControlProvider = $derived(accessControlProvider ?? resolvedProviderBundle?.accessControlProvider ?? undefined);
  const resolvedLiveProvider = $derived(liveProvider ?? resolvedProviderBundle?.liveProvider);
  const resolvedAuditLogProvider = $derived(auditLogProvider ?? resolvedProviderBundle?.auditLogProvider ?? undefined);
  const resolvedNotificationProvider = $derived(notificationProvider ?? resolvedProviderBundle?.notificationProvider ?? undefined);
  const resolvedChatProvider = $derived(chatProvider ?? resolvedProviderBundle?.chatProvider ?? undefined);
  const resolvedAgentProvider = $derived(agentProvider ?? resolvedProviderBundle?.agentProvider ?? undefined);
  const resolvedTaskProvider = $derived(taskProvider ?? resolvedProviderBundle?.taskProvider);
  const resolvedRouterInput = $derived(routerProvider ?? resolvedProviderBundle?.routerProvider);
  const resolvedTenantAdapter = $derived(tenantAdapter ?? resolvedProviderBundle?.tenantAdapter);
  const resolvedOrganizationProvider = $derived(organizationProvider ?? resolvedProviderBundle?.organizationProvider ?? undefined);
  const resolvedIdentityGovernanceProvider = $derived(identityGovernanceProvider ?? resolvedProviderBundle?.identityGovernanceProvider ?? undefined);
  const resolvedSessionProvider = $derived(sessionProvider ?? resolvedProviderBundle?.sessionProvider ?? undefined);
  const resolvedCredentialProvider = $derived(credentialProvider ?? resolvedProviderBundle?.credentialProvider ?? undefined);
  const resolvedI18nProvider = $derived(i18nProvider ?? resolvedProviderBundle?.i18nProvider);

  // Resolve router provider (default to hash)
  const mergedComponents = $derived.by((): ComponentRegistry => ({ ...defaultComponents, ...userComponents }));
  const resolvedRouter = $derived(resolvedRouterInput ?? createHashRouterProvider());
  const resolvedRouteMode = $derived(routeMode ?? (resolvedRouterInput ? 'auto' : 'hash'));

  const routerState = provideRouterState(untrack(() => resolvedRouter));
  const scopedRouterProvider: RouterProvider = {
    go(options) {
      return navigateAfterAuthCheck(options);
    },
    back() {
      resolvedRouter.back();
      routerState.sync();
    },
    parse() {
      return resolvedRouter.parse();
    },
    formatLink(path) {
      return resolvedRouter.formatLink?.(path) ?? `#${path.replace(/^#/, '')}`;
    },
  };

  $effect.pre(() => routerState.init(resolvedRouter));
  onDestroy(() => routerState.destroy());

  function updateBoundLocale(nextLocale: string) {
    locale = nextLocale;
  }

  const i18nScope = createI18nScope(definedOptions({
    locale: untrack(() => locale),
    provider: untrack(() => resolvedI18nProvider),
    onLocaleChange: updateBoundLocale,
  }));
  provideI18nScope(i18nScope);
  if (typeof window === 'undefined') {
    provideUiPreferencesScope(createUiPreferencesScope(untrack(() => initialPreferences ?? undefined)));
  } else {
    const prefsInit = untrack(() => initialPreferences);
    if (prefsInit) applyInitialUiPreferences(prefsInit);
  }
  const translation = useTranslation();

  $effect.pre(() => {
    const ownerProvider = resolvedI18nProvider;
    const ownerLocale = locale;
    untrack(() => i18nScope.updateOwner(definedOptions({
      locale: ownerLocale,
      provider: ownerProvider,
      onLocaleChange: updateBoundLocale,
    })));
  });

  let themeOwner = $state.raw<ReturnType<typeof registerThemeOwner>>(undefined);
  const resolvedThemeConfig = $derived(userThemeConfig === undefined ? undefined : resolveAdminThemeConfig(userThemeConfig));

  onMount(() => {
    themeOwner = registerThemeOwner(definedOptions({
      defaultTheme,
      themeConfig: resolvedThemeConfig,
      fallbackThemeConfig: resolveAdminThemeConfig(),
    }));

    return () => {
      unregisterThemeOwner(themeOwner);
      themeOwner = undefined;
    };
  });

  $effect(() => {
    const owner = themeOwner;
    const ownerOptions = definedOptions({
      defaultTheme,
      themeConfig: resolvedThemeConfig,
      fallbackThemeConfig: resolveAdminThemeConfig(),
    });
    untrack(() => updateThemeOwner(owner, ownerOptions));
  });

  function syncComponentRegistry() {
    setComponentRegistry(mergedComponents);
  }

  provideAdminContext(definedReactiveOptions({
    get providerBundle() { return resolvedProviderBundle as ProviderBundle | undefined; },
    get dataProvider() {
      if (!resolvedDataProvider) throw new Error('AdminApp requires a DataProvider.');
      return resolvedDataProvider;
    },
    get authProvider() { return resolvedAuthProvider ?? null; },
    get accessControlProvider() { return resolvedAccessControlProvider ?? null; },
    get liveProvider() { return resolvedLiveProvider; },
    get auditLogProvider() { return resolvedAuditLogProvider ?? null; },
    get notificationProvider() { return resolvedNotificationProvider ?? null; },
    get chatProvider() { return resolvedChatProvider ?? null; },
    get agentProvider() { return resolvedAgentProvider ?? null; },
    get taskProvider() { return resolvedTaskProvider; },
    get organizationProvider() { return resolvedOrganizationProvider ?? null; },
    get identityGovernanceProvider() { return resolvedIdentityGovernanceProvider ?? null; },
    get sessionProvider() { return resolvedSessionProvider ?? null; },
    get credentialProvider() { return resolvedCredentialProvider ?? null; },
    get resources() { return resources; },
    get routerProvider() { return scopedRouterProvider; },
    get tenantAdapter() { return resolvedTenantAdapter; },
    get tenant() { return tenant; },
  }));
  const adminContext = captureAdminContext();
  const initialStateFetcher = untrack(() => getInitialState);
  const initialStateCtrl = initialStateFetcher ? provideInitialState(initialStateFetcher) : undefined;
  const parentSyncAccess = useAccess();
  // 保持 access prop 响应式，确保角色或权限动态变更时同步生效。
  const accessHolder = provideAccess((initialState) => {
    if (access === undefined) return { ...parentSyncAccess };
    return typeof access === 'function' ? access(initialState) : access;
  });
  const syncAccessSnapshot = $derived<AccessMap>({ ...accessHolder.current });
  const initialDict = untrack(() => getDict);
  if (initialDict) {
    provideDictProvider(initialDict);
  }
  const initialModels = untrack(() => models);
  if (initialModels) {
    provideModels(initialModels);
  }
  const initialStorageProvider = untrack(() => storageProvider);
  if (initialStorageProvider) {
    setContext('svadmin-storage-provider', initialStorageProvider);
  }
  const sharedInbox = provideNotificationInbox(untrack(() => notifications ?? []));
  $effect(() => {
    if (notifications) sharedInbox.setItems(notifications);
  });
  const activePrefs = getUiPreferencesScope() ?? uiPreferences;
  const effectiveKeepAliveTabs = $derived(keepAliveTabs ?? Boolean(showTabs || activePrefs.showTabs));
  const appNotifications = provideNotificationController();
  const getToastModule = createOnceModuleLoader(() => import('./Toast.svelte'));
  const hasPendingToastActivity = $derived(
    getToastQueue().length > 0
      || getToastDismissQueue().length > 0
      || getPromiseQueue().length > 0
      || getToasts().length > 0,
  );
  let toastHostLoaded = $state(false);
  $effect(() => {
    if (hasPendingToastActivity && !toastHostLoaded) toastHostLoaded = true;
  });
  const appConfirmDialog = provideConfirmDialogController();
  const getConfirmDialogHostModule = createOnceModuleLoader(() => import('./ConfirmDialogHost.svelte'));
  const getAdminLockControllerModule = createOnceModuleLoader(() => import('./AdminLockController.svelte'));
  const getConfigErrorScreenModule = createOnceModuleLoader(() => import('./ConfigErrorScreen.svelte'));
  $effect.pre(() => { if (initialPreferences) applyInitialUiPreferences(initialPreferences); });
  let screenLocked = $state(false);
  let rawLoadedMenu = $state<MenuItem[] | undefined>(undefined);
  let loadedMenuSource = $state.raw<MenuItem[] | undefined>(undefined);
  let loadedMenu = $state<MenuItem[] | undefined>(undefined);
  let menuLoading = $state(false);
  let asyncFilteredStaticMenu = $state<MenuItem[] | undefined>(undefined);
  let staticMenuFiltering = $state(false);
  let menuLoadEpoch = 0;
  let menuFilterEpoch = 0;
  let staticMenuFilterEpoch = 0;
  $effect(() => {
    const loader = menuLoader;
    const epoch = ++menuLoadEpoch;
    if (!loader) { rawLoadedMenu = undefined; loadedMenuSource = undefined; loadedMenu = undefined; menuLoading = false; return; }
    menuLoading = true;
    Promise.resolve(loader())
      .then((items) => { if (epoch === menuLoadEpoch) { rawLoadedMenu = items; loadedMenuSource = items; } })
      .catch(() => { if (epoch === menuLoadEpoch) { rawLoadedMenu = []; loadedMenuSource = []; loadedMenu = []; menuLoading = false; } });
  });
  $effect(() => {
    const items = loadedMenuSource;
    const renderData = menuDataRender;
    const accessProvider = resolvedAccessControlProvider;
    const syncMap = syncAccessSnapshot;
    const filterEpoch = ++menuFilterEpoch;
    if (!items) return;
    const transformed = renderData ? renderData([...items]) : items;
    menuLoading = true;
    void filterAccessibleMenuTree(transformed, accessProvider, syncMap)
      .then((filtered) => { if (filterEpoch === menuFilterEpoch) { loadedMenu = filtered; menuLoading = false; } })
      .catch(() => { if (filterEpoch === menuFilterEpoch) { loadedMenu = []; menuLoading = false; } });
  });
  const staticMenuBase = $derived.by((): MenuItem[] | undefined => {
    if (menu !== undefined) return menuDataRender ? menuDataRender([...menu]) : menu;
    if (!menuLoader && menuDataRender) {
      return menuDataRender(deriveResourceMenuItems(resources, translation.t('common.home')));
    }
    return undefined;
  });
  const syncFilteredStaticMenu = $derived(
    staticMenuBase && !resolvedAccessControlProvider
      ? filterSyncAccessibleMenuTree(staticMenuBase, syncAccessSnapshot)
      : undefined,
  );
  $effect(() => {
    const items = staticMenuBase;
    const accessProvider = resolvedAccessControlProvider;
    const syncMap = syncAccessSnapshot;
    const filterEpoch = ++staticMenuFilterEpoch;
    if (!items || !accessProvider) {
      asyncFilteredStaticMenu = undefined;
      staticMenuFiltering = false;
      return;
    }
    // 存在 AccessControlProvider 时，静态菜单也必须先做权限裁剪，防止 Top/Mix/Split 导航与命令面板泄露受限项。
    staticMenuFiltering = true;
    asyncFilteredStaticMenu ??= [];
    void filterAccessibleMenuTree(items, accessProvider, syncMap)
      .then((filtered) => {
        if (filterEpoch === staticMenuFilterEpoch) {
          asyncFilteredStaticMenu = filtered;
          staticMenuFiltering = false;
        }
      })
      .catch(() => {
        if (filterEpoch === staticMenuFilterEpoch) {
          asyncFilteredStaticMenu = [];
          staticMenuFiltering = false;
        }
      });
  });
  const effectiveMenu = $derived(
    staticMenuBase !== undefined
      ? (resolvedAccessControlProvider ? (asyncFilteredStaticMenu ?? []) : syncFilteredStaticMenu)
      : loadedMenu,
  );
  const effectiveMenuLoading = $derived(menuLoading || staticMenuFiltering);
  // 直接 URL 权限检查保留未裁剪菜单（或静态菜单），防止仅隐藏菜单项导致漏掉权限继承。
  const accessCheckMenu = $derived(staticMenuBase ?? rawLoadedMenu ?? loadedMenu);

  // Context must be available synchronously to descendants during their first render.
  syncComponentRegistry();

  $effect.pre(syncComponentRegistry);

  const queryClient = $derived(providedQueryClient ?? new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1 },
      ...queryClientDefaultOptions,
    },
  }));

  // Reactive getters for route state
  const route = $derived(routerState.route);
  const params = $derived(routerState.params);
  const path = $derived(routerState.path);
  const customRouteMatch = $derived.by(() => {
    if (!pageRoutes?.length) return undefined;
    for (const candidate of pageRoutes) {
      const match = matchRoute(path, [candidate.path]);
      if (match) return { candidate, params: match.params };
    }
    return undefined;
  });
  const isRegisterResultRoute = $derived(isRegisterResultPath(route, path, params['resource']));
  const isStandaloneTwoFactor = $derived(route === '/2fa' || route === '/authentication/branded/2fa');
  const standaloneErrorStatus = $derived(resolveStandaloneErrorStatus(route, params));

  // Auth check
  let isAuthenticated = $state(untrack(() => !resolvedAuthProvider));
  let authChecked = $state(untrack(() => !resolvedAuthProvider));
  let checkedAuthProvider = $state.raw<AuthProvider | null>(null);
  let checkedAuthPath = $state<string | null>(null);
  let navigationAuthPending = $state(false);
  let navigationCheckId = 0;
  const authProviderPending = $derived(!!resolvedAuthProvider && checkedAuthProvider !== resolvedAuthProvider);
  const authRechecking = $derived(
    navigationAuthPending
      || (!!resolvedAuthProvider
        && !authProviderPending
        && authChecked
        && isAuthenticated
        && checkedAuthPath !== path),
  );
  const renderedRoute = $derived(route);
  const renderedParams = $derived(params);
  const verifiedOutletPath = $derived(authRechecking ? (checkedAuthPath ?? '/') : path);
  let lastAllowedTabPath = $state('/');
  let tabPathAllowed = $state(true);
  let tabPermissionEpoch = 0;

  $effect.pre(() => {
    const candidatePath = verifiedOutletPath;
    const candidateParams = renderedParams;
    const resList = resources;
    const customRoutes = pageRoutes;
    const menuTree = accessCheckMenu;
    const provider = resolvedAccessControlProvider ?? null;
    const syncMap = syncAccessSnapshot;
    const authed = isAuthenticated || !resolvedAuthProvider;
    const rechecking = authRechecking;

    if (!authed) {
      tabPermissionEpoch += 1;
      tabPathAllowed = false;
      return;
    }
    if (rechecking) return;

    const verdict = checkAdminRouteTabPermission({
      routePath: candidatePath,
      routeParams: candidateParams,
      resources: resList,
      pageRoutes: customRoutes,
      menu: menuTree,
      accessControlProvider: provider,
      syncAccess: syncMap,
      getProviderMeta: (res) => adminContext.getProviderMeta(res),
    });
    if (!verdict.syncAllowed) {
      tabPermissionEpoch += 1;
      tabPathAllowed = false;
      return;
    }
    if (!verdict.asyncCheck) {
      tabPermissionEpoch += 1;
      tabPathAllowed = true;
      lastAllowedTabPath = candidatePath;
      return;
    }
    const epoch = ++tabPermissionEpoch;
    tabPathAllowed = false;
    void verdict.asyncCheck()
      .then((allowed) => {
        if (epoch !== tabPermissionEpoch) return;
        tabPathAllowed = allowed;
        if (allowed) lastAllowedTabPath = candidatePath;
      })
      .catch(() => {
        if (epoch === tabPermissionEpoch) tabPathAllowed = false;
      });
  });

  const tabRouteParamsCache = createTabRouteParamsCache(32);
  $effect.pre(() => {
    if (!authRechecking) {
      tabRouteParamsCache.set(path, renderedParams);
    }
  });
  const currentIsRtl = $derived(isRtlLocale(translation.locale));
  const documentTitle = $derived(resolveAdminDocumentTitle({
    route: renderedRoute,
    path,
    params: renderedParams,
    resources,
    customRouteMatch,
    title,
    t: translation.t,
  }));

  $effect(() => {
    void loadLocalePack(translation.locale);
    if (typeof document === 'undefined') return;
    document.title = documentTitle;
    document.documentElement.lang = translation.locale;
    document.documentElement.dir = currentIsRtl ? 'rtl' : 'ltr';
  });

  async function navigateWithinApp(path: string, options?: { replaceState?: boolean }) {
    await adminContext.navigate(path, options);
  }

  async function commitNavigation(options: Parameters<RouterProvider['go']>[0]): Promise<Awaited<ReturnType<RouterProvider['go']>>> {
    const navigated = await resolvedRouter.go(options);
    if (navigated === false) return false;
    routerState.sync();
    return navigated;
  }

  function recordCheckedRoute(provider: AuthProvider) {
    checkedAuthProvider = provider;
    checkedAuthPath = routerState.path;
  }

  async function navigateAfterAuthCheck(options: Parameters<RouterProvider['go']>[0]): Promise<Awaited<ReturnType<RouterProvider['go']>>> {
    const provider = resolvedAuthProvider;
    if (!provider || checkedAuthProvider !== provider || !authChecked || !isAuthenticated) {
      return commitNavigation(options);
    }

    const checkId = ++navigationCheckId;
    navigationAuthPending = true;
    let result: Awaited<ReturnType<AuthProvider['check']>>;
    try {
      result = await provider.check();
    } catch (err) {
      if (checkId !== navigationCheckId || provider !== resolvedAuthProvider) return false;
      console.warn('Auth check failed:', err);
      isAuthenticated = false;
      authChecked = true;
      try {
        await navigateWithinApp('/login', { replaceState: true });
        recordCheckedRoute(provider);
        return false;
      } finally {
        if (checkId === navigationCheckId) navigationAuthPending = false;
      }
    }

    if (checkId !== navigationCheckId || provider !== resolvedAuthProvider) return false;
    try {
      if (!result.authenticated) {
        isAuthenticated = false;
        authChecked = true;
        await navigateWithinApp(result.redirectTo ?? '/login', { replaceState: true });
        recordCheckedRoute(provider);
        return false;
      }
      const navigated = await commitNavigation(options);
      if (navigated === false) return false;
      if (checkId !== navigationCheckId || provider !== resolvedAuthProvider) return false;
      recordCheckedRoute(provider);
      return navigated;
    } finally {
      if (checkId === navigationCheckId) navigationAuthPending = false;
    }
  }

  // Auth check

  $effect(() => {
    let cancelled = false;
    // Explicitly track route so auth is re-checked on navigation
    const _route = route;
    const _path = path;
    const provider = resolvedAuthProvider;
    navigationCheckId += 1;
    navigationAuthPending = false;

    if (!provider) {
      if (!cancelled) {
        isAuthenticated = true;
        authChecked = true;
        checkedAuthProvider = null;
        checkedAuthPath = _path;
      }
      return;
    }
    if (
      untrack(() => checkedAuthProvider) === provider
      && untrack(() => checkedAuthPath) === _path
    ) return;
    const providerChanged = untrack(() => checkedAuthProvider) !== provider;
    if (providerChanged) {
      isAuthenticated = false;
      authChecked = false;
    }
    provider.check().then(result => {
      if (cancelled) return;
      isAuthenticated = result.authenticated;
      authChecked = true;
      checkedAuthProvider = provider;
      checkedAuthPath = _path;
      if (!result.authenticated && !isPublicAuthOrSystemRoute(_route, _path)) {
        void navigateWithinApp(result.redirectTo ?? '/login');
      }
    }).catch(err => {
      if (cancelled) return;
      console.warn('Auth check failed:', err);
      isAuthenticated = false;
      authChecked = true;
      checkedAuthProvider = provider;
      checkedAuthPath = _path;
      if (!isPublicAuthOrSystemRoute(_route, _path)) {
        void navigateWithinApp('/login');
      }
    });

    return () => { cancelled = true; };
  });
</script>

<QueryClientProvider client={queryClient}>
  <div class="svadmin-admin-app" dir={currentIsRtl ? 'rtl' : undefined} style="display: contents" use:bindNotificationRoot={appNotifications} use:bindConfirmDialogRoot={appConfirmDialog}>
  {#if !resolvedDataProvider}
    {#await getConfigErrorScreenModule() then configErrorModule}
      <configErrorModule.default title="{title} — {translation.t('common.dataProviderRequired')}" />
    {/await}
  {:else if initialStateLoadingFallback && initialStateCtrl?.loading}
    {@render initialStateLoadingFallback()}
  {:else if !authChecked || authProviderPending}
    <div class="flex h-screen items-center justify-center">
      <div class="space-y-4 text-center">
        <div class="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary mx-auto"></div>
        <p class="text-sm text-muted-foreground">{translation.t('common.loading')}</p>
      </div>
    </div>
  {:else if route === '/login' && loginPage}
    {@render loginPage()}
  {:else if route === '/login' && resolvedAuthProvider}
    <LoginPage
      {title}
      {...definedOptions({
        defaultIdentifier: loginDefaults?.identifier,
        defaultPassword: loginDefaults?.password,
        loginHint: loginDefaults?.hint,
        layout: loginLayout ?? loginDefaults?.layout,
        brandTitle: loginBrandTitle ?? loginDefaults?.brandTitle,
        brandDescription: loginBrandDescription ?? loginDefaults?.brandDescription,
        showRememberMe: loginDefaults?.showRememberMe,
      })}
      {...(loginProps ?? {})}
      onSuccess={() => { isAuthenticated = true; void navigateWithinApp('/'); }}
    />
  {:else if isRegisterResultRoute}
    <LazyPage loader={loadRegisterResultPage} props={{ title }} />
  {:else if route === '/register' && resolvedAuthProvider?.register}
    <LazyPage loader={loadRegisterPage} props={{ title }} />
  {:else if route === '/forgot-password' && resolvedAuthProvider?.forgotPassword}
    <LazyPage loader={loadForgotPasswordPage} props={{ title }} />
  {:else if route === '/update-password' && resolvedAuthProvider?.updatePassword}
    <LazyPage loader={loadUpdatePasswordPage} props={{ title }} />
  {:else if route === '/login' || route === '/register' || route === '/forgot-password' || route === '/update-password'}
    {#await getConfigErrorScreenModule() then configErrorModule}
      <configErrorModule.default title="{title} — {translation.t('common.configRequired')}" />
    {/await}
  {:else if (isAuthenticated || !resolvedAuthProvider) && isStandaloneTwoFactor && !authRechecking}
    <SystemPageShell {title}>
      <LazyPage loader={loadTwoFactorAuthPage} props={mfaEnrollmentProvider ? { enrollmentProvider: mfaEnrollmentProvider } : {}} />
    </SystemPageShell>
  {:else if standaloneErrorStatus}
    <SystemPageShell {title}>
      {@const ErrorComp = mergedComponents.ErrorPage || ErrorPage}
      <ErrorComp status={standaloneErrorStatus} />
    </SystemPageShell>
  {:else if isAuthenticated || !resolvedAuthProvider}
    {@const matchedMenuLayoutFalse = isMatchedMenuLayoutFalse(accessCheckMenu, path)}
    {@const effectiveRouteLayout = customRouteMatch?.candidate.layout !== false && !matchedMenuLayoutFalse}
    {#snippet keepAliveRouteRenderer(tabPath: string)}
      {@const tabParams = tabPath === path
        ? (authRechecking ? {} : renderedParams)
        : tabRouteParamsCache.get(tabPath)}
      <AdminAppRouteOutlet
        routePath={tabPath}
        {...(tabParams ? { routeParams: tabParams } : {})}
        {resources}
        {resourcePages}
        {mergedComponents}
        menu={accessCheckMenu}
        {pageRoutes}
        {dashboard}
        {isolateRouteErrors}
        {...definedOptions({ routeErrorFallback, notificationPreferencesProvider, memberDirectoryProvider })}
      />
    {/snippet}
    {@const layoutShellProps = definedOptions({
      menu: effectiveMenu, pageRoutes, siteUrl, notifications, notificationUnreadCount,
      notificationHasMore, notificationLoadingMore, onnotificationloadmore,
      onnotificationread, onnotificationreadall, onnotificationopen,
      appList, appListTitle, aiAssistant, footer, watermark, waterMarkProps,
      showTabs, keepAlive: effectiveKeepAliveTabs,
      renderRoute: effectiveKeepAliveTabs ? keepAliveRouteRenderer : undefined,
      pageTransitionPreset, beforeTabClose, maxKeepAliveTabs, maxTopNavItems, splitMenus,
      tabStorageKey, tabStorage, onTabRefresh, menuLoading: effectiveMenuLoading, showFullscreen, searchableSidebar,
      siderMenuType, flatMenu, collapsedButtonRender, menuHeader, menuFooter, menuExtraRender,
      headerTitleRender, headerContentRender, avatarProps, breadcrumbRender, pageTitleRender,
      headerActions: headerActions ?? actionsRender ?? rightContentRender,
      menuItemRender, subMenuItemRender, bgLayoutImgList,
      showHeader, showMenu, fixedHeader, fixSiderbar, siderWidth, showSearch, showThemeToggle, headerRender, onCollapse,
      showSettingsTrigger, showSidebarFooterControls, onUserClick,
      tenants, currentTenantId, onTenantSwitch, tenantPlacement, devtoolsEnabled,
      showLock: enableLockScreen || lockIdleMinutes > 0,
      onlock: () => { screenLocked = true; },
      activeTabPath: tabPathAllowed ? verifiedOutletPath : lastAllowedTabPath,
      canOpenTab: (candidatePath: string) => candidatePath !== verifiedOutletPath || tabPathAllowed,
    })}
    <Layout {title} layout={effectiveRouteLayout} activePath={verifiedOutletPath} {authRechecking} authRecheckingLabel={translation.t('common.loading')} {...layoutShellProps} routeMode={resolvedRouteMode}>
      <AdminAppRouteOutlet
        routePath={verifiedOutletPath}
        routeParams={authRechecking ? {} : renderedParams}
        {resources}
        {resourcePages}
        {mergedComponents}
        menu={accessCheckMenu}
        {pageRoutes}
        {dashboard}
        {isolateRouteErrors}
        {...definedOptions({ routeErrorFallback, notificationPreferencesProvider, memberDirectoryProvider })}
      />
    </Layout>
  {:else}
    <div class="flex h-screen items-center justify-center">
      <p class="text-muted-foreground">{translation.t('common.redirecting')}</p>
    </div>
  {/if}
  {#if hasPendingToastActivity || toastHostLoaded}
    {#await getToastModule() then toastModule}
      <toastModule.default />
    {/await}
  {/if}
  <NotificationHost />
  {#if appConfirmDialog.current}
    {#await getConfirmDialogHostModule() then confirmDialogHostModule}
      <confirmDialogHostModule.default />
    {/await}
  {/if}
  {#if enableLockScreen || lockIdleMinutes > 0}
    {#await getAdminLockControllerModule() then lockControllerModule}
      <lockControllerModule.default bind:locked={screenLocked} idleTimeoutMinutes={lockIdleMinutes} {...definedOptions({ onUnlock })} />
    {/await}
  {/if}
  </div>
</QueryClientProvider>
