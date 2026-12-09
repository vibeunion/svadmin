import type {
  AccessControlProvider, AccessFactory, AccessMap, AgentProvider, AuditLogProvider,
  AuthProvider, ChatProvider, CredentialProvider, DataProviderInput, DictProvider,
  I18nProvider, IdentityGovernanceProvider, LiveProvider, MenuItem, ModelFactory,
  NotificationProvider, OrganizationProvider, ResourceDefinition, RouterProvider, SessionProvider,
  StorageProvider, TaskProvider, TenantAdapter, TenantContext, ThemeConfig, ThemeMode,
} from '@svadmin/core';
import type { DefaultOptions, QueryClient } from '@tanstack/svelte-query';
import type { Component, Snippet } from 'svelte';
import type { ComponentRegistry } from '../component-registry.svelte.js';
import type { AdminProviderBundle } from '../types.js';
import type { UiPreferences } from '../ui-preferences.svelte.js';
import { findMenuTrailByPrefix, type AdminPageRouteLike } from './admin-route-helpers.js';
import { evaluateSyncAccess, extractMenuSyncAccess, type CustomRouteAccessConfig } from './custom-route-access.js';
import type { MemberDirectoryProvider } from './account/MemberDirectory.svelte';
import type { NotificationPreferencesProvider } from './NotificationsSettings.svelte';
import type { MfaEnrollmentProvider } from './TwoFactorAuthPage.svelte';
import type { LayoutProps } from './layout-nav-helpers.svelte.js';

export interface AdminPageRoute extends AdminPageRouteLike {
  readonly path: string;
  readonly component: Component<{ route: string; params: Record<string, string | undefined> }>;
  readonly title?: string;
  /**
   * 直接 URL 的权限。省略时继承同路径菜单的 `meta.resource` / `meta.action`。
   * `false` 保持公开，即使菜单项受保护；也可传入 `useAccess()` 权限键。
   */
  readonly access?: CustomRouteAccessConfig | string | readonly string[] | false;
  /** 设为 `false` 时隐藏全局侧栏/顶栏/页脚等外壳，仅保留裸视口。 */
  readonly layout?: boolean;
}

export type AdminLayoutPassthroughProps = Pick<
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
  | 'menuDataRender'
  | 'menuItemRender'
  | 'subMenuItemRender'
  | 'bgLayoutImgList'
  | 'showHeader'
  | 'showMenu'
  | 'fixedHeader'
  | 'fixSiderbar'
  | 'siderWidth'
  | 'showSearch'
  | 'showThemeToggle'
  | 'headerRender'
  | 'onCollapse'
  | 'showSettingsTrigger'
  | 'showSidebarFooterControls'
  | 'onUserClick'
>;

export interface AdminAppProps extends AdminLayoutPassthroughProps {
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

export type MenuDataRenderFn = (menuData: MenuItem[]) => MenuItem[];

export interface MenuItemRenderContext {
  readonly item: MenuItem;
  readonly isActive: boolean;
  readonly collapsed: boolean;
}

export type MenuItemRenderSnippet = Snippet<[MenuItemRenderContext]>;
export type SubMenuItemRenderSnippet = Snippet<[MenuItemRenderContext]>;

/** 创建带缓存的按需模块加载器，避免重复动态 import。 */
export function createOnceModuleLoader<T>(load: () => Promise<T>): () => Promise<T> {
  let cached: Promise<T> | null = null;
  return () => {
    cached ??= load();
    return cached;
  };
}

/** 仅依据 useAccess() 同步权限映射递归过滤菜单树（无需 AccessControlProvider 异步校验时使用）。 */
export function filterSyncAccessibleMenuTree(
  items: readonly MenuItem[],
  accessMap?: AccessMap | null,
  skipHidden = false,
): MenuItem[] {
  const result: MenuItem[] = [];
  for (const item of items) {
    if (skipHidden && item.meta?.hidden) continue;
    const syncRequirement = extractMenuSyncAccess(item);
    if (syncRequirement && !evaluateSyncAccess(accessMap ?? undefined, syncRequirement)) {
      continue;
    }
    if (item.children?.length) {
      const visibleChildren = filterSyncAccessibleMenuTree(item.children, accessMap, skipHidden);
      if (visibleChildren.length > 0 || item.href) {
        result.push({ ...item, children: visibleChildren });
      }
    } else {
      result.push(item);
    }
  }
  return result;
}

/** 解析独立系统错误页状态码。 */
export function resolveStandaloneErrorStatus(
  route: string,
  params: Record<string, string | undefined>,
): '404' | '500' | undefined {
  if (
    route === '/authentication/error-404'
    || route === '/404'
    || (route === '/:resource' && params['resource'] === '404')
  ) {
    return '404';
  }
  if (
    route === '/authentication/error-500'
    || route === '/500'
    || (route === '/:resource' && params['resource'] === '500')
  ) {
    return '500';
  }
  return undefined;
}

/** 判断当前路径匹配到的菜单节点是否声明了 `meta.layout === false`。 */
export function isMatchedMenuLayoutFalse(
  menu: readonly MenuItem[] | undefined,
  path: string,
): boolean {
  if (!menu?.length) return false;
  const trailMatch = findMenuTrailByPrefix(menu, path);
  const leaf = trailMatch?.trail[trailMatch.trail.length - 1];
  return (leaf?.meta as { layout?: boolean } | undefined)?.layout === false;
}

export interface TabRouteParamsCache {
  get(path: string): Record<string, string | undefined> | undefined;
  set(path: string, params: Record<string, string | undefined>): void;
}

/** 为 Keep-Alive 后台标签页缓存最近一次路由参数，防止切走后后台视图丢失 params。 */
export function createTabRouteParamsCache(maxEntries = 32): TabRouteParamsCache {
  const cache = new Map<string, Record<string, string | undefined>>();
  const limit = Math.max(1, maxEntries);
  return {
    get(path: string) {
      return cache.get(path);
    },
    set(path: string, params: Record<string, string | undefined>) {
      if (cache.has(path)) {
        cache.delete(path);
      }
      cache.set(path, { ...params });
      while (cache.size > limit) {
        const oldest = cache.keys().next().value;
        if (oldest === undefined) break;
        cache.delete(oldest);
      }
    },
  };
}
