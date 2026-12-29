/**
 * 双侧浮层几何定位引擎（基于 `@floating-ui/dom`）与 Shadow DOM 安全挂载容器解析。
 * 同时监听触发锚点（含全部可滚动祖先容器）与异步延迟挂载的浮层内容节点自身尺寸突变，
 * 支持上下左右自动翻转（flip）、视口夹紧（shift）、`autoAlignPopupWidth`、鼠标跟随坐标模式（`alignPoint`）以及嵌套滚动容器边缘裁剪检测。
 */
import {
  autoUpdate,
  computePosition,
  flip,
  offset,
  shift,
  type Placement,
  type ReferenceElement,
  type VirtualElement,
} from '@floating-ui/dom';

export type OverlayPlacementSide = 'bottom' | 'top' | 'left' | 'right';
export type OverlayPlacementAlign = 'start' | 'center' | 'end';

export interface OverlayBoxRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface OverlayPoint {
  clientX: number;
  clientY: number;
}

export interface ComputeOverlayPlacementInput {
  anchorRect: OverlayBoxRect;
  popupSize: { width: number; height: number };
  viewportSize: { width: number; height: number };
  side?: OverlayPlacementSide | undefined;
  align?: OverlayPlacementAlign | undefined;
  sideOffset?: number | undefined;
  viewportPadding?: number | undefined;
  /** `true` 锁定与触发器同宽；`'min'` 至少与触发器同宽；数字指定固定像素宽度；`false` 不强制宽度 */
  autoAlignPopupWidth?: boolean | 'min' | number | undefined;
  /** 鼠标点击/右键菜单坐标定位模式（提供后覆盖 `anchorRect` 位置） */
  alignPoint?: OverlayPoint | null | undefined;
  /** 外层可滚动裁剪容器矩形列表，用于计算 `referenceHidden` 与 `boundaryClipped` */
  clipBounds?: readonly OverlayBoxRect[] | undefined;
  /** 距离滚动容器边缘触发裁剪收起的安全距离（px，默认 `0`） */
  boundaryDistance?: number | undefined;
}

export interface ComputedOverlayPlacement {
  top: number;
  left: number;
  resolvedSide: OverlayPlacementSide;
  flipped: boolean;
  width?: number | undefined;
  minWidth?: number | undefined;
  availableMaxHeight: number;
  /** 锚点已完全滚出某个嵌套滚动父容器可视区 */
  referenceHidden: boolean;
}

function toFloatingPlacement(side: OverlayPlacementSide, align: OverlayPlacementAlign): Placement {
  if (align === 'center') return side;
  return `${side}-${align}`;
}

function extractSideFromPlacement(placement: Placement): OverlayPlacementSide {
  const base = placement.split('-')[0];
  if (base === 'top' || base === 'bottom' || base === 'left' || base === 'right') {
    return base;
  }
  return 'bottom';
}

function createPointVirtualElement(point: OverlayPoint, contextElement?: Element | null): VirtualElement {
  return {
    ...(contextElement ? { contextElement } : {}),
    getBoundingClientRect() {
      return {
        x: point.clientX,
        y: point.clientY,
        top: point.clientY,
        left: point.clientX,
        right: point.clientX,
        bottom: point.clientY,
        width: 0,
        height: 0,
      };
    },
  };
}

/**
 * 纯函数几何计算：支持四向翻转、视口夹紧、触发器宽度同步、鼠标点对齐与滚动容器遮挡检测。
 */
