import { getContext, hasContext, setContext } from 'svelte';
import type { AccessControlProvider, AccessMap, Action, AppListItem, MenuItem } from '@svadmin/core';
import type { Snippet } from 'svelte';
import type { IconComponent } from '../icons.js';
import type { ContentWidth, NavigationMode, NavigationTheme } from '../ui-preferences.svelte.js';
import { componentText } from './component-messages.js';
import { evaluateSyncAccess, extractMenuSyncAccess, resolveCustomRouteAccess, type SyncAccessRequirement } from './custom-route-access.js';
import { isBuiltinAdminRoute, resolveRouteStateForPath, type AdminPageRouteLike } from './admin-route-helpers.js';
import type { ResourceDefinition } from '@svadmin/core';
import type { MenuDataRenderFn, MenuItemRenderSnippet, SubMenuItemRenderSnippet } from './admin-app-helpers.js';
import type { CommandPaletteCustomItem, CommandPaletteRouteItem } from './CommandPalette.svelte';
import type { LayoutAvatarProps } from './Header.svelte';
import type { PageTransitionPreset } from './LayoutKeepAliveViewport.svelte';
import type { NotificationItem } from './NotificationCenter.svelte';

export interface LayoutAIAssistantProps {
  docked: boolean;
  scope: string;
  ownerScope: string;
}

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
  menuDataRender?: MenuDataRenderFn | undefined;
  menuItemRender?: MenuItemRenderSnippet | undefined;
  subMenuItemRender?: SubMenuItemRenderSnippet | undefined;
  bgLayoutImgList?: readonly LayoutBgImgItem[] | undefined;
  showHeader?: boolean;
  showMenu?: boolean;
  fixedHeader?: boolean | undefined;
  fixSiderbar?: boolean | undefined;
  siderWidth?: number | undefined;
  showSearch?: boolean | undefined;
  showThemeToggle?: boolean | undefined;
  headerRender?: Snippet<[{ title: string; collapsed: boolean }]> | false | undefined;
  collapsed?: boolean | undefined;
  defaultCollapsed?: boolean | undefined;
  onCollapse?: ((collapsed: boolean) => void) | undefined;
  navigation?: NavigationMode | undefined;
  navTheme?: NavigationTheme | undefined;
  contentWidth?: ContentWidth | undefined;
  flushHeader?: boolean | undefined;
  persistTabs?: boolean | undefined;
  canOpenTab?: ((path: string) => boolean) | undefined;
  activeTabPath?: string | undefined;
  showSettingsTrigger?: boolean;
  showSidebarFooterControls?: boolean;
  onUserClick?: (() => void) | undefined;
  class?: string;
}

export interface LayoutBgImgItem {
  readonly src: string;
  readonly left?: string | number | undefined;
  readonly right?: string | number | undefined;
  readonly top?: string | number | undefined;
  readonly bottom?: string | number | undefined;
  readonly width?: string | number | undefined;
  readonly height?: string | number | undefined;
  readonly opacity?: number | undefined;
}

export interface ShellVisibilityState {
  showHeader: boolean;
  showMenu: boolean;
}

export interface ShellVisibilityStore {
  readonly showHeader: boolean;
  readonly showMenu: boolean;
  setShowHeader(value: boolean): void;
  setShowMenu(value: boolean): void;
  reset(): void;
}

const SHELL_VISIBILITY_KEY = Symbol('svadmin-shell-visibility');

/** 创建局限于单棵 Layout 组件树的顶栏/菜单显隐状态，避免测试或 SSR 之间状态串扰。 */
export function provideShellVisibility(
  initialHeader = true,
  initialMenu = true,
): ShellVisibilityStore {
  const state = $state<ShellVisibilityState>({
    showHeader: initialHeader,
    showMenu: initialMenu,
  });
  const store: ShellVisibilityStore = {
    get showHeader() { return state.showHeader; },
    get showMenu() { return state.showMenu; },
    setShowHeader(value: boolean) { state.showHeader = value; },
    setShowMenu(value: boolean) { state.showMenu = value; },
    reset() {
      state.showHeader = true;
      state.showMenu = true;
    },
  };
  setContext(SHELL_VISIBILITY_KEY, store);
  return store;
}

