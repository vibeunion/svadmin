import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Alert from './components/ui/alert/alert.svelte';
import Input from './components/ui/input/input.svelte';
import Textarea from './components/ui/textarea/textarea.svelte';
import RadioGroup from './components/RadioGroup.svelte';
import RichSelect from './components/RichSelect.svelte';
import Cascader from './components/Cascader.svelte';
import Tree from './components/Tree.svelte';
import TreeSelect from './components/TreeSelect.svelte';
import ImagePreview from './components/ImagePreview.svelte';
import Tour from './components/Tour.svelte';
import { countGraphemes, resolveInputCountState } from './input-count.js';
import { WATERMARK_CONTEXT_KEY, type WatermarkContextGetter } from './components/watermark-context.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readSource = (relativePath: string) => readFileSync(join(currentDir, relativePath), 'utf8');

afterEach(() => {
  cleanup();
});

function makeWatermarkContext(): Map<unknown, unknown> {
  const getter: WatermarkContextGetter = () => ({
    inherit: true,
    image: 'data:image/svg+xml;utf8,<svg></svg>',
    size: '120px 80px',
    position: '0 0',
    zIndex: 12,
  });
  const ctx = new Map<unknown, unknown>();
  ctx.set(WATERMARK_CONTEXT_KEY, getter);
  return ctx;
}

