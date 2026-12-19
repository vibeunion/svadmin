/**
 * W3C CSS Anchor Positioning (`anchor-name` / `position-anchor`) 渐进增强辅助器。
 *
 * 为支持原生 CSS 锚点定位的现代引擎生成锚点绑定样式，同时允许旧版浏览器平滑回退到 Floating UI 坐标。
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

export function supportsCssAnchorPositioning(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  return CSS.supports('anchor-name', '--svadmin-a') && CSS.supports('position-anchor', '--svadmin-a');
}

export function sanitizeCssAnchorToken(rawId: string): string {
  const clean = rawId.replace(/[^A-Za-z0-9_-]/gu, '-');
  return `--svadmin-anchor-${clean || 'default'}`;
}

export function buildCssAnchorPositionStyles(
  anchorId: string,
  position: AnchorPlacementPosition = 'bottom',
  gapPx = 6,
): {
  readonly anchorName: string;
  readonly triggerStyle: string;
  readonly popupStyle: string;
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

  return {
    anchorName,
    triggerStyle: `anchor-name: ${anchorName};`,
    popupStyle: `position: fixed; position-anchor: ${anchorName}; ${insetRules}`,
  };
}
