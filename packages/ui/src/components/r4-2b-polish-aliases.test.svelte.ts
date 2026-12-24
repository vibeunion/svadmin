import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  WeekPicker,
  MonthPicker,
  QuarterPicker,
  YearPicker,
  RangePicker,
  FormList,
  InputPassword,
  InputTextArea,
} from '../r4-exports.js';
import * as proIndex from '../pro/index.js';
import * as r4Exports from '../r4-exports.js';
import TypographyText from './TypographyText.svelte';
import TypographyEllipsis from './TypographyEllipsis.svelte';
import Text from './Text.svelte';
import Watermark from './Watermark.svelte';
import ImagePreview from './ImagePreview.svelte';
import Calendar from './Calendar.svelte';
import ItemList from './ItemList.svelte';
import FileUpload from './FileUpload.svelte';
import Rate from './Rate.svelte';
import Transfer from './Transfer.svelte';
import BackTop from './BackTop.svelte';
import QRCode from './QRCode.svelte';
import OtpInput from './OtpInput.svelte';
import Masonry from './Masonry.svelte';
import ResizeBox from './ResizeBox.svelte';
import Affix from './Affix.svelte';
import CheckCard from './CheckCard.svelte';
import DraggableRowTable from './DraggableRowTable.svelte';
import Avatar from './ui/avatar/avatar.svelte';

afterEach(() => cleanup());

const currentDir = dirname(fileURLToPath(import.meta.url));
const readComp = (rel: string) => readFileSync(join(currentDir, rel), 'utf8');
const textSnippet = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('R4-2B Typography, Watermark, ImagePreview & Calendar', () => {
  it('TypographyText supports keyboard (<kbd>), --svadmin-text-body size, wrapped autoSize & maxRows, and Text wraps it', async () => {
    const src = readComp('TypographyText.svelte');
    expect(src).not.toContain('<style');
    expect(src).toContain('[font-size:var(--svadmin-text-body)]');

    const kbdView = render(TypographyText, { text: 'Ctrl+K', keyboard: true });
    const kbd = kbdView.container.querySelector('kbd');
    expect(kbd).not.toBeNull();
    expect(kbd?.textContent).toBe('Ctrl+K');

    const textView = render(Text, { type: 'danger', keyboard: true, children: textSnippet('Esc') });
    expect(textView.container.querySelector('.svadmin-text[data-type="danger"] kbd')).not.toBeNull();

    const longText = 'A'.repeat(180);
    const autoView = render(TypographyText, {
      text: longText,
      editable: { autoSize: { minRows: 2, maxRows: 4 } },
    });
    await fireEvent.click(autoView.getByRole('button', { name: 'Edit text' }));
    const textarea = autoView.container.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea).not.toBeNull();
    expect(Number(textarea.getAttribute('rows'))).toBe(4);
  });

  it('TypographyEllipsis keeps suffix outside the clamped overflow-hidden box', () => {
    const view = render(TypographyEllipsis, {
      rows: 2,
      suffix: '...ReadMore',
      children: textSnippet('Very long paragraph content that wraps across lines'),
    });
    const clamped = view.container.querySelector('.svadmin-typography-ellipsis__content.is-clamped');
    const suffix = view.container.querySelector('.svadmin-typography-ellipsis__suffix');
    expect(clamped).not.toBeNull();
    expect(suffix?.textContent).toBe('...ReadMore');
    expect(clamped?.contains(suffix)).toBe(false);
  });

  it('Watermark restores opacity, z-index, transform, background-image, and class tampering', async () => {
    const view = render(Watermark, { content: 'SECRET', zIndex: 12, antiTamper: true });
    const overlay = view.container.querySelector<HTMLElement>('[data-svadmin-watermark-overlay="true"]');
    expect(overlay).not.toBeNull();
    if (!overlay) return;

    overlay.style.opacity = '0';
    overlay.style.zIndex = '-5';
    overlay.style.transform = 'scale(0)';
    overlay.style.backgroundImage = 'none';
    overlay.className = 'tampered-class';

    await new Promise((r) => setTimeout(r, 30));

    expect(overlay.style.opacity).toBe('1');
    expect(overlay.style.zIndex).toBe('12');
    expect(overlay.style.transform).toBe('none');
    expect(overlay.className).toContain('pointer-events-none');
  });

  it('ImagePreview uses full-viewport dark lightbox and keys duplicate thumbnail URLs without crashing', async () => {
    const src = readComp('ImagePreview.svelte');
    expect(src).not.toContain('<style');
    expect(src).toContain('!bg-[var(--svadmin-mask)]');

    const view = render(ImagePreview, {
      open: true,
      src: 'https://example.test/same.png',
      images: [
        { src: 'https://example.test/same.png', alt: 'Copy 1' },
        { src: 'https://example.test/same.png', alt: 'Copy 2' },
      ],
    });

    await waitFor(() => {
      const thumbs = document.querySelectorAll('.svadmin-image-preview__thumbs button');
      expect(thumbs.length).toBe(2);
    });
    void view;
  });

  it('Calendar renders event labels in full-page mode (card=false) and localizes mode buttons', () => {
    const enView = render(Calendar, {
      props: {
        value: '2026-12-08',
        locale: 'en-US',
        card: false,
        events: [{ id: 'e1', date: '2026-12-08', label: 'Sprint Review', tone: 'info' }],
      },
    });
    expect(enView.container.querySelector('.svadmin-calendar__event-label')?.textContent).toContain('Sprint Review');
    expect(enView.container.querySelector('[data-calendar-mode="month"]')?.textContent).toBe('Month');
    expect(enView.container.querySelector('[data-calendar-mode="year"]')?.textContent).toBe('Year');

    cleanup();
    const zhView = render(Calendar, { props: { value: '2026-12-08', locale: 'zh-CN', card: false } });
    expect(zhView.container.querySelector('[data-calendar-mode="month"]')?.textContent).toBe('月');
    expect(zhView.container.querySelector('[data-calendar-mode="year"]')?.textContent).toBe('年');
  });
});