describe('Horizon-15 Lane 1A', () => {
  it('renders custom micro-pixel radio indicators and exact button track geometry', () => {
    const view = render(RadioGroup, {
      options: [
        { value: 'a', label: 'Alpha' },
        { value: 'b', label: 'Beta' },
      ],
      value: 'a',
      type: 'radio',
    });
    const radios = [...view.container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(radios).toHaveLength(2);
    expect(radios.every((input) => input.classList.contains('svadmin-sr-only'))).toBe(true);
    const indicators = view.container.querySelectorAll('[data-slot="radio-indicator"]');
    expect(indicators).toHaveLength(2);
    expect(indicators[0]?.classList.contains('svadmin-radio-indicator')).toBe(true);

    cleanup();
    const buttonView = render(RadioGroup, {
      options: [
        { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' },
        { value: 'month', label: 'Month' },
      ],
      value: 'week',
      type: 'button',
      size: 'small',
    });
    const track = buttonView.container.querySelector('[data-type="button"]');
    expect(track?.getAttribute('data-size')).toBe('small');

    const source = readSource('./components/RadioGroup.svelte');
    expect(source).toContain('data-slot="radio-indicator"');
    expect(source).toContain('width: 14px;');
    expect(source).toContain('height: 14px;');
    expect(source).toContain('border: 2px solid var(--svadmin-border-3, var(--border));');
    expect(source).toContain('width: 6px;');
    expect(source).toContain('height: 6px;');
    expect(source).toContain('var(--svadmin-easing-overshoot, cubic-bezier(0.3, 1.3, 0.3, 1))');
    expect(source).toContain('background-color: var(--svadmin-fill-2, var(--muted));');
    expect(source).toContain('padding: 2px;');
    expect(source).toContain('border: 0;');
    expect(source).toContain('border-inline-start: 1px solid var(--border);');
    expect(source).toContain('height: 24px;');
    expect(source).toContain('height: 20px;');
    expect(source).toContain('height: 28px;');
    expect(source).toContain('height: 24px;');
    expect(source).toContain('height: 32px;');
    expect(source).toContain('height: 28px;');
    expect(source).toContain('height: 36px;');
    expect(source).toContain('height: 32px;');
  });

  it('counts graphemes with Intl.Segmenter and supports errorOnly and exceedFormatter', async () => {
    expect(countGraphemes('👨‍👩‍👧‍👦')).toBe(1);
    expect(countGraphemes('👨‍👩‍👧‍👦😀')).toBe(2);

    const direct = resolveInputCountState('😀😀😀', { length: 2, errorOnly: true }, { show: true });
    expect(direct.count).toBe(3);
    expect(direct.max).toBe(2);
    expect(direct.exceeded).toBe(true);
    expect(direct.errorOnly).toBe(true);
    expect(direct.nativeMaxLength).toBeUndefined();

    const limited = resolveInputCountState('abcdef', { length: 3 }, {
      exceedFormatter: (value, config) => value.slice(0, config.max),
    });
    expect(limited.displayValue).toBe('abc');
    expect(limited.count).toBe(3);
    expect(limited.nativeMaxLength).toBe(3);

    const inputView = render(Input, {
      value: '😀😀😀😀😀😀',
      maxLength: { length: 5, errorOnly: true },
      count: { show: true },
      'aria-label': 'Emoji input',
    });
    const input = inputView.container.querySelector<HTMLInputElement>('input');
    if (!input) throw new Error('Expected input');
    expect(input.value).toBe('😀😀😀😀😀😀');
    expect(input.getAttribute('maxlength')).toBeNull();
    expect(input.getAttribute('data-input-state')).toBe('error');
    expect(input.getAttribute('data-exceeded')).toBe('true');
    const inputCounter = inputView.container.querySelector('[data-slot="input-word-limit"]');
    expect(inputCounter?.textContent?.trim()).toBe('6/5');
    expect(inputCounter?.getAttribute('data-limit-state')).toBe('error');
    expect(inputCounter?.getAttribute('style')).toContain('var(--destructive)');

    cleanup();
    const textareaView = render(Textarea, {
      value: '😀😀😀😀😀😀',
      maxLength: { length: 5, errorOnly: true },
      count: { show: true },
      'aria-label': 'Emoji notes',
    });
    const textarea = textareaView.container.querySelector<HTMLTextAreaElement>('textarea');
    if (!textarea) throw new Error('Expected textarea');
    expect(textarea.value).toBe('😀😀😀😀😀😀');
    expect(textarea.getAttribute('maxlength')).toBeNull();
    expect(textarea.getAttribute('data-input-state')).toBe('error');
    expect(textarea.getAttribute('data-exceeded')).toBe('true');
    const textareaCounter = textareaView.container.querySelector('[data-slot="textarea-word-limit"]');
    expect(textareaCounter?.getAttribute('data-limit-state')).toBe('error');
    expect(textareaCounter?.getAttribute('style')).toContain('var(--destructive)');

    cleanup();
    const formattedInput = render(Input, {
      value: 'abcdefgh',
      count: { max: 5, show: true, exceedFormatter: (value, config) => value.slice(0, config.max) },
      'aria-label': 'Formatted input',
    });
    const formattedEl = formattedInput.container.querySelector<HTMLInputElement>('input');
    if (!formattedEl) throw new Error('Expected formatted input');
    await tick();
    await waitFor(() => expect(formattedEl.value).toBe('abcde'));
    expect(formattedInput.container.querySelector('[data-slot="input-word-limit"]')?.textContent?.trim()).toBe('5/5');

    cleanup();
    const formattedTextarea = render(Textarea, {
      value: 'abcdefgh',
      count: { max: 5, show: true, exceedFormatter: (value, config) => value.slice(0, config.max) },
      'aria-label': 'Formatted notes',
    });
    const formattedTextareaEl = formattedTextarea.container.querySelector<HTMLTextAreaElement>('textarea');
    if (!formattedTextareaEl) throw new Error('Expected formatted textarea');
    await tick();
    await waitFor(() => expect(formattedTextareaEl.value).toBe('abcde'));
    expect(formattedTextarea.container.querySelector('[data-slot="textarea-word-limit"]')?.textContent?.trim()).toBe('5 / 5');

    const css = readSource('./styles/anatomy/inputs-and-dialogs.css');
    expect(css).toContain('background: var(--svadmin-fill-3, var(--muted));');
    expect(css).toContain('border: 0;');
    expect(css).toContain('[data-slot="input-addon-before"]');
    expect(css).toContain('[data-slot="input-addon-after"]');
  });

  it('supports Alert semantic default icons and closable dismiss callbacks', async () => {
    const onClose = vi.fn();
    const view = render(Alert, {
      variant: 'success',
      showIcon: true,
      closable: true,
      title: 'Saved successfully',
      onClose,
    });
    const icon = view.container.querySelector('.svadmin-alert__icon');
    expect(icon).not.toBeNull();
    expect(icon?.tagName.toLowerCase()).toBe('svg');
    expect(icon?.getAttribute('class')?.toLowerCase()).toContain('circle-check');
    const closeBtn = view.container.querySelector('[data-slot="alert-close"]');
    expect(closeBtn).not.toBeNull();
    if (!closeBtn) throw new Error('Expected alert close button');
    await fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(view.container.querySelector('[data-slot="alert"]')).toBeNull();

    cleanup();
    const warningView = render(Alert, { variant: 'warning', showIcon: true, title: 'Maintenance' });
    expect(warningView.container.querySelector('.svadmin-alert__icon')?.getAttribute('class')?.toLowerCase()).toContain('triangle-alert');
    cleanup();
    const errorView = render(Alert, { variant: 'destructive', showIcon: true, title: 'Failed' });
    expect(errorView.container.querySelector('.svadmin-alert__icon')?.getAttribute('class')?.toLowerCase()).toContain('circle-alert');
    cleanup();
    const infoView = render(Alert, { variant: 'default', showIcon: true, title: 'Info' });
    expect(infoView.container.querySelector('.svadmin-alert__icon')?.getAttribute('class')?.toLowerCase()).toContain('info');
  });

  it('inherits Watermark context in ImagePreview fullscreen portal and Tour mask', async () => {
    const ctx = makeWatermarkContext();
    render(ImagePreview, {
      context: ctx,
      props: { open: true, src: 'demo.png', alt: 'Demo image' },
    });
    await waitFor(() => {
      const watermark = document.body.querySelector<HTMLElement>('[data-slot="image-preview-watermark"]');
      expect(watermark).not.toBeNull();
      expect(watermark?.getAttribute('style')).toContain('background-image');
      expect(watermark?.getAttribute('style')).toContain('120px');
    });

    cleanup();
    const tourCtx = makeWatermarkContext();
    render(Tour, {
      context: tourCtx,
      props: {
        open: true,
        mask: true,
        steps: [{ title: 'Welcome', description: 'Inherited watermark' }],
      },
    });
    await waitFor(() => {
      const watermark = document.body.querySelector<HTMLElement>('[data-slot="tour-watermark"]');
      expect(watermark).not.toBeNull();
      expect(watermark?.getAttribute('style')).toContain('background-image');
    });
  });

  it('highlights active search keywords with SearchHighlightLabel in RichSelect, Cascader, Tree, and TreeSelect', async () => {
    const richView = render(RichSelect, {
      options: [
        { value: 'fe', label: 'Frontend' },
        { value: 'be', label: 'Backend' },
      ],
      showSearch: true,
    });
    const richTrigger = richView.container.querySelector<HTMLElement>('[role="combobox"]');
    if (!richTrigger) throw new Error('Expected rich select trigger');
    await fireEvent.click(richTrigger);
    await waitFor(() => expect(document.querySelector('[data-select-inline-search]')).not.toBeNull());
    const richSearch = document.querySelector<HTMLInputElement>('[data-select-inline-search]');
    if (!richSearch) throw new Error('Expected rich select search input');
    await fireEvent.input(richSearch, { target: { value: 'Front' } });
    await waitFor(() => {
      const mark = document.querySelector('[data-slot="search-highlight"]');
      expect(mark?.textContent).toBe('Front');
      expect(mark?.classList.contains('svadmin-search-highlight')).toBe(true);
    });

    cleanup();
    const cascaderView = render(Cascader, {
      showSearch: true,
      options: [
        {
          value: 'east',
          label: 'East Region',
          children: [{ value: 'sh', label: 'Shanghai' }],
        },
      ],
    });
    const cascaderTrigger = cascaderView.container.querySelector<HTMLButtonElement>('.cascader-control button');
    if (!cascaderTrigger) throw new Error('Expected cascader trigger');
    await fireEvent.click(cascaderTrigger);
    const cascaderSearch = await waitFor(() => {
      const input = document.querySelector<HTMLInputElement>('[data-slot="cascader-panel"] input[type="search"]');
      if (!input) throw new Error('Expected cascader search input');
      return input;
    });
    await fireEvent.input(cascaderSearch, { target: { value: 'Shang' } });
    await waitFor(() => {
      const marks = [...document.querySelectorAll('[data-slot="search-highlight"]')];
      expect(marks.some((mark) => mark.textContent === 'Shang')).toBe(true);
    });

    cleanup();
    const treeView = render(Tree, {
      searchValue: 'Child',
      nodes: [
        {
          id: 'parent',
          label: 'Parent Node',
          children: [
            { id: 'child-1', label: 'Child One' },
            { id: 'child-2', label: 'Child Two' },
          ],
        },
      ],
    });
    const treeMarks = [...treeView.container.querySelectorAll('[data-slot="search-highlight"]')];
    expect(treeMarks).toHaveLength(2);
    expect(treeMarks.every((mark) => mark.textContent === 'Child')).toBe(true);
    expect(treeMarks.every((mark) => mark.classList.contains('svadmin-highlight-mark'))).toBe(true);

    cleanup();
    const treeSelectView = render(TreeSelect, {
      options: [
        { value: 'p', label: 'Engineering', children: [{ value: 'c1', label: 'Frontend' }] },
      ],
    });
    const treeSelectTrigger = treeSelectView.container.querySelector<HTMLButtonElement>('.tree-select-trigger');
    if (!treeSelectTrigger) throw new Error('Expected tree select trigger');
    await fireEvent.click(treeSelectTrigger);
    const treeSelectSearch = await waitFor(() => {
      const input = document.querySelector<HTMLInputElement>('input[aria-controls]');
      if (!input) throw new Error('Expected tree select search input');
      return input;
    });
    await fireEvent.input(treeSelectSearch, { target: { value: 'Front' } });
    await waitFor(() => {
      const mark = document.querySelector('[data-slot="search-highlight"]');
      expect(mark?.textContent).toBe('Front');
    });
  });
});