export function computeOverlayPlacement(input: ComputeOverlayPlacementInput): ComputedOverlayPlacement {
  const preferredSide = input.side ?? 'bottom';
  const align = input.align ?? 'start';
  const sideGap = input.sideOffset ?? 4;
  const pad = input.viewportPadding ?? 8;
  const vpW = Math.max(1, input.viewportSize.width);
  const vpH = Math.max(1, input.viewportSize.height);

  const effectiveAnchor: OverlayBoxRect = input.alignPoint
    ? { top: input.alignPoint.clientY, left: input.alignPoint.clientX, width: 0, height: 0 }
    : input.anchorRect;

  let width: number | undefined;
  let minWidth: number | undefined;
  if (typeof input.autoAlignPopupWidth === 'number') {
    width = input.autoAlignPopupWidth;
  } else if (input.autoAlignPopupWidth === true && !input.alignPoint && effectiveAnchor.width > 0) {
    width = effectiveAnchor.width;
  } else if (input.autoAlignPopupWidth === 'min' && !input.alignPoint && effectiveAnchor.width > 0) {
    minWidth = effectiveAnchor.width;
  }

  const popupW = width ?? Math.max(input.popupSize.width, minWidth ?? 0);
  const popupH = Math.max(0, input.popupSize.height);

  const anchorBottom = effectiveAnchor.top + effectiveAnchor.height;
  const anchorRight = effectiveAnchor.left + effectiveAnchor.width;

  const spaceBelow = vpH - pad - anchorBottom - sideGap;
  const spaceAbove = effectiveAnchor.top - pad - sideGap;
  const spaceRight = vpW - pad - anchorRight - sideGap;
  const spaceLeft = effectiveAnchor.left - pad - sideGap;

  let resolvedSide = preferredSide;
  let flipped = false;

  if (preferredSide === 'bottom' && popupH > spaceBelow && spaceAbove > spaceBelow) {
    resolvedSide = 'top';
    flipped = true;
  } else if (preferredSide === 'top' && popupH > spaceAbove && spaceBelow > spaceAbove) {
    resolvedSide = 'bottom';
    flipped = true;
  } else if (preferredSide === 'right' && popupW > spaceRight && spaceLeft > spaceRight) {
    resolvedSide = 'left';
    flipped = true;
  } else if (preferredSide === 'left' && popupW > spaceLeft && spaceRight > spaceLeft) {
    resolvedSide = 'right';
    flipped = true;
  }

  let top: number;
  let left: number;

  if (resolvedSide === 'bottom' || resolvedSide === 'top') {
    top = resolvedSide === 'bottom' ? anchorBottom + sideGap : effectiveAnchor.top - popupH - sideGap;
    if (align === 'start') {
      left = effectiveAnchor.left;
    } else if (align === 'end') {
      left = anchorRight - popupW;
    } else {
      left = effectiveAnchor.left + (effectiveAnchor.width - popupW) / 2;
    }
  } else {
    left = resolvedSide === 'right' ? anchorRight + sideGap : effectiveAnchor.left - popupW - sideGap;
    if (align === 'start') {
      top = effectiveAnchor.top;
    } else if (align === 'end') {
      top = anchorBottom - popupH;
    } else {
      top = effectiveAnchor.top + (effectiveAnchor.height - popupH) / 2;
    }
  }

  // 视口边界夹紧（Shift）
  const maxLeft = Math.max(pad, vpW - pad - popupW);
  const maxTop = Math.max(pad, vpH - pad - popupH);
  left = Math.min(Math.max(pad, left), maxLeft);
  top = Math.min(Math.max(pad, top), maxTop);

  const availableMaxHeight = Math.max(
    80,
    resolvedSide === 'top' ? spaceAbove : resolvedSide === 'bottom' ? spaceBelow : vpH - pad * 2,
  );

  // 检查锚点是否滚出任一嵌套滚动父容器（加上 boundaryDistance 安全边距）
  const margin = input.boundaryDistance ?? 0;
  let referenceHidden = false;
  if (!input.alignPoint && input.clipBounds && input.clipBounds.length > 0) {
    for (const clip of input.clipBounds) {
      const clipBottom = clip.top + clip.height - margin;
      const clipRight = clip.left + clip.width - margin;
      const clipTop = clip.top + margin;
      const clipLeft = clip.left + margin;
      if (
        anchorBottom <= clipTop ||
        effectiveAnchor.top >= clipBottom ||
        anchorRight <= clipLeft ||
        effectiveAnchor.left >= clipRight
      ) {
        referenceHidden = true;
        break;
      }
    }
  }

  return {
    top: Math.round(top * 100) / 100,
    left: Math.round(left * 100) / 100,
    resolvedSide,
    flipped,
    ...(width !== undefined ? { width } : {}),
    ...(minWidth !== undefined ? { minWidth } : {}),
    availableMaxHeight: Math.round(availableMaxHeight),
    referenceHidden,
  };
}

/** 收集元素向上的全部可滚动祖先容器（跨越 ShadowRoot host 边界）。 */
export function collectScrollAncestors(node: Element | null | undefined): HTMLElement[] {
  if (!node || typeof window === 'undefined' || typeof HTMLElement === 'undefined') return [];
  const ancestors: HTMLElement[] = [];
  const overflowRe = /(auto|scroll|overlay|clip)/;

  let cur: Node | null = node.parentNode;
  while (cur) {
    if (typeof ShadowRoot !== 'undefined' && cur instanceof ShadowRoot) {
      cur = cur.host;
      continue;
    }
    if (cur instanceof HTMLElement && cur !== document.body && cur !== document.documentElement) {
      const style = window.getComputedStyle(cur);
      const combined = `${style.overflow}${style.overflowX}${style.overflowY}`;
      if (overflowRe.test(combined)) {
        ancestors.push(cur);
      }
    }
    cur = cur.parentNode;
  }
  return ancestors;
}

