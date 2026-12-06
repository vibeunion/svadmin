import { getContext, hasContext, setContext } from 'svelte';

export interface SharedInboxItem {
  id: string;
  title: string;
  description?: string | undefined;
  time?: string | Date | undefined;
  createdAt?: string | undefined;
  read?: boolean | undefined;
  href?: string | undefined;
  category?: 'TASKS' | 'ANNOUNCEMENTS' | 'SECURITY_ALERTS' | string | undefined;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  badge?: string | undefined;
}

export interface NotificationInboxStore {
  readonly items: SharedInboxItem[];
  readonly unreadCount: number;
  readonly drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  setItems: (items: SharedInboxItem[]) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearRead: () => void;
}

const INBOX_KEY = Symbol('svadmin-notification-inbox');

export function createNotificationInboxStore(initialItems: SharedInboxItem[] = []): NotificationInboxStore {
  let items = $state<SharedInboxItem[]>(initialItems);
  let drawerOpen = $state(false);
  const unreadCount = $derived(items.filter((i) => !i.read).length);

  return {
    get items() { return items; },
    get unreadCount() { return unreadCount; },
    get drawerOpen() { return drawerOpen; },
    setDrawerOpen(open: boolean) { drawerOpen = open; },
    setItems(next: SharedInboxItem[]) { items = next; },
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
