/**
 * 弹窗/抽屉遮罩防误关守卫：
 * 1. 防止正文框选文本拖拽滑出到遮罩（inside pointerdown -> outside pointerup/click）意外关闭模态框；
 * 2. 防止从遮罩按下拖入正文释放意外触发关闭；
 * 3. 防止移动端点击触发按钮打开浮层后产生的穿透幽灵点击（touch-through ghost click）瞬间关闭刚打开的浮层。
 */

export interface DragSafeBackdropGuardOptions {
  /** 移动端触控打开后的幽灵点击冷却窗口（毫秒，默认 220ms）。 */
  touchCooldownMs?: number | undefined;
  /** 可选时钟注入（便于单元测试确定性推进时间）。 */
  now?: (() => number) | undefined;
}

export interface BackdropPointerLikeEvent {
  target?: EventTarget | null | undefined;
  currentTarget?: EventTarget | null | undefined;
  pointerType?: string | undefined;
  button?: number | undefined;
}

export interface DragSafeBackdropGuard {
  /** 当浮层进入打开状态时调用；若由触控手势唤起可传 `openedByTouch = true`。 */
  markOpened: (openedByTouch?: boolean) => void;
  /** 记录打开前的触控按下时间戳（用于识别随后落在新遮罩上的穿透 click）。 */
  recordPreOpenTouch: () => void;
  /** 绑定在模态框/抽屉内容容器的 `onpointerdown`。 */
  onContentPointerDown: () => void;
  /** 绑定在遮罩层元素的 `onpointerdown`。 */
  onBackdropPointerDown: (event: BackdropPointerLikeEvent) => void;
  /** 绑定在遮罩层元素的 `onpointerup`。 */
  onBackdropPointerUp: (event: BackdropPointerLikeEvent) => void;
  /** 判断当前遮罩 `click` 或 `onInteractOutside` 是否允许真正触发关闭。 */
  shouldAllowDismiss: (event?: BackdropPointerLikeEvent) => boolean;
  /** 重置当前手势状态。 */
  reset: () => void;
}

export function createDragSafeBackdropGuard(
  options?: DragSafeBackdropGuardOptions,
): DragSafeBackdropGuard {
  const touchCooldownMs = options?.touchCooldownMs ?? 220;
  const clock = options?.now ?? (() => Date.now());

  let openedAt = -Infinity;
  let lastTouchBeforeOpenAt = -Infinity;
  let openedViaTouch = false;
  let startedInsideContent = false;
  let startedOnBackdrop = false;
  let endedOffBackdrop = false;

  function resetGesture(): void {
    startedInsideContent = false;
    startedOnBackdrop = false;
    endedOffBackdrop = false;
  }

  return {
    recordPreOpenTouch(): void {
      lastTouchBeforeOpenAt = clock();
    },

    markOpened(byTouch = false): void {
      const now = clock();
      openedAt = now;
      openedViaTouch = byTouch || now - lastTouchBeforeOpenAt <= touchCooldownMs;
      resetGesture();
    },

    onContentPointerDown(): void {
      startedInsideContent = true;
      startedOnBackdrop = false;
      endedOffBackdrop = false;
    },

    onBackdropPointerDown(event: BackdropPointerLikeEvent): void {
      if (typeof event.button === 'number' && event.button !== 0) return;
      const isDirectBackdrop =
        event.currentTarget !== null &&
        event.currentTarget !== undefined &&
        event.target === event.currentTarget;
      if (isDirectBackdrop) {
        startedOnBackdrop = true;
        startedInsideContent = false;
        endedOffBackdrop = false;
      } else {
        startedInsideContent = true;
        startedOnBackdrop = false;
      }
    },

    onBackdropPointerUp(event: BackdropPointerLikeEvent): void {
      const isDirectBackdrop =
        event.currentTarget !== null &&
        event.currentTarget !== undefined &&
        event.target === event.currentTarget;
      if (startedOnBackdrop && !isDirectBackdrop) {
        endedOffBackdrop = true;
      }
    },

    shouldAllowDismiss(event?: BackdropPointerLikeEvent): boolean {
      const now = clock();

      // 1. 框选拖拽防误关：指针按下发生在正文内部，拖出至遮罩松开时严禁关闭
      if (startedInsideContent) {
        resetGesture();
        return false;
      }

      // 2. 从遮罩按下但拖入正文区域松开：不关闭
      if (endedOffBackdrop) {
        resetGesture();
        return false;
      }

      // 3. 遮罩点击如果明确带有 currentTarget 且 target 不是遮罩本身（例如子元素冒泡），不关闭
      if (
        event?.currentTarget !== null &&
        event?.currentTarget !== undefined &&
        event.target !== null &&
        event.target !== undefined &&
        event.target !== event.currentTarget
      ) {
        resetGesture();
        return false;
      }

      // 4. 移动端触控穿透防误关：刚由触控打开且尚未在遮罩上产生新的 pointerdown 时，拦截冷却期内的穿透点击
      const inTouchCooldown = now - openedAt < touchCooldownMs;
      if (inTouchCooldown && (openedViaTouch || event?.pointerType === 'touch') && !startedOnBackdrop) {
        resetGesture();
        return false;
      }

      resetGesture();
      return true;
    },

    reset: resetGesture,
  };
}
