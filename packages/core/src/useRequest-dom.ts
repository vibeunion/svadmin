export interface RequestBrowserListenersConfig {
  readonly refreshOnReconnect?: boolean | undefined;
  readonly pauseWhenOffline?: boolean | undefined;
  readonly refreshOnWindowFocus?: boolean | undefined;
  readonly pollingWhenHidden?: boolean | undefined;
  readonly pollingInterval?: number | undefined;
  readonly focusTimespan?: number | undefined;
  readonly manual?: boolean | undefined;
  isUnmounted: () => boolean;
  isCancelled: () => boolean;
  isLoading: () => boolean;
  isReady: () => boolean;
  clearPolling: () => void;
  revalidate: (forceRefresh: boolean) => void;
  resumePolling: () => void;
  registerCleanup: (fn: () => void) => void;
}

export function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.onLine !== 'boolean') {
    return true;
  }
  return navigator.onLine;
}

export function sleepWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function attachRequestBrowserListeners(config: RequestBrowserListenersConfig): void {
  let lastFocusRefreshAt = 0;

  function triggerFocusRevalidate(): void {
    if (
      config.isUnmounted()
      || config.isCancelled()
      || config.isLoading()
      || config.manual
      || !config.isReady()
    ) {
      return;
    }
    const span = config.focusTimespan ?? 5000;
    const now = Date.now();
    if (span > 0 && now - lastFocusRefreshAt < span) {
      return;
    }
    lastFocusRefreshAt = now;
    config.revalidate(false);
  }

  if (config.refreshOnReconnect && typeof window !== 'undefined') {
    const onOnline = () => {
      if (
        config.isUnmounted()
        || config.isCancelled()
        || config.isLoading()
        || config.manual
        || !config.isReady()
      ) {
        return;
      }
      config.revalidate(true);
    };
    window.addEventListener('online', onOnline);
    config.registerCleanup(() => window.removeEventListener('online', onOnline));
  }

  if (config.pauseWhenOffline && typeof window !== 'undefined') {
    const onOffline = () => {
      config.clearPolling();
    };
    const onResumeOnline = () => {
      if (
        !config.isUnmounted()
        && !config.isCancelled()
        && !config.manual
        && (config.pollingInterval ?? 0) > 0
        && config.isReady()
      ) {
        config.revalidate(false);
      }
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onResumeOnline);
    config.registerCleanup(() => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onResumeOnline);
    });
  }

  if (config.refreshOnWindowFocus) {
    if (typeof window !== 'undefined') {
      const onFocus = () => triggerFocusRevalidate();
      window.addEventListener('focus', onFocus);
      config.registerCleanup(() => window.removeEventListener('focus', onFocus));
    }
    if (typeof document !== 'undefined') {
      const onFocusVisibility = () => {
        if (document.visibilityState === 'visible') {
          triggerFocusRevalidate();
        }
      };
      document.addEventListener('visibilitychange', onFocusVisibility);
      config.registerCleanup(() =>
        document.removeEventListener('visibilitychange', onFocusVisibility),
      );
    }
  }

  if (config.pollingWhenHidden === false && typeof document !== 'undefined') {
    const onVisibilityChange = () => {
      if (
        !config.isUnmounted()
        && !config.isCancelled()
        && !config.manual
        && document.visibilityState === 'visible'
        && (config.pollingInterval ?? 0) > 0
        && config.isReady()
      ) {
        config.resumePolling();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    config.registerCleanup(() =>
      document.removeEventListener('visibilitychange', onVisibilityChange),
    );
  }
}
