/**
 * W3C View Transitions API 主题切换渐进增强辅助器。
 *
 * 自动检测浏览器 `document.startViewTransition` 支持度以及 `prefers-reduced-motion` /
 * `.svadmin-reduced-motion` 无障碍降级策略；在不支持或开启减少动态效果时零延迟同步执行。
 */

export interface ThemeViewTransitionOptions {
  /** 触发切换的点击坐标或鼠标事件，用于计算圆形扩散剪裁半径（可选）。 */
  readonly origin?: { readonly clientX: number; readonly clientY: number } | { readonly x: number; readonly y: number };
  readonly durationMs?: number;
}

interface ViewTransitionHandle {
  readonly ready: Promise<void>;
  readonly finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionHandle;
};

export function supportsThemeViewTransition(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as DocumentWithViewTransition;
  if (typeof doc.startViewTransition !== 'function') return false;
  if (document.documentElement.classList.contains('svadmin-reduced-motion')) return false;
  if (
    typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return false;
  }
  return true;
}

export async function startThemeViewTransition(
  applyTheme: () => void | Promise<void>,
  options?: ThemeViewTransitionOptions,
): Promise<void> {
  if (!supportsThemeViewTransition()) {
    await applyTheme();
    return;
  }

  const doc = document as DocumentWithViewTransition;
  const startFn = doc.startViewTransition;
  if (!startFn) {
    await applyTheme();
    return;
  }

  const transition = startFn.call(doc, applyTheme);
  const origin = options?.origin;
  if (origin && typeof window !== 'undefined' && typeof document.documentElement.animate === 'function') {
    const ox = 'clientX' in origin ? origin.clientX : origin.x;
    const oy = 'clientY' in origin ? origin.clientY : origin.y;
    const maxRadius = Math.hypot(
      Math.max(ox, window.innerWidth - ox),
      Math.max(oy, window.innerHeight - oy),
    );
    try {
      await transition.ready;
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${ox}px ${oy}px)`,
            `circle(${Math.ceil(maxRadius)}px at ${ox}px ${oy}px)`,
          ],
        },
        {
          duration: options?.durationMs ?? 260,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    } catch {
      // 测试环境或不支持伪元素动画时静默回退至默认交叉淡入淡出
    }
  }
  try {
    await transition.finished;
  } catch {
    // 忽略视图过渡中断
  }
}
