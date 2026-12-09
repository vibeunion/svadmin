import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import R52cHost from './r5-2c-a11y-rtl.test-host.svelte';
import { clearNotifications, notification } from '../notifications.svelte.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readSrc = (rel: string) => readFileSync(join(currentDir, '..', rel), 'utf8');

function hasNestedInteractive(container: Element): Element | null {
  const interactive = container.querySelectorAll('button, a[href], input, select, textarea, [role="button"], [role="treeitem"]');
  for (const el of interactive) {
    if (el.closest('[data-svadmin-component="DataTable"]') && el.tagName === 'TH') continue;
    const descendant = el.querySelector('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="checkbox"]');
    if (descendant && descendant !== el) return descendant;
  }
  return null;
}

describe('Wave R5-2C: ConfigProvider, renderEmpty, A11y & RTL parity', () => {
  beforeEach(() => {
    cleanup();
    clearNotifications();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    cleanup();
    clearNotifications();
  });

  it('propagates ConfigProvider.renderEmpty across empty-state base components', async () => {
    const { getByTestId } = render(R52cHost, { props: { scenario: 'render-empty' } });

    // Open popup-based controls so their empty dropdowns render
    const rsBtn = getByTestId('empty-richselect').querySelector('button');
    if (rsBtn) await fireEvent.click(rsBtn);
    const tsBtn = getByTestId('empty-treeselect').querySelector('button');
    if (tsBtn) await fireEvent.click(tsBtn);
    const acInput = getByTestId('empty-autocomplete').querySelector('input');
    if (acInput) await fireEvent.focus(acInput);
    const mentionsTa = getByTestId('empty-mentions').querySelector('textarea');
    if (mentionsTa) {
      mentionsTa.value = '@unknown';
      mentionsTa.setSelectionRange(8, 8);
      await fireEvent.input(mentionsTa);
    }

    const inlineTargets = [
      'empty-datatable',
      'empty-itemlist',
      'empty-tree',
      'empty-cascader',
      'empty-cascaderpanel',
      'empty-transfer',
      'empty-emptystate',
    ];

    for (const tid of inlineTargets) {
      const box = getByTestId(tid);
      expect(box.querySelector('[data-testid="custom-render-empty"]'), tid).not.toBeNull();
    }

    await waitFor(() => {
      const customNodes = document.body.querySelectorAll('[data-testid="custom-render-empty"]');
      expect(customNodes.length).toBeGreaterThanOrEqual(11);
    });
  });

  it('propagates ConfigProvider size and disabled defaults while preserving explicit prop overrides', () => {
    const { getByTestId } = render(R52cHost, { props: { scenario: 'config-propagation' } });

    expect(getByTestId('cfg-datatable').querySelector('[data-svadmin-component="DataTable"]')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-itemlist').querySelector('.svadmin-pro-list')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-tree').querySelector('.svadmin-tree')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-autocomplete').querySelector('[data-svadmin-component="AutoComplete"]')?.getAttribute('data-size')).toBe('compact');
    expect(getByTestId('cfg-cascader').querySelector('[data-testid="cascader"]')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-transfer').querySelector('[data-testid="transfer"]')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-steps').querySelector('.svadmin-steps')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-descriptions').querySelector('.svadmin-description-list-wrapper')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-collapse').querySelector('.svadmin-collapse')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-timeline').querySelector('.svadmin-timeline')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-segmented').querySelector('.svadmin-segmented-control')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-radiogroup').querySelector('.svadmin-radio-group')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-checkboxgroup').querySelector('.svadmin-checkbox-group')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-slider').querySelector('.svadmin-slider')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-rangeslider').querySelector('.svadmin-range-slider')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-rate').querySelector('.svadmin-rate')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-fileupload').querySelector('.svadmin-file-upload')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-inputsearch').querySelector('[data-size]')?.getAttribute('data-size')).toBe('compact');
    expect(getByTestId('cfg-password').querySelector('[data-size]')?.getAttribute('data-size')).toBe('compact');
    expect(getByTestId('cfg-tagsinput').querySelector('.svadmin-tags-input')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-otp').querySelector('input')?.className).toContain('h-7');
    expect(getByTestId('cfg-menu').querySelector('.svadmin-menu')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-pageheader').querySelector('.svadmin-page-header')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-progress').querySelector('.svadmin-progress')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-result').querySelector('.svadmin-result')?.getAttribute('data-size')).toBe('small');
    expect(getByTestId('cfg-spin').querySelector('.svadmin-spin .size-3\\.5')).not.toBeNull();
    expect(getByTestId('cfg-skeleton').querySelector('.svadmin-skeleton')?.getAttribute('data-size')).toBe('small');

    // Disabled propagation + explicit override checks
    expect((getByTestId('cfg-autocomplete').querySelector('input') as HTMLInputElement).disabled).toBe(true);
    expect(getByTestId('cfg-slider').querySelector('.svadmin-slider')?.getAttribute('data-disabled')).toBe('true');
    expect((getByTestId('cfg-rate').querySelector('button') as HTMLButtonElement).disabled).toBe(true);
    expect((getByTestId('cfg-otp').querySelector('input') as HTMLInputElement).disabled).toBe(true);

    const overrideSearch = getByTestId('cfg-override-search');
    expect(overrideSearch.querySelector('[data-size]')?.getAttribute('data-size')).toBe('lg');
    expect((overrideSearch.querySelector('input') as HTMLInputElement).disabled).toBe(false);
    expect(getByTestId('cfg-override-slider').querySelector('.svadmin-slider')?.getAttribute('data-disabled')).toBeNull();
  });

  it('prevents nested interactive elements and ensures keyboard A11y across fixed components', async () => {
    const { getByTestId } = render(R52cHost, { props: { scenario: 'a11y-controls' } });

    // Collapse: extra button must not sit inside toggle button, and aria-controls matches unique panel ID
    const collapseBox = getByTestId('a11y-collapse');
    expect(hasNestedInteractive(collapseBox)).toBeNull();
    const toggleBtn = collapseBox.querySelector<HTMLButtonElement>('button[aria-expanded]');
    const extraBtn = getByTestId('collapse-extra-btn');
    expect(toggleBtn).not.toBeNull();
    expect(toggleBtn?.contains(extraBtn)).toBe(false);
    const controlsId = toggleBtn?.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();
    expect(collapseBox.querySelector(`#${CSS.escape(controlsId ?? '')}`)).not.toBeNull();

    // Breadcrumbs: no anchor nested inside dropdown trigger button
    const breadcrumbsBox = getByTestId('a11y-breadcrumbs');
    expect(hasNestedInteractive(breadcrumbsBox)).toBeNull();
    expect(breadcrumbsBox.querySelector('a')?.closest('button')).toBeNull();

    // TimeRangePicker: clear button is sibling, not nested inside main button
    const trBox = getByTestId('a11y-timerangepicker');
    expect(hasNestedInteractive(trBox)).toBeNull();
    expect(trBox.querySelectorAll('button').length).toBeGreaterThanOrEqual(2);

    // FileUpload: wrapper does not duplicate role="button" when child is native <button>
    const uploadBox = getByTestId('a11y-fileupload');
    expect(hasNestedInteractive(uploadBox)).toBeNull();

    // Trigger: pressing Space inside child <input> does NOT open popup
    const triggerInput = getByTestId('trigger-input') as HTMLInputElement;
    await fireEvent.keyDown(triggerInput, { key: ' ' });
    expect(document.body.querySelector('[data-testid="trigger-popup-body"]')).toBeNull();

    // Anchor: renders <a href="#intro"> instead of <button>
    const anchorBox = getByTestId('a11y-anchor');
    const anchorLink = anchorBox.querySelector('a.svadmin-anchor__link');
    expect(anchorLink?.getAttribute('href')).toBe('#intro');

    // Calendar: year & month selects use Year/Month labels, not previousYear/previousMonth
    const calendarBox = getByTestId('a11y-calendar');
    const selects = calendarBox.querySelectorAll('select');
    expect(selects[0]?.getAttribute('aria-label')).toMatch(/Year|年份/);
    expect(selects[1]?.getAttribute('aria-label')).toMatch(/Month|月份/);

    // DataTable resizer: keyboard ArrowRight resizes column width
    const tableBox = getByTestId('a11y-datatable');
    const resizer = tableBox.querySelector<HTMLElement>('[role="separator"]');
    expect(resizer?.getAttribute('tabindex')).toBe('0');
    expect(resizer?.getAttribute('aria-orientation')).toBe('vertical');
    if (resizer) {
      await fireEvent.keyDown(resizer, { key: 'ArrowRight' });
      expect(resizer.getAttribute('aria-valuenow')).toBe('128');
    }

    // Popconfirm with plain text child gets accessible role="button" + tabindex="0"
    const popBox = getByTestId('a11y-popconfirm');
    const popTrigger = popBox.querySelector('.svadmin-popconfirm__trigger');
    expect(popTrigger?.getAttribute('role')).toBe('button');
    expect(popTrigger?.getAttribute('tabindex')).toBe('0');

    // DropdownButton: submenu opens via ArrowRight keyboard navigation
    const dropBox = getByTestId('a11y-dropdownbutton');
    const menuTrigger = dropBox.querySelectorAll('button')[1];
    if (menuTrigger) await fireEvent.click(menuTrigger);
    await waitFor(() => {
      expect(document.body.querySelector('[data-slot="dropdown-menu-sub-trigger"]')).not.toBeNull();
    });
    const subTrigger = document.body.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-trigger"]');
    if (subTrigger) await fireEvent.keyDown(subTrigger, { key: 'ArrowRight' });
    await waitFor(() => {
      expect(document.body.textContent).toContain('Sub Action');
    });
  });

  it('handles RTL keyboard/geometry inversion and localized component labels', async () => {
    const sliderChanges: Array<number | [number, number]> = [];
    const rateChanges: number[] = [];
    const splitterResizes: number[][] = [];

    const { getByTestId } = render(R52cHost, {
      props: {
        scenario: 'rtl-locale',
        onSliderChange: (v) => sliderChanges.push(v),
        onRateChange: (v) => rateChanges.push(v),
        onSplitterResize: (s) => splitterResizes.push(s),
      },
    });

    notification.info('RTL Notice');
    await waitFor(() => {
      expect(document.body.querySelector('.svadmin-notification-host')?.getAttribute('aria-label')).toContain('通知');
    });

    // RTL Slider uses inset-inline-start, rtl:translate-x-1/2 tooltip, and ArrowLeft increases value
    const rtlSlider = getByTestId('rtl-slider');
    const sliderThumb = rtlSlider.querySelector<HTMLElement>('[role="slider"]');
    expect(sliderThumb?.getAttribute('style')).toContain('inset-inline-start:');
    expect(rtlSlider.querySelector('[data-slot="slider-tooltip"]')?.className).toContain('rtl:translate-x-1/2');
    if (sliderThumb) await fireEvent.keyDown(sliderThumb, { key: 'ArrowLeft' });
    expect(sliderChanges.at(-1)).toBe(41);

    // RTL RangeSlider localized min/max labels
    const rtlRange = getByTestId('rtl-rangeslider');
    const rangeThumbs = rtlRange.querySelectorAll<HTMLElement>('[role="slider"]');
    expect(rangeThumbs[0]?.getAttribute('aria-label')).toBe('最小值');
    expect(rangeThumbs[1]?.getAttribute('aria-label')).toBe('最大值');

    // RTL Rate ArrowLeft increments rating
    const firstStar = getByTestId('rtl-rate').querySelector<HTMLElement>('[role="radio"]');
    if (firstStar) await fireEvent.keyDown(firstStar, { key: 'ArrowLeft' });
    expect(rateChanges.at(-1)).toBe(3);

    // RTL PageHeader back arrow flips & uses zh-CN label
    const rtlPageHeader = getByTestId('rtl-pageheader');
    expect(rtlPageHeader.querySelector('svg')?.getAttribute('class')).toContain('rtl:rotate-180');

    // RTL Badge offset flips horizontal sign, Avatar trigger flips transform
    const badgeEl = getByTestId('rtl-badge').querySelector<HTMLElement>('[data-slot="badge-count"]');
    expect(badgeEl?.getAttribute('style')).toContain('-50%');
    expect(badgeEl?.getAttribute('style')).toContain('-4px');
    expect(getByTestId('rtl-avatar').querySelector('.svadmin-avatar-trigger')?.className).toContain('rtl:-translate-x-1/4');

    // RTL Splitter ArrowLeft increases first panel size in RTL
    const splitterBar = getByTestId('rtl-splitter').querySelector<HTMLElement>('[role="separator"]');
    if (splitterBar) await fireEvent.keyDown(splitterBar, { key: 'ArrowLeft' });
    expect(splitterResizes.at(-1)?.[0]).toBe(55);

    // Localized zh-CN defaults for TimePickerPanel, CommentThread, FloatButtonBackTop, Tour
    const timeCols = getByTestId('rtl-timepickerpanel').querySelectorAll('[role="listbox"]');
    expect(timeCols[0]?.getAttribute('aria-label')).toBe('时');
    expect(timeCols[1]?.getAttribute('aria-label')).toBe('分');
    expect(timeCols[2]?.getAttribute('aria-label')).toBe('秒');
    expect(timeCols[3]?.getAttribute('aria-label')).toBe('时段');

    const commentBox = getByTestId('rtl-comment');
    expect(commentBox.querySelector('section')?.getAttribute('aria-label')).toBe('评论列表');
    expect(commentBox.textContent).toContain('暂无评论');
    expect(getByTestId('rtl-floatbutton-backtop').querySelector('button')?.getAttribute('aria-label')).toBe('回到顶部');

    // Tour uses localized eyebrow and RTL ArrowLeft advances to step 2
    const tourDialog = document.body.querySelector<HTMLElement>('[role="dialog"].svadmin-tour__panel');
    expect(tourDialog?.textContent).toContain('功能引导');
    if (tourDialog) await fireEvent.keyDown(tourDialog, { key: 'ArrowLeft' });
    await waitFor(() => {
      expect(tourDialog?.textContent).toContain('Step B');
    });

    // Static CSS checks for ImagePreview centered left:50% & Tour/Trigger logical border-inline-start
    const imagePreviewSrc = readSrc('components/ImagePreview.svelte');
    expect(imagePreviewSrc).toContain('left: 50%;');
    expect(imagePreviewSrc).not.toMatch(/\.svadmin-image-preview__(?:toolbar|thumbs)[^}]*inset-inline-start:\s*50%/);
    expect(readSrc('components/Tour.svelte')).toContain('border-inline-start: 1px solid var(--border);');
    expect(readSrc('components/Trigger.svelte')).toContain('border-inline-start: 1px solid var(--border);');
    const testHostSrc = readSrc('components/r5-2c-a11y-rtl.test-host.svelte');
    expect(testHostSrc.length).toBeGreaterThan(0);
  });
});