export function useOptionalShellVisibility(): ShellVisibilityStore | undefined {
  try {
    return hasContext(SHELL_VISIBILITY_KEY) ? getContext<ShellVisibilityStore>(SHELL_VISIBILITY_KEY) : undefined;
  } catch {
    return undefined;
  }
}

export function formatBgImgLength(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

export function isHorizontalScrollableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      '[data-slot="table-container"], [data-slot="data-table-shell-viewport"], .svadmin-table-container, [data-slot="scroll-area-viewport"][data-orientation="horizontal"], .svadmin-grouped-table, .svadmin-top-navigation, [role="tablist"], input, textarea, select, [data-slot="slider"]',
    ),
  );
}

export function ownsLayoutEvent(event: Event, layoutScope: string): boolean {
  const target = event.target instanceof Element ? event.target : document.activeElement;
  const owner = target
    ?.closest<HTMLElement>('[data-svadmin-layout-scope]')
    ?.dataset['svadminLayoutScope'];
  if (owner) return owner === layoutScope;
  return document.querySelectorAll('[data-svadmin-layout-scope]').length === 1;
}

export interface SidebarNavItem {
  path: string;
  label: string;
  Icon: IconComponent;
  group?: string;
}

export interface SidebarNavGroup {
  name: string | null;
  items: SidebarNavItem[];
}

export function matchesSearchText(candidate: string | undefined, query: string): boolean {
  return typeof candidate === 'string' && candidate.toLowerCase().includes(query);
}

export function filterCustomMenuByQuery(
  items: readonly MenuItem[],
  rawQuery: string,
  translate: (key: string) => string,
): MenuItem[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [...items];
  const filtered: MenuItem[] = [];
  for (const item of items) {
    const label = item.label ?? translate(`menu.${item.name}`);
    const selfMatches =
      matchesSearchText(label, query)
      || matchesSearchText(item.name, query)
      || matchesSearchText(item.href, query);
    if (item.children?.length) {
      const matchedChildren = filterCustomMenuByQuery(item.children, rawQuery, translate);
      if (matchedChildren.length > 0 || selfMatches) {
        filtered.push({ ...item, children: selfMatches ? item.children : matchedChildren });
      }
    } else if (selfMatches) {
      filtered.push(item);
    }
  }
  return filtered;
}

export function groupSidebarNavItems(navItems: readonly SidebarNavItem[]): SidebarNavGroup[] {
  const groups: SidebarNavGroup[] = [];
  const groupMap = new Map<string | null, SidebarNavItem[]>();
  for (const item of navItems) {
    const key = item.group ?? null;
    if (!groupMap.has(key)) {
      groupMap.set(key, []);
      groups.push({ name: key, items: groupMap.get(key) ?? [] });
    }
    (groupMap.get(key) ?? []).push(item);
  }
  return groups;
}

export function snapshotCustomMenuItems(menuItems: readonly MenuItem[]): MenuItem[] {
  return menuItems.map((menuItem) => ({
    ...menuItem,
    ...(menuItem.meta ? { meta: { ...menuItem.meta } } : {}),
    ...(menuItem.children ? { children: snapshotCustomMenuItems(menuItem.children) } : {}),
  }));
}

export async function checkSidebarAccess(
  provider: AccessControlProvider | null,
  resource: string,
  action: Action,
  meta?: Record<string, unknown>,
): Promise<boolean> {
  if (!provider) return true;
  const result = await provider.can({ resource, action, ...(meta ? { meta } : {}) });
  return Array.isArray(result) ? (result[0]?.can ?? false) : result.can;
}

