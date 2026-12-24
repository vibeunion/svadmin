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
      <span class="svadmin-notification-center__trigger-wrap relative inline-flex" data-svadmin-component="NotificationCenter">
        <Button {...props} variant="ghost" size="icon-sm" aria-label={resolvedUnread ? i18n.t('notificationCenter.unreadAria', { title: resolvedTitle, count: resolvedUnread }) : resolvedTitle} class={className}>
          <Bell size={16} aria-hidden="true" />
          {#if resolvedUnread > 0}
            <span class="svadmin-notification-center__count absolute -top-1 -end-1 h-4 min-w-4 rounded-full bg-destructive px-[0.2rem] text-center text-[0.625rem] leading-4 font-bold text-destructive-foreground" aria-hidden="true">{resolvedUnread > 99 ? '99+' : resolvedUnread}</span>
          {/if}
        </Button>
      </span>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content
    align="end"
    sideOffset={8}
    class={cn("svadmin-notification-center w-[min(24rem,calc(100vw-1rem))] overflow-hidden p-0", resolveSemanticAnatomy({ component: 'Notification', props: { open, loading, unreadCount: resolvedUnread }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }).classes.root)}
    style={resolveSemanticAnatomy({ component: 'Notification', props: { open, loading, unreadCount: resolvedUnread }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }).styles.root}
  >
    {@const slotMap = resolveSemanticAnatomy({ component: 'Notification', props: { open, loading, unreadCount: resolvedUnread }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles })}
    <header class="svadmin-notification-center__header flex items-center justify-between gap-[var(--svadmin-space-3,0.75rem)] border-b border-border px-[var(--svadmin-space-4,1rem)] py-[var(--svadmin-space-3,0.75rem)]">
      <h2 class={cn("m-0 text-[length:var(--svadmin-text-body,0.875rem)] font-semibold text-foreground", slotMap.classes.title)} style={slotMap.styles.title}>{resolvedTitle}</h2>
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
      <div class="svadmin-notification-center__filters flex gap-1 overflow-x-auto border-b border-border px-[var(--svadmin-space-3,0.75rem)] py-[var(--svadmin-space-2,0.5rem)]" role="tablist" aria-label={i18n.t('notificationCenter.categoriesAria')}>
        <button
          type="button"
          role="tab"
          class={cn(
            'svadmin-notification-center__filter shrink-0 cursor-pointer rounded-full border-0 px-2.5 py-[0.1875rem] font-[inherit] text-[length:var(--svadmin-text-caption,0.75rem)]',
            activeCategory === 'all' ? 'bg-accent font-semibold text-foreground' : 'bg-transparent text-muted-foreground',
          )}
          aria-selected={activeCategory === 'all'}
          onclick={() => {
            category = 'all';
            sharedInbox?.setActiveCategory('all');
          }}
        >
          {resolvedAllLabel}{#if showTabBadges && resolvedUnread > 0}&nbsp;<span class="svadmin-notification-center__tab-badge inline-flex min-w-4 items-center justify-center rounded-full bg-muted px-1 text-[0.65rem] font-semibold text-foreground">{resolvedUnread}</span>{/if}
        </button>
        {#each resolvedCategories as value (value)}
          {@const catUnread = categoryUnreadCounts[value] ?? 0}
          <button
            type="button"
            role="tab"
            class={cn(
              'svadmin-notification-center__filter shrink-0 cursor-pointer rounded-full border-0 px-2.5 py-[0.1875rem] font-[inherit] text-[length:var(--svadmin-text-caption,0.75rem)]',
              activeCategory === value ? 'bg-accent font-semibold text-foreground' : 'bg-transparent text-muted-foreground',
            )}
            aria-selected={activeCategory === value}
            onclick={() => {
              category = value;
              sharedInbox?.setActiveCategory(value);
            }}
          >
            {categoryDisplayLabel(value)}{#if showTabBadges && catUnread > 0}&nbsp;<span class="svadmin-notification-center__tab-badge inline-flex min-w-4 items-center justify-center rounded-full bg-muted px-1 text-[0.65rem] font-semibold text-foreground">{catUnread}</span>{/if}
          </button>
        {/each}
      </div>
    {/if}
    <div class="svadmin-notification-center__body max-h-[min(28rem,70vh)] overflow-auto" aria-busy={loading}>
      {#if loading}
        <p class="svadmin-notification-center__state m-0 p-[var(--svadmin-space-5,1.25rem)] text-center text-[length:var(--svadmin-text-label,0.875rem)] text-muted-foreground">{i18n.t('common.loading')}</p>
      {:else if visibleItems.length === 0}
        <p class="svadmin-notification-center__state m-0 p-[var(--svadmin-space-5,1.25rem)] text-center text-[length:var(--svadmin-text-label,0.875rem)] text-muted-foreground">{resolvedEmptyText}</p>
      {:else}
        <ul class="svadmin-notification-center__list m-0 list-none p-0">
          {#each visibleItems as item (item.id)}
            {@const timestamp = itemTimestamp(item)}
            {@const tone = itemTone(item)}
            <li>
              <button
                type="button"
                class={cn(
                  'svadmin-notification-center__item grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-[var(--svadmin-space-3,0.75rem)] border-0 border-b border-border bg-transparent px-[var(--svadmin-space-4,1rem)] py-[var(--svadmin-space-3,0.75rem)] text-start text-foreground hover:bg-accent focus-visible:bg-accent focus-visible:outline-none',
                  !item.read && 'is-unread',
                )}
                data-tone={tone}
                title={item.description ? `${item.title}\n${item.description}` : item.title}
                onclick={() => activate(item)}
              >
                <span
                  class={cn(
                    'svadmin-notification-center__dot mt-[0.35rem] size-2 rounded-full',
                    item.read
                      ? 'bg-transparent'
                      : tone === 'success'
                        ? 'bg-success'
                        : tone === 'warning'
                          ? 'bg-warning'
                          : tone === 'danger'
                            ? 'bg-destructive'
                            : 'bg-primary',
                  )}
                  aria-hidden="true"
                ></span>
                <span class="svadmin-notification-center__content grid min-w-0 gap-[0.15rem]">
                  <span class="svadmin-notification-center__item-title text-[length:var(--svadmin-text-label,0.875rem)] font-semibold">{item.title}</span>
                  {#if item.description}<span class="svadmin-notification-center__description text-[length:var(--svadmin-text-caption,0.75rem)] leading-[var(--svadmin-leading-body,1.5)] text-muted-foreground">{item.description}</span>{/if}
                  <span class="svadmin-notification-center__meta flex flex-wrap gap-[var(--svadmin-space-2,0.5rem)] text-[length:var(--svadmin-text-caption,0.75rem)] text-muted-foreground">
                    {#if item.category}<span>{categoryDisplayLabel(item.category)}</span>{/if}
                    {#if timestamp}<time datetime={timestamp instanceof Date ? timestamp.toISOString() : timestamp}>{formatTime(timestamp)}</time>{/if}
                    {#if item.actionLabel}<span class="svadmin-notification-center__action-label font-medium text-primary">{item.actionLabel}</span>{/if}
                  </span>
                </span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      {#if hasMore && loadMore}
        <div class="svadmin-notification-center__footer border-t border-border p-[var(--svadmin-space-3,0.75rem)]">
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
        <div class="svadmin-notification-center__footer border-t border-border p-[var(--svadmin-space-3,0.75rem)]">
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
      {#if children}<div class="svadmin-notification-center__footer border-t border-border p-[var(--svadmin-space-3,0.75rem)]">{@render children()}</div>{/if}
    </div>
  </Popover.Content>
</Popover.Root>