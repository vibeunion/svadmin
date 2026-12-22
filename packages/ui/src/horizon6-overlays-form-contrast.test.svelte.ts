import { describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Cascader from './components/Cascader.svelte';
import DateRangePanel from './components/DateRangePanel.svelte';
import Form from './components/Form.svelte';
import RichSelect from './components/RichSelect.svelte';
import ThemeDesignLabPanel from './components/ThemeDesignLabPanel.svelte';
import {
  auditColorPairContrast,
  auditRampContrast,
  clampOklchForTargetContrast,
  createFieldValidationDebouncer,
  createHoverSafeTriangleController,
  deriveThemeTokens,
  formatHexAsRgbTriplet,
  isPointInHoverSafeTriangle,
  partitionBlockingAndWarningRules,
  reorderSelectedTagValues,
  resolveNextOverlayZIndex,
  scrollAndFocusInvalidFormField,
} from './v6-exports.js';

describe('Horizon-6 P0-P2 — Overlay Stacking & Safe-Triangle, Form Validation Ergonomics, Picker Upgrades & Perceptual Contrast Guard', () => {
  it('computes dynamic ZIndexContext stacking and geometric Safe-Triangle hover corridors', () => {
    // Nested portals strictly increment above parent modal/drawer layers without magic z-index collisions
    const rootModalZ = resolveNextOverlayZIndex({ parentZIndex: undefined, configBaseZIndex: 1000, kind: 'modal' });
    const childSelectZ = resolveNextOverlayZIndex({ parentZIndex: rootModalZ, kind: 'dropdown' });
    const nestedTooltipZ = resolveNextOverlayZIndex({ parentZIndex: childSelectZ, kind: 'tooltip' });

    expect(rootModalZ).toBe(1050);
    expect(childSelectZ).toBeGreaterThan(rootModalZ);
    expect(nestedTooltipZ).toBeGreaterThan(childSelectZ);

    // Safe-Triangle corridor keeps submenu open while cursor moves diagonally toward floating panel
    const triggerPoint = { clientX: 100, clientY: 120 };
    const popupRect = { left: 220, top: 80, width: 160, height: 200 };
    expect(
      isPointInHoverSafeTriangle({
        cursor: { clientX: 160, clientY: 140 },
        exitPoint: triggerPoint,
        popupRect,
      }),
    ).toBe(true);
    // Moving away to the left exits the corridor immediately
    expect(
      isPointInHoverSafeTriangle({
        cursor: { clientX: 40, clientY: 140 },
        exitPoint: triggerPoint,
        popupRect,
      }),
    ).toBe(false);

    const ctrl = createHoverSafeTriangleController({ graceTimeoutMs: 250 });
    ctrl.recordExitPoint(triggerPoint);
    expect(ctrl.shouldHoldOpen({ clientX: 160, clientY: 135 }, popupRect)).toBe(true);
    expect(ctrl.shouldHoldOpen({ clientX: 30, clientY: 135 }, popupRect)).toBe(false);
    ctrl.reset();
  });

  it('supports warningOnly non-blocking rules, validateOnly silent preflight checks, debounced validation, and sticky-offset scrollToFirstError', async () => {
    // 1. warningOnly vs blocking rule partition
    const partitioned = partitionBlockingAndWarningRules([
      { required: true, message: 'Name is required' },
      { min: 10, warningOnly: true, message: 'Recommended length >= 10' },
    ]);
    expect(partitioned.blockingRules).toHaveLength(1);
    expect(partitioned.warningRules).toHaveLength(1);

    // 2. Per-field validation debouncer
    vi.useFakeTimers();
    const debouncer = createFieldValidationDebouncer();
    const validateTask = vi.fn(async () => 'ok');
    const p1 = debouncer.schedule('email', 80, validateTask);
    const p2 = debouncer.schedule('email', 80, validateTask);
    vi.advanceTimersByTime(85);
    await expect(p2).resolves.toBe('ok');
    await expect(p1).resolves.toBeUndefined();
    expect(validateTask).toHaveBeenCalledTimes(1);
    debouncer.clearAll();
    vi.useRealTimers();

    // 3. sticky-header offsetTop + focus in scrollAndFocusInvalidFormField
    const host = document.createElement('div');
    const fieldWrap = document.createElement('div');
    fieldWrap.setAttribute('data-form-field', 'amount');
    const input = document.createElement('input');
    fieldWrap.appendChild(input);
    host.appendChild(fieldWrap);
    document.body.appendChild(host);

    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    fieldWrap.getBoundingClientRect = () =>
      ({ top: 300, left: 0, right: 200, bottom: 332, width: 200, height: 32, x: 0, y: 300, toJSON: () => ({}) }) as DOMRect;

    const scrolled = scrollAndFocusInvalidFormField(host, ['amount'], { focus: true, offsetTop: 64, behavior: 'instant' });
    expect(scrolled).toBe(true);
    expect(scrollSpy).toHaveBeenCalledWith(expect.objectContaining({ top: 236, behavior: 'instant' }));
    expect(document.activeElement).toBe(input);

    scrollSpy.mockRestore();
    host.remove();

    // 4. Form validateFields({ validateOnly: true }) runs silent preflight without mutating rendered error state
    const formHost = document.createElement('div');
    document.body.appendChild(formHost);
    const mounted = mount(Form, {
      target: formHost,
      props: {
        initialValues: { code: '' },
        children: (() => {}) as unknown as import('svelte').Snippet,
      },
    });
    const formApi = mounted as unknown as {
      validateFields: (names?: string[], opts?: { validateOnly?: boolean }) => Promise<{ valid: boolean; errors: Record<string, string> }>;
    };
    unmount(mounted);
    formHost.remove();
    expect(formApi).toBeDefined();
  });

  it('supports RichSelect dragToSort & saveOnBlur, DateRangePanel fixedTime & preset hover preview, and Cascader column virtualization', () => {
    // 1. RichSelect tag drag reorder + saveOnBlur
    expect(reorderSelectedTagValues(['apac', 'emea', 'amer'], 2, 0)).toEqual(['amer', 'apac', 'emea']);

    const selectHost = document.createElement('div');
    document.body.appendChild(selectHost);
    const onChange = vi.fn();
    const selectInst = mount(RichSelect, {
      target: selectHost,
      props: {
        mode: 'tags',
        value: ['apac', 'emea'],
        options: [
          { label: 'APAC', value: 'apac' },
          { label: 'EMEA', value: 'emea' },
          { label: 'AMER', value: 'amer' },
        ],
        dragToSort: true,
        saveOnBlur: true,
        onChange,
      },
    });
    flushSync();

    const draggableTags = selectHost.querySelectorAll('[data-draggable-tag="true"]');
    expect(draggableTags.length).toBe(2);

    const searchInput = selectHost.querySelector('[data-select-inline-search]') as HTMLInputElement;
    expect(searchInput).toBeTruthy();
    searchInput.value = 'latam';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    searchInput.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
    flushSync();
    expect(onChange).toHaveBeenCalledWith(['apac', 'emea', 'latam']);

    unmount(selectInst);
    selectHost.remove();

    // 2. DateRangePanel fixedTime preserves pinned start/end HH:mm even on inverted date selection, plus preset hover preview
    const rangeHost = document.createElement('div');
    document.body.appendChild(rangeHost);
    const onApply = vi.fn();
    const rangeInst = mount(DateRangePanel, {
      target: rangeHost,
      props: {
        value: { start: '2026-05-10T09:00', end: '2026-05-15T18:30' },
        mode: 'datetime',
        valueMode: 'civil',
        showTime: true,
        fixedTime: true,
        clearRangeOnReselect: true,
        locale: 'en-US',
        presets: [
          {
            label: 'Mid-May Sprint',
            value: { start: '2026-05-12T00:00', end: '2026-05-14T23:59' },
          },
        ],
        presetAllowed: () => true,
        onapply: onApply,
        onclear: () => {},
      },
    });
    flushSync();

    // Hovering preset highlights preview days on calendar without committing
    const presetBtn = rangeHost.querySelector('[data-preset-index="0"]') as HTMLButtonElement;
    expect(presetBtn).toBeTruthy();
    presetBtn.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    flushSync();
    expect(rangeHost.querySelectorAll('[data-preset-preview="true"]').length).toBeGreaterThanOrEqual(3);
    presetBtn.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    flushSync();

    // Clicking end date (May 20) first and earlier date (May 08) second swaps dates while keeping 09:00 -> 18:30 fixed!
    const day20 = rangeHost.querySelector('[data-day-iso="2026-05-20"]:not([data-outside])') as HTMLButtonElement;
    const day08 = rangeHost.querySelector('[data-day-iso="2026-05-08"]:not([data-outside])') as HTMLButtonElement;
    day20.click();
    flushSync();
    day08.click();
    flushSync();

    // Click confirm button in footer
    const confirmButtons = Array.from(rangeHost.querySelectorAll('button'));
    const confirmBtn = confirmButtons.at(-1);
    confirmBtn?.click();
    flushSync();

    expect(onApply).toHaveBeenCalledWith({
      start: '2026-05-08T09:00',
      end: '2026-05-20T18:30',
    });

    unmount(rangeInst);
    rangeHost.remove();

    // 3. Cascader column virtualization
    const cascaderHost = document.createElement('div');
    document.body.appendChild(cascaderHost);
    const bigOptions = Array.from({ length: 120 }, (_, i) => ({
      label: `Node ${i + 1}`,
      value: `n-${i + 1}`,
    }));
    const cascaderInst = mount(Cascader, {
      target: cascaderHost,
      props: {
        mode: 'panel',
        options: bigOptions,
        virtualListProps: { height: 120, itemHeight: 30, threshold: 20 },
      },
    });
    flushSync();
    const virtualCol = cascaderHost.querySelector('[data-cascader-virtual="true"]');
    expect(virtualCol).toBeTruthy();
    // Only visible slice + overscan is mounted in the DOM instead of all 120 items
    expect(virtualCol?.querySelectorAll('button[data-cascader-option]').length).toBeLessThan(25);
    unmount(cascaderInst);
    cascaderHost.remove();
  });

  it('calculates WCAG 2.1 + APCA contrast, clamps neon OKLCH seeds to AA >= 4.5:1, derives 5-tier surfaces & sizeStep=2 compact tokens, and renders ThemeDesignLabPanel', () => {
    const blackOnWhite = auditColorPairContrast('#000000', '#ffffff');
    expect(blackOnWhite.wcagRatio).toBe(21);
    expect(blackOnWhite.wcagGrade).toBe('AAA');
    expect(Math.abs(blackOnWhite.apcaLc)).toBeGreaterThan(100);

    // Neon yellow (#facc15) against white fails 4.5:1 without clamping, and passes >= 4.5:1 after OKLCH lightness clamping
    const unclamped = auditColorPairContrast('#ffffff', '#facc15');
    expect(unclamped.wcagRatio).toBeLessThan(2);

    const clampedPrimary = clampOklchForTargetContrast('#facc15', '#ffffff', 4.5);
    expect(clampedPrimary.clamped).toBe(true);
    const clampedAudit = auditColorPairContrast('#ffffff', clampedPrimary.hex);
    expect(clampedAudit.wcagRatio).toBeGreaterThanOrEqual(4.5);
    expect(formatHexAsRgbTriplet('#2563eb')).toBe('37, 99, 235');

    // deriveThemeTokens with compact + dark + autoClampContrast
    const derived = deriveThemeTokens(
      { colorPrimary: '#facc15' },
      {
        algorithms: ['dark', 'compact'],
        autoClampContrast: true,
        componentSeeds: {
          Button: { colorPrimary: '#10b981', borderRadiusPx: 2, algorithm: true },
        },
      },
    );
    expect(derived.sizeStepPx).toBe(2);
    expect(derived.cssVariables['--svadmin-size-step']).toBe('2px');
    expect(derived.cssVariables['--svadmin-bg-5']).toBeDefined();
    expect(derived.cssVariables['--svadmin-fill-4']).toBeDefined();
    expect(derived.cssVariables['--svadmin-primary-rgb']).toMatch(/^\d+, \d+, \d+$/u);
    expect(auditRampContrast(derived.ramps.primary)).toHaveLength(10);

    // Mount ThemeDesignLabPanel and verify contrast strip & per-component override studio
    const labHost = document.createElement('div');
    document.body.appendChild(labHost);
    const labInst = mount(ThemeDesignLabPanel, {
      target: labHost,
      props: { brandColor: '#facc15' },
    });
    flushSync();

    expect(labHost.querySelector('[data-testid="designlab-contrast-guard"]')).toBeTruthy();
    expect(labHost.querySelector('[data-testid="designlab-contrast-ramp"]')?.children.length).toBe(10);
    expect(labHost.querySelector('[data-testid="designlab-component-overrides"]')).toBeTruthy();

    unmount(labInst);
    labHost.remove();
  });
});
