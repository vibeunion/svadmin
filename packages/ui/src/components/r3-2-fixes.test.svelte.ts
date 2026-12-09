import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requireValue } from '../../../../scripts/test-assertions';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n';
import Host from './r3-2-fixes.test-host.svelte';
import RichSelect from './RichSelect.svelte';
import ListPagination from './ListPagination.svelte';
import Affix from './Affix.svelte';
import EditableTabs from './EditableTabs.svelte';
import Image from './Image.svelte';
import ImagePreview from './ImagePreview.svelte';
import { Avatar } from './ui/avatar/index.js';
import Rate from './Rate.svelte';
import Slider from './Slider.svelte';
import TagsInput from './TagsInput.svelte';
import OtpInput from './OtpInput.svelte';
import PasswordInput from './PasswordInput.svelte';
import DatePicker from './DatePicker.svelte';
import DateTimePicker from './DateTimePicker.svelte';
import TimePickerPanel from './TimePickerPanel.svelte';
import Tour from './Tour.svelte';
import FloatButtonBackTop from './FloatButtonBackTop.svelte';
import FileUpload from './FileUpload.svelte';
import ColorPicker from './ColorPicker.svelte';
import { notification } from '../notifications.svelte.js';
import NotificationHost from './NotificationHost.svelte';
import StatisticTimer from './StatisticTimer.svelte';
import Carousel from './Carousel.svelte';
import Collapse from './Collapse.svelte';
import Timeline from './Timeline.svelte';
import DirectoryTree from './DirectoryTree.svelte';
import Tree from './Tree.svelte';
import Result from './Result.svelte';
import EmptyState from './EmptyState.svelte';
import ContextMenu from './ContextMenu.svelte';
import Menu from './Menu.svelte';
import MentionsInput from './MentionsInput.svelte';
import type { FormInstance } from './form-context.svelte.js';

afterEach(() => {
  cleanup();
  notification.config({ maxCount: undefined });
  notification.clear();
  vi.useRealTimers();
});

