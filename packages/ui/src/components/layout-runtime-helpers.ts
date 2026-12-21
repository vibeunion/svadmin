import { deriveResourceMenuItems, promoteFlatMenuItems, resolveActiveParentKeys } from './admin-route-helpers.js';
import type { UiPreferences } from '../ui-preferences.svelte.js';
import { definedOptions } from '@svadmin/core/options';
import {
  getUnsavedChanges,
  resetUnsavedChanges,
  type captureAdminContext,
  type AuthProvider,
  type Identity,
  type MenuItem,
} from '@svadmin/core';
import { createOnceModuleLoader } from './admin-app-helpers.js';
import { hasActiveMenuDescendant } from './admin-route-helpers.js';
import {
  isHorizontalScrollableTarget,
  ownsLayoutEvent,
  type LayoutProps,
  type LayoutWaterMarkProps,
} from './layout-nav-helpers.svelte.js';
import type { Tenant } from '../types.js';
import type { Snippet } from 'svelte';

export type CapturedAdminContext = ReturnType<typeof captureAdminContext>;

export type ExtendedLayoutProps = LayoutProps & {
  tenants?: Tenant[] | undefined;
  currentTenantId?: string | undefined;
  onTenantSwitch?: ((tenantId: string) => void) | undefined;
  tenantPlacement?: 'sidebar' | 'header' | 'auto' | undefined;
  devtoolsEnabled?: boolean | undefined;
};

export function createLayoutLazyModules(isDev: boolean) {
  const loadDevTools = createOnceModuleLoader(() => import('./DevTools.svelte'));
  return {
    getDevToolsModule: () => (isDev ? loadDevTools() : null),
    getCommandPaletteModule: createOnceModuleLoader(() => import('./CommandPalette.svelte')),
    getKeyboardShortcutsModule: createOnceModuleLoader(() => import('./KeyboardShortcuts.svelte')),
    getNotificationDrawerModule: createOnceModuleLoader(() => import('./NotificationDrawer.svelte')),
    getSplitRailModule: createOnceModuleLoader(() => import('./SplitNavigationRail.svelte')),
    getLayoutTabBarModule: createOnceModuleLoader(() => import('./LayoutTabBar.svelte')),
    getSheetModule: createOnceModuleLoader(() => import('./ui/sheet/index.js')),
    getWatermarkModule: createOnceModuleLoader(() => import('./Watermark.svelte')),
    getAppFooterModule: createOnceModuleLoader(() => import('./AppFooter.svelte')),
    getOverflowListModule: createOnceModuleLoader(() => import('./OverflowList.svelte')),
    getThemeSettingsDrawerModule: createOnceModuleLoader(() => import('./ThemeSettingsDrawer.svelte')),
  };
}

export function resolveActiveMixRoot(options: {
  isRootSwitchedMode: boolean;
  resolvedViewportPath: string;
  topLevelMenu: readonly MenuItem[];
  activeParentKeys: ReadonlySet<string>;
  selectedRootKey: string | null;
}): MenuItem | null {
  const { isRootSwitchedMode, resolvedViewportPath, topLevelMenu, activeParentKeys, selectedRootKey } = options;
  if (!isRootSwitchedMode) return null;
  for (const item of topLevelMenu) {
    if (hasActiveMenuDescendant(item, resolvedViewportPath, activeParentKeys)) {
      return item;
    }
  }
  if (selectedRootKey) {
    const match = topLevelMenu.find((m) => m.name === selectedRootKey);
    if (match) return match;
  }
  return topLevelMenu[0] ?? null;
}

export function resolveEffectiveSidebarMenu(options: {
  isRootSwitchedMode: boolean;
  activeMixRoot: MenuItem | null;
  hasCustomMenu: boolean;
  resolvedMenuSource: MenuItem[];
}): MenuItem[] | undefined {
  const { isRootSwitchedMode, activeMixRoot, hasCustomMenu, resolvedMenuSource } = options;
  if (isRootSwitchedMode && activeMixRoot) {
    if (activeMixRoot.children && activeMixRoot.children.length > 0) {
      return activeMixRoot.children;
    }
    return [activeMixRoot];
  }
  return hasCustomMenu ? resolvedMenuSource : undefined;
}

