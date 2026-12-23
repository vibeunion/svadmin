<script lang="ts" module>
/* eslint-disable no-import-assign */
  import type { Snippet } from 'svelte';
  import type {
    NotificationAction as UnifiedNotificationAction,
    NotificationCategory,
    UnifiedNotificationItem,
  } from './notification-inbox.svelte.js';

  export type { NotificationCategory };
  export type NotificationAction = UnifiedNotificationAction<NotificationItem>;
  export interface NotificationItem extends UnifiedNotificationItem {
    category?: NotificationCategory | string | undefined;
    read?: boolean | undefined;
    createdAt?: string | Date | undefined;
    actions?: NotificationAction[] | undefined;
  }
  export interface NotificationDrawerProps {
    open?: boolean;
    items?: NotificationItem[];
    dndEnabled?: boolean;
    hasMore?: boolean;
    loadingMore?: boolean;
    loadMore?: () => void | Promise<void>;
    loadMoreText?: string;
    class?: string;
    onClose?: () => void | Promise<void>;
    onItemClick?: (item: NotificationItem) => void | Promise<void>;
    onMarkAllRead?: () => void | Promise<void>;
    onClearRead?: () => void | Promise<void>;
    onToggleDnd?: (enabled: boolean) => void | Promise<void>;
    onAction?: (actionId: string, item: NotificationItem) => void | Promise<void>;
    onError?: (error: unknown) => void;
    customItem?: Snippet<[{ item: NotificationItem; index: number }]>;
  }
</script>

