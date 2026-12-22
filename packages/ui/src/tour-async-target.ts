/**
 * Horizon-14: 异步 Tour 目标等待工具。
 * 使用 MutationObserver + requestAnimationFrame 轮询，等待异步打开的抽屉、弹窗或标签页挂载目标 DOM。
 */

export type TourTargetResolver = string | (() => HTMLElement | null) | undefined | null;

function resolveTourTargetNow(target: TourTargetResolver): HTMLElement | null {
  if (!target || typeof document === 'undefined') return null;
  if (typeof target === 'function') {
    try {
      const candidate = target();
      return candidate instanceof HTMLElement ? candidate : null;
    } catch {
      return null;
    }
  }
  try {
    const el = document.querySelector(target);
    return el instanceof HTMLElement ? el : null;
  } catch {
    return null;
  }
}

/**
 * 等待 Tour 步骤目标元素出现，超时后返回 `null`。
 * 立即检查一次，随后监听 DOM 变化并配合 RAF 轮询兜底。
 */
export function waitForTourStepTarget(
  selectorOrGetter: TourTargetResolver,
  timeoutMs = 1200,
): Promise<HTMLElement | null> {
  const immediate = resolveTourTargetNow(selectorOrGetter);
  if (immediate) return Promise.resolve(immediate);
  if (!selectorOrGetter || typeof document === 'undefined' || typeof window === 'undefined') {
    return Promise.resolve(null);
  }

  const boundedTimeout = Number.isFinite(timeoutMs) ? Math.max(1, timeoutMs) : 1200;

  return new Promise<HTMLElement | null>((resolve) => {
    let settled = false;
    let observer: MutationObserver | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let rafId: number | null = null;

    const cleanup = () => {
      observer?.disconnect();
      observer = null;
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const finish = (element: HTMLElement | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(element);
    };

    const check = () => {
      if (settled) return;
      const found = resolveTourTargetNow(selectorOrGetter);
      if (found) {
        finish(found);
        return;
      }
      scheduleNext();
    };

    const scheduleNext = () => {
      if (settled) return;
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          check();
        });
      } else {
        timeoutId = setTimeout(() => {
          timeoutId = null;
          check();
        }, 16);
      }
    };

    if (typeof MutationObserver === 'function') {
      observer = new MutationObserver(() => {
        check();
      });
      const observeRoot = document.body ?? document.documentElement;
      if (observeRoot) {
        observer.observe(observeRoot, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['hidden', 'style', 'class', 'data-state'],
        });
      }
    }

    timeoutId = setTimeout(() => {
      timeoutId = null;
      finish(resolveTourTargetNow(selectorOrGetter));
    }, boundedTimeout);

    check();
  });
}
