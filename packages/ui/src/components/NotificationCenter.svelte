<script lang="ts" module>
/* eslint-disable no-import-assign */
  import type {
    NotificationAction,
    NotificationCategory,
    NotificationTone,
    UnifiedNotificationItem,
  } from './notification-inbox.svelte.js';

  export type NotificationItem = UnifiedNotificationItem;
  export type { NotificationAction, NotificationCategory, NotificationTone };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Bell, CheckCheck } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import * as Popover from './ui/popover/index.js';
  import { captureAdminContext, formatAdminTime } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import { useOptionalNotificationInbox } from './notification-inbox.svelte.js';
  import { componentText } from './component-messages.js';
  import { resolveLocalizedText, resolveNotificationCategoryLabel } from './layout-nav-helpers.svelte.js';
  import { cn } from '../utils.js';

  const i18n = useTranslation();
  const config = useComponentConfig();
  const adminContext = (() => {
    try { return captureAdminContext(); } catch { return undefined; }
  })();

  interface Props {
    items?: NotificationItem[] | undefined;
    title?: string | undefined;
    emptyText?: string | undefined;
    markAllText?: string | undefined;
    unreadCount?: number | undefined;
    showFilters?: boolean | undefined;
    showTabBadges?: boolean | undefined;
    categories?: string[] | undefined;
    category?: string | undefined;
    allLabel?: string | undefined;
    loading?: boolean | undefined;
    hasMore?: boolean | undefined;
    loadingMore?: boolean | undefined;
    loadMore?: (() => void | Promise<void>) | undefined;
    loadMoreText?: string | undefined;
    open?: boolean | undefined;
    showDrawerButton?: boolean | undefined;
    onopendrawer?: (() => void) | undefined;
    children?: Snippet | undefined;
    onread?: ((item: NotificationItem) => void | Promise<void>) | undefined;
    onreadall?: (() => void | Promise<void>) | undefined;
    onclear?: (() => void | Promise<void>) | undefined;
    clearText?: string | undefined;
    onopen?: ((item: NotificationItem) => void | Promise<void>) | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Notification'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Notification'>> | undefined;
    style?: string | undefined;
    class?: string | undefined;
  }

  let {
    items: itemsProp,
    title,
    emptyText,
    markAllText,
    unreadCount,
    showFilters = false,
    showTabBadges = false,
    categories,
    category = $bindable('all'),
    allLabel,
    loading = false,
    hasMore = false,
    loadingMore = false,
    loadMore,
    loadMoreText,
    open = $bindable(false),
    showDrawerButton = false,
    onopendrawer,
    children,
    onread,
    onreadall,
    onclear,
    clearText,
    onopen,
    classNames,
    styles,
    style,
    class: className = '',
  }: Props = $props();

  const sharedInbox = useOptionalNotificationInbox();
  const items = $derived<NotificationItem[]>(
    itemsProp ?? ((sharedInbox?.items ?? []) as NotificationItem[]),
  );
  const resolvedTitle = $derived(title ?? i18n.t('notificationCenter.title'));
  const resolvedEmptyText = $derived(emptyText ?? i18n.t('notificationCenter.empty'));
  const resolvedMarkAllText = $derived(markAllText ?? i18n.t('notificationCenter.markAllRead'));
  const resolvedClearText = $derived(clearText ?? componentText(i18n, i18n.locale, 'notificationCenter.clear'));
  const resolvedLoadMoreText = $derived(
    loadMoreText ?? resolveLocalizedText(i18n, 'common.loadMore', 'Load more', '加载更多'),
  );
  const resolvedAllLabel = $derived(allLabel ?? i18n.t('common.all'));

  const resolvedUnread = $derived(unreadCount ?? items.filter((item) => !item.read).length);
  const resolvedCategories = $derived(
    categories ?? [...new Set(items.map((item) => item.category).filter((value): value is string => Boolean(value)))],
  );
  const categoryUnreadCounts = $derived.by(() => {
    const map: Record<string, number> = {};
    for (const item of items) {
      if (!item.read && item.category) {
        map[item.category] = (map[item.category] ?? 0) + 1;
      }
    }
    return map;
  });
  const activeCategory = $derived(
    category === 'all' || resolvedCategories.includes(category) ? category : 'all',
  );
  const visibleItems = $derived(
    activeCategory === 'all' ? items : items.filter((item) => item.category === activeCategory),
  );

  function itemTone(item: NotificationItem): NotificationTone {
    return item.tone ?? item.type ?? 'neutral';
  }

  function itemTimestamp(item: NotificationItem): string | Date | undefined {
    return item.createdAt ?? item.time;
  }

  function categoryDisplayLabel(value: string): string {
    return resolveNotificationCategoryLabel(i18n, value);
  }

  function formatTime(value: string | Date | undefined): string {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return formatAdminTime(date, { dateStyle: 'medium', seconds: false, locale: i18n.locale });
  }

  async function read(item: NotificationItem): Promise<void> {
    if (!item.read) {
      sharedInbox?.markRead(item.id);
      await onread?.(item);
    }
  }

  async function activate(item: NotificationItem): Promise<void> {
    await read(item);
    await onopen?.(item);
    open = false;
    sharedInbox?.setCenterOpen(false);
    if (item.href && !onopen) {
      if (item.href.startsWith('http://') || item.href.startsWith('https://')) {
        if (typeof window !== 'undefined') window.open(item.href, '_blank', 'noopener,noreferrer');
      } else if (adminContext) {
        await adminContext.navigate(item.href);
      }
    }
  }
