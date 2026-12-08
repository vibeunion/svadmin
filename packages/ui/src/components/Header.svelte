<script lang="ts">
  import { Moon, Sun, Search, MonitorUp, Lock, Globe, User, Settings, Settings2, LogOut } from '@lucide/svelte';
  import { Button } from './ui/button';
  import TooltipButton from './TooltipButton.svelte';
  import { getResolvedTheme, toggleTheme, type Identity, type MenuItem } from '@svadmin/core';
  import { getLocaleDisplayName, isRtlLocale } from '@svadmin/core/locales/loader';
  import * as DropdownMenu from './ui/dropdown-menu/index.js';
  import { Avatar } from './ui/avatar/index.js';
  import Breadcrumbs from './Breadcrumbs.svelte';
  import NotificationCenter, { type NotificationItem } from './NotificationCenter.svelte';
  import FullscreenButton from './FullscreenButton.svelte';
  import { useTranslation } from '@svadmin/core/i18n';

  import { getComponentRegistry } from '../component-registry.svelte.js';

  const i18n = useTranslation();

  let {
    showThemeToggle = false,
    showThemeSettings = true,
    showFullscreen = false,
    showNotifications = true,
    notificationItems = [],
    notificationUnreadCount,
    onnotificationread,
    onnotificationreadall,
    onnotificationopen,
    showBreadcrumbs = true,
    showSearch = true,
    onSearchClick,
    children,
    /** Slot for additional actions on the right side of the header */
    rightActions,
    siteUrl,
    menu,
    showLock = false,
    onlock,
    showLocaleSwitcher = true,
    identity = null,
    onLogout,
    onNavigate,
  }: {
    showThemeToggle?: boolean;
    showThemeSettings?: boolean;
    showFullscreen?: boolean;
    showNotifications?: boolean;
    notificationItems?: NotificationItem[];
    notificationUnreadCount?: number;
    onnotificationread?: (item: NotificationItem) => void | Promise<void>;
    onnotificationreadall?: () => void | Promise<void>;
    onnotificationopen?: (item: NotificationItem) => void | Promise<void>;
    showBreadcrumbs?: boolean;
    showSearch?: boolean;
    onSearchClick?: () => void;
    children?: import('svelte').Snippet;
    rightActions?: import('svelte').Snippet;
    siteUrl?: string;
    menu?: MenuItem[];
    showLock?: boolean;
    onlock?: () => void;
    showLocaleSwitcher?: boolean;
    identity?: Identity | null;
    onLogout?: () => void;
    onNavigate?: (path: string) => void;
  } = $props();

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

  // 主题设置抽屉仅在用户首次点击触发按钮时按需加载，避免首屏携带整套主题导出与滑块/抽屉依赖。
  let themeSettingsOpen = $state(false);
  let themeSettingsModule = $state.raw<Promise<typeof import('./ThemeSettingsDrawer.svelte')> | null>(null);
  const themeSettingsTriggerLabel = $derived(i18n.t('themeSettings.triggerLabel'));

  function openThemeSettings(): void {
    themeSettingsModule ??= import('./ThemeSettingsDrawer.svelte');
    themeSettingsOpen = true;
  }
</script>