export function resolveLayoutTabBeforeClose(options: {
  paths: string[];
  beforeTabClose: ((paths: string[]) => boolean | Promise<boolean>) | undefined;
  activeTabPath: string | undefined;
  resolvedViewportPath: string;
  locale: string;
  translate: (key: string, params?: Record<string, string>) => string;
}): boolean | Promise<boolean> {
  const { paths, beforeTabClose, activeTabPath, resolvedViewportPath, locale, translate } = options;
  if (beforeTabClose) return beforeTabClose(paths);
  const currentTabPath = activeTabPath ?? resolvedViewportPath;
  if (!getUnsavedChanges() || !paths.includes(currentTabPath)) return true;
  if (typeof window === 'undefined' || typeof window.confirm !== 'function') return true;
  const message = translate('common.unsavedChangesPrompt', {
    defaultValue: locale.toLowerCase().startsWith('zh')
      ? '当前页面有未保存的更改，确定关闭标签页并丢弃草稿吗？'
      : 'You have unsaved changes. Close this tab and discard your edits?',
  });
  const confirmed = window.confirm(message);
  if (confirmed) resetUnsavedChanges();
  return confirmed;
}

export function formatLayoutMenuHref(
  adminContext: Pick<CapturedAdminContext, 'routerProvider' | 'formatLink'>,
  targetHref: string | undefined,
): string {
  if (!targetHref) return '#';
  return adminContext.routerProvider
    ? adminContext.formatLink(targetHref)
    : targetHref.startsWith('/')
      ? `#${targetHref}`
      : targetHref;
}

export function resolveLayoutWatermark(options: {
  waterMarkProps: LayoutWaterMarkProps | undefined;
  watermark: string | boolean | undefined;
  showWatermarkPref: boolean;
  identityName: string | undefined;
  title: string;
}): { effectiveWatermarkText: string | string[]; hasWatermark: boolean } {
  const { waterMarkProps, watermark, showWatermarkPref, identityName, title } = options;
  const effectiveWatermarkText =
    waterMarkProps?.content !== undefined
      ? waterMarkProps.content
      : typeof watermark === 'string'
        ? watermark
        : (watermark ?? showWatermarkPref)
          ? (identityName ?? title)
          : '';
  const hasWatermark =
    Boolean(waterMarkProps) ||
    (Array.isArray(effectiveWatermarkText) ? effectiveWatermarkText.length > 0 : Boolean(effectiveWatermarkText));
  return { effectiveWatermarkText, hasWatermark };
}

export function observeLayoutAuthIdentity(
  scopedAuth: AuthProvider | null | undefined,
  onReset: (loading: boolean) => void,
  onResolved: (identity: Identity | null) => void,
  onFailed: () => void,
): (() => void) | undefined {
  let cancelled = false;
  onReset(Boolean(scopedAuth));
  if (!scopedAuth) return undefined;
  scopedAuth
    .getIdentity()
    .then((id) => {
      if (!cancelled) onResolved(id);
    })
    .catch(() => {
      if (!cancelled) onFailed();
    });
  return () => {
    cancelled = true;
  };
}

export async function performLayoutLogout(
  auth: AuthProvider | null | undefined,
  navigate: (path: string) => void | Promise<void>,
): Promise<void> {
  if (!auth) return;
  try {
    const result = await auth.logout();
    if (result.success) {
      await navigate(result.redirectTo ?? '/login');
    }
  } catch {
    await navigate('/login');
  }
}

export function resolveLayoutTenantPlacement(options: {
  tenants: Tenant[] | undefined;
  contextTenant: CapturedAdminContext['tenant'];
  currentTenantId: string | undefined;
  effectiveShowHeader: boolean;
  headerRender: unknown;
  tenantPlacement: 'sidebar' | 'header' | 'auto';
  showSidebar: boolean;
  isMixWithHeader: boolean;
}) {
  const {
    tenants,
    contextTenant,
    currentTenantId,
    effectiveShowHeader,
    headerRender,
    tenantPlacement,
    showSidebar,
    isMixWithHeader,
  } = options;
  const resolvedTenants =
    tenants ??
    (Array.isArray(contextTenant?.meta?.['tenants']) ? (contextTenant.meta['tenants'] as Tenant[]) : undefined);
  const resolvedTenantId =
    currentTenantId ?? (contextTenant?.tenantId !== undefined ? String(contextTenant.tenantId) : undefined);
  const showTenantInHeader =
    Boolean(resolvedTenants?.length) &&
    effectiveShowHeader &&
    headerRender !== false &&
    (tenantPlacement === 'header' || (tenantPlacement === 'auto' && (!showSidebar || isMixWithHeader)));
  const showTenantInSidebar = Boolean(resolvedTenants?.length) && !showTenantInHeader;
  return { resolvedTenants, resolvedTenantId, showTenantInHeader, showTenantInSidebar };
}