export interface DualOverlayGeometryOptions {
  getAnchor: () => HTMLElement | null | undefined;
  getPopup: () => HTMLElement | null | undefined;
  side?: OverlayPlacementSide | undefined;
  align?: OverlayPlacementAlign | undefined;
  sideOffset?: number | undefined;
  viewportPadding?: number | undefined;
  autoAlignPopupWidth?: boolean | 'min' | number | undefined;
  getAlignPoint?: (() => OverlayPoint | null | undefined) | undefined;
  boundaryDistance?: number | undefined;
  onUpdate: (placement: ComputedOverlayPlacement) => void;
  onReferenceHidden?: (() => void) | undefined;
}

/**
 * 基于 `@floating-ui/dom`（`autoUpdate` + `computePosition` + `flip` + `shift` + `offset`）的浮层同步重排控制器：
 * - 支持延迟挂载浮层（`getPopup()` 初始为 `null`，后续通过 `{#if open}` 挂载后自动动态绑定 `autoUpdate` / `ResizeObserver`）。
 * - 首帧立即输出同步定位结果防止闪烁，并在真实浏览器布局下委托 `@floating-ui/dom` 精确修正变换与视口偏移。
 */
export function observeDualOverlayGeometry(options: DualOverlayGeometryOptions): {
  recompute: () => void;
  destroy: () => void;
} {
  if (typeof window === 'undefined') {
    return { recompute: () => {}, destroy: () => {} };
  }

  let disposed = false;
  let updateGeneration = 0;
  let isBindingAutoUpdate = false;
  let boundAnchor: HTMLElement | null = null;
  let boundPopup: HTMLElement | null = null;
  let cleanupAutoUpdate: (() => void) | null = null;
  let lazyMountObserver: MutationObserver | null = null;

  const stopLazyMountObserver = (): void => {
    lazyMountObserver?.disconnect();
    lazyMountObserver = null;
  };

  const ensureLazyMountObserver = (anchor: HTMLElement | null): void => {
    if (disposed || lazyMountObserver || typeof MutationObserver === 'undefined' || typeof document === 'undefined') {
      return;
    }
    const portalRoot = resolveShadowAwarePopupContainer(anchor) ?? document.body;
    if (!portalRoot) return;
    lazyMountObserver = new MutationObserver(() => {
      if (disposed) return;
      const nextPopup = options.getPopup() ?? null;
      const nextAnchor = options.getAnchor() ?? null;
      if (nextPopup !== boundPopup || nextAnchor !== boundAnchor) {
        recompute();
      }
    });
    lazyMountObserver.observe(portalRoot, { childList: true, subtree: true });
    if (portalRoot !== document.body && document.body) {
      lazyMountObserver.observe(document.body, { childList: true, subtree: true });
    }
  };

  const syncFloatingBindings = (
    anchor: HTMLElement | null,
    popup: HTMLElement | null,
    alignPoint: OverlayPoint | null | undefined,
  ): void => {
    if (isBindingAutoUpdate || (anchor === boundAnchor && popup === boundPopup && (cleanupAutoUpdate !== null || !popup))) {
      if (!popup) ensureLazyMountObserver(anchor);
      return;
    }
    cleanupAutoUpdate?.();
    cleanupAutoUpdate = null;
    boundAnchor = anchor;
    boundPopup = popup;

    const reference: ReferenceElement | null = alignPoint
      ? createPointVirtualElement(alignPoint, anchor)
      : anchor;

    if (reference && popup) {
      stopLazyMountObserver();
      isBindingAutoUpdate = true;
      try {
        cleanupAutoUpdate = autoUpdate(
          reference,
          popup,
          () => {
            if (!isBindingAutoUpdate) recompute();
          },
          {
            ancestorScroll: true,
            ancestorResize: true,
            elementResize: typeof ResizeObserver !== 'undefined',
            layoutShift: typeof IntersectionObserver !== 'undefined',
          },
        );
      } finally {
        isBindingAutoUpdate = false;
      }
    } else {
      ensureLazyMountObserver(anchor);
    }
  };

  function recompute(): void {
    if (disposed) return;
    const anchor = options.getAnchor() ?? null;
    const popup = options.getPopup() ?? null;
    const alignPoint = options.getAlignPoint?.();

    syncFloatingBindings(anchor, popup, alignPoint);
    if (!anchor && !alignPoint) return;

    const gen = ++updateGeneration;
    const preferredSide = options.side ?? 'bottom';
    const preferredAlign = options.align ?? 'start';
    const sideGap = options.sideOffset ?? 4;
    const pad = options.viewportPadding ?? 8;

    const anchorBox = anchor?.getBoundingClientRect();
    const anchorRect: OverlayBoxRect = anchorBox
      ? { top: anchorBox.top, left: anchorBox.left, width: anchorBox.width, height: anchorBox.height }
      : { top: 0, left: 0, width: 0, height: 0 };

    const popupBox = popup?.getBoundingClientRect();
    const popupSize = {
      width: popupBox?.width || popup?.offsetWidth || anchorRect.width || 200,
      height: popupBox?.height || popup?.offsetHeight || 0,
    };

    const scrollAncestors = collectScrollAncestors(anchor);
    const clipBounds: OverlayBoxRect[] = scrollAncestors.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, left: r.left, width: r.width, height: r.height };
    });

    const syncPlacement = computeOverlayPlacement({
      anchorRect,
      popupSize,
      viewportSize: { width: window.innerWidth, height: window.innerHeight },
      side: preferredSide,
      align: preferredAlign,
      sideOffset: sideGap,
      viewportPadding: pad,
      autoAlignPopupWidth: options.autoAlignPopupWidth,
      alignPoint,
      clipBounds,
      boundaryDistance: options.boundaryDistance,
    });

    options.onUpdate(syncPlacement);
    if (syncPlacement.referenceHidden) {
      options.onReferenceHidden?.();
    }

    const hasMeasurablePopup =
      Boolean(popup?.isConnected) &&
      ((popupBox !== undefined && (popupBox.width > 0 || popupBox.height > 0)) ||
        Boolean(popup && (popup.offsetWidth > 0 || popup.offsetHeight > 0)));

    if (popup && hasMeasurablePopup) {
      const reference: ReferenceElement | null = alignPoint
        ? createPointVirtualElement(alignPoint, anchor)
        : anchor;
      if (reference) {
        void computePosition(reference, popup, {
          strategy: 'fixed',
          placement: toFloatingPlacement(preferredSide, preferredAlign),
          middleware: [offset(sideGap), flip({ padding: pad }), shift({ padding: pad })],
        }).then((floatingResult) => {
          if (disposed || gen !== updateGeneration) return;
          const nextSide = extractSideFromPlacement(floatingResult.placement);
          const nextTop = Math.round(floatingResult.y * 100) / 100;
          const nextLeft = Math.round(floatingResult.x * 100) / 100;
          if (
            nextTop !== syncPlacement.top ||
            nextLeft !== syncPlacement.left ||
            nextSide !== syncPlacement.resolvedSide
          ) {
            options.onUpdate({
              ...syncPlacement,
              top: nextTop,
              left: nextLeft,
              resolvedSide: nextSide,
              flipped: nextSide !== preferredSide,
            });
          }
        });
      }
    }
  }

  window.addEventListener('resize', recompute, { passive: true });
  window.addEventListener('scroll', recompute, true);
  recompute();

  return {
    recompute,
    destroy() {
      disposed = true;
      updateGeneration += 1;
      stopLazyMountObserver();
      cleanupAutoUpdate?.();
      cleanupAutoUpdate = null;
      boundAnchor = null;
      boundPopup = null;
      window.removeEventListener('resize', recompute);
      window.removeEventListener('scroll', recompute, true);
    },
  };
}

