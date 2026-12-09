import { getContext, hasContext, setContext } from 'svelte';

export type NotificationTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type NotificationCategory = 'TASKS' | 'ANNOUNCEMENTS' | 'SECURITY_ALERTS';

export interface NotificationAction<TItem extends UnifiedNotificationItem = UnifiedNotificationItem> {
  id: string;
  label: string;
  variant?: 'primary' | 'destructive' | 'default' | undefined;
  onClick?: ((item: TItem) => void | Promise<void>) | undefined;
}

export interface UnifiedNotificationItem {
  id: string;
  title: string;
  description?: string | undefined;
  type?: NotificationTone | undefined;
  tone?: NotificationTone | undefined;
  category?: NotificationCategory | string | undefined;
  read?: boolean | undefined;
  createdAt?: string | Date | undefined;
  /** Compatibility alias for `createdAt`. */
  time?: string | Date | undefined;
  actionLabel?: string | undefined;
  href?: string | undefined;
  avatar?: string | undefined;
  badge?: string | undefined;
  actions?: NotificationAction[] | undefined;
  meta?: Record<string, unknown> | undefined;
}

export type SharedInboxItem = UnifiedNotificationItem;

export function normalizeNotificationItem<T extends UnifiedNotificationItem>(item: T): T {
  const tone = item.tone ?? item.type;
  const createdAt = item.createdAt ?? item.time;
  return {
    ...item,
    ...(tone !== undefined ? { tone, type: tone } : {}),
    ...(createdAt !== undefined ? { createdAt, time: createdAt } : {}),
    read: Boolean(item.read),
  };
}

export interface NotificationInboxStore {
  readonly items: SharedInboxItem[];
  readonly unreadCount: number;
  readonly drawerOpen: boolean;
  readonly centerOpen: boolean;
  readonly dndEnabled: boolean;
  readonly activeCategory: string;
  setDrawerOpen: (open: boolean) => void;
  setCenterOpen: (open: boolean) => void;
  setDndEnabled: (enabled: boolean) => void;
  setActiveCategory: (category: string) => void;
  setItems: (items: SharedInboxItem[]) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearRead: () => void;
}

const INBOX_KEY = Symbol('svadmin-notification-inbox');

export function createNotificationInboxStore(initialItems: SharedInboxItem[] = []): NotificationInboxStore {
  let items = $state<SharedInboxItem[]>(initialItems.map((item) => normalizeNotificationItem(item)));
  let drawerOpen = $state(false);
  let centerOpen = $state(false);
  let dndEnabled = $state(false);
  let activeCategory = $state('all');
  const unreadCount = $derived(items.filter((i) => !i.read).length);

  return {
    get items() { return items; },
    get unreadCount() { return unreadCount; },
    get drawerOpen() { return drawerOpen; },
    get centerOpen() { return centerOpen; },
    get dndEnabled() { return dndEnabled; },
    get activeCategory() { return activeCategory; },
    setDrawerOpen(open: boolean) {
      drawerOpen = open;
      if (open) centerOpen = false;
    },
    setCenterOpen(open: boolean) {
      centerOpen = open;
      if (open) drawerOpen = false;
    },
    setDndEnabled(enabled: boolean) { dndEnabled = enabled; },
    setActiveCategory(category: string) { activeCategory = category; },
    setItems(next: SharedInboxItem[]) { items = next.map((item) => normalizeNotificationItem(item)); },
    markRead(id: string) { items = items.map((i) => (i.id === id ? { ...i, read: true } : i)); },
    markAllRead() { items = items.map((i) => ({ ...i, read: true })); },
    clearRead() { items = items.filter((i) => !i.read); },
  };
}

export function provideNotificationInbox(initialItems: SharedInboxItem[] = []): NotificationInboxStore {
  const store = createNotificationInboxStore(initialItems);
  setContext(INBOX_KEY, store);
  return store;
}

export function useOptionalNotificationInbox(): NotificationInboxStore | undefined {
  try {
    return hasContext(INBOX_KEY) ? getContext<NotificationInboxStore>(INBOX_KEY) : undefined;
  } catch {
    return undefined;
  }
}