export function buildLayoutSidebarProps(options: {
  identity: Identity | null;
  title: string;
  siderMenuType: 'sub' | 'group';
  effectiveSidebarMenu: MenuItem[] | undefined;
  rawResolvedMenuSource: MenuItem[];
  menuHeader: LayoutProps['menuHeader'];
  menuFooter: LayoutProps['menuFooter'];
  menuExtraRender: LayoutProps['menuExtraRender'];
  collapsedButtonRender: LayoutProps['collapsedButtonRender'];
  menuItemRender: LayoutProps['menuItemRender'];
  subMenuItemRender: LayoutProps['subMenuItemRender'];
  siderWidth: number | undefined;
  onUserClick: LayoutProps['onUserClick'];
  showTenantInSidebar: boolean;
  resolvedTenants: Tenant[] | undefined;
  resolvedTenantId: string | undefined;
  onTenantSwitch: ((tenantId: string) => void) | undefined;
  routeMode: 'hash' | 'path' | 'auto';
  effectiveSearchableSidebar: boolean;
  sidebarAccordion: boolean;
  menuLoading: boolean;
  showSidebarFooterControls: boolean;
  onLogout: () => Promise<void>;
}) {
  return {
    identity: options.identity,
    title: options.title,
    siderMenuType: options.siderMenuType,
    ...definedOptions({
      menu: options.effectiveSidebarMenu,
      rawMenu: options.rawResolvedMenuSource,
      menuHeader: options.menuHeader,
      menuFooter: options.menuFooter,
      menuExtraRender: options.menuExtraRender,
      collapsedButtonRender: options.collapsedButtonRender,
      menuItemRender: options.menuItemRender,
      subMenuItemRender: options.subMenuItemRender,
      menuWidth: options.siderWidth,
      onUserClick: options.onUserClick,
      tenants: options.showTenantInSidebar ? options.resolvedTenants : undefined,
      currentTenantId: options.showTenantInSidebar ? options.resolvedTenantId : undefined,
      onTenantSwitch: options.showTenantInSidebar ? options.onTenantSwitch : undefined,
    }),
    routeMode: options.routeMode,
    searchable: options.effectiveSearchableSidebar,
    accordion: options.sidebarAccordion,
    loading: options.menuLoading,
    showSidebarFooterControls: options.showSidebarFooterControls,
    onLogout: options.onLogout,
  };
}

export function buildLayoutHeaderOptionalProps(options: {
  siteUrl: LayoutProps['siteUrl'];
  rawResolvedMenuSource: MenuItem[];
  onlock: LayoutProps['onlock'];
  headerTitleRender: LayoutProps['headerTitleRender'];
  headerContentRender: LayoutProps['headerContentRender'];
  avatarProps: LayoutProps['avatarProps'];
  breadcrumbRender: LayoutProps['breadcrumbRender'];
  appList: LayoutProps['appList'];
  appListTitle: LayoutProps['appListTitle'];
  notifications: LayoutProps['notifications'];
  notificationUnreadCount: LayoutProps['notificationUnreadCount'];
  notificationHasMore: boolean;
  notificationLoadingMore: boolean;
  onnotificationloadmore: LayoutProps['onnotificationloadmore'];
  onnotificationread: LayoutProps['onnotificationread'];
  onnotificationreadall: LayoutProps['onnotificationreadall'];
  onnotificationopen: LayoutProps['onnotificationopen'];
  showTopNavigation: boolean;
  navigation: string;
  inlineTopNav: Snippet;
  showTenantInHeader: boolean;
  resolvedTenants: Tenant[] | undefined;
  resolvedTenantId: string | undefined;
  onTenantSwitch: ((tenantId: string) => void) | undefined;
}) {
  return definedOptions({
    siteUrl: options.siteUrl,
    menu: options.rawResolvedMenuSource,
    onlock: options.onlock,
    headerTitleRender: options.headerTitleRender,
    headerContentRender: options.headerContentRender,
    avatarProps: options.avatarProps,
    breadcrumbRender: options.breadcrumbRender,
    appList: options.appList,
    appListTitle: options.appListTitle,
    notificationItems: options.notifications,
    notificationUnreadCount: options.notificationUnreadCount,
    notificationHasMore: options.notificationHasMore,
    notificationLoadingMore: options.notificationLoadingMore,
    onnotificationloadmore: options.onnotificationloadmore,
    onnotificationread: options.onnotificationread,
    onnotificationreadall: options.onnotificationreadall,
    onnotificationopen: options.onnotificationopen,
    topNavigation:
      options.showTopNavigation && (options.navigation === 'top' || options.navigation === 'mix')
        ? options.inlineTopNav
        : undefined,
    tenants: options.showTenantInHeader ? options.resolvedTenants : undefined,
    currentTenantId: options.showTenantInHeader ? options.resolvedTenantId : undefined,
    onTenantSwitch: options.showTenantInHeader ? options.onTenantSwitch : undefined,
  });
}

