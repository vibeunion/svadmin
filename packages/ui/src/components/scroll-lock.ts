let bodyScrollLockDepth = 0;
let bodyOverflowBeforeLock = '';

/**
 * 获取全局 body 滚动锁（引用计数）。
 * 多个弹层叠加时仅在首个锁定写入 `overflow: hidden`，并在最后一个解锁后恢复原值。
 */
export function acquireBodyScrollLock(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (bodyScrollLockDepth === 0) {
    bodyOverflowBeforeLock = document.body.style.overflow;
  }
  bodyScrollLockDepth += 1;
  document.body.style.overflow = 'hidden';

  let released = false;
  return () => {
    if (released) return;
    released = true;
    bodyScrollLockDepth = Math.max(0, bodyScrollLockDepth - 1);
    if (bodyScrollLockDepth > 0) return;
    document.body.style.overflow = bodyOverflowBeforeLock;
    bodyOverflowBeforeLock = '';
  };
}

export type OverlayEscapeLayerToken = symbol | object;

const overlayEscapeStack: OverlayEscapeLayerToken[] = [];
const overlayEscapeListeners = new Set<() => void>();
let suppressedLowerEscape = false;

let overlayEscapeNotifyPending = false;

function notifyOverlayEscapeListeners(): void {
  if (overlayEscapeNotifyPending) return;
  overlayEscapeNotifyPending = true;
  queueMicrotask(() => {
    overlayEscapeNotifyPending = false;
    for (const listener of overlayEscapeListeners) {
      listener();
    }
  });
}

/**
 * 订阅全局 Escape 弹层栈变化。
 */
export function subscribeOverlayEscapeLayers(listener: () => void): () => void {
  overlayEscapeListeners.add(listener);
  return () => {
    overlayEscapeListeners.delete(listener);
  };
}

/**
 * 将一个浮层压入全局 Escape 叠层栈并返回幂等释放函数。
 */
export function pushOverlayEscapeLayer(
  token: OverlayEscapeLayerToken = Symbol('svadmin-overlay-layer'),
): () => void {
  overlayEscapeStack.push(token);
  notifyOverlayEscapeListeners();

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const index = overlayEscapeStack.lastIndexOf(token);
    if (index >= 0) {
      overlayEscapeStack.splice(index, 1);
      notifyOverlayEscapeListeners();
    }
  };
}

/**
 * 判断给定浮层标识是否位于当前全局 Escape 叠层栈顶。
 */
export function isTopmostOverlayLayer(token: OverlayEscapeLayerToken): boolean {
  return overlayEscapeStack.at(-1) === token;
}

/**
 * 当底层 bits-ui EscapeLayer 拦截了非栈顶 Escape 时，通知同 tick 上层 Sheet/Tour 仍可响应。
 */
export function markSuppressedLowerEscape(): void {
  suppressedLowerEscape = true;
  queueMicrotask(() => {
    suppressedLowerEscape = false;
  });
}

export function consumeSuppressedLowerEscape(): boolean {
  if (!suppressedLowerEscape) return false;
  suppressedLowerEscape = false;
  return true;
}

export function getBodyScrollLockDepth(): number {
  return bodyScrollLockDepth;
}

export function getOverlayEscapeStackDepth(): number {
  return overlayEscapeStack.length;
}
