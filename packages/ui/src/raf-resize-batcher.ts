/**
 * Shared Singleton `requestAnimationFrame` ResizeObserver Batcher
 * (`@svadmin/ui` — Horizon-7 `h7-10`).
 *
 * Coalesces hundreds of component-level resize measurements (`<TypographyEllipsis>`, `<ResizeBox>`,
 * overflow cells, split panes) onto a single shared `ResizeObserver` instance and flushes all
 * dirty element callbacks inside a single `requestAnimationFrame` pass per frame, preventing
 * browser `"ResizeObserver loop completed with undelivered notifications"` warnings and O(N)
 * observer allocation spikes.
 */

export type BatchedResizeCallback = (entry: ResizeObserverEntry | null, target: Element) => void;

let sharedObserver: ResizeObserver | null = null;
const subscribers = new Map<Element, Set<BatchedResizeCallback>>();
const pendingEntries = new Map<Element, ResizeObserverEntry>();
let scheduledRafId: number | ReturnType<typeof setTimeout> | null = null;
let scheduledViaRaf = false;

function flushPendingResizeCallbacks(): void {
  scheduledRafId = null;
  if (pendingEntries.size === 0) return;
  const snapshot = Array.from(pendingEntries.entries());
  pendingEntries.clear();

  for (const [target, entry] of snapshot) {
    const callbacks = subscribers.get(target);
    if (!callbacks || callbacks.size === 0) continue;
    for (const cb of Array.from(callbacks)) {
      try {
        cb(entry, target);
      } catch {
        // Isolate individual subscriber errors so sibling observers still flush cleanly.
      }
    }
  }
}

function scheduleResizeFlush(): void {
  if (scheduledRafId !== null) return;
  if (typeof requestAnimationFrame === 'function') {
    scheduledViaRaf = true;
    scheduledRafId = requestAnimationFrame(flushPendingResizeCallbacks);
  } else {
    scheduledViaRaf = false;
    scheduledRafId = setTimeout(flushPendingResizeCallbacks, 16);
  }
}

function ensureSharedObserver(): ResizeObserver | null {
  if (sharedObserver) return sharedObserver;
  if (typeof ResizeObserver === 'undefined') return null;
  sharedObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      pendingEntries.set(entry.target, entry);
    }
    scheduleResizeFlush();
  });
  return sharedObserver;
}

/**
 * Subscribes `element` to the shared singleton `ResizeObserver` and batches callback invocations
 * onto the next animation frame. Automatically disconnects the underlying observer when the last
 * subscriber unmounts.
 */
export function observeBatchedResize(
  element: Element | null | undefined,
  callback: BatchedResizeCallback,
): () => void {
  if (!element) return () => {};
  const observer = ensureSharedObserver();
  if (!observer) return () => {};

  let set = subscribers.get(element);
  if (!set) {
    set = new Set();
    subscribers.set(element, set);
    observer.observe(element);
  }
  set.add(callback);

  return () => {
    const current = subscribers.get(element);
    if (!current) return;
    current.delete(callback);
    if (current.size === 0) {
      subscribers.delete(element);
      pendingEntries.delete(element);
      sharedObserver?.unobserve(element);
      if (subscribers.size === 0 && sharedObserver) {
        sharedObserver.disconnect();
        sharedObserver = null;
        if (scheduledRafId !== null) {
          if (scheduledViaRaf && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(scheduledRafId as number);
          } else {
            clearTimeout(scheduledRafId as ReturnType<typeof setTimeout>);
          }
          scheduledRafId = null;
        }
      }
    }
  };
}

export function getBatchedResizeObserverStats(): {
  readonly observedElementCount: number;
  readonly totalSubscriberCount: number;
  readonly hasActiveSingleton: boolean;
} {
  let totalSubscriberCount = 0;
  for (const set of subscribers.values()) {
    totalSubscriberCount += set.size;
  }
  return {
    observedElementCount: subscribers.size,
    totalSubscriberCount,
    hasActiveSingleton: sharedObserver !== null,
  };
}