export function dispatchLayoutAskAi(enabled: boolean, query: string, scope: string): void {
  if (!enabled || typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('svadmin:ask-ai', {
      detail: { query, scope },
    }),
  );
}

export function evaluateLayoutGlobalKeydown(e: KeyboardEvent, layoutScope: string): 'command' | 'shortcuts' | null {
  if (!ownsLayoutEvent(e, layoutScope)) return null;
  if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK')) {
    e.preventDefault();
    return 'command';
  }
  if (e.key === '?' && !(e.target instanceof Element && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName))) {
    e.preventDefault();
    return 'shortcuts';
  }
  return null;
}

export interface LayoutTouchSwipeTracker {
  startX: number;
  endX: number;
  ignored: boolean;
}

export function handleLayoutSwipeStart(
  e: TouchEvent,
  showSidebar: boolean,
  layoutScope: string,
  state: LayoutTouchSwipeTracker,
): void {
  if (!showSidebar || !ownsLayoutEvent(e, layoutScope)) return;
  state.ignored = isHorizontalScrollableTarget(e.target);
  if (state.ignored) return;
  const touch = e.touches.item(0);
  if (e.touches.length === 1 && touch) {
    state.startX = touch.clientX;
    state.endX = touch.clientX;
  }
}

export function handleLayoutSwipeMove(
  e: TouchEvent,
  showSidebar: boolean,
  layoutScope: string,
  state: LayoutTouchSwipeTracker,
): void {
  if (!showSidebar || state.ignored || !ownsLayoutEvent(e, layoutScope)) return;
  const touch = e.touches.item(0);
  if (e.touches.length === 1 && touch) {
    state.endX = touch.clientX;
  }
}

export function handleLayoutSwipeEnd(
  e: TouchEvent,
  showSidebar: boolean,
  layoutScope: string,
  state: LayoutTouchSwipeTracker,
): boolean {
  if (!showSidebar || state.ignored || !ownsLayoutEvent(e, layoutScope)) {
    state.ignored = false;
    return false;
  }
  return state.startX < 30 && state.endX - state.startX > 50;
}