<script lang="ts">
  import { captureAdminContext, formatAdminTime } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Sheet } from './ui/sheet/index.js';
  import { useOptionalNotificationInbox } from './notification-inbox.svelte.js';
  import { componentText } from './component-messages.js';
  import {
    isSecurityNotificationCategory,
    resolveLocalizedText,
    resolveNotificationCategoryLabel,
    STANDARD_ENTERPRISE_CATEGORIES,
  } from './layout-nav-helpers.svelte.js';

  const i18n = useTranslation();
  const adminContext = (() => {
    try { return captureAdminContext(); } catch { return undefined; }
  })();

  let {
    open = $bindable(false), items = $bindable([]), dndEnabled = $bindable(false),
    hasMore = false, loadingMore = false, loadMore, loadMoreText,
    class: className = '', onClose, onItemClick, onMarkAllRead, onClearRead,
    onToggleDnd, onAction, onError, customItem,
  }: NotificationDrawerProps = $props();

  const resolvedLoadMoreText = $derived(
    loadMoreText ?? resolveLocalizedText(i18n, 'common.loadMore', 'Load more', '加载更多'),
  );

  const sharedInbox = useOptionalNotificationInbox();
  const effectiveOpen = $derived(open || (sharedInbox?.drawerOpen ?? false));
  const effectiveDnd = $derived(dndEnabled || (sharedInbox?.dndEnabled ?? false));
  const effectiveItems = $derived<NotificationItem[]>(
    items.length > 0 ? items : ((sharedInbox?.items ?? []) as NotificationItem[]),
  );

  type Filter = string;
  let seenCategories = $state<string[]>([]);
  const activeItemCategories = $derived.by(() => {
    const unique: string[] = [];
    for (const item of effectiveItems) {
      if (item.category && !unique.includes(item.category)) {
        unique.push(item.category);
      }
    }
    return unique;
  });

  $effect(() => {
    const current = activeItemCategories;
    if (current.length === 0) return;
    const missing = current.filter((cat) => !seenCategories.includes(cat));
    if (missing.length > 0) {
      seenCategories = [...seenCategories, ...missing];
    }
  });

  // 动态对齐当前存在通知的分类与标准企业分类，确保点击抽屉分类标签始终命中真实条目。
  const dynamicCategoryKeys = $derived.by(() => {
    const activeSet = new Set(seenCategories);
    const hasEnterprise = seenCategories.some((cat) =>
      (STANDARD_ENTERPRISE_CATEGORIES as readonly string[]).includes(cat),
    );
    const keys: string[] = [];
    if (seenCategories.length === 0 || hasEnterprise) {
      for (const std of STANDARD_ENTERPRISE_CATEGORIES) {
        keys.push(std);
      }
    }
    for (const cat of activeSet) {
      if (!keys.includes(cat)) {
        keys.push(cat);
      }
    }
    return keys;
  });

  const categories = $derived<{ key: Filter; label: string }[]>([
    { key: 'ALL', label: componentText(i18n, i18n.locale, 'notificationDrawer.tabAll') },
    { key: 'UNREAD', label: componentText(i18n, i18n.locale, 'notificationDrawer.tabUnread') },
    ...dynamicCategoryKeys.map((key) => ({
      key,
      label: resolveNotificationCategoryLabel(i18n, key),
    })),
  ]);
  let activeTab = $state<Filter>('ALL');
  let unreadOnly = $state(false);
  $effect(() => {
    if (activeTab !== 'ALL' && activeTab !== 'UNREAD' && !dynamicCategoryKeys.includes(activeTab)) {
      activeTab = 'ALL';
    }
  });
  let pendingOperation = $state<string | null>(null);
  let errorMessage = $state('');
  const filteredItems = $derived(
    effectiveItems.filter(
      (item) =>
        (activeTab === 'ALL' || (activeTab === 'UNREAD' ? !item.read : item.category === activeTab))
        && (!unreadOnly || !item.read),
    ),
  );
  const unreadCounts = $derived.by(() => {
    const counts: Record<string, number> = { ALL: 0, UNREAD: 0 };
    for (const key of dynamicCategoryKeys) {
      counts[key] = 0;
    }
    for (const item of effectiveItems) {
      if (!item.read) {
        counts['ALL'] = (counts['ALL'] ?? 0) + 1;
        counts['UNREAD'] = (counts['UNREAD'] ?? 0) + 1;
        if (item.category) {
          counts[item.category] = (counts[item.category] ?? 0) + 1;
        }
      }
    }
    return counts;
  });

  function formatTimestamp(item: NotificationItem): string {
    const raw = item.createdAt ?? item.time;
    if (!raw) return '';
    if (raw instanceof Date) {
      return formatAdminTime(raw, { dateStyle: 'medium', seconds: false, locale: i18n.locale });
    }
    return raw;
  }

  function itemTone(item: NotificationItem): string {
    return item.tone ?? item.type ?? 'neutral';
  }

  function reportError(error: unknown) {
    errorMessage = error instanceof Error ? error.message : componentText(i18n, i18n.locale, 'notificationDrawer.operationFailed');
    try { void Promise.resolve(onError?.(error)).catch(() => {}); } catch { /* 错误观察者不能打断组件恢复。 */ }
  }
  async function runOperation(key: string, operation: () => void | Promise<void>) {
    if (pendingOperation) return;
    pendingOperation = key;
    errorMessage = '';
    try { await operation(); } catch (error) { reportError(error); }
    finally { pendingOperation = null; }
  }
  function handleMarkAllAsRead() {
    return runOperation('mark-all', async () => {
      const ids = new Set(effectiveItems.map(item => item.id));
      await onMarkAllRead?.();
      sharedInbox?.markAllRead();
      if (items.length > 0) items = items.map(item => ids.has(item.id) ? { ...item, read: true } : item);
    });
  }
  function handleClearRead() {
    return runOperation('clear-read', async () => {
      const ids = new Set(effectiveItems.filter(item => item.read).map(item => item.id));
      await onClearRead?.();
      sharedInbox?.clearRead();
      if (items.length > 0) items = items.filter(item => !ids.has(item.id));
    });
  }
  function toggleDndMode() {
    return runOperation('dnd', async () => {
      const enabled = !effectiveDnd;
      await onToggleDnd?.(enabled);
      dndEnabled = enabled;
      sharedInbox?.setDndEnabled(enabled);
    });
  }
  function markSingleRead(item: NotificationItem) {
    return runOperation(`read:${item.id}`, async () => {
      const updated = { ...item, read: true };
      await onItemClick?.(updated);
      sharedInbox?.markRead(item.id);
      // 不修改调用方传入对象，允许冻结快照和受控 props。
      if (items.length > 0) items = items.map(current => current.id === item.id ? { ...current, read: true } : current);
    });
  }
  function handleActionClick(action: NotificationAction, item: NotificationItem) {
    return runOperation(`action:${item.id}:${action.id}`, async () => {
      if (action.onClick) await action.onClick(item);
      else await onAction?.(action.id, item);
    });
  }
  function handlePrimaryHrefAction(item: NotificationItem) {
    return runOperation(`href:${item.id}`, async () => {
      await onItemClick?.({ ...item, read: true });
      sharedInbox?.markRead(item.id);
      if (items.length > 0) items = items.map(current => current.id === item.id ? { ...current, read: true } : current);
      if (item.href) {
        if (item.href.startsWith('http://') || item.href.startsWith('https://')) {
          if (typeof window !== 'undefined') window.open(item.href, '_blank', 'noopener,noreferrer');
        } else if (adminContext) {
          handleClose();
          await adminContext.navigate(item.href);
        }
      }
    });
  }
  function handleClose() {
    open = false;
    sharedInbox?.setDrawerOpen(false);
    try { void Promise.resolve(onClose?.()).catch(reportError); } catch (error) { reportError(error); }
  }