async function hasVisibleMenuItemAccess(
  menuItem: MenuItem,
  provider: AccessControlProvider | null,
  accessMap: AccessMap,
  getProviderMeta: (resource: string) => Record<string, unknown> | undefined,
): Promise<boolean> {
  const syncRequirement = extractMenuSyncAccess(menuItem);
  if (syncRequirement && !evaluateSyncAccess(accessMap, syncRequirement)) {
    return false;
  }
  const resource = menuItem.meta?.resource;
  if (!resource) return true;
  try {
    return await checkSidebarAccess(provider, resource, menuItem.meta?.action ?? 'list', getProviderMeta(resource));
  } catch {
    return false;
  }
}

export async function resolveVisibleSidebarMenuItems(
  menuItems: readonly MenuItem[],
  provider: AccessControlProvider | null,
  accessMap: AccessMap,
  getProviderMeta: (resource: string) => Record<string, unknown> | undefined,
): Promise<MenuItem[]> {
  const filtered = await Promise.all(
    menuItems.map(async (menuItem): Promise<MenuItem | null> => {
      if (menuItem.meta?.hidden) return null;
      if (!(await hasVisibleMenuItemAccess(menuItem, provider, accessMap, getProviderMeta))) return null;
      if (!menuItem.children) return menuItem;
      const children = await resolveVisibleSidebarMenuItems(menuItem.children, provider, accessMap, getProviderMeta);
      if (children.length === 0 && !menuItem.href) return null;
      return { ...menuItem, children };
    }),
  );
  return filtered.filter((item): item is MenuItem => item !== null);
}

export interface TranslationLike {
  readonly locale: string;
  t(key: string, params?: Record<string, unknown>): string;
}

/** 先查 i18n.t()，宿主未注册该词条时再按语言回退。 */
export function resolveLocalizedText(
  i18n: TranslationLike,
  key: string,
  en: string,
  zh: string,
): string {
  const translated = i18n.t(key);
  if (translated && translated !== key) return translated;
  return i18n.locale.toLowerCase().startsWith('zh') ? zh : en;
}

export const STANDARD_ENTERPRISE_CATEGORIES = ['TASKS', 'ANNOUNCEMENTS', 'SECURITY_ALERTS'] as const;

export function isSecurityNotificationCategory(value: string | undefined): boolean {
  if (!value) return false;
  const upper = value.toUpperCase();
  return upper === 'SECURITY_ALERTS' || upper === 'SECURITY';
}

/** 统一本地化小写分类（notice/todo/message）与企业级分类（TASKS/ANNOUNCEMENTS/SECURITY_ALERTS）。 */
export function resolveNotificationCategoryLabel(i18n: TranslationLike, value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'tasks' || normalized === 'todo') {
    if (normalized === 'todo') {
      return resolveLocalizedText(i18n, 'notificationCenter.tabTodo', 'To-do', '待办');
    }
    return componentText(i18n, i18n.locale, 'notificationDrawer.tabTasks');
  }
  if (normalized === 'announcements' || normalized === 'notice') {
    if (normalized === 'notice') {
      return resolveLocalizedText(i18n, 'notificationCenter.tabNotice', 'Notice', '通知');
    }
    return componentText(i18n, i18n.locale, 'notificationDrawer.tabAnnouncements');
  }
  if (normalized === 'message' || normalized === 'messages') {
    return resolveLocalizedText(i18n, 'notificationCenter.tabMessage', 'Message', '消息');
  }
  if (normalized === 'security_alerts' || normalized === 'security') {
    return componentText(i18n, i18n.locale, 'notificationDrawer.tabSecurity');
  }
  return value;
}

export interface RouteTabPermissionCheckResult {
  syncAllowed: boolean;
  asyncCheck?: (() => Promise<boolean>) | undefined;
}