export function resolveLayoutShellState(options: {
  props: Omit<ExtendedLayoutProps, 'children' | 'maximized' | 'class'>;
  prefs: UiPreferences;
  shellVisibility: { readonly showHeader: boolean; readonly showMenu: boolean };
  maximized: boolean;
  resolvedViewportPath: string;
  selectedRootKey: string | null;
  identity: Identity | null;
  adminContext: CapturedAdminContext;
  homeLabel: string;
}) {
  const {
    props: p,
    prefs,
    shellVisibility,
    maximized,
    resolvedViewportPath,
    selectedRootKey,
    identity,
    adminContext,
    homeLabel,
  } = options;
  const title = p.title ?? 'Admin';
  const effectiveSearchableSidebar = p.searchableSidebar ?? prefs.searchableSidebar;
  const baseNavigation = p.navigation ?? prefs.navigation;
  const navigation = (p.splitMenus ?? false) && baseNavigation === 'side' ? 'mix' : baseNavigation;
  const effectiveNavigationTheme = p.navTheme ?? prefs.navigationTheme;
  const effectiveContentWidth = p.contentWidth ?? prefs.contentWidth;
  const effectiveShowHeader = !maximized && (p.showHeader ?? true) && shellVisibility.showHeader;
  const effectiveShowMenu = !maximized && (p.showMenu ?? true) && shellVisibility.showMenu;
  const isSplit = effectiveShowMenu && navigation === 'split';
  const isRootSwitchedMode = navigation === 'mix' || navigation === 'split';
  const showSidebar = effectiveShowMenu && navigation !== 'top';
  const showTopNavigation = effectiveShowMenu && (navigation === 'top' || navigation === 'mix');
  const isMixWithHeader = navigation === 'mix' && effectiveShowHeader && p.headerRender !== false;
  const devtoolsEnabled = p.devtoolsEnabled ?? true;
  const devToolsExtraProps: Record<string, boolean> = devtoolsEnabled !== undefined ? { enabled: devtoolsEnabled } : {};

  const derivedResourceMenu = deriveResourceMenuItems(adminContext.resources, homeLabel);
  const baseMenuSource = p.menu !== undefined ? p.menu : derivedResourceMenu;
  const rawResolvedMenuSource = p.menuDataRender ? p.menuDataRender([...baseMenuSource]) : baseMenuSource;
  const resolvedMenuSource =
    (p.flatMenu ?? false) ? promoteFlatMenuItems(rawResolvedMenuSource) : rawResolvedMenuSource;
  const topLevelMenu = resolvedMenuSource.filter((item) => !item.meta?.hidden);
  const activeParentKeys = resolveActiveParentKeys(rawResolvedMenuSource, resolvedViewportPath);
  const effectiveHeaderActions = p.headerActions ?? p.actionsRender ?? p.rightContentRender;

  const activeMixRoot = resolveActiveMixRoot({
    isRootSwitchedMode,
    resolvedViewportPath,
    topLevelMenu,
    activeParentKeys,
    selectedRootKey,
  });
  const effectiveSidebarMenu = resolveEffectiveSidebarMenu({
    isRootSwitchedMode,
    activeMixRoot,
    hasCustomMenu: p.menu !== undefined || Boolean(p.menuDataRender),
    resolvedMenuSource,
  });

  const tabsEnabled = p.showTabs ?? prefs.showTabs;
  const footerEnabled = p.footer !== false && prefs.showFooter;
  const effectiveFixedHeader = p.fixedHeader ?? prefs.fixedHeader;
  const effectiveFixSiderbar = p.fixSiderbar ?? prefs.fixSiderbar;
  const effectiveMenuWidth = p.siderWidth ?? prefs.menuWidth;
  const unfixedLayout = !effectiveFixedHeader || !effectiveFixSiderbar;
  const watermarkState = resolveLayoutWatermark({
    waterMarkProps: p.waterMarkProps,
    watermark: p.watermark,
    showWatermarkPref: prefs.showWatermark,
    identityName: identity?.name,
    title,
  });
  const tenantState = resolveLayoutTenantPlacement({
    tenants: p.tenants,
    contextTenant: adminContext.tenant,
    currentTenantId: p.currentTenantId,
    effectiveShowHeader,
    headerRender: p.headerRender,
    tenantPlacement: p.tenantPlacement ?? 'auto',
    showSidebar,
    isMixWithHeader,
  });

  return {
    title,
    effectiveSearchableSidebar,
    navigation,
    effectiveNavigationTheme,
    effectiveContentWidth,
    effectiveShowHeader,
    isSplit,
    showSidebar,
    showTopNavigation,
    isMixWithHeader,
    devtoolsEnabled,
    devToolsExtraProps,
    rawResolvedMenuSource,
    topLevelMenu,
    activeParentKeys,
    effectiveHeaderActions,
    activeMixRoot,
    effectiveSidebarMenu,
    tabsEnabled,
    footerEnabled,
    effectiveFixedHeader,
    effectiveFixSiderbar,
    effectiveMenuWidth,
    unfixedLayout,
    effectiveWatermarkText: watermarkState.effectiveWatermarkText,
    hasWatermark: watermarkState.hasWatermark,
    tenantState,
  };
}