/**
 * Shadow DOM 感知的浮层挂载目标解析：
 * 若触发节点位于 `ShadowRoot` 内部，优先返回该 `ShadowRoot` 内的 `.svadmin-shadow-portal-root`
 * 或自动在 `ShadowRoot` 下创建/复用透明宿主容器，避免逃逸到外部 `document.body` 丢失封装样式与焦点边界。
 */
export function resolveShadowAwarePopupContainer(node?: HTMLElement | null): HTMLElement | undefined {
  if (typeof document === 'undefined') return undefined;
  if (node && typeof node.getRootNode === 'function') {
    const root = node.getRootNode();
    if (typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot) {
      const existing = root.querySelector<HTMLElement>('[data-svadmin-shadow-portal-host="true"]');
      if (existing) return existing;
      const host = (node.ownerDocument ?? document).createElement('div');
      host.setAttribute('data-svadmin-shadow-portal-host', 'true');
      host.style.display = 'contents';
      root.appendChild(host);
      return host;
    }
  }
  return (node?.ownerDocument ?? document).body;
}

/**
 * 几何安全三角区（Safe-Triangle Hover Corridor）：
 * 判断光标从 `exitPoint`（离开父触发器或一级菜单项时的坐标）斜向移往子浮层 `popupRect` 的过程中，
 * 当前点 `cursor` 是否位于由 `exitPoint` 与浮层朝向触发器一侧的两个角点（外扩 `paddingPx` 容差）构成的三角走廊内。
 * 彻底消除多级 `Dropdown` / `Cascader` / `Trigger` 斜向移动鼠标瞬时关闭子菜单的断连痛点。
 */