const textSnippet = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('R3-2 base component fixes, keyboard a11y, and form system', () => {
  it('RichSelect supports aria-activedescendant, Enter-to-create while filtered, virtual groups, controlled open, and onPopupScroll', async () => {
    const onOpenChange = vi.fn();
    const onCreate = vi.fn();
    const onPopupScroll = vi.fn();
    const view = render(RichSelect, {
      props: {
        open: true,
        allowCreate: true,
        showSearch: true,
        virtual: true,
        options: [
          { value: 'a1', label: 'Alpha One', group: 'Group A' },
          { value: 'a2', label: 'Alpha Two', group: 'Group A' },
        ],
        onDropdownVisibleChange: onOpenChange,
        onCreate,
        onPopupScroll,
      },
    });
    const combo = view.getByRole('combobox');
    await waitFor(() => {
      expect(document.querySelector('[role="listbox"]')).toBeTruthy();
    });
    expect(document.body.textContent).toContain('Group A');
    expect(combo.getAttribute('aria-activedescendant')).toBeTruthy();

    const searchInput = requireValue(document.querySelector<HTMLInputElement>('input[type="search"]'));
    expect(searchInput).toBeTruthy();
    await fireEvent.input(searchInput, { target: { value: 'Alpha' } });
    await fireEvent.keyDown(searchInput, { key: 'Enter' });
    expect(onCreate).toHaveBeenCalledWith('Alpha');

    const listbox = requireValue(document.querySelector<HTMLElement>('[role="listbox"]'));
    await fireEvent.scroll(listbox);
    expect(onPopupScroll).toHaveBeenCalledTimes(1);

    await fireEvent.keyDown(combo, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('ListPagination handles zero-total range and localized -5/+5 jumpers, Affix handles offsetBottom & target()', () => {
    const pag = render(ListPagination, {
      props: { total: 0, page: 1, pageSize: 10, showTotal: (t, [s, e]) => `${s}-${e} / ${t}` },
    });
    expect(pag.container.textContent).toContain('0-0 / 0');

    cleanup();
    const pagMulti = renderWithI18n(ListPagination, {
      props: { total: 100, page: 6, pageSize: 10 },
    }, 'zh-CN');
    const prev5 = pagMulti.container.querySelector('[aria-label="向前 5 页"]');
    const next5 = pagMulti.container.querySelector('[aria-label="向后 5 页"]');
    expect(prev5).toBeTruthy();
    expect(next5).toBeTruthy();

    cleanup();
    const targetDiv = document.createElement('div');
    const affix = render(Affix, {
      props: { offsetBottom: 24, target: () => targetDiv, children: textSnippet('Bottom') },
    });
    const root = affix.container.querySelector('.svadmin-affix') as HTMLElement;
    expect(root.getAttribute('style')).toContain('bottom: 24px');
    expect(root.getAttribute('style')).not.toContain('top:');
  });

  it('Splitter supports last-panel collapse and lazy drag preview, Watermark propagates to Dialog portal', async () => {
    const view = render(Host, { props: { scenario: 'splitter-lazy-last' } });
    const collapseBtn = view.container.querySelector('[data-svadmin-splitter-collapse]') as HTMLButtonElement;
    expect(collapseBtn).toBeTruthy();
    await fireEvent.click(collapseBtn);
    const panels = view.container.querySelectorAll<HTMLElement>('[data-svadmin-splitter-panel]');
    expect(panels[1]?.getAttribute('data-collapsed')).toBe('true');
    await fireEvent.click(collapseBtn);

    const splitterEl = view.container.querySelector('.svadmin-splitter') as HTMLElement;
    Object.defineProperty(splitterEl, 'clientWidth', { value: 400, configurable: true });
    const gutter = requireValue(view.container.querySelector<HTMLElement>('[role="separator"]'));
    await fireEvent.pointerDown(gutter, { clientX: 100, pointerId: 1 });
    await fireEvent.pointerMove(window, { clientX: 140 });
    expect(view.container.querySelector('[data-svadmin-splitter-preview="true"]')).toBeTruthy();
    await fireEvent.pointerUp(window, { clientX: 140 });
    expect(view.container.querySelector('[data-svadmin-splitter-preview="true"]')).toBeNull();

    cleanup();
    render(Host, { props: { scenario: 'watermark-dialog' } });
    await waitFor(() => {
      expect(document.querySelector('[data-slot="dialog-content"] [data-svadmin-watermark-overlay="true"]')).toBeTruthy();
    });
  });

  it('EditableTabs and Image avoid nested buttons, Image/Avatar reset error on src change, ImagePreview resets zoom on move', async () => {
    const tabsView = render(EditableTabs, {
      props: { items: [{ value: 'a', label: 'Tab A', closable: true }], value: 'a' },
    });
    expect(tabsView.container.querySelectorAll('button button').length).toBe(0);

    cleanup();
    const imgView = render(Image, {
      props: { src: 'broken.png', alt: 'Demo', preview: true, actions: textSnippet('Act') },
    });
    expect(imgView.container.querySelectorAll('button button').length).toBe(0);
    const imgEl = requireValue(imgView.container.querySelector('img'));
    await fireEvent.error(imgEl);
    expect(imgView.container.querySelector('.svadmin-image__fallback')).toBeTruthy();
    await imgView.rerender({ src: 'fixed.png', alt: 'Demo', preview: true });
    expect(imgView.container.querySelector('.svadmin-image__fallback')).toBeNull();

    cleanup();
    const avView = render(Avatar, { props: { src: 'bad.png', alt: 'User', color: 'blue' } });
    expect(avView.container.querySelector('[data-color="blue"]')).toBeTruthy();
    await fireEvent.error(requireValue(avView.container.querySelector('img')));
    expect(avView.container.querySelector('img')).toBeNull();
    await avView.rerender({ src: 'good.png', alt: 'User', color: 'blue' });
    expect(avView.container.querySelector('img')).toBeTruthy();

    cleanup();
    const previewView = render(ImagePreview, {
      props: { open: true, src: '1.png', images: [{ src: '1.png', alt: 'One' }, { src: '2.png', alt: 'Two' }], initialIndex: 0 },
    });
    await waitFor(() => {
      expect(document.querySelectorAll('[aria-label^="Close"]').length).toBe(1);
      expect(document.querySelector('[aria-label="Close preview"]')).toBeTruthy();
    });
    const zoomInBtn = requireValue(document.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]'));
    await fireEvent.click(zoomInBtn);
    expect(document.querySelector('.svadmin-image-preview__stage img')?.getAttribute('style')).not.toContain('scale(1, 1)');
    const nextBtn = requireValue(document.querySelector<HTMLButtonElement>('[aria-label="Next image"]'));
    await fireEvent.click(nextBtn);
    expect(document.querySelector('.svadmin-image-preview__stage img')?.getAttribute('style')).toContain('scale(1, 1)');
    void previewView;
  });

  it('Rate half-star focus & aria-checked, Slider reverse & step=null, TagsInput/OtpInput/PasswordInput fixes', async () => {
    const rateView = render(Rate, { props: { allowHalf: true, value: 2.5 } });
    const radios = rateView.getAllByRole('radio');
    expect(radios[2]?.getAttribute('aria-checked')).toBe('mixed');
    expect(radios[2]?.getAttribute('tabindex')).toBe('0');

    cleanup();
    const sliderChanges: number[] = [];
    const sliderView = render(Slider, {
      props: {
        min: 0,
        max: 100,
        step: null,
        reverse: true,
        value: 25,
        marks: { 0: '0', 25: '25', 70: '70', 100: '100' },
        onchange: (v: number) => sliderChanges.push(v),
      },
    });
    const sliderThumb = requireValue(sliderView.container.querySelector<HTMLElement>('[role="slider"]'));
    expect(sliderThumb.getAttribute('aria-valuenow')).toBe('25');
    // Reverse horizontal: ArrowLeft moves visually left (towards max) to the next mark (70)
    await fireEvent.keyDown(sliderThumb, { key: 'ArrowLeft' });
    expect(sliderChanges.at(-1)).toBe(70);

    cleanup();
    const tagValues: string[][] = [];
    const tagsView = render(TagsInput, {
      props: {
        status: 'error',
        tokenSeparators: [',', ';'],
        onchange: (vals) => tagValues.push(vals),
      },
    });
    const tagInput = requireValue(tagsView.container.querySelector<HTMLInputElement>('input'));
    expect(tagInput.getAttribute('aria-invalid')).toBe('true');
    await fireEvent.paste(tagInput, { clipboardData: { getData: () => 'one,two;three' } });
    expect(tagValues.at(-1)).toEqual(['one', 'two', 'three']);

    cleanup();
    let otpVal = '';
    const otpView = render(OtpInput, {
      props: {
        length: 4,
        mask: '●',
        formatter: (s) => s.toUpperCase(),
        onchange: (v) => { otpVal = v; },
      },
    });
    const firstOtp = requireValue(otpView.container.querySelectorAll<HTMLInputElement>('input')[0]);
    await fireEvent.paste(firstOtp, { clipboardData: { getData: () => 'ab12' } });
    expect(otpVal).toBe('AB12');
    expect(firstOtp.value).toBe('●');

    cleanup();
    const pwdView = render(PasswordInput, { props: { id: 'pwd-test', size: 'small', status: 'error', label: 'Secret' } });
    const pwdInput = requireValue(pwdView.container.querySelector<HTMLInputElement>('input'));
    expect(pwdInput.getAttribute('data-size')).toBe('compact');
    expect(pwdInput.getAttribute('data-input-state')).toBe('error');
  });

  it('DatePicker/DateTimePicker/TimePickerPanel open, multiple chip removal, single showTime field, Tour & FloatButtonBackTop', async () => {
    const onMulti = vi.fn();
    const dp = render(DatePicker, {
      props: {
        panel: true,
        multiple: true,
        showTime: true,
        values: ['2026-09-10', '2026-09-12'],
        onChangeMultiple: onMulti,
      },
    });
    const chipRemove = requireValue(dp.container.querySelector<HTMLButtonElement>('[data-date-chip-remove="2026-09-10"]'));
    await fireEvent.click(chipRemove);
    expect(onMulti).toHaveBeenCalledWith(['2026-09-12']);
    await fireEvent.click(requireValue(dp.container.querySelector<HTMLElement>('.svadmin-date-picker__trigger')));
    await waitFor(() => {
      expect(document.querySelector('[data-date-picker-time-panel]')).toBeTruthy();
      expect(document.querySelectorAll('input[type="time"]').length).toBe(0);
    });

    cleanup();
    const dt = render(DateTimePicker, { props: { panel: true, value: '2026-09-10T10:00:00' } });
    await fireEvent.click(requireValue(dt.container.querySelector<HTMLElement>('.svadmin-date-picker__trigger')));
    await waitFor(() => {
      expect(document.querySelector('[aria-label="Previous year"]')).toBeTruthy();
    });

    cleanup();
    const tp = render(TimePickerPanel, { props: { value: '09:15:30' } });
    const hourBtn = requireValue(tp.container.querySelector<HTMLButtonElement>('[data-time-col="hour"] button.is-selected'));
    hourBtn.focus();
    await fireEvent.keyDown(hourBtn, { key: 'End' });
    expect(document.activeElement?.textContent?.trim()).toBe('23');

    cleanup();
    const tourTarget = document.createElement('button');
    tourTarget.id = 'tour-target-btn';
    document.body.appendChild(tourTarget);
    render(Tour, {
      props: { open: true, portal: true, steps: [{ target: '#tour-target-btn', title: 'Step 1', description: 'Look' }] },
    });
    await waitFor(() => {
      expect(document.querySelector('[data-svadmin-component="TourGuide"] .svadmin-tour__arrow')).toBeTruthy();
    });
    tourTarget.remove();

    cleanup();
    const bt = render(FloatButtonBackTop, { props: { visibilityHeight: 0 } });
    expect(bt.container.querySelector('[data-standalone="true"]')?.classList.contains('fixed')).toBe(true);
  });

  it('FileUpload picture-list/customRequest, ColorPicker hsl/hsv/keys, Notification maxCount/onClose, ModalConfirm props & async spinner', async () => {
    const customRequest = vi.fn(({ onSuccess }: { file: File; onSuccess: () => void }) => { onSuccess(); });
    const fu = render(FileUpload, {
      props: { listType: 'picture-list', customRequest },
    });
    const fileInput = requireValue(fu.container.querySelector<HTMLInputElement>('input[type="file"]'));
    const file = new File(['hello'], 'photo.png', { type: 'image/png' });
    await fireEvent.change(fileInput, { target: { files: [file] } });
    await waitFor(() => {
      expect(customRequest).toHaveBeenCalledTimes(1);
      expect(fu.container.querySelector('.svadmin-upload--picture-list')).toBeTruthy();
    });

    cleanup();
    const colorChanges: string[] = [];
    const cp = render(ColorPicker, {
      props: { panel: true, format: 'hsl', value: '#ff0000', onchange: (v) => colorChanges.push(v) },
    });
    await fireEvent.click(requireValue(cp.container.querySelector<HTMLButtonElement>('.svadmin-color-picker__trigger')));
    const sv = await waitFor(() => requireValue(document.querySelector<HTMLElement>('[data-svadmin-color-sv]')));
    await fireEvent.keyDown(sv, { key: 'ArrowLeft' });
    expect(colorChanges.at(-1)).toMatch(/^hsla?\(/);

    cleanup();
    const onClose = vi.fn();
    render(NotificationHost);
    notification.config({ maxCount: 1 });
    notification.open({ id: 'n1', title: 'First', duration: 0, onClose });
    notification.open({ id: 'n2', title: 'Second', duration: 0 });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(notification.items).toHaveLength(1);

    cleanup();
    const mcView = render(Host, { props: { scenario: 'modal-confirm-host' } });
    await fireEvent.click(mcView.getByTestId('launch-confirm'));
    await waitFor(() => {
      expect(document.body.textContent).toContain('Confirm Action');
    });
    const okBtn = requireValue(document.querySelector<HTMLButtonElement>('[data-alert-dialog-action]'));
    expect(okBtn).toBeTruthy();
    expect(document.querySelector('[data-alert-dialog-content]')?.getAttribute('data-centered')).toBe('true');
    expect(document.querySelector('[data-alert-dialog-content]')?.getAttribute('style')).toContain('640px');
    expect(document.querySelector<HTMLButtonElement>('[data-alert-dialog-cancel]')?.disabled).toBe(true);
    await fireEvent.click(okBtn);
    expect(okBtn.disabled).toBe(true);
    expect(okBtn.querySelector('.animate-spin')).toBeTruthy();
    await waitFor(() => {
      expect(document.body.textContent).not.toContain('Confirm Action');
    });
  });

  it('Batch 4 & Batch 5 components cover Row/Col responsive, Timer, Carousel, Collapse, Timeline, Tree/DirectoryTree, Result/Empty, ContextMenu/DropdownMenu/Tabs/Spin/Menu/Mentions', async () => {
    const rowView = render(Host, { props: { scenario: 'row-col-responsive', wrap: false } });
    expect(rowView.container.querySelector('.svadmin-row')?.getAttribute('data-wrap')).toBe('false');

    cleanup();
    const onfinish = vi.fn();
    const timerView = render(StatisticTimer, { props: { type: 'countdown', value: Date.now() - 1000, onfinish } });
    expect(onfinish).toHaveBeenCalledTimes(1);
    await timerView.rerender({ type: 'countdown', value: Date.now() - 500, onfinish });
    expect(onfinish).toHaveBeenCalledTimes(2);

    cleanup();
    const carouselChanges: number[] = [];
    const car = render(Carousel, {
      props: { count: 3, onchange: (i) => carouselChanges.push(i), children: textSnippet('Slide') },
    });
    await fireEvent.keyDown(requireValue(car.container.querySelector('.svadmin-carousel')), { key: 'ArrowRight' });
    expect(carouselChanges).toEqual([1]);

    cleanup();
    const col = render(Collapse, {
      props: {
        collapsible: 'icon',
        ghost: true,
        items: [{ id: '1', title: 'One', content: textSnippet('Body') }],
      },
    });
    expect(col.container.querySelector('.svadmin-collapse--ghost')).toBeTruthy();

    cleanup();
    const tl = render(Timeline, {
      props: { reverse: true, pending: 'Loading more...', items: [{ id: '1', title: 'Item 1' }] },
    });
    const firstLi = tl.container.querySelector('li');
    expect(firstLi?.getAttribute('data-pending')).toBe('true');

    cleanup();
    const dt = render(DirectoryTree, {
      props: { searchValue: 'readme', nodes: [{ id: 'dir', label: 'src', children: [{ id: 'f', label: 'readme.md' }] }] },
    });
    expect(dt.container.querySelector('[role="tree"]')?.getAttribute('data-block-node')).toBe('true');
    expect(dt.container.textContent).toContain('readme.md');

    cleanup();
    const treeView = render(Tree, {
      props: { nodes: [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }] },
    });
    const firstNode = requireValue(treeView.container.querySelector<HTMLElement>('[data-node-id="a"]'));
    firstNode.focus();
    await fireEvent.keyDown(firstNode, { key: 'End' });
    await waitFor(() => {
      expect(document.activeElement?.getAttribute('data-node-id')).toBe('b');
    });

    cleanup();
    const res = render(Result, { props: { status: 'success', title: 'Done' } });
    expect(res.container.querySelector('.svadmin-result__icon')?.classList.contains('text-success')).toBe(true);
    const emp = render(EmptyState, { props: { title: 'Nothing', description: false } });
    expect(emp.container.querySelector('p')).toBeNull();

    cleanup();
    const dm = render(Host, { props: { scenario: 'dropdown-submenu' } });
    const dmTrigger = dm.getByRole('button', { name: 'Actions' });
    await fireEvent.keyDown(dmTrigger, { key: 'ArrowDown' });
    await waitFor(() => {
      // 下拉菜单经 portal 渲染到 body
      expect(document.body.querySelector('[role="menu"]')).toBeTruthy();
    });
    await fireEvent.keyDown(dmTrigger, { key: 'Escape' });

    cleanup();
    const cm = render(ContextMenu, {
      props: {
        items: [{ key: 'parent', label: 'Parent', children: [{ key: 'child', label: 'Child' }] }],
        children: textSnippet('Zone'),
      },
    });
    await fireEvent.contextMenu(requireValue(cm.container.querySelector('[data-svadmin-component="ContextMenu"]')), { clientX: 20, clientY: 20 });
    const parentBtn = requireValue(document.querySelector<HTMLButtonElement>('[data-context-menu-key="parent"]'));
    parentBtn.focus();
    await fireEvent.keyDown(parentBtn, { key: 'ArrowRight' });
    await waitFor(() => {
      expect(document.body.textContent).toContain('Child');
    });

    cleanup();
    const tabsA11y = render(Host, { props: { scenario: 'tabs-a11y' } });
    const tab1 = tabsA11y.getByRole('tab', { name: 'Tab 1' });
    const panel1 = tabsA11y.getByRole('tabpanel');
    expect(tab1.getAttribute('aria-controls')).toBe(panel1.id);
    expect(panel1.getAttribute('aria-labelledby')).toBe(tab1.id);

    cleanup();
    const spinFs = render(Host, { props: { scenario: 'spin-fullscreen' } });
    expect(spinFs.container.querySelector('.svadmin-spin-children')?.hasAttribute('inert')).toBe(true);
    expect(document.querySelector('[data-fullscreen="true"]')).toBeTruthy();

    cleanup();
    const menuH = render(Menu, {
      props: { mode: 'horizontal', items: [{ id: 'm1', label: 'M1' }, { id: 'm2', label: 'M2' }] },
    });
    const m1 = menuH.getByRole('button', { name: 'M1' });
    m1.focus();
    await fireEvent.keyDown(m1, { key: 'ArrowRight' });
    expect(document.activeElement?.textContent).toContain('M2');

    cleanup();
    const mentions = render(MentionsInput, { props: { users: [{ id: 'u1', label: 'Bob' }] } });
    const ta = requireValue(mentions.container.querySelector<HTMLTextAreaElement>('textarea'));
    ta.value = '@B';
    ta.selectionStart = 2;
    await fireEvent.input(ta);
    expect(mentions.getByRole('listbox')).toBeTruthy();
    expect(ta.getAttribute('aria-activedescendant')).toBeTruthy();
  });

  it('Form system supports nested NamePath, label for + aria-describedby, async validating, disabled/size propagation, offset, initialValue, tooltip, and i18n messages', async () => {
    let formApi!: FormInstance;
    let getModel!: () => Record<string, unknown>;
    const view = render(Host, {
      props: {
        scenario: 'form-system',
        formDisabled: false,
        formSize: 'small',
        asyncRuleDelayMs: 40,
        onFormReady: (api, reader) => { formApi = api; getModel = reader; },
      },
    });

    expect(formApi.getFieldValue('user.profile[0].email')).toBe('init@example.com');
    expect(formApi.getFieldValue(['user', 'role'])).toBe('admin');

    const inputEl = requireValue(view.container.querySelector<HTMLInputElement>('input'));
    const labelEl = requireValue(view.container.querySelector<HTMLLabelElement>('label'));
    expect(labelEl.getAttribute('for')).toBe(inputEl.id);
    expect(inputEl.getAttribute('aria-describedby')).toContain('-help');
    expect(inputEl.getAttribute('data-size')).toBe('compact');

    const tooltipBtn = requireValue(view.container.querySelector<HTMLButtonElement>('[data-slot="form-item-tooltip-trigger"]'));
    await fireEvent.mouseEnter(tooltipBtn);
    expect(view.getByRole('tooltip').textContent).toContain('Primary contact email');

    const itemControl = requireValue(view.container.querySelectorAll<HTMLElement>('.svadmin-form-item__control')[0]);
    expect(itemControl.getAttribute('style')).toContain('margin-inline-start');

    formApi.setFieldValue('user.profile[0].email', 'invalid-email');
    const valPromise = formApi.validateFields(['user.profile[0].email']);
    await waitFor(() => {
      expect(view.container.querySelector('[data-svadmin-component="FormItem"]')?.getAttribute('data-validate-status')).toBe('validating');
    });
    const res = await valPromise;
    expect(res.valid).toBe(false);
    expect(view.container.querySelector('[role="alert"]')?.textContent).toContain('Must include @');

    formApi.resetFields(['user.profile[0].email']);
    expect(getModel()['user']).toMatchObject({ profile: [{ email: 'init@example.com' }] });

    await view.rerender({
      scenario: 'form-system',
      formDisabled: true,
      formSize: 'small',
      onFormReady: (api, reader) => { formApi = api; getModel = reader; },
    });
    expect(view.container.querySelector<HTMLInputElement>('input')?.disabled).toBe(true);
  });
});
