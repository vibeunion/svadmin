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
  class="svadmin-notification-drawer {className}"
  data-svadmin-component="NotificationDrawer"
  data-dnd-enabled={effectiveDnd}
  role="dialog"
  aria-modal="true"
  aria-label={componentText(i18n, i18n.locale, 'notificationDrawer.ariaLabel')}
>
  <header class="notification-header">
    <div>
      <h2>{componentText(i18n, i18n.locale, 'notificationDrawer.title')}</h2>
      <p>{componentText(i18n, i18n.locale, (unreadCounts['ALL'] ?? 0) === 1 ? 'notificationDrawer.unreadSingle' : 'notificationDrawer.unreadPlural').replace('{count}', String(unreadCounts['ALL'] ?? 0))}</p>
    </div>
    <button class="notification-dnd" type="button" aria-pressed={effectiveDnd} disabled={pendingOperation !== null}
      title={componentText(i18n, i18n.locale, 'notificationDrawer.dndTitle')} onclick={toggleDndMode}>
      {componentText(i18n, i18n.locale, effectiveDnd ? 'notificationDrawer.dndOn' : 'notificationDrawer.dndOff')}
    </button>
  </header>

  {#if effectiveDnd}
    <p class="notification-quiet-status" role="status">{componentText(i18n, i18n.locale, 'notificationDrawer.quietStatus')}</p>
  {/if}
  <nav class="notification-categories" aria-label={componentText(i18n, i18n.locale, 'notificationDrawer.categoriesAria')}>
    {#each categories as category (category.key)}
      <button type="button" aria-pressed={activeTab === category.key} onclick={() => (activeTab = category.key)}>
        {category.label}
        {#if (unreadCounts[category.key] ?? 0) > 0}
          {@const securityTab = isSecurityNotificationCategory(category.key)}
          <span class="notification-count" data-security={securityTab} data-muted={effectiveDnd && !securityTab}>
            {(unreadCounts[category.key] ?? 0) > 99 ? '99+' : unreadCounts[category.key]}
          </span>
        {/if}
      </button>
    {/each}
  </nav>
  <div class="notification-toolbar">
    <span>{componentText(i18n, i18n.locale, filteredItems.length === 1 ? 'notificationDrawer.itemSingle' : 'notificationDrawer.itemPlural').replace('{count}', String(filteredItems.length))}</span>
    <button
      type="button"
      class="notification-unread-toggle"
      data-notification-unread-only
      aria-pressed={unreadOnly}
      onclick={() => { unreadOnly = !unreadOnly; }}
    >
      {resolveLocalizedText(i18n, 'notificationDrawer.unreadOnly', 'Unread only', '仅看未读')}
    </button>
    <button type="button" disabled={pendingOperation !== null || (unreadCounts['ALL'] ?? 0) === 0} onclick={handleMarkAllAsRead}>{componentText(i18n, i18n.locale, 'notificationDrawer.markAllRead')}</button>
    <button type="button" disabled={pendingOperation !== null || !effectiveItems.some(item => item.read)} onclick={handleClearRead}>{componentText(i18n, i18n.locale, 'notificationCenter.clear')}</button>
  </div>
  {#if errorMessage}<p class="notification-error" role="alert">{errorMessage}</p>{/if}
  <div class="notification-list" aria-busy={pendingOperation !== null}>
    {#if filteredItems.length === 0}
      <p class="notification-empty">{componentText(i18n, i18n.locale, 'notificationDrawer.emptyCategory')}</p>
    {:else}
      {#each filteredItems as item, index (item.id)}
        {#if customItem}
          {@render customItem({ item, index })}
        {:else}
          {@const formattedTime = formatTimestamp(item)}
          {@const isSecurityItem = isSecurityNotificationCategory(item.category)}
          <article class="notification-item" data-read={Boolean(item.read)} data-tone={itemTone(item)} data-security={isSecurityItem}>
            <button class="notification-item-open" type="button" disabled={pendingOperation !== null} onclick={() => markSingleRead(item)}>
              <span class="notification-dot" data-read={Boolean(item.read)} data-tone={itemTone(item)} data-muted={effectiveDnd && !isSecurityItem} data-security={isSecurityItem} aria-hidden="true"></span>
              <span class="notification-copy">
                <strong>{item.title}</strong>
                {#if item.description}<span>{item.description}</span>{/if}
                {#if formattedTime}<time>{formattedTime}</time>{/if}
              </span>
              {#if item.badge}<span class="notification-badge">{item.badge}</span>{/if}
            </button>
            {#if (item.actions && item.actions.length > 0) || item.actionLabel || item.href}
              <div class="notification-actions">
                {#if item.actions && item.actions.length > 0}
                  {#each item.actions as action (action.id)}
                    <button type="button" data-notification-action={action.id} data-variant={action.variant ?? 'default'} disabled={pendingOperation !== null}
                      onclick={() => handleActionClick(action, item)}>
                      {pendingOperation === `action:${item.id}:${action.id}` ? componentText(i18n, i18n.locale, 'notificationDrawer.working') : action.label}
                    </button>
                  {/each}
                {/if}
                {#if item.actionLabel || item.href}
                  <button type="button" data-notification-primary-action data-variant="primary" disabled={pendingOperation !== null}
                    onclick={() => handlePrimaryHrefAction(item)}>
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
      <div class="notification-load-more">
        <button
          type="button"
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

<style>
  :global(.svadmin-notification-drawer) {
    display: flex;
    flex-direction: column;
    width: min(30rem, 100vw);
    max-width: 100vw;
    padding: 0;
    color: var(--foreground);
    background: var(--card);
  }
  .notification-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding-block: 1rem; padding-inline: 1rem 3rem; border-bottom: 1px solid var(--border); }
  .notification-header h2 { margin: 0; font-size: var(--svadmin-text-section); font-weight: 500; }
  .notification-header p { margin: 0.25rem 0 0; color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  button { font: inherit; cursor: pointer; }
  button:disabled { cursor: default; opacity: 0.5; }
  button:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
  .notification-dnd { padding: 0.375rem 0.5rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--background); color: var(--muted-foreground); font-size: var(--svadmin-text-caption); white-space: nowrap; }
  .notification-dnd[aria-pressed='true'] { color: var(--primary); background: var(--accent); }
  .notification-categories { display: flex; flex-wrap: wrap; padding: 0.5rem; gap: 0.25rem; border-bottom: 1px solid var(--border); }
  .notification-categories > button { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.5rem; border: 0; border-radius: var(--radius); background: transparent; color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  .notification-categories > button[aria-pressed='true'] { color: var(--primary); background: var(--accent); }
  .notification-count { display: inline-grid; place-items: center; min-width: 1rem; padding: 0.125rem 0.25rem; border-radius: 1rem; background: var(--primary); color: var(--primary-foreground); font-size: var(--svadmin-text-caption); }
  .notification-count[data-muted='true'] { background: var(--muted); color: var(--muted-foreground); }
  .notification-count[data-security='true'] { background: var(--destructive); color: var(--destructive-foreground); }
  .notification-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 0.75rem; padding: 0.75rem 1rem; border-bottom: 1px solid var(--border); font-size: var(--svadmin-text-caption); }
  .notification-toolbar > span { margin-inline-end: auto; color: var(--muted-foreground); }
  .notification-toolbar > button { padding: 0; border: 0; background: transparent; color: var(--primary); }
  .notification-toolbar > button.notification-unread-toggle { padding: 0.1875rem 0.5rem; border: 1px solid var(--border); border-radius: 999px; color: var(--muted-foreground); }
  .notification-toolbar > button.notification-unread-toggle[aria-pressed='true'] { border-color: var(--primary); background: var(--accent); color: var(--primary); font-weight: 500; }
  .notification-list { flex: 1; overflow-y: auto; padding: 0.5rem; min-height: 0; }
  .notification-item { border-bottom: 1px solid var(--border); padding: 0.75rem 0.5rem; }
  .notification-item-open { display: flex; gap: 0.5rem; width: 100%; padding: 0.25rem; border: 0; text-align: start; background: transparent; color: var(--foreground); }
  .notification-item-open:hover { background: var(--accent); }
  .notification-copy { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 0.375rem; font-size: var(--svadmin-text-label); }
  .notification-copy strong { font-weight: 600; }
  .notification-copy > span, .notification-copy time { color: var(--muted-foreground); font-size: var(--svadmin-text-caption); line-height: 1.5; overflow-wrap: anywhere; }
  .notification-dot { width: 0.5rem; height: 0.5rem; margin-top: 0.375rem; border-radius: 50%; flex-shrink: 0; background: var(--primary); }
  .notification-dot[data-muted='true'] { background: var(--muted-foreground); }
  .notification-dot[data-tone='success'] { background: var(--success); }
  .notification-dot[data-tone='warning'] { background: var(--warning); }
  .notification-dot[data-tone='danger'] { background: var(--destructive); }
  .notification-dot[data-security='true'] { background: var(--destructive); }
  .notification-dot[data-read='true'] { background: transparent; }
  .notification-badge { align-self: flex-start; border: 1px solid var(--border); border-radius: var(--radius); padding: 0.125rem 0.25rem; font-size: var(--svadmin-text-caption); }
  .notification-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; padding-block: 0.5rem 0; padding-inline: 1rem 0; }
  .notification-actions button { padding: 0.375rem 0.5rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--background); color: var(--foreground); font-size: var(--svadmin-text-caption); }
  .notification-actions button[data-variant='primary'] { background: var(--primary); border-color: var(--primary); color: var(--primary-foreground); }
  .notification-actions button[data-variant='destructive'] { color: var(--destructive); border-color: var(--destructive); }
  .notification-error { margin: 0; padding: 0.75rem 1rem; color: var(--destructive); background: var(--card); font-size: var(--svadmin-text-label); }
  .notification-empty { padding: 3rem 1rem; margin: 0; color: var(--muted-foreground); text-align: center; font-size: var(--svadmin-text-label); }
  .notification-quiet-status { margin: 0; padding: 0.75rem 1rem; color: var(--muted-foreground); background: var(--muted); font-size: var(--svadmin-text-caption); }
  .notification-load-more { padding: 0.75rem 1rem; border-top: 1px solid var(--border); text-align: center; }
  .notification-load-more > button { width: 100%; padding: 0.5rem 0.75rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--background); color: var(--primary); font-size: var(--svadmin-text-label); }
  .notification-load-more > button:hover:not(:disabled) { background: var(--accent); }
</style>