</script>

<Popover.Root bind:open onOpenChange={(nextOpen) => sharedInbox?.setCenterOpen(nextOpen)}>
  <Popover.Trigger>
    {#snippet child({ props })}
      <span class="svadmin-notification-center__trigger-wrap" data-svadmin-component="NotificationCenter">
        <Button {...props} variant="ghost" size="icon-sm" aria-label={resolvedUnread ? i18n.t('notificationCenter.unreadAria', { title: resolvedTitle, count: resolvedUnread }) : resolvedTitle} class={className}>
          <Bell size={16} aria-hidden="true" />
          {#if resolvedUnread > 0}
            <span class="svadmin-notification-center__count" aria-hidden="true">{resolvedUnread > 99 ? '99+' : resolvedUnread}</span>
          {/if}
        </Button>
      </span>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content
    align="end"
    sideOffset={8}
    class={cn("svadmin-notification-center", resolveSemanticAnatomy({ component: 'Notification', props: { open, loading, unreadCount: resolvedUnread }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }).classes.root)}
    style={resolveSemanticAnatomy({ component: 'Notification', props: { open, loading, unreadCount: resolvedUnread }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }).styles.root}
  >
    {@const slotMap = resolveSemanticAnatomy({ component: 'Notification', props: { open, loading, unreadCount: resolvedUnread }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles })}
    <header class="svadmin-notification-center__header">
      <h2 class={slotMap.classes.title} style={slotMap.styles.title}>{resolvedTitle}</h2>
      <div class={cn("flex items-center gap-1", slotMap.classes.actions)} style={slotMap.styles.actions}>
        {#if resolvedUnread > 0 && (onreadall || sharedInbox)}
          <Button variant="ghost" size="sm" onclick={() => { sharedInbox?.markAllRead(); return onreadall?.(); }}>
            <CheckCheck size={14} aria-hidden="true" />
            {resolvedMarkAllText}
          </Button>
        {/if}
        {#if items.some((i) => i.read) && (onclear || sharedInbox)}
          <Button variant="ghost" size="sm" data-notification-clear onclick={() => { sharedInbox?.clearRead(); return onclear?.(); }}>
            {resolvedClearText}
          </Button>
        {/if}
      </div>
    </header>
    {#if showFilters && resolvedCategories.length > 0}
      <div class="svadmin-notification-center__filters" role="tablist" aria-label={i18n.t('notificationCenter.categoriesAria')}>
        <button
          type="button"
          role="tab"
          class="svadmin-notification-center__filter"
          aria-selected={activeCategory === 'all'}
          onclick={() => {
            category = 'all';
            sharedInbox?.setActiveCategory('all');
          }}
        >
          {resolvedAllLabel}{#if showTabBadges && resolvedUnread > 0}&nbsp;<span class="svadmin-notification-center__tab-badge">{resolvedUnread}</span>{/if}
        </button>
        {#each resolvedCategories as value (value)}
          {@const catUnread = categoryUnreadCounts[value] ?? 0}
          <button
            type="button"
            role="tab"
            class="svadmin-notification-center__filter"
            aria-selected={activeCategory === value}
            onclick={() => {
              category = value;
              sharedInbox?.setActiveCategory(value);
            }}
          >
            {categoryDisplayLabel(value)}{#if showTabBadges && catUnread > 0}&nbsp;<span class="svadmin-notification-center__tab-badge">{catUnread}</span>{/if}
          </button>
        {/each}
      </div>
    {/if}
    <div class="svadmin-notification-center__body" aria-busy={loading}>
      {#if loading}
        <p class="svadmin-notification-center__state">{i18n.t('common.loading')}</p>
      {:else if visibleItems.length === 0}
        <p class="svadmin-notification-center__state">{resolvedEmptyText}</p>
      {:else}
        <ul class="svadmin-notification-center__list">
          {#each visibleItems as item (item.id)}
            {@const timestamp = itemTimestamp(item)}
            <li>
              <button
                type="button"
                class={cn('svadmin-notification-center__item', !item.read && 'is-unread')}
                data-tone={itemTone(item)}
                title={item.description ? `${item.title}\n${item.description}` : item.title}
                onclick={() => activate(item)}
              >
                <span class="svadmin-notification-center__dot" aria-hidden="true"></span>
                <span class="svadmin-notification-center__content">
                  <span class="svadmin-notification-center__item-title">{item.title}</span>
                  {#if item.description}<span class="svadmin-notification-center__description">{item.description}</span>{/if}
                  <span class="svadmin-notification-center__meta">
                    {#if item.category}<span>{categoryDisplayLabel(item.category)}</span>{/if}
                    {#if timestamp}<time datetime={timestamp instanceof Date ? timestamp.toISOString() : timestamp}>{formatTime(timestamp)}</time>{/if}
                    {#if item.actionLabel}<span class="svadmin-notification-center__action-label">{item.actionLabel}</span>{/if}
                  </span>
                </span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      {#if hasMore && loadMore}
        <div class="svadmin-notification-center__footer">
          <Button
            variant="ghost"
            size="sm"
            class="w-full text-xs"
            data-notification-load-more
            disabled={loadingMore}
            onclick={() => void loadMore()}
          >
            {loadingMore ? i18n.t('common.loading') : resolvedLoadMoreText}
          </Button>
        </div>
      {/if}
      {#if showDrawerButton}
        <div class="svadmin-notification-center__footer">
          <Button
            variant="ghost"
            size="sm"
            class="w-full text-xs text-primary"
            onclick={() => {
              open = false;
              sharedInbox?.setDrawerOpen(true);
              onopendrawer?.();
            }}
          >
            {i18n.t('notificationCenter.openDrawer')}
          </Button>
        </div>
      {/if}
      {#if children}<div class="svadmin-notification-center__footer">{@render children()}</div>{/if}
    </div>
  </Popover.Content>
</Popover.Root>

<style>
  .svadmin-notification-center__trigger-wrap { position: relative; display: inline-flex; }
  .svadmin-notification-center__count {
    position: absolute;
    inset-block-start: -0.25rem;
    inset-inline-end: -0.25rem;
    min-width: 1rem;
    height: 1rem;
    padding-inline: 0.2rem;
    border-radius: 999px;
    background: var(--destructive);
    color: var(--destructive-foreground);
    font-size: 0.625rem;
    font-weight: 700;
    line-height: 1rem;
    text-align: center;
  }
  .svadmin-notification-center {
    width: min(24rem, calc(100vw - 1rem));
    padding: 0;
    overflow: hidden;
  }
  .svadmin-notification-center__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--svadmin-space-3);
    padding: var(--svadmin-space-3) var(--svadmin-space-4);
    border-block-end: 1px solid var(--border);
  }
  .svadmin-notification-center__header h2 {
    margin: 0;
    font-size: var(--svadmin-text-body);
    font-weight: 600;
    color: var(--foreground);
  }
  .svadmin-notification-center__filters {
    display: flex;
    gap: 0.25rem;
    padding: var(--svadmin-space-2) var(--svadmin-space-3);
    border-block-end: 1px solid var(--border);
    overflow-x: auto;
  }
  .svadmin-notification-center__filter {
    flex-shrink: 0;
    border: 0;
    border-radius: 999px;
    padding: 0.1875rem 0.625rem;
    background: transparent;
    color: var(--muted-foreground);
    font: inherit;
    font-size: var(--svadmin-text-caption);
    cursor: pointer;
  }
  .svadmin-notification-center__filter[aria-selected='true'] {
    background: var(--accent);
    color: var(--foreground);
    font-weight: 600;
  }
  .svadmin-notification-center__tab-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1rem;
    padding-inline: 0.25rem;
    border-radius: 999px;
    background: var(--muted);
    color: var(--foreground);
    font-size: 0.65rem;
    font-weight: 600;
  }
  .svadmin-notification-center__body { max-height: min(28rem, 70vh); overflow: auto; }
  .svadmin-notification-center__state {
    margin: 0;
    padding: var(--svadmin-space-5);
    text-align: center;
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-label);
  }
  .svadmin-notification-center__list { margin: 0; padding: 0; list-style: none; }
  .svadmin-notification-center__item {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--svadmin-space-3);
    width: 100%;
    padding: var(--svadmin-space-3) var(--svadmin-space-4);
    border: 0;
    border-block-end: 1px solid var(--border);
    background: transparent;
    color: var(--foreground);
    text-align: start;
    cursor: pointer;
  }
  .svadmin-notification-center__item:hover,
  .svadmin-notification-center__item:focus-visible {
    background: var(--accent);
    outline: none;
  }
  .svadmin-notification-center__dot {
    width: 0.5rem;
    height: 0.5rem;
    margin-block-start: 0.35rem;
    border-radius: 999px;
    background: transparent;
  }
  .svadmin-notification-center__item.is-unread .svadmin-notification-center__dot { background: var(--primary); }
  .svadmin-notification-center__item[data-tone='success'].is-unread .svadmin-notification-center__dot { background: var(--success); }
  .svadmin-notification-center__item[data-tone='warning'].is-unread .svadmin-notification-center__dot { background: var(--warning); }
  .svadmin-notification-center__item[data-tone='danger'].is-unread .svadmin-notification-center__dot { background: var(--destructive); }
  .svadmin-notification-center__content { display: grid; gap: 0.15rem; min-width: 0; }
  .svadmin-notification-center__item-title { font-size: var(--svadmin-text-label); font-weight: 600; }
  .svadmin-notification-center__description {
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-caption);
    line-height: var(--svadmin-leading-body);
  }
  .svadmin-notification-center__meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--svadmin-space-2);
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-caption);
  }
  .svadmin-notification-center__footer { padding: var(--svadmin-space-3); border-block-start: 1px solid var(--border); }
  .svadmin-notification-center__action-label { color: var(--primary); font-weight: 500; }
</style>