</script>

<Sheet
  open={effectiveOpen}
  onClose={handleClose}
  closeLabel={componentText(i18n, i18n.locale, 'notificationDrawer.closeLabel')}
  class="svadmin-notification-drawer flex w-[min(30rem,100vw)] max-w-[100vw] flex-col bg-card p-0 text-foreground {className}"
  data-svadmin-component="NotificationDrawer"
  data-dnd-enabled={effectiveDnd}
  role="dialog"
  aria-modal="true"
  aria-label={componentText(i18n, i18n.locale, 'notificationDrawer.ariaLabel')}
>
  <header class="notification-header flex items-center justify-between gap-4 border-b border-border py-4" style="padding-inline: 1rem 3rem;">
    <div>
      <h2 class="m-0 text-[length:var(--svadmin-text-section)] font-medium">{componentText(i18n, i18n.locale, 'notificationDrawer.title')}</h2>
      <p class="m-0 mt-1 text-[length:var(--svadmin-text-caption)] text-muted-foreground">{componentText(i18n, i18n.locale, (unreadCounts['ALL'] ?? 0) === 1 ? 'notificationDrawer.unreadSingle' : 'notificationDrawer.unreadPlural').replace('{count}', String(unreadCounts['ALL'] ?? 0))}</p>
    </div>
    <button
      class="notification-dnd cursor-pointer whitespace-nowrap rounded-[2px] border border-border bg-background px-2 py-1.5 text-[length:var(--svadmin-text-caption)] text-muted-foreground transition-colors aria-pressed:bg-accent aria-pressed:text-primary focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)] disabled:cursor-default disabled:opacity-50"
      type="button"
      aria-pressed={effectiveDnd}
      disabled={pendingOperation !== null}
      title={componentText(i18n, i18n.locale, 'notificationDrawer.dndTitle')}
      onclick={toggleDndMode}
    >
      {componentText(i18n, i18n.locale, effectiveDnd ? 'notificationDrawer.dndOn' : 'notificationDrawer.dndOff')}
    </button>
  </header>

  {#if effectiveDnd}
    <p class="notification-quiet-status m-0 bg-muted px-4 py-3 text-[length:var(--svadmin-text-caption)] text-muted-foreground" role="status">{componentText(i18n, i18n.locale, 'notificationDrawer.quietStatus')}</p>
  {/if}
  <nav class="notification-categories flex flex-wrap gap-1 border-b border-border p-2" aria-label={componentText(i18n, i18n.locale, 'notificationDrawer.categoriesAria')}>
    {#each categories as category (category.key)}
      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border-0 bg-transparent p-2 text-[length:var(--svadmin-text-caption)] text-muted-foreground transition-colors aria-pressed:bg-accent aria-pressed:text-primary focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)]"
        aria-pressed={activeTab === category.key}
        onclick={() => (activeTab = category.key)}
      >
        {category.label}
        {#if (unreadCounts[category.key] ?? 0) > 0}
          {@const securityTab = isSecurityNotificationCategory(category.key)}
          <span
            class="notification-count inline-grid min-w-4 place-items-center rounded-full bg-primary px-1 py-0.5 text-[length:var(--svadmin-text-caption)] text-primary-foreground data-[muted=true]:bg-muted data-[muted=true]:text-muted-foreground data-[security=true]:bg-destructive data-[security=true]:text-destructive-foreground"
            data-security={securityTab}
            data-muted={effectiveDnd && !securityTab}
          >
            {(unreadCounts[category.key] ?? 0) > 99 ? '99+' : unreadCounts[category.key]}
          </span>
        {/if}
      </button>
    {/each}
  </nav>
  <div class="notification-toolbar flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 text-[length:var(--svadmin-text-caption)]">
    <span class="me-auto text-muted-foreground" style="margin-inline-end: auto;">{componentText(i18n, i18n.locale, filteredItems.length === 1 ? 'notificationDrawer.itemSingle' : 'notificationDrawer.itemPlural').replace('{count}', String(filteredItems.length))}</span>
    <button
      type="button"
      class="notification-unread-toggle cursor-pointer rounded-full border border-border bg-transparent px-2 py-[0.1875rem] text-muted-foreground transition-colors aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-primary focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)]"
      data-notification-unread-only
      aria-pressed={unreadOnly}
      onclick={() => { unreadOnly = !unreadOnly; }}
    >
      {resolveLocalizedText(i18n, 'notificationDrawer.unreadOnly', 'Unread only', '仅看未读')}
    </button>
    <button
      type="button"
      class="cursor-pointer border-0 bg-transparent p-0 text-primary focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)] disabled:cursor-default disabled:opacity-50"
      disabled={pendingOperation !== null || (unreadCounts['ALL'] ?? 0) === 0}
      onclick={handleMarkAllAsRead}
    >{componentText(i18n, i18n.locale, 'notificationDrawer.markAllRead')}</button>
    <button
      type="button"
      class="cursor-pointer border-0 bg-transparent p-0 text-primary focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)] disabled:cursor-default disabled:opacity-50"
      disabled={pendingOperation !== null || !effectiveItems.some(item => item.read)}
      onclick={handleClearRead}
    >{componentText(i18n, i18n.locale, 'notificationCenter.clear')}</button>
  </div>
  {#if errorMessage}<p class="notification-error m-0 bg-card px-4 py-3 text-[length:var(--svadmin-text-label)] text-destructive" role="alert">{errorMessage}</p>{/if}
  <div class="notification-list min-h-0 flex-1 overflow-y-auto p-2" aria-busy={pendingOperation !== null}>
    {#if filteredItems.length === 0}
      <p class="notification-empty m-0 px-4 py-12 text-center text-[length:var(--svadmin-text-label)] text-muted-foreground">{componentText(i18n, i18n.locale, 'notificationDrawer.emptyCategory')}</p>
    {:else}
      {#each filteredItems as item, index (item.id)}
        {#if customItem}
          {@render customItem({ item, index })}
        {:else}
          {@const formattedTime = formatTimestamp(item)}
          {@const isSecurityItem = isSecurityNotificationCategory(item.category)}
          <article class="notification-item border-b border-border px-2 py-3" data-read={Boolean(item.read)} data-tone={itemTone(item)} data-security={isSecurityItem}>
            <button
              class="notification-item-open flex w-full cursor-pointer gap-2 rounded-[2px] border-0 bg-transparent p-1 text-start text-foreground transition-colors hover:bg-accent focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)] disabled:cursor-default disabled:opacity-50"
              type="button"
              disabled={pendingOperation !== null}
              onclick={() => markSingleRead(item)}
            >
              <span
                class="notification-dot mt-1.5 size-2 shrink-0 rounded-full bg-primary data-[muted=true]:bg-muted-foreground data-[tone=success]:bg-success data-[tone=warning]:bg-warning data-[tone=danger]:bg-destructive data-[security=true]:bg-destructive data-[read=true]:bg-transparent"
                data-read={Boolean(item.read)}
                data-tone={itemTone(item)}
                data-muted={effectiveDnd && !isSecurityItem}
                data-security={isSecurityItem}
                aria-hidden="true"
              ></span>
              <span class="notification-copy flex min-w-0 flex-1 flex-col gap-1.5 text-[length:var(--svadmin-text-label)]">
                <strong class="font-semibold">{item.title}</strong>
                {#if item.description}<span class="text-[length:var(--svadmin-text-caption)] leading-normal text-muted-foreground [overflow-wrap:anywhere]">{item.description}</span>{/if}
                {#if formattedTime}<time class="text-[length:var(--svadmin-text-caption)] leading-normal text-muted-foreground [overflow-wrap:anywhere]">{formattedTime}</time>{/if}
              </span>
              {#if item.badge}<span class="notification-badge self-start rounded-[2px] border border-border px-1 py-0.5 text-[length:var(--svadmin-text-caption)]">{item.badge}</span>{/if}
            </button>
            {#if (item.actions && item.actions.length > 0) || item.actionLabel || item.href}
              <div class="notification-actions flex flex-wrap gap-2 ps-4 pt-2">
                {#if item.actions && item.actions.length > 0}
                  {#each item.actions as action (action.id)}
                    <button
                      type="button"
                      class="cursor-pointer rounded-[2px] border border-border bg-background px-2 py-1.5 text-[length:var(--svadmin-text-caption)] text-foreground transition-colors data-[variant=primary]:border-primary data-[variant=primary]:bg-primary data-[variant=primary]:text-primary-foreground data-[variant=destructive]:border-destructive data-[variant=destructive]:text-destructive focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)] disabled:cursor-default disabled:opacity-50"
                      data-notification-action={action.id}
                      data-variant={action.variant ?? 'default'}
                      disabled={pendingOperation !== null}
                      onclick={() => handleActionClick(action, item)}
                    >
                      {pendingOperation === `action:${item.id}:${action.id}` ? componentText(i18n, i18n.locale, 'notificationDrawer.working') : action.label}
                    </button>
                  {/each}
                {/if}
                {#if item.actionLabel || item.href}
                  <button
                    type="button"
                    class="cursor-pointer rounded-[2px] border border-primary bg-primary px-2 py-1.5 text-[length:var(--svadmin-text-caption)] text-primary-foreground transition-colors focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)] disabled:cursor-default disabled:opacity-50"
                    data-notification-primary-action
                    data-variant="primary"
                    disabled={pendingOperation !== null}
                    onclick={() => handlePrimaryHrefAction(item)}
                  >
                    {item.actionLabel ?? resolveLocalizedText(i18n, 'common.view', 'View', '查看')}
                  </button>
                {/if}
              </div>
            {/if}
          </article>
        {/if}
      {/each}
    {/if}
    {#if hasMore && loadMore}
      <div class="notification-load-more border-t border-border px-4 py-3 text-center">
        <button
          type="button"
          class="w-full cursor-pointer rounded-[2px] border border-border bg-background px-3 py-2 text-[length:var(--svadmin-text-label)] text-primary transition-colors hover:enabled:bg-accent focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[var(--ring)] disabled:cursor-default disabled:opacity-50"
          data-notification-drawer-load-more
          disabled={loadingMore || pendingOperation !== null}
          onclick={() => runOperation('load-more', () => loadMore())}
        >
          {loadingMore ? componentText(i18n, i18n.locale, 'common.loading') : resolvedLoadMoreText}
        </button>
      </div>
    {/if}
  </div>
</Sheet>
