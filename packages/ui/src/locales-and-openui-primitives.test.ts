import { describe, expect, it } from 'vitest';
import {
  buildCssAnchorPositionStyles,
  buildTopLayerTransitionStyle,
  resolveSafePopoverType,
} from './anchor-positioning.js';
import { componentText } from './components/component-messages.js';
import {
  computeNextFocusgroupIndex,
  formatNativeFocusgroupAttr,
} from './focusgroup.js';
import {
  SUPPORTED_COMPONENT_LOCALES,
  getBuiltinLocalePack,
  isRtlLocale,
  registerComponentLocalePack,
  resolveLocaleDirection,
} from './locales/index.js';

describe('@svadmin/ui 16-locale packs & W3C Open UI primitives', () => {
  it('resolves built-in translations across 16 enterprise locales including zh-TW, ja-JP, ko-KR, de-DE, and RTL ar-EG', () => {
    expect(SUPPORTED_COMPONENT_LOCALES).toHaveLength(16);
    const noopI18n = { t: (k: string) => k, locale: 'en' };

    expect(componentText(noopI18n, 'ja-JP', 'common.save')).toBe('保存');
    expect(componentText(noopI18n, 'ja', 'common.cancel')).toBe('キャンセル');
    expect(componentText(noopI18n, 'ko-KR', 'common.confirm')).toBe('확인');
    expect(componentText(noopI18n, 'zh-TW', 'common.save')).toBe('儲存');
    expect(componentText(noopI18n, 'zh-CN', 'common.save')).toBe('保存');
    expect(componentText(noopI18n, 'de-DE', 'common.delete')).toBe('Löschen');
    expect(componentText(noopI18n, 'ar-EG', 'common.confirm')).toBe('تأكيد');

    expect(isRtlLocale('ar-EG')).toBe(true);
    expect(resolveLocaleDirection('ar')).toBe('rtl');
    expect(resolveLocaleDirection('ja-JP')).toBe('ltr');
    expect(getBuiltinLocalePack('ar-EG')?.direction).toBe('rtl');

    registerComponentLocalePack('nl-NL', { 'common.save': 'Opslaan' });
    expect(componentText(noopI18n, 'nl-NL', 'common.save')).toBe('Opslaan');
  });

  it('computes W3C focusgroup roving indices for horizontal, vertical, RTL, and 2D grid navigation', () => {
    expect(formatNativeFocusgroupAttr({ orientation: 'horizontal', wrap: true })).toBe('toolbar inline wrap');
    expect(formatNativeFocusgroupAttr({ orientation: 'grid' })).toBe('grid');

    // Horizontal wrap
    expect(computeNextFocusgroupIndex(0, 4, 'ArrowLeft', { orientation: 'horizontal', wrap: true }, false)).toBe(3);
    // RTL flips ArrowLeft to forward (+1)
    expect(computeNextFocusgroupIndex(0, 4, 'ArrowLeft', { orientation: 'horizontal', wrap: true }, true)).toBe(1);
    // 2D Grid vertical jump by column count
    expect(computeNextFocusgroupIndex(1, 6, 'ArrowDown', { orientation: 'grid', columns: 3 }, false)).toBe(4);
  });

  it('resets margin:0 on anchored popovers, preserves allow-discrete transition ordering, and guards popover=hint', () => {
    const anchored = buildCssAnchorPositionStyles('filter-btn', 'bl', 8, { hideOnOverflow: true });
    expect(anchored.popupStyle).toContain('margin: 0;');
    expect(anchored.popupStyle).toContain('position-visibility: no-overflow;');

    const transitionCss = buildTopLayerTransitionStyle(150);
    expect(transitionCss.indexOf('transition-behavior: allow-discrete')).toBeGreaterThan(
      transitionCss.indexOf('transition:'),
    );

    const resolvedHint = resolveSafePopoverType('hint');
    expect(['hint', 'manual']).toContain(resolvedHint);
  });
});