describe('R4-2B ItemList & FileUpload', () => {
  it('ItemList supports scrollLoading, hoverable, size, responsive grid, scrollable onReachBottom, and full virtual rows', async () => {
    const onReachBottom = vi.fn();
    const items = [
      { id: '1', title: 'Alpha', description: 'Desc A', avatar: 'https://example.test/a.png', extra: 'Ready', meta: { actions: ['Run'] } },
      { id: '2', title: 'Beta', description: 'Desc B', extra: 'Idle' },
    ];
    const view = render(ItemList, {
      items,
      scrollLoading: true,
      hoverable: true,
      size: 'large',
      grid: { gutter: [16, 24], xs: 1, sm: 2, lg: 4 },
      onReachBottom,
    });

    const root = view.container.querySelector('[data-svadmin-component="ProList"]');
    expect(root?.getAttribute('data-size')).toBe('large');
    expect(root?.getAttribute('data-hoverable')).toBe('true');
    expect(view.container.querySelector('[data-list-scroll-loading="true"]')).not.toBeNull();
    const ul = view.container.querySelector<HTMLElement>('ul.svadmin-item-list');
    expect(ul?.getAttribute('data-list-scrollable')).toBe('true');
    expect(ul?.getAttribute('style')).toContain('--il-cols-lg: 4');
    expect(ul?.getAttribute('style')).toContain('column-gap: 16px');
    expect(ul?.getAttribute('style')).toContain('row-gap: 24px');

    if (ul) {
      Object.defineProperty(ul, 'scrollHeight', { value: 400, configurable: true });
      Object.defineProperty(ul, 'clientHeight', { value: 200, configurable: true });
      Object.defineProperty(ul, 'scrollTop', { value: 190, configurable: true });
      await fireEvent.scroll(ul);
      expect(onReachBottom).toHaveBeenCalledTimes(1);
    }

    cleanup();
    const vView = render(ItemList, {
      items,
      virtual: true,
      selectable: true,
      expandable: true,
      metas: { actions: 'actions' },
      expandedKeys: ['1'],
    });
    expect(vView.container.querySelector('[data-list-virtual="true"]')).not.toBeNull();
    expect(vView.container.querySelector('[data-list-item-id="1"] [role="checkbox"]')).not.toBeNull();
    expect(vView.container.querySelector('[data-list-meta-action="Run-0"]')).not.toBeNull();
    expect(vView.container.querySelector('[data-list-expanded="1"]')).not.toBeNull();
  });

  it('FileUpload picture-card puts + tile inside grid, hides at maxFiles, hides noisy count with sr-only, and renders tip & drag highlight', async () => {
    const view = render(FileUpload, {
      listType: 'picture-card',
      multiple: true,
      maxFiles: 1,
      tip: 'PNG or JPG only',
    });

    const ul = view.container.querySelector('ul.svadmin-upload--picture-card');
    expect(ul).not.toBeNull();
    const trigger = ul?.querySelector('[data-svadmin-upload-picture-trigger]');
    expect(trigger).not.toBeNull();
    expect(view.container.querySelector('[role="status"]')?.classList.contains('sr-only')).toBe(true);
    expect(view.container.querySelector('[data-upload-tip]')?.textContent).toBe('PNG or JPG only');

    if (trigger) {
      await fireEvent.dragOver(trigger);
      expect(trigger.getAttribute('data-drag-over')).toBe('true');
      await fireEvent.dragLeave(trigger);
    }

    const input = view.container.querySelector('input[type="file"]') as HTMLInputElement;
    await fireEvent.change(input, { target: { files: [new File(['x'], 'pic.png', { type: 'image/png' })] } });
    expect(view.container.querySelector('[data-svadmin-upload-picture-trigger]')).toBeNull();
  });
});