<header data-svadmin-topbar class="sticky top-0 z-30 flex w-full shrink-0 items-center justify-between border-b border-border bg-card px-4 md:px-6">
  <div class="flex items-center gap-2 sm:gap-4 min-w-0">
    {#if children}
      {@render children()}
    {/if}
    {#if showBreadcrumbs}
      {#if CustomBreadcrumbs}
        <CustomBreadcrumbs />
      {:else}
        <Breadcrumbs {menu} />
      {/if}
    {/if}
  </div>
  <div class="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
    {#if rightActions}
      {@render rightActions()}
    {/if}

    {#if siteUrl}
      <TooltipButton tooltip={i18n.t('common.goToSite') || 'Site'} href={siteUrl} target="_blank" rel="noopener noreferrer" class="svadmin-topbar-icon-btn rounded-full flex items-center justify-center">
        <MonitorUp class="h-4 w-4 text-muted-foreground transition-colors hover:text-foreground" />
      </TooltipButton>
    {/if}

    {#if CustomNotificationPanel}
      <CustomNotificationPanel />
    {:else if showNotifications}
      <NotificationCenter
        items={notificationItems}
        unreadCount={notificationUnreadCount}
        onread={onnotificationread}
        onreadall={onnotificationreadall}
        onopen={onnotificationopen}
      />
    {/if}

    {#if showLocaleSwitcher && availableLocales.length > 1}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button variant="ghost" size="icon-sm" class="svadmin-topbar-icon-btn" aria-label={i18n.t('common.switchLanguage')} title={i18n.t('common.switchLanguage')} {...props}>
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

    {#if showThemeSettings}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={themeSettingsTriggerLabel}
        title={themeSettingsTriggerLabel}
        onclick={openThemeSettings}
      >
        <Settings2 size={16} aria-hidden="true" />
      </Button>
      {#if themeSettingsModule}
        {#await themeSettingsModule then themeSettingsDrawerModule}
          <themeSettingsDrawerModule.default bind:open={themeSettingsOpen} showTrigger={false} />
        {/await}
      {/if}
    {/if}

    {#if showFullscreen}
      <FullscreenButton />
    {/if}
    {#if showLock}
      <TooltipButton tooltip={i18n.t('common.lockScreen')} onclick={() => onlock?.()} class="svadmin-topbar-icon-btn rounded-full">
        <Lock class="h-4 w-4" />
      </TooltipButton>
    {/if}

    {#if showSearch && onSearchClick}
      <Button variant="outline" size="sm" onclick={onSearchClick} aria-label={i18n.t('common.search')} class="svadmin-header-search gap-2 text-muted-foreground px-3">
        <Search class="h-3.5 w-3.5" />
        <span class="hidden sm:inline text-xs">{i18n.t('common.search')}</span>
        <kbd style="flex-shrink: 0; white-space: nowrap" class="whitespace-nowrap hidden sm:inline-flex items-center gap-0.5 rounded border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium font-mono text-muted-foreground">
          <span class="text-xs">⌘</span>K
        </kbd>
      </Button>
    {/if}
    
    {#if showThemeToggle}
      {#if CustomThemeToggle}
        <CustomThemeToggle />
      {:else}
        <TooltipButton tooltip={i18n.t('common.toggleTheme')} onclick={() => toggleTheme()} class="svadmin-topbar-icon-btn rounded-full">
          {#if getResolvedTheme() === 'dark'}
            <Moon class="h-4 w-4 transition-all" />
          {:else}
            <Sun class="h-4 w-4 transition-all" />
          {/if}
        </TooltipButton>
      {/if}
    {/if}

    {#if CustomUserMenu}
      <CustomUserMenu />
    {:else if identity}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button variant="ghost" size="icon-sm" class="rounded-full p-0" aria-label={identity.name ?? i18n.t('common.user')} {...props}>
              <Avatar
                src={(identity as Record<string, unknown>)['avatar'] as string | undefined}
                alt={identity.name ?? 'User'}
                fallback={identity.name?.charAt(0).toUpperCase() ?? 'U'}
                size="small"
              />
            </Button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end">
          <div class="px-2 py-1.5 text-sm font-semibold text-foreground">{identity.name ?? i18n.t('common.user')}</div>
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

<style>
  header[data-svadmin-topbar] {
    height: var(--svadmin-shell-topbar-h);
    min-height: var(--svadmin-shell-topbar-h);
    padding-block: 0;
    padding-inline: max(1rem, env(safe-area-inset-left, 0px)) max(1rem, env(safe-area-inset-right, 0px));
  }

  @media (min-width: 768px) {
    header[data-svadmin-topbar] {
      padding-inline: max(1.5rem, env(safe-area-inset-left, 0px)) max(1.5rem, env(safe-area-inset-right, 0px));
    }
  }

  header[data-svadmin-topbar] > div:first-child {
    min-width: 0;
  }

  header[data-svadmin-topbar] :global(.svadmin-breadcrumbs--spaced) {
    margin-bottom: 0;
  }
</style>