export function isPointInHoverSafeTriangle(input: {
  readonly cursor: OverlayPoint;
  readonly exitPoint: OverlayPoint;
  readonly popupRect: OverlayBoxRect;
  readonly paddingPx?: number | undefined;
}): boolean {
  const pad = input.paddingPx ?? 10;
  const { cursor, exitPoint, popupRect } = input;
  if (popupRect.width <= 0 || popupRect.height <= 0) return false;

  const left = popupRect.left - pad;
  const right = popupRect.left + popupRect.width + pad;
  const top = popupRect.top - pad;
  const bottom = popupRect.top + popupRect.height + pad;

  // Pick the two corners of the popup facing `exitPoint`
  let c1: OverlayPoint;
  let c2: OverlayPoint;
  if (exitPoint.clientX <= popupRect.left) {
    // Popup is to the right of exitPoint
    c1 = { clientX: left, clientY: top };
    c2 = { clientX: left, clientY: bottom };
  } else if (exitPoint.clientX >= popupRect.left + popupRect.width) {
    // Popup is to the left of exitPoint
    c1 = { clientX: right, clientY: top };
    c2 = { clientX: right, clientY: bottom };
  } else if (exitPoint.clientY <= popupRect.top) {
    // Popup is below exitPoint
    c1 = { clientX: left, clientY: top };
    c2 = { clientX: right, clientY: top };
  } else {
    // Popup is above exitPoint
    c1 = { clientX: left, clientY: bottom };
    c2 = { clientX: right, clientY: bottom };
  }

  const sign = (p1: OverlayPoint, p2: OverlayPoint, p3: OverlayPoint): number =>
    (p1.clientX - p3.clientX) * (p2.clientY - p3.clientY) -
    (p2.clientX - p3.clientX) * (p1.clientY - p3.clientY);

  const d1 = sign(cursor, exitPoint, c1);
  const d2 = sign(cursor, c1, c2);
  const d3 = sign(cursor, c2, exitPoint);

  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

export interface HoverSafeTriangleController {
  recordExitPoint(point: OverlayPoint): void;
  shouldHoldOpen(cursor: OverlayPoint, popupRect: OverlayBoxRect | null | undefined): boolean;
  reset(): void;
}

/**
 * 带最大驻留超时（默认 `360ms`）与光标推进检测的安全三角悬停守卫控制器：
 * 即使光标停留在安全三角区内，超过 `graceTimeoutMs` 未进入浮层也会正常关闭，避免悬停僵死。
 */
export function createHoverSafeTriangleController(options?: {
  readonly paddingPx?: number | undefined;
  readonly graceTimeoutMs?: number | undefined;
  readonly now?: () => number;
}): HoverSafeTriangleController {
  const graceMs = options?.graceTimeoutMs ?? 360;
  const nowFn = options?.now ?? (() => Date.now());
  let exitPoint: OverlayPoint | null = null;
  let exitTimestamp = 0;

  return {
    recordExitPoint(point) {
      exitPoint = point;
      exitTimestamp = nowFn();
    },
    shouldHoldOpen(cursor, popupRect) {
      if (!exitPoint || !popupRect) return false;
      if (nowFn() - exitTimestamp > graceMs) {
        exitPoint = null;
        return false;
      }
      return isPointInHoverSafeTriangle({
        cursor,
        exitPoint,
        popupRect,
        paddingPx: options?.paddingPx,
      });
    },
    reset() {
      exitPoint = null;
      exitTimestamp = 0;
    },
  };
}
