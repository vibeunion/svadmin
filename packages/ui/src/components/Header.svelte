<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { Identity } from '@svadmin/core';
  import type { AvatarShape, AvatarSize } from './ui/avatar/avatar-variants.js';

  export interface LayoutAvatarProps {
    src?: string | undefined;
    alt?: string | undefined;
    fallback?: string | undefined;
    size?: AvatarSize | undefined;
    shape?: AvatarShape | undefined;
    title?: string | undefined;
    render?: Snippet<[{ identity: Identity | null }]> | undefined;
  }
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { Moon, Sun, Search, MonitorUp, Lock, Globe, User, Settings, Settings2, LogOut, Bell, LayoutGrid } from '@lucide/svelte';
  import { Button } from './ui/button';
  import TooltipButton from './TooltipButton.svelte';
  import { getResolvedTheme, toggleTheme, type AppListItem, type MenuItem } from '@svadmin/core';
  import { getLocaleDisplayName, isRtlLocale } from '@svadmin/core/locales/loader';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import { Avatar } from './ui/avatar/index.js';
  import Breadcrumbs from './Breadcrumbs.svelte';
  import type { NotificationItem } from './NotificationCenter.svelte';
  import FullscreenButton from './FullscreenButton.svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { useOptionalNotificationInbox } from './notification-inbox.svelte.js';
  import { getPath } from '../router-state.svelte.js';
  import SvadminLogo from './SvadminLogo.svelte';
  import TenantSwitcher from './TenantSwitcher.svelte';
  import type { Tenant } from '../types.js';
  import { resolveLocalizedText } from './layout-nav-helpers.svelte.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';

  import { getComponentRegistry } from '../component-registry.svelte.js';

  const i18n = useTranslation();
  const config = useComponentConfig();
  const sharedInbox = useOptionalNotificationInbox();

  let {
    title = 'Admin',
    showThemeToggle = false,
    showThemeSettings = true,
    showFullscreen = false,
    showNotifications = true,
    notificationItems,
    notificationUnreadCount,
    notificationHasMore = false,
    notificationLoadingMore = false,
    onnotificationloadmore,
    onnotificationread,
    onnotificationreadall,
    onnotificationopen,
    showBreadcrumbs = true,
    breadcrumbRender,
    headerTitleRender,
    headerContentRender,
    showBrand = false,
    brandHref = '#/',
    fixedHeader = true,
    topNavigation,
    avatarProps,
    appList,
    appListTitle,
    showSearch = true,
    onSearchClick,
    children,
    /** Slot for additional actions on the right side of the header */
    rightActions,
    actionsRender,
    rightContentRender,
    siteUrl,
    menu,
    showLock = false,
    onlock,
    showLocaleSwitcher = true,
    identity = null,
    onLogout,
    onNavigate,
    onThemeSettingsClick,
    tenants,
    currentTenantId,
    onTenantSwitch,
    classNames,
    styles,
    style,
    class: className = '',
  }: {
    title?: string;
    showThemeToggle?: boolean;
    showThemeSettings?: boolean;
    showFullscreen?: boolean;
    showNotifications?: boolean;
    notificationItems?: NotificationItem[] | undefined;
    notificationUnreadCount?: number;
    notificationHasMore?: boolean;
    notificationLoadingMore?: boolean;
    onnotificationloadmore?: () => void | Promise<void>;
    onnotificationread?: (item: NotificationItem) => void | Promise<void>;
    onnotificationreadall?: () => void | Promise<void>;
    onnotificationopen?: (item: NotificationItem) => void | Promise<void>;
    showBreadcrumbs?: boolean;
    breadcrumbRender?: Snippet<[{ path: string }]> | false;
    headerTitleRender?: Snippet<[{ title: string }]> | string;
    headerContentRender?: Snippet;
    showBrand?: boolean;
    brandHref?: string;
    fixedHeader?: boolean;
    topNavigation?: Snippet;
    avatarProps?: LayoutAvatarProps;
    appList?: readonly AppListItem[];
    appListTitle?: string;
    showSearch?: boolean;
    onSearchClick?: () => void;
    children?: Snippet;
    rightActions?: Snippet;
    actionsRender?: Snippet;
    rightContentRender?: Snippet;
    siteUrl?: string;
    menu?: MenuItem[];
    showLock?: boolean;
    onlock?: () => void;
    showLocaleSwitcher?: boolean;
    identity?: Identity | null;
    onLogout?: () => void;
    onNavigate?: (path: string) => void;
    onThemeSettingsClick?: (() => void) | undefined;
    tenants?: Tenant[] | undefined;
    currentTenantId?: string | undefined;
    onTenantSwitch?: ((tenantId: string) => void) | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'AppShell'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'AppShell'>> | undefined;
    style?: string | undefined;
    class?: string | undefined;
  } = $props();

  const headerAnatomy = $derived(
    resolveSemanticAnatomy({
      component: 'AppShell',
      props: { fixedHeader, showBrand, showSearch, showBreadcrumbs },
      baseStyles: { header: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  const availableLocales = $derived(i18n.getAvailableLocales());

  function switchTopbarLocale(locale: string): void {
    i18n.setLocale(locale);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      document.documentElement.dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
    }
    if (typeof window !== 'undefined') {
      try { window.localStorage.setItem('svadmin-locale', locale); } catch { /* ignore */ }
    }
  }

  // Retrieve optional component overrides from registry
  const registry = getComponentRegistry();
  const CustomBreadcrumbs = registry?.Breadcrumbs;
  const CustomThemeToggle = registry?.ThemeToggle;
  const CustomUserMenu = registry?.UserMenu;
  const CustomNotificationPanel = registry?.NotificationPanel;

  const effectiveRightActions = $derived(rightActions ?? actionsRender ?? rightContentRender);
  function onceLoader<T>(load: () => Promise<T>): () => Promise<T> {
    let cached: Promise<T> | null = null;
    return () => (cached ??= load());
  }

  // 应用切换器与通知中心依赖 Popover/scroll-lock，首次交互时再按需分包加载。
  type AppListSwitcherComponent = typeof import('./AppListSwitcher.svelte').default;
  let AppListSwitcherComp = $state.raw<AppListSwitcherComponent | null>(null);
  let appListPendingOpen = $state(false);
  let appListHostEl = $state<HTMLSpanElement | null>(null);
  const loadAppListSwitcher = onceLoader(() =>
    import('./AppListSwitcher.svelte').then((module) => {
      AppListSwitcherComp = module.default;
      return module.default;
    }),
  );
  const resolvedAppListTitle = $derived(
    appListTitle ?? resolveLocalizedText(i18n, 'common.applications', 'Applications', '应用切换'),
  );

  function preloadAppListSwitcher(): void {
    void loadAppListSwitcher();
  }

  function openAppListSwitcher(): void {
    appListPendingOpen = true;
    void loadAppListSwitcher();
  }

  $effect(() => {
    if (!AppListSwitcherComp || !appListPendingOpen || !appListHostEl) return;
    appListPendingOpen = false;
    appListHostEl.querySelector<HTMLButtonElement>('[data-svadmin-app-list-trigger]')?.click();
  });

  type NotificationCenterComponent = typeof import('./NotificationCenter.svelte').default;
  let NotificationCenterComp = $state.raw<NotificationCenterComponent | null>(null);
  let notificationCenterOpen = $state(false);
  const loadNotificationCenter = onceLoader(() =>
    import('./NotificationCenter.svelte').then((module) => {
      NotificationCenterComp = module.default;
      return module.default;
    }),
  );
  const fallbackNotificationItems = $derived(notificationItems ?? sharedInbox?.items ?? []);
  const fallbackNotificationTitle = $derived(i18n.t('notificationCenter.title'));
  const fallbackNotificationUnread = $derived(
    notificationUnreadCount ?? fallbackNotificationItems.filter((item) => !item.read).length,
  );
  const fallbackNotificationAria = $derived(
    fallbackNotificationUnread
      ? i18n.t('notificationCenter.unreadAria', {
          title: fallbackNotificationTitle,
          count: fallbackNotificationUnread,
        })
      : fallbackNotificationTitle,
  );

  function preloadNotificationCenter(): void {
    void loadNotificationCenter();
  }

  function openNotificationCenter(): void {
    notificationCenterOpen = true;
    sharedInbox?.setCenterOpen(true);
    void loadNotificationCenter();
  }

  $effect(() => {
    if (sharedInbox?.centerOpen && !NotificationCenterComp) {
      notificationCenterOpen = true;
      void loadNotificationCenter();
    }
  });

  // 主题设置抽屉仅在用户首次点击触发按钮时按需加载，避免首屏携带整套主题导出与滑块/抽屉依赖。
  let themeSettingsOpen = $state(false);
  let themeSettingsModule = $state.raw<Promise<typeof import('./ThemeSettingsDrawer.svelte')> | null>(null);
  const themeSettingsTriggerLabel = $derived(i18n.t('themeSettings.triggerLabel'));

  function openThemeSettings(): void {
    if (onThemeSettingsClick) {
      onThemeSettingsClick();
      return;
    }
    themeSettingsModule ??= import('./ThemeSettingsDrawer.svelte');
    themeSettingsOpen = true;
  }
</script>

<header
  data-svadmin-topbar
  class={cn(
    `${fixedHeader ? 'sticky top-0' : 'static'} [[data-svadmin-fixed-header=false]_&]:static print:hidden in-data-[svadmin-navigation-theme=dark]:bg-sidebar in-data-[svadmin-navigation-theme=dark]:text-foreground in-data-[svadmin-navigation-theme=dark]:border-border z-30 flex h-[var(--svadmin-shell-topbar-h)] min-h-[var(--svadmin-shell-topbar-h)] w-full shrink-0 items-center justify-between gap-2 border-b border-border bg-card py-0 ps-[max(1rem,env(safe-area-inset-left,0px))] pe-[max(1rem,env(safe-area-inset-right,0px))] md:ps-[max(1.5rem,env(safe-area-inset-left,0px))] md:pe-[max(1.5rem,env(safe-area-inset-right,0px))] [&_.svadmin-breadcrumbs]:mb-0 [.layout-clean-flat_&]:border-[color-mix(in_oklch,var(--border)_82%,transparent)] [.layout-clean-flat_&]:bg-[color-mix(in_oklch,var(--card)_86%,transparent)] [.layout-clean-flat_&]:shadow-[0_1px_0_color-mix(in_oklch,var(--card)_70%,transparent)] [.layout-clean-flat[data-theme=default]_&]:border-border [.layout-clean-flat[data-theme=default]_&]:bg-[color-mix(in_oklch,var(--card)_96%,transparent)] [.layout-clean-flat[data-theme=default]_&]:shadow-none in-data-[svadmin-navigation-theme=dark]:bg-[var(--svadmin-menu-dark-bg)] in-data-[svadmin-surface-style=carded]:bg-card in-data-[svadmin-surface-style=carded]:border-b-border in-data-[svadmin-surface-style=carded]:[&_.svadmin-topbar-icon-btn]:bg-card in-data-[svadmin-surface-style=carded]:[&_.svadmin-topbar-icon-btn]:border-border in-data-[svadmin-surface-style=carded]:[&_.svadmin-topbar-icon-btn]:text-foreground in-data-[svadmin-surface-style=carded]:[&_.svadmin-topbar-icon-btn:hover]:bg-[var(--svadmin-fill-2,var(--muted))] in-data-[svadmin-surface-style=carded]:[&_.svadmin-topbar-icon-btn:hover]:border-border`,
    headerAnatomy.classes.header,
    className,
  )}
  style={joinInlineStyles(headerAnatomy.styles.header)}
>
  <div class="flex flex-1 items-center gap-1 sm:gap-4 min-w-0 overflow-hidden">
    {#if appList && appList.length > 0}
      <span bind:this={appListHostEl} class="inline-flex">
        {#if AppListSwitcherComp}
          <AppListSwitcherComp {appList} title={appListTitle} {onNavigate} />
        {:else}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
            data-svadmin-app-list-trigger
            aria-label={resolvedAppListTitle}
            title={resolvedAppListTitle}
            onmouseenter={preloadAppListSwitcher}
            onfocus={preloadAppListSwitcher}
            onclick={openAppListSwitcher}
          >
            <LayoutGrid class="h-4 w-4" aria-hidden="true" />
          </Button>
        {/if}
      </span>
    {/if}
    {#if children}
      {@render children()}
    {/if}
    {#if headerTitleRender}
      <div class="shrink-0 truncate text-sm font-semibold text-foreground" data-svadmin-header-title>
        {#if typeof headerTitleRender === 'function'}
          {@render headerTitleRender({ title })}
        {:else}
          {headerTitleRender}
        {/if}
      </div>
    {:else if showBrand}
      <a
        href={brandHref}
        data-svadmin-header-brand
        class="flex shrink-0 items-center gap-2 text-sm font-semibold text-foreground no-underline hover:opacity-90"
        title={title}
        onclick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          if (onNavigate) {
            e.preventDefault();
            onNavigate('/');
          }
        }}
      >
        <SvadminLogo />
        <span class="truncate max-w-40">{title}</span>
      </a>
    {/if}
    {#if showBreadcrumbs && breadcrumbRender !== false}
      {#if typeof breadcrumbRender === 'function'}
        <div class="max-sm:[display:none] sm:flex min-w-0" data-svadmin-header-breadcrumbs>{@render breadcrumbRender({ path: getPath() })}</div>
      {:else if CustomBreadcrumbs}
        <div class="max-sm:[display:none] sm:flex min-w-0">
          <CustomBreadcrumbs />
        </div>
      {:else}
        <div class="max-sm:[display:none] sm:flex min-w-0">
          <Breadcrumbs {menu} />
        </div>
      {/if}
    {/if}
    {#if tenants && tenants.length > 0}
      <div class="shrink-0 max-w-44" data-svadmin-header-tenant-switcher>
        <TenantSwitcher {tenants} {currentTenantId} {...(onTenantSwitch ? { onSwitch: onTenantSwitch } : {})} />
      </div>
    {/if}
  </div>
  {#if topNavigation}
    <div class="flex flex-1 items-center min-w-0 px-2" data-svadmin-header-top-nav>
      {@render topNavigation()}
    </div>
  {:else if headerContentRender}
    <div class="flex flex-1 items-center min-w-0 px-2" data-svadmin-header-content>
      {@render headerContentRender()}
    </div>
  {/if}
  <div class="ms-auto flex shrink-0 items-center gap-1 sm:gap-2">
    {#if effectiveRightActions}
      {@render effectiveRightActions()}
    {/if}

    {#if siteUrl}
      <TooltipButton tooltip={i18n.t('common.goToSite') || 'Site'} href={siteUrl} target="_blank" rel="noopener noreferrer" class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground flex items-center justify-center">
        <MonitorUp class="h-4 w-4 text-muted-foreground transition-colors hover:text-foreground" />
      </TooltipButton>
    {/if}

    {#if showSearch && onSearchClick}
      <Button variant="outline" size="sm" onclick={onSearchClick} aria-label={i18n.t('common.search')} class="svadmin-header-search gap-2 text-muted-foreground px-2 sm:px-3 [[class*=layout-clean-flat]_[data-svadmin-topbar]_&]:bg-card [[class*=layout-clean-flat]_[data-svadmin-topbar]_&]:text-muted-foreground [[class*=layout-clean-flat]_[data-svadmin-topbar]_&]:shadow-none [[class*=layout-clean-flat][data-theme=default]_[data-svadmin-topbar]_&]:min-w-0 md:[[class*=layout-clean-flat][data-theme=default]_[data-svadmin-topbar]_&]:min-w-40 [[class*=layout-clean-flat][data-theme=default]_[data-svadmin-topbar]_&]:rounded-[var(--radius)] [[class*=layout-clean-flat][data-theme=default]_[data-svadmin-topbar]_&]:border-border [[class*=layout-clean-flat][data-theme=default]_[data-svadmin-topbar]_&]:bg-muted">
        <Search class="h-3.5 w-3.5" />
        <span class="svadmin-show-sm-inline sm:inline max-sm:hidden text-xs">{i18n.t('common.search')}</span>
        <kbd class="svadmin-show-sm-inline-flex sm:inline-flex max-sm:hidden shrink-0 whitespace-nowrap items-center gap-0.5 rounded border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium font-mono text-muted-foreground">
          <span class="text-xs">⌘</span>K
        </kbd>
      </Button>
    {/if}

    {#if showLocaleSwitcher && availableLocales.length > 1}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button variant="ghost" size="icon-sm" class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground" aria-label={i18n.t('common.switchLanguage')} title={i18n.t('common.switchLanguage')} {...props}>
              <Globe class="h-4 w-4" aria-hidden="true" />
            </Button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end">
          {#each availableLocales as locale (locale)}
            <DropdownMenu.Item onclick={() => switchTopbarLocale(locale)}>
              <span class={i18n.locale === locale ? 'font-medium text-primary' : ''}>{getLocaleDisplayName(locale)}</span>
            </DropdownMenu.Item>
          {/each}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    {/if}

    {#if CustomNotificationPanel}
      <CustomNotificationPanel />
    {:else if showNotifications}
      {#if NotificationCenterComp}
        <NotificationCenterComp
          bind:open={notificationCenterOpen}
          class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          {...definedOptions({
            items: notificationItems,
            unreadCount: notificationUnreadCount,
            hasMore: notificationHasMore,
            loadingMore: notificationLoadingMore,
            loadMore: onnotificationloadmore,
            onread: onnotificationread,
            onreadall: onnotificationreadall,
            onopen: onnotificationopen,
          })}
          showFilters={true}
          showTabBadges={true}
          showDrawerButton={true}
          onopendrawer={() => sharedInbox?.setDrawerOpen(true)}
        />
      {:else}
        <span class="svadmin-notification-center__trigger-wrap relative inline-flex" data-svadmin-component="NotificationCenter">
          <Button
            variant="ghost"
            size="icon-sm"
            class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
            aria-label={fallbackNotificationAria}
            onmouseenter={preloadNotificationCenter}
            onfocus={preloadNotificationCenter}
            onclick={openNotificationCenter}
          >
            <Bell size={16} aria-hidden="true" />
            {#if fallbackNotificationUnread > 0}
              <span class="svadmin-notification-center__count absolute -top-1 -end-1 h-4 min-w-4 rounded-full bg-destructive px-[0.2rem] text-center text-[10px] leading-4 font-bold text-destructive-foreground" aria-hidden="true">
                {fallbackNotificationUnread > 99 ? '99+' : fallbackNotificationUnread}
              </span>
            {/if}
          </Button>
        </span>
      {/if}
    {/if}

    {#if showFullscreen}
      <span class="svadmin-show-sm-inline-flex sm:inline-flex max-sm:hidden">
        <FullscreenButton />
      </span>
    {/if}
    {#if showLock}
      <TooltipButton tooltip={i18n.t('common.lockScreen')} onclick={() => onlock?.()} class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground">
        <Lock class="h-4 w-4" />
      </TooltipButton>
    {/if}

    {#if showThemeToggle}
      {#if CustomThemeToggle}
        <CustomThemeToggle />
      {:else}
        <TooltipButton tooltip={i18n.t('common.toggleTheme')} onclick={() => toggleTheme()} class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground">
          {#if getResolvedTheme() === 'dark'}
            <Moon class="h-4 w-4 transition-all" />
          {:else}
            <Sun class="h-4 w-4 transition-all" />
          {/if}
        </TooltipButton>
      {/if}
    {/if}

    {#if showThemeSettings}
      <Button
        variant="ghost"
        size="icon-sm"
        class="svadmin-topbar-icon-btn size-[var(--svadmin-control-h,2rem)] rounded-full border border-transparent bg-[var(--svadmin-fill-1,var(--muted))] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
        aria-label={themeSettingsTriggerLabel}
        title={themeSettingsTriggerLabel}
        onclick={openThemeSettings}
      >
        <Settings2 size={16} aria-hidden="true" />
      </Button>
      {#if !onThemeSettingsClick && themeSettingsModule}
        {#await themeSettingsModule then themeSettingsDrawerModule}
          <themeSettingsDrawerModule.default bind:open={themeSettingsOpen} showTrigger={false} />
        {/await}
      {/if}
    {/if}

    {#if CustomUserMenu}
      <CustomUserMenu />
    {:else if avatarProps?.render}
      <div data-svadmin-header-avatar>
        {@render avatarProps.render({ identity })}
      </div>
    {:else if identity || avatarProps}
      {@const displayName = avatarProps?.title ?? identity?.name ?? i18n.t('common.user')}
      {@const avatarSrc = avatarProps?.src ?? ((identity as Record<string, unknown> | null)?.['avatar'] as string | undefined)}
      {@const avatarAlt = avatarProps?.alt ?? identity?.name ?? 'User'}
      {@const avatarFallback = avatarProps?.fallback ?? identity?.name?.charAt(0).toUpperCase() ?? 'U'}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button variant="ghost" size="icon-sm" class="rounded-full p-0" aria-label={displayName} {...props}>
              <Avatar
                {...definedOptions({ src: avatarSrc })}
                alt={avatarAlt}
                fallback={avatarFallback}
                size={avatarProps?.size ?? 'small'}
                {...definedOptions({ shape: avatarProps?.shape })}
              />
            </Button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end">
          <div class="px-2 py-1.5 text-sm font-semibold text-foreground">{displayName}</div>
          <DropdownMenu.Separator />
          {#if onNavigate}
            <DropdownMenu.Item onclick={() => onNavigate('/profile')}>
              <User class="me-2 h-3.5 w-3.5" />
              <span>{i18n.t('profile.title') !== 'profile.title' ? i18n.t('profile.title') : 'Profile'}</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item onclick={() => onNavigate('/settings')}>
              <Settings class="me-2 h-3.5 w-3.5" />
              <span>{i18n.t('settings.title')}</span>
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
          {/if}
          {#if onLogout}
            <DropdownMenu.Item onclick={() => onLogout()}>
              <LogOut class="me-2 h-3.5 w-3.5" />
              <span>{i18n.t('common.logout')}</span>
            </DropdownMenu.Item>
          {/if}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    {/if}
  </div>
</header>