/** 在开启或激活路由标签前校验自定义路由与资源权限。 */
export function checkAdminRouteTabPermission(opts: {
  routePath: string;
  routeParams?: Record<string, string | undefined>;
  resources: readonly ResourceDefinition[];
  pageRoutes?: readonly AdminPageRouteLike[] | undefined;
  menu?: readonly MenuItem[] | undefined;
  accessControlProvider: AccessControlProvider | null;
  syncAccess: AccessMap;
  getProviderMeta: (resource: string) => Record<string, unknown> | undefined;
}): RouteTabPermissionCheckResult {
  const resolved = resolveRouteStateForPath(opts.routePath, opts.resources, opts.pageRoutes, opts.routeParams);
  if (isBuiltinAdminRoute(resolved.route)) {
    return { syncAllowed: true };
  }
  if (resolved.customRouteMatch) {
    const routeAccess = resolveCustomRouteAccess(
      resolved.customRouteMatch.candidate,
      resolved.path,
      opts.menu,
      resolved.customRouteMatch.params,
    );
    if (!routeAccess) return { syncAllowed: true };
    if (!evaluateSyncAccess(opts.syncAccess, routeAccess)) {
      return { syncAllowed: false };
    }
    if (opts.accessControlProvider && routeAccess.resource) {
      const provider = opts.accessControlProvider;
      const resource = routeAccess.resource;
      const action = (routeAccess.action || 'list') as Action;
      const id = routeAccess.id;
      const meta = opts.getProviderMeta(resource);
      return {
        syncAllowed: true,
        asyncCheck: async () => {
          const res = await provider.can({
            resource,
            action,
            ...(id !== undefined ? { params: { id } } : {}),
            ...(meta ? { meta } : {}),
          });
          return Array.isArray(res) ? (res[0]?.can ?? false) : res.can;
        },
      };
    }
    return { syncAllowed: true };
  }
  if (resolved.hasRouteResource && resolved.resourceName !== undefined) {
    const resName = resolved.resourceName;
    const resourceDef = opts.resources.find((r) => r.name === resName);
    if (resourceDef && !evaluateSyncAccess(opts.syncAccess, resourceDef as ResourceDefinition & SyncAccessRequirement)) {
      return { syncAllowed: false };
    }
    let action: Action = 'list';
    let requireSourceRead = false;
    if (resolved.route === '/:resource/create' || resolved.route === '/:parent/:parentId/:resource/create') {
      action = 'create';
      if (resourceDef?.canCreate === false) return { syncAllowed: false };
    } else if (resolved.route === '/:resource/edit/:id' || resolved.route === '/:resource/:id/edit' || resolved.route === '/:parent/:parentId/:resource/edit/:id') {
      action = 'edit';
      if (resourceDef?.canEdit === false) return { syncAllowed: false };
    } else if (resolved.route === '/:resource/show/:id' || resolved.route === '/:resource/:id' || resolved.route === '/:parent/:parentId/:resource/show/:id') {
      action = 'show';
      if (resourceDef?.canShow === false) return { syncAllowed: false };
    } else if (resolved.route === '/:resource/clone/:id' || resolved.route === '/:parent/:parentId/:resource/clone/:id') {
      action = 'create';
      requireSourceRead = true;
      if (resourceDef?.canCreate === false || resourceDef?.canShow === false) return { syncAllowed: false };
    }
    if (opts.accessControlProvider) {
      const provider = opts.accessControlProvider;
      const id = resolved.recordId;
      const meta = opts.getProviderMeta(resName);
      return {
        syncAllowed: true,
        asyncCheck: async () => {
          const primaryRes = await provider.can({
            resource: resName,
            action,
            ...(id !== undefined ? { params: { id } } : {}),
            ...(meta ? { meta } : {}),
          });
          const primaryOk = Array.isArray(primaryRes) ? (primaryRes[0]?.can ?? false) : primaryRes.can;
          if (!primaryOk) return false;
          if (!requireSourceRead) return true;
          const showRes = await provider.can({
            resource: resName,
            action: 'show',
            ...(id !== undefined ? { params: { id } } : {}),
            ...(meta ? { meta } : {}),
          });
          return Array.isArray(showRes) ? (showRes[0]?.can ?? false) : showRes.can;
        },
      };
    }
  }
  return { syncAllowed: true };
}
