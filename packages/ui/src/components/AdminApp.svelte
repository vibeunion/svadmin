<script module lang="ts">
  import type { Component as PageComponent } from 'svelte';
  import type { CustomRouteAccessConfig } from './custom-route-access.js';

  export interface AdminPageRoute {
    readonly path: string;
    readonly component: PageComponent<{ route: string; params: Record<string, string | undefined> }>;
    readonly title?: string;
    /**
     * 直接 URL 的权限。省略时继承同路径菜单的 `meta.resource` / `meta.action`。
     * `false` 保持公开，即使菜单项受保护；也可传入 `useAccess()` 权限键。
     */
    readonly access?: CustomRouteAccessConfig | string | readonly string[] | false;
    /** 设为 `false` 时隐藏全局侧栏/顶栏/页脚等外壳，仅保留裸视口。 */
    readonly layout?: boolean;
  }

  const loadTwoFactorAuthPage = () => import('./TwoFactorAuthPage.svelte');
  const loadRegisterPage = () => import('./RegisterPage.svelte');
  const loadRegisterResultPage = () => import('./RegisterResultPage.svelte');
  const loadForgotPasswordPage = () => import('./ForgotPasswordPage.svelte');
  const loadUpdatePasswordPage = () => import('./UpdatePasswordPage.svelte');
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';

  import { definedOptions } from '@svadmin/core/options';

  // 宿主应用按 README 契约统一引入一次 `@svadmin/ui/app.css`，避免组件侧重复打入第二份全量样式。
  import { onDestroy, onMount, setContext, untrack, type Component, type Snippet } from 'svelte';
  import type {
    AccessControlProvider, AccessFactory, AccessMap, AgentProvider, AuditLogProvider,
    AuthProvider, ChatProvider, CredentialProvider, DataProviderInput, DictProvider,
    IdentityGovernanceProvider, I18nProvider, LiveProvider, MenuItem, ModelFactory,
    NotificationProvider, OrganizationProvider, ProviderBundle, ResourceDefinition,
    RouterProvider, SessionProvider, StorageProvider, TaskProvider, TenantAdapter,
    TenantContext, ThemeConfig, ThemeMode,
  } from '@svadmin/core';
  import {
    captureAdminContext, createHashRouterProvider, createI18nScope, provideAccess,
    provideAdminContext, provideDictProvider, provideI18nScope, provideInitialState,
    provideModels, registerThemeOwner, unregisterThemeOwner, updateThemeOwner, useAccess,
  } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { isRtlLocale, loadLocalePack } from '@svadmin/core/locales/loader';
  import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/svelte-query';
  import { setComponentRegistry, type ComponentRegistry } from '../component-registry.svelte.js';
  import Layout, { type LayoutProps } from './Layout.svelte';
  import AutoTable from './LazyAutoTable.svelte';
  import { matchRoute } from '@svadmin/core/router';
  import { resolveAdminThemeConfig } from '../default-theme.js';
  import AutoForm from './LazyAutoForm.svelte';
  import ShowPage from './LazyShowPage.svelte';
  import Toast from './Toast.svelte';
  import NotificationHost from './NotificationHost.svelte';
  import { filterAccessibleMenuTree } from './admin-menu-loader.js';
  import {
    applyInitialUiPreferences,
    createUiPreferencesScope,
    provideUiPreferencesScope,
    uiPreferences,
    type UiPreferences,
  } from '../ui-preferences.svelte.js';
  import LoginPage from './LazyLoginPage.svelte';
  import Sidebar from './Sidebar.svelte';
  import Header from './Header.svelte';
  import TaskQueueDrawer from './LazyTaskQueueDrawer.svelte';
  import ErrorPage from './ErrorPage.svelte';
  import SystemPageShell from './SystemPageShell.svelte';
  import LazyPage from './LazyPage.svelte';
  import AdminAppRouteOutlet from './AdminAppRouteOutlet.svelte';
  import {
    findMenuTrailByPrefix,
    isPublicAuthOrSystemRoute,
    isRegisterResultPath,
    resolveAdminDocumentTitle,
  } from './admin-route-helpers.js';
  import { bindNotificationRoot, provideNotificationController } from '../notifications.svelte.js';
  import { provideNotificationInbox } from './notification-inbox.svelte.js';
  import { bindConfirmDialogRoot, provideConfirmDialogController } from '../confirm-dialog.svelte.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import { provideRouterState } from '../router-state.svelte.js';
  import type { AdminProviderBundle } from '../types.js';
  import type { MfaEnrollmentProvider } from './TwoFactorAuthPage.svelte';
  import type { NotificationPreferencesProvider } from './NotificationsSettings.svelte';
  import type { MemberDirectoryProvider } from './account/MemberDirectory.svelte';

  type AdminLayoutPassthroughProps = Pick<
    LayoutProps,
    | 'siteUrl'
    | 'routeMode'
    | 'aiAssistant'
    | 'notifications'
    | 'notificationUnreadCount'
    | 'notificationHasMore'
    | 'notificationLoadingMore'
    | 'onnotificationloadmore'
    | 'onnotificationread'
    | 'onnotificationreadall'
    | 'onnotificationopen'
    | 'appList'
    | 'appListTitle'
    | 'showFullscreen'
    | 'showTabs'
    | 'maxKeepAliveTabs'
    | 'maxTopNavItems'
    | 'splitMenus'
    | 'pageTransitionPreset'
    | 'beforeTabClose'
    | 'tabStorageKey'
    | 'tabStorage'
    | 'onTabRefresh'
    | 'footer'
    | 'watermark'
    | 'waterMarkProps'
    | 'searchableSidebar'
    | 'siderMenuType'
    | 'flatMenu'
    | 'collapsedButtonRender'
    | 'menuHeader'
    | 'menuFooter'
    | 'menuExtraRender'
    | 'headerTitleRender'
    | 'headerContentRender'
    | 'avatarProps'
    | 'breadcrumbRender'
    | 'pageTitleRender'
    | 'headerActions'
    | 'actionsRender'
    | 'rightContentRender'
  >;

  interface Props extends AdminLayoutPassthroughProps {
    mfaEnrollmentProvider?: MfaEnrollmentProvider;
    notificationPreferencesProvider?: NotificationPreferencesProvider;
    memberDirectoryProvider?: MemberDirectoryProvider;
    /** Single provider, or named providers such as `{ default, analytics }`. */
    dataProvider?: DataProviderInput;
    /** Core canonical provider bundle. Existing top-level props take precedence. */
    providerBundle?: AdminProviderBundle;
    /** Compatibility alias for providerBundle. */
    providers?: AdminProviderBundle;
    authProvider?: AuthProvider;
    accessControlProvider?: AccessControlProvider;
    liveProvider?: LiveProvider;
    auditLogProvider?: AuditLogProvider;
    notificationProvider?: NotificationProvider;
    chatProvider?: ChatProvider;
    agentProvider?: AgentProvider;
    taskProvider?: TaskProvider;
    routerProvider?: RouterProvider;
    tenantAdapter?: TenantAdapter;
    organizationProvider?: OrganizationProvider;
    identityGovernanceProvider?: IdentityGovernanceProvider;
    sessionProvider?: SessionProvider;
    credentialProvider?: CredentialProvider;
    storageProvider?: StorageProvider;
    getInitialState?: () => Promise<Record<string, unknown>> | Record<string, unknown>;
    /** Fallback rendered while async getInitialState is still resolving. */
    initialStateLoadingFallback?: Snippet;
    /** Remote dictionary loader injected into `@svadmin/core` `useDict()`. */
    getDict?: DictProvider;
    /** Synchronous declarative permission factory or map for `useAccess()` & `<Access>`. */
    access?: AccessFactory<Record<string, boolean>, Record<string, unknown>>;
    /** Shared model factories or instances for `useModel()`. */
    models?: Record<string, ModelFactory | unknown>;
    /** Request/tree-scoped tenant. Tenant identifiers are never rendered by DevTools. */
    tenant?: TenantContext;
    resources: ResourceDefinition[];
    /** Undefined releases the bound locale to provider/browser detection (English during SSR). */
    locale?: string | undefined;
    /** Optional tree-local translation provider. */
    i18nProvider?: I18nProvider;
    title?: string;
    defaultTheme?: ThemeMode;
    /** Theme configuration for dark-first mode, CSS overrides, etc. */
    themeConfig?: ThemeConfig;
    dashboard?: Snippet;
    loginPage?: Snippet;
    /** Prefill and display credentials on the default login page, useful for demos/examples. */
    loginDefaults?: {
      identifier?: string;
      password?: string;
      hint?: string;
      layout?: 'centered' | 'split';
      brandTitle?: string;
      brandDescription?: string;
      showRememberMe?: boolean;
    };
    loginLayout?: 'centered' | 'split';
    loginBrandTitle?: string;
    loginBrandDescription?: string;
    loginProps?: Record<string, unknown>;
    /** Override default components via DI */
    components?: Partial<ComponentRegistry>;
    /** Resource-specific page overrides while keeping svadmin defaults as fallback. */
    resourcePages?: Record<string, {
      list?: Component<{ resourceName: string }>;
      create?: Component<{ resourceName: string; mode?: 'create' }>;
      edit?: Component<{ resourceName: string; mode?: 'edit'; id?: string | number }>;
      show?: Component<{ resourceName: string; id?: string | number }>;
      clone?: Component<{ resourceName: string; mode?: 'clone'; id?: string | number }>;
    }>;
    /** Custom multi-level menu configuration */
    menu?: MenuItem[];
    /** Product or application surface routes rendered before resource fallbacks. */
    pageRoutes?: readonly AdminPageRoute[];
    /** Optional TanStack Query client override. */
    queryClient?: QueryClient;
    /** Optional TanStack Query default options override when QueryClient is not supplied. */
    queryClientDefaultOptions?: DefaultOptions;
    keepAliveTabs?: boolean;
    initialPreferences?: Partial<UiPreferences>;
    menuLoader?: () => Promise<MenuItem[]> | MenuItem[];
    enableLockScreen?: boolean;
    lockIdleMinutes?: number;
    onUnlock?: (password: string) => Promise<boolean> | boolean;
    /** Isolate runtime errors inside routed views without unmounting the shell (default true). */
    isolateRouteErrors?: boolean;
    routeErrorFallback?: Snippet<[{ error: Error; reset: () => void }]>;
  }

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
    initialPreferences, menuLoader, enableLockScreen = false, lockIdleMinutes = 0, onUnlock,
    isolateRouteErrors = true, routeErrorFallback,
  }: Props = $props();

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
  const initialAccess = untrack(() => access);
  const accessHolder = initialAccess !== undefined ? provideAccess(initialAccess) : undefined;
  const parentSyncAccess = useAccess();
  const syncAccessSnapshot = $derived<AccessMap>(accessHolder ? { ...accessHolder.current } : { ...parentSyncAccess });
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
  const effectiveKeepAliveTabs = $derived(keepAliveTabs ?? Boolean(showTabs || uiPreferences.showTabs));
  const appNotifications = provideNotificationController();
  const appConfirmDialog = provideConfirmDialogController();
  let confirmDialogHostPromise: Promise<typeof import('./ConfirmDialogHost.svelte')> | null = null;
  function getConfirmDialogHostModule(): Promise<typeof import('./ConfirmDialogHost.svelte')> {
    confirmDialogHostPromise ??= import('./ConfirmDialogHost.svelte');
    return confirmDialogHostPromise;
  }
  let adminLockControllerModulePromise: Promise<typeof import('./AdminLockController.svelte')> | null = null;
  function getAdminLockControllerModule(): Promise<typeof import('./AdminLockController.svelte')> {
    adminLockControllerModulePromise ??= import('./AdminLockController.svelte');
    return adminLockControllerModulePromise;
  }
  let configErrorScreenModulePromise: Promise<typeof import('./ConfigErrorScreen.svelte')> | null = null;
  function getConfigErrorScreenModule(): Promise<typeof import('./ConfigErrorScreen.svelte')> {
    configErrorScreenModulePromise ??= import('./ConfigErrorScreen.svelte');
    return configErrorScreenModulePromise;
  }
  $effect.pre(() => { if (initialPreferences) applyInitialUiPreferences(initialPreferences); });
  let screenLocked = $state(false);
  let rawLoadedMenu = $state<MenuItem[] | undefined>(undefined);
  let loadedMenuSource = $state.raw<MenuItem[] | undefined>(undefined);
  let loadedMenu = $state<MenuItem[] | undefined>(undefined);
  let menuLoading = $state(false);
  let menuLoadEpoch = 0;
  let menuFilterEpoch = 0;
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
    const accessProvider = resolvedAccessControlProvider;
    const syncMap = syncAccessSnapshot;
    const filterEpoch = ++menuFilterEpoch;
    if (!items) return;
    menuLoading = true;
    void filterAccessibleMenuTree(items, accessProvider, syncMap)
      .then((filtered) => { if (filterEpoch === menuFilterEpoch) { loadedMenu = filtered; menuLoading = false; } })
      .catch(() => { if (filterEpoch === menuFilterEpoch) { loadedMenu = []; menuLoading = false; } });
  });
  const effectiveMenu = $derived(menu ?? loadedMenu);
  // 直接 URL 权限检查保留未裁剪菜单（或静态菜单），防止仅隐藏菜单项导致漏掉权限继承。
  const accessCheckMenu = $derived(menu ?? rawLoadedMenu ?? loadedMenu);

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
  const standaloneErrorStatus = $derived.by((): '404' | '500' | undefined => {
    if (route === '/authentication/error-404' || route === '/404' || (route === '/:resource' && params['resource'] === '404')) return '404';
    if (route === '/authentication/error-500' || route === '/500' || (route === '/:resource' && params['resource'] === '500')) return '500';
    return undefined;
  });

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
    {@const matchedMenuLayoutFalse = (() => {
      if (!accessCheckMenu?.length) return false;
      const trailMatch = findMenuTrailByPrefix(accessCheckMenu, path);
      const leaf = trailMatch?.trail[trailMatch.trail.length - 1];
      return (leaf?.meta as { layout?: boolean } | undefined)?.layout === false;
    })()}
    {@const effectiveRouteLayout = customRouteMatch?.candidate.layout !== false && !matchedMenuLayoutFalse}
    {@const verifiedOutletPath = authRechecking ? (checkedAuthPath ?? '/') : path}
    {#snippet keepAliveRouteRenderer(tabPath: string)}
      <AdminAppRouteOutlet
        routePath={tabPath}
        {...(tabPath === path ? { routeParams: renderedParams } : {})}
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
      tabStorageKey, tabStorage, onTabRefresh, menuLoading, showFullscreen, searchableSidebar,
      siderMenuType, flatMenu, collapsedButtonRender, menuHeader, menuFooter, menuExtraRender,
      headerTitleRender, headerContentRender, avatarProps, breadcrumbRender, pageTitleRender,
      headerActions: headerActions ?? actionsRender ?? rightContentRender,
      showLock: enableLockScreen || lockIdleMinutes > 0,
      onlock: () => { screenLocked = true; },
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
  <Toast />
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
