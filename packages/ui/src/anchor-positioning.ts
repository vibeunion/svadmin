/**
 * W3C CSS Anchor Positioning (`anchor-name` / `position-anchor` / `position-try-fallbacks` / `position-visibility`) 渐进增强辅助器。
 *
 * 为支持原生 CSS 锚点定位的现代引擎生成锚点绑定、视口边缘自动翻转（`flip-block` / `flip-inline`）与滚出隐藏样式，
 * 同时允许旧版浏览器平滑回退到 Floating UI 坐标计算。
 */

export type AnchorPlacementPosition =
  | 'top'
  | 'tl'
  | 'tr'
  | 'bottom'
  | 'bl'
  | 'br'
  | 'left'
  | 'lt'
  | 'lb'
  | 'right'
  | 'rt'
  | 'rb';

export interface CssAnchorPositionOptions {
  /** 是否注入 W3C `@position-try` / `position-try-fallbacks` 视口碰撞自动翻转栈（默认 `true`）。 */
  readonly flipFallbacks?: boolean | string;
  /** 锚点滚出滚动容器视口时是否通过 `position-visibility: no-overflow` 自动隐藏浮层。 */
  readonly hideOnOverflow?: boolean;
}

export function supportsCssAnchorPositioning(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  return CSS.supports('anchor-name', '--svadmin-a') && CSS.supports('position-anchor', '--svadmin-a');
}

export function supportsCssPositionTryFallbacks(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  return CSS.supports('position-try-fallbacks', 'flip-block');
}

export function sanitizeCssAnchorToken(rawId: string): string {
  const clean = rawId.replace(/[^A-Za-z0-9_-]/gu, '-');
  return `--svadmin-anchor-${clean || 'default'}`;
}

export function resolvePositionTryFallbacks(
  position: AnchorPlacementPosition,
  flipFallbacks: boolean | string = true,
): string | undefined {
  if (flipFallbacks === false) return undefined;
  if (typeof flipFallbacks === 'string' && flipFallbacks.trim().length > 0) {
    return flipFallbacks.trim();
  }
  if (position.startsWith('left') || position.startsWith('right')) {
    return 'flip-inline, flip-block, flip-inline flip-block';
  }
  return 'flip-block, flip-inline, flip-block flip-inline';
}

export function buildCssAnchorPositionStyles(
  anchorId: string,
  position: AnchorPlacementPosition = 'bottom',
  gapPx = 6,
  options: CssAnchorPositionOptions = {},
): {
  readonly anchorName: string;
  readonly triggerStyle: string;
  readonly popupStyle: string;
  readonly positionTryFallbacks?: string;
  readonly positionVisibility: string;
} {
  const anchorName = sanitizeCssAnchorToken(anchorId);
  let insetRules = `top: calc(anchor(bottom) + ${gapPx}px); left: anchor(left);`;
  switch (position) {
    case 'top':
      insetRules = `bottom: calc(anchor(top) + ${gapPx}px); left: anchor(center); translate: -50% 0;`;
      break;
    case 'tl':
      insetRules = `bottom: calc(anchor(top) + ${gapPx}px); left: anchor(left);`;
      break;
    case 'tr':
      insetRules = `bottom: calc(anchor(top) + ${gapPx}px); right: anchor(right);`;
      break;
    case 'bottom':
      insetRules = `top: calc(anchor(bottom) + ${gapPx}px); left: anchor(center); translate: -50% 0;`;
      break;
    case 'bl':
      insetRules = `top: calc(anchor(bottom) + ${gapPx}px); left: anchor(left);`;
      break;
    case 'br':
      insetRules = `top: calc(anchor(bottom) + ${gapPx}px); right: anchor(right);`;
      break;
    case 'left':
    case 'lt':
    case 'lb':
      insetRules = `right: calc(anchor(left) + ${gapPx}px); top: anchor(top);`;
      break;
    case 'right':
    case 'rt':
    case 'rb':
      insetRules = `left: calc(anchor(right) + ${gapPx}px); top: anchor(top);`;
      break;
  }

  const fallbacks = resolvePositionTryFallbacks(position, options.flipFallbacks ?? true);
  const visibility = options.hideOnOverflow ? 'no-overflow' : 'anchors-valid';
  const fallbackRule = fallbacks ? ` position-try-fallbacks: ${fallbacks};` : '';
  const visibilityRule = ` position-visibility: ${visibility};`;

  return {
    anchorName,
    triggerStyle: `anchor-name: ${anchorName};`,
    popupStyle: `position: fixed; margin: 0; position-anchor: ${anchorName}; ${insetRules}${fallbackRule}${visibilityRule}`,
    ...(fallbacks !== undefined ? { positionTryFallbacks: fallbacks } : {}),
    positionVisibility: visibility,
  };
}

export type NativePopoverMode = 'auto' | 'hint' | 'manual';

export function supportsPopoverHint(): boolean {
  if (typeof HTMLElement === 'undefined' || typeof document === 'undefined') return false;
  const probe = document.createElement('div');
  if (!('popover' in probe)) return false;
  probe.setAttribute('popover', 'hint');
  return (probe as HTMLElement & { popover?: string }).popover === 'hint';
}

export function resolveSafePopoverType(requested: NativePopoverMode): NativePopoverMode {
  if (requested === 'hint' && !supportsPopoverHint()) {
    return 'manual';
  }
  return requested;
}

export function buildTopLayerTransitionStyle(durationMs = 140, easing = 'ease-out'): string {
  return `transition: opacity ${durationMs}ms ${easing}, transform ${durationMs}ms ${easing}, display ${durationMs}ms, overlay ${durationMs}ms; transition-behavior: allow-discrete;`;
}

export function isCoarseTouchOnlyPointer(): boolean {
  if (typeof globalThis.matchMedia !== 'function') return false;
  return (
    globalThis.matchMedia('(pointer: coarse)').matches &&
    !globalThis.matchMedia('(pointer: fine)').matches
  );
}

export function supportsNativeBaseSelect(
  options: { readonly allowCoarsePointer?: boolean } = {},
): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  if (!CSS.supports('appearance', 'base-select')) return false;
  if (!options.allowCoarsePointer && isCoarseTouchOnlyPointer()) {
    return false;
  }
  return true;
}

export function supportsInterestInvoker(): boolean {
  if (typeof HTMLButtonElement === 'undefined') return false;
  return 'interestForElement' in HTMLButtonElement.prototype;
}