describe('R4-2B P2 Cleanups & New Wrapper Aliases', () => {
  it('Rate renders 5 mood icons when grading, string character, styled tooltip, and RTL allowHalf', async () => {
    const moodView = render(Rate, { grading: true, value: 4, tooltips: ['1', '2', '3', '4', '5'] });
    expect(moodView.container.querySelectorAll('[data-rate-mood]').length).toBe(5);
    expect(moodView.container.querySelector('button[title]')).toBeNull();

    cleanup();
    const charView = render(Rate, { character: '★', value: 2 });
    expect(charView.container.textContent).toContain('★★★★★');

    cleanup();
    const onChange = vi.fn();
    const rtlView = render(Rate, { allowHalf: true, onChange });
    const firstBtn = rtlView.container.querySelectorAll('button')[0] as HTMLButtonElement;
    const origGetComputedStyle = window.getComputedStyle;
    const styleSpy = vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const res = origGetComputedStyle(el);
      return new Proxy(res, {
        get(target, prop) {
          if (prop === 'direction') return 'rtl';
          const v = Reflect.get(target, prop);
          return typeof v === 'function' ? v.bind(target) : v;
        },
      });
    });
    vi.spyOn(firstBtn, 'getBoundingClientRect').mockReturnValue({
      left: 0, right: 40, width: 40, top: 0, bottom: 40, height: 40, x: 0, y: 0, toJSON: () => ({}),
    });
    // In RTL, clicking right side (> 20px) selects the first half (0.5)
    await fireEvent.click(firstBtn, { clientX: 35 });
    expect(onChange).toHaveBeenCalledWith(0.5);
    styleSpy.mockRestore();
  });

  it('Transfer removes hardcoded Chinese, adds indeterminate checkbox, operations, showSelectAll, selectedKeys, onSelectChange & onSearch', async () => {
    const onSelectChange = vi.fn();
    const onSearch = vi.fn();
    const view = render(Transfer, {
      dataSource: [
        { key: '1', title: 'Alpha' },
        { key: '2', title: 'Beta' },
      ],
      selectedKeys: ['1'],
      operations: ['Add', 'Remove'],
      onSelectChange,
      onSearch,
    });

    expect(view.container.textContent).not.toContain('源列表');
    expect(view.container.textContent).toContain('Add');
    expect(view.container.textContent).toContain('Remove');

    const headerCb = view.container.querySelector('[role="checkbox"]');
    expect(headerCb?.getAttribute('data-indeterminate') !== null || headerCb?.getAttribute('aria-checked') === 'mixed').toBe(true);

    const searchInput = view.container.querySelector('input[type="text"]') as HTMLInputElement;
    await fireEvent.input(searchInput, { target: { value: 'Al' } });
    expect(onSearch).toHaveBeenCalledWith('left', 'Al');
    await fireEvent.input(searchInput, { target: { value: '' } });

    const secondItem = view.container.querySelectorAll('[data-transfer-row] button')[1] as HTMLElement;
    await fireEvent.click(secondItem);
    expect(onSelectChange).toHaveBeenCalled();

    cleanup();
    const hiddenSelectAll = render(Transfer, {
      dataSource: [{ key: '1', title: 'Only' }],
      showSelectAll: false,
    });
    expect(hiddenSelectAll.container.querySelectorAll('[role="checkbox"]').length).toBe(1);
  });

  it('BackTop localizes default label, supports target() callback & duration', async () => {
    const containerEl = document.createElement('div');
    Object.defineProperty(containerEl, 'scrollTop', { value: 250, configurable: true });
    containerEl.scrollTo = vi.fn();

    const view = render(BackTop, {
      props: {
        threshold: 100,
        duration: 0,
        target: () => containerEl,
      },
    });
    const btn = view.container.querySelector<HTMLButtonElement>('[data-svadmin-component="BackTop"]');
    expect(btn?.getAttribute('aria-label')).toBe('Back to top');
    if (btn) {
      await fireEvent.click(btn);
      expect(containerEl.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    }
  });

  it('QRCode scales canvas with devicePixelRatio and draws center icon', () => {
    const origDpr = window.devicePixelRatio;
    Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true });
    const setTransform = vi.fn();
    const fillRect = vi.fn();
    const drawImage = vi.fn();
    const getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      setTransform,
      fillRect,
      drawImage,
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D);

    const view = render(QRCode, {
      value: 'https://svadmin.dev',
      type: 'canvas',
      size: 120,
      icon: 'https://example.test/logo.png',
    });
    const canvas = view.container.querySelector('canvas') as HTMLCanvasElement;
    expect(canvas.width).toBe(240);
    expect(setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    // Overlay <img> is not rendered in canvas mode since icon is drawn onto canvas
    expect(view.container.querySelector('img')).toBeNull();

    getCtxSpy.mockRestore();
    Object.defineProperty(window, 'devicePixelRatio', { value: origDpr, configurable: true });
  });

  it('OtpInput adds autocomplete="one-time-code" and triggers onFinish', async () => {
    const onFinish = vi.fn();
    const view = render(OtpInput, { length: 4, onFinish });
    const inputs = view.container.querySelectorAll('input');
    expect(inputs[0]?.getAttribute('autocomplete')).toBe('one-time-code');
    if (inputs[0]) {
      await fireEvent.paste(inputs[0], { clipboardData: { getData: () => '9876' } });
    }
    expect(onFinish).toHaveBeenCalledWith('9876');
  });

  it('Masonry keys heights by item key and supports tuple gutter [x, y]', () => {
    const view = render(Masonry, {
      items: [{ id: 'k1', label: 'Card 1' }, { id: 'k2', label: 'Card 2' }],
      columns: 2,
      gutter: [10, 20],
      item: createRawSnippet(() => ({ render: () => '<div>Item</div>' })),
    });
    const root = view.container.querySelector('[data-svadmin-component="Masonry"]') as HTMLElement;
    expect(root.getAttribute('style')).toContain('column-gap: 10px; row-gap: 20px;');
    expect(view.container.querySelector('[data-masonry-key="k1"]')).not.toBeNull();
  });

  it('ResizeBox renders corner handle only when both axes are active', () => {
    const horiz = render(ResizeBox, { direction: 'horizontal' });
    expect(horiz.container.querySelector('.svadmin-resize-box__handle')).toBeNull();
    expect(horiz.container.querySelector('[data-resize-edge="right"]')).not.toBeNull();

    cleanup();
    const both = render(ResizeBox, { directions: ['left', 'bottom'] });
    expect(both.container.querySelector('.svadmin-resize-box__handle')).not.toBeNull();
  });

  it('Affix switches to fixed fallback under overflow:hidden ancestor', async () => {
    const wrapper = document.createElement('div');
    wrapper.style.overflow = 'hidden';
    const mountPoint = document.createElement('div');
    wrapper.appendChild(mountPoint);
    document.body.appendChild(wrapper);

    const view = render(Affix, {
      target: mountPoint,
      props: {
        top: 12,
        children: textSnippet('Sticky Content'),
      },
    });
    const affix = view.container.querySelector<HTMLElement>('.svadmin-affix');
    expect(affix).not.toBeNull();

    const sentinel = view.container.querySelector<HTMLElement>('.svadmin-affix__sentinel');
    if (sentinel) {
      vi.spyOn(sentinel, 'getBoundingClientRect').mockReturnValue({
        top: -20, bottom: -19, left: 0, right: 100, width: 100, height: 1, x: 0, y: -20, toJSON: () => ({}),
      });
    }
    await fireEvent.scroll(window);
    expect(affix?.getAttribute('data-affix-mode')).toBe('fixed');
    expect(affix?.style.position).toBe('fixed');
    wrapper.remove();
  });

  it('Avatar trigger mask uses semantic tokens and renders keyboard-focusable button', async () => {
    const onTriggerClick = vi.fn();
    const view = render(Avatar, {
      fallback: 'ZD',
      triggerType: 'mask',
      triggerIcon: textSnippet('Edit'),
      onTriggerClick,
    });
    const trigger = view.container.querySelector<HTMLButtonElement>('[data-slot="avatar-trigger"]');
    expect(trigger?.tagName).toBe('BUTTON');
    expect(trigger?.className).toContain('--svadmin-mask');
    expect(trigger?.className).toContain('--svadmin-text-white');
    if (trigger) await fireEvent.click(trigger);
    expect(onTriggerClick).toHaveBeenCalledTimes(1);
  });

  it('CheckCard supports cover and bordered={false}', () => {
    const view = render(CheckCard, {
      title: 'Cover Card',
      cover: 'https://example.test/cover.jpg',
      bordered: false,
    });
    const root = view.container.querySelector('[data-svadmin-component="CheckCard"]');
    expect(root?.getAttribute('data-bordered')).toBe('false');
    expect(view.container.querySelector('[data-check-card-cover] img')?.getAttribute('src')).toBe('https://example.test/cover.jpg');
  });

  it('DraggableRowTable supports FieldDisplay, row selection, and keyboard reorder', async () => {
    const onreorder = vi.fn();
    const onSelectionChange = vi.fn();
    const view = render(DraggableRowTable, {
      selectable: true,
      columns: [
        { key: 'name', label: 'Name' },
        { key: 'done', label: 'Done', valueType: 'boolean' },
      ],
      items: [
        { id: 'r1', name: 'First', done: true },
        { id: 'r2', name: 'Second', done: false },
      ],
      onreorder,
      onSelectionChange,
    });

    const checkboxes = view.container.querySelectorAll('[role="checkbox"]');
    expect(checkboxes.length).toBe(3);
    if (checkboxes[1]) await fireEvent.click(checkboxes[1]);
    expect(onSelectionChange).toHaveBeenCalledWith(['r1']);

    const firstHandle = view.container.querySelector('[data-drag-handle="r1"]') as HTMLButtonElement;
    await fireEvent.keyDown(firstHandle, { key: 'ArrowDown' });
    expect(onreorder).toHaveBeenCalledWith([
      { id: 'r2', name: 'Second', done: false },
      { id: 'r1', name: 'First', done: true },
    ]);
  });

  it('exports R4 wrapper aliases cleanly across index, primitives, pro & preserves Radio === RadioGroup', () => {
    const rootIndexSrc = readFileSync(join(currentDir, '..', 'index.ts'), 'utf8');
    const primitivesSrc = readFileSync(join(currentDir, '..', 'primitives', 'index.ts'), 'utf8');
    expect(rootIndexSrc).toContain("export * from './r4-exports.js';");
    expect(primitivesSrc).toContain("export * from '../r4-exports.js';");
    expect(rootIndexSrc).toContain('default as RadioGroup, default as Radio');
    expect(primitivesSrc).toContain('default as RadioGroup, default as Radio');

    expect(r4Exports.WeekPicker).toBe(WeekPicker);
    expect(r4Exports.MonthPicker).toBe(MonthPicker);
    expect(r4Exports.QuarterPicker).toBe(QuarterPicker);
    expect(r4Exports.YearPicker).toBe(YearPicker);
    expect(r4Exports.RangePicker).toBe(RangePicker);
    expect(r4Exports.InputPassword).toBe(InputPassword);
    expect(r4Exports.InputTextArea).toBe(InputTextArea);
    expect(proIndex.FormList).toBe(FormList);

    expect(render(WeekPicker).container.querySelector('.svadmin-date-picker__trigger')).not.toBeNull();
    expect(render(MonthPicker).container.querySelector('.svadmin-date-picker__trigger')).not.toBeNull();
    expect(render(QuarterPicker).container.querySelector('.svadmin-date-picker__trigger')).not.toBeNull();
    expect(render(YearPicker).container.querySelector('.svadmin-date-picker__trigger')).not.toBeNull();
    expect(render(RangePicker, { panel: false }).container.querySelector('input')).not.toBeNull();
    expect(render(FormList, { items: [{ name: 'A' }] }).container.textContent).toBeTruthy();
    expect(render(InputPassword, { label: 'Pin' }).container.querySelector('input[type="password"]')).not.toBeNull();
    expect(render(InputTextArea, { value: 'hello' }).container.querySelector('textarea')).not.toBeNull();
  });
});
