import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DateRangeInput from './DateRangeInput.svelte';
import Collapse from './Collapse.svelte';
import Steps from './Steps.svelte';
import Progress from './ui/progress/progress.svelte';
import RangeSlider from './RangeSlider.svelte';
import Slider from './Slider.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readSource = (relativePath: string) => readFileSync(join(currentDir, relativePath), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-16 Lane 1A styles', () => {
  it('renders flat DateRangeInput trigger state and inline trailing clear action without nested buttons', async () => {
    const onchange = vi.fn();
    const view = render(DateRangeInput, {
      panel: true,
      value: { start: '2026-03-01', end: '2026-03-09' },
      allowClear: true,
      onchange,
    });

    const trigger = view.container.querySelector<HTMLElement>('.svadmin-date-range-trigger');
    expect(trigger).not.toBeNull();
    expect(trigger?.getAttribute('data-state')).toBe('closed');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');

    const clear = trigger?.querySelector<HTMLButtonElement>('[data-date-range-clear]');
    expect(clear).not.toBeNull();
    expect(clear?.getAttribute('aria-label')).toBeTruthy();
    expect(view.container.querySelector('button button')).toBeNull();

    await fireEvent.click(trigger as HTMLElement);
    await waitFor(() => {
      expect(trigger?.getAttribute('data-state')).toBe('open');
      expect(trigger?.getAttribute('aria-expanded')).toBe('true');
    });

    await fireEvent.click(clear as HTMLButtonElement);
    expect(onchange).toHaveBeenCalledWith({ start: null, end: null });

    const source = readSource('./DateRangeInput.svelte');
    expect(source).not.toContain('<style');
    expect(source).toContain('var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))');
    expect(source).toContain('var(--svadmin-input-hover-bg,var(--svadmin-fill-3,var(--border)))');
    expect(source).toContain('var(--svadmin-input-focus-bg,var(--card))');
    expect(source).toContain('var(--danger-light-1)');
    expect(source).toContain('var(--warning-light-1)');
  });

  it('renders Collapse split mode and Steps error/arrow state styling', () => {
    const content = createRawSnippet(() => ({ render: () => '<span>Body</span>' }));
    const collapse = render(Collapse, {
      split: true,
      defaultActiveKey: ['1'],
      items: [
        { id: '1', title: 'Section A', content },
        { id: '2', title: 'Section B', content },
      ],
    });
    const root = collapse.container.querySelector<HTMLElement>('.svadmin-collapse');
    expect(root?.getAttribute('data-split')).toBe('true');
    expect(root?.classList.contains('svadmin-collapse--split')).toBe(true);
    expect(collapse.container.querySelectorAll('.svadmin-collapse__item')).toHaveLength(2);

    const collapseSource = readSource('./Collapse.svelte');
    expect(collapseSource).not.toContain('<style');
    expect(collapseSource).toContain('gap-[var(--svadmin-space-2,8px)]');
    expect(collapseSource).toContain('var(--svadmin-collapse-header-bg,var(--svadmin-fill-1,var(--muted)))');

    cleanup();
    const steps = render(Steps, {
      type: 'arrow',
      items: [
        { id: 'wait', title: 'Wait', status: 'wait' },
        { id: 'finish', title: 'Finish', status: 'finish' },
        { id: 'error', title: 'Error', status: 'error' },
        { id: 'process', title: 'Process', status: 'process' },
      ],
    });
    expect(steps.container.querySelector('.svadmin-steps__item[data-status="error"] .svadmin-steps__indicator')).not.toBeNull();
    const stepsSource = readSource('./Steps.svelte');
    expect(stepsSource).not.toContain('<style');
    expect(stepsSource).toContain('var(--svadmin-steps-error-bg,var(--danger-light-1');
    expect(stepsSource).toContain("stateValue === 'finish'");
    expect(stepsSource).toContain("stateValue === 'error'");
    expect(stepsSource).toContain('var(--primary-light-1,var(--accent))');
  });

  it('renders mini circle Progress inline info and line textInside percentage', () => {
    const mini = render(Progress, {
      variant: 'circle',
      size: 'mini',
      value: 40,
      showInfo: true,
    });
    const miniRoot = mini.container.querySelector<HTMLElement>('.svadmin-progress--mini-with-info');
    expect(miniRoot).not.toBeNull();
    expect(miniRoot?.querySelector('.svadmin-progress__mini-circle svg')).not.toBeNull();
    expect(miniRoot?.querySelector('.svadmin-progress__mini-info')?.textContent?.trim()).toBe('40%');
    expect(mini.container.querySelector('.svadmin-progress__info')).toBeNull();

    cleanup();
    const miniSuccess = render(Progress, {
      variant: 'circle',
      size: 'mini',
      value: 100,
      status: 'success',
      showInfo: true,
    });
    expect(miniSuccess.container.querySelector('.svadmin-progress__mini-info svg')).not.toBeNull();

    cleanup();
    const inside = render(Progress, {
      variant: 'line',
      value: 65,
      showInfo: true,
      textInside: true,
    });
    const insideRoot = inside.container.querySelector<HTMLElement>('.svadmin-progress--text-inside');
    expect(insideRoot).not.toBeNull();
    expect(insideRoot?.style.getPropertyValue('--svadmin-progress-height')).toBe('18px');
    expect(insideRoot?.querySelector('.svadmin-progress-value .svadmin-progress__inset-info')?.textContent?.trim()).toBe('65%');
    expect(insideRoot?.querySelector('.svadmin-progress__info')).toBeNull();
    expect(insideRoot?.querySelector('.svadmin-progress__inset-info')?.classList.contains('pe-2')).toBe(true);
    expect(insideRoot?.querySelector('.svadmin-progress__inset-info')?.classList.contains('text-primary-foreground')).toBe(true);

    cleanup();
    const tall = render(Progress, { variant: 'line', value: 20, strokeWidth: 26, showInfo: true, textInside: true });
    expect(tall.container.querySelector<HTMLElement>('.svadmin-progress--text-inside')?.style.getPropertyValue('--svadmin-progress-height')).toBe('26px');
  });

  it('tracks dragging state on RangeSlider/Slider thumbs and styles flat showInput fields', async () => {
    const range = render(RangeSlider, {
      value: { min: 20, max: 80 },
      showInput: true,
      ariaLabel: 'Range',
    });
    const rangeThumb = range.getAllByRole('slider')[0] as HTMLElement;
    await fireEvent.pointerDown(rangeThumb, { clientX: 20, clientY: 10 });
    expect(rangeThumb.getAttribute('data-dragging')).toBe('true');
    expect(range.container.querySelector('.svadmin-range-slider')?.getAttribute('data-dragging')).toBe('true');
    await fireEvent.pointerUp(window);
    expect(rangeThumb.getAttribute('data-dragging')).toBeNull();

    const rangeInputs = range.container.querySelectorAll<HTMLInputElement>('.svadmin-range-slider input[type="number"]');
    expect(rangeInputs).toHaveLength(2);
    expect(rangeInputs[0]?.classList.contains('rounded-[2px]')).toBe(true);
    expect(rangeInputs[0]?.classList.contains('bg-[var(--svadmin-fill-2)]')).toBe(true);
    expect(rangeInputs[0]?.classList.contains('hover:bg-[var(--svadmin-fill-3)]')).toBe(true);
    expect(rangeInputs[0]?.classList.contains('focus:bg-[var(--card)]')).toBe(true);
    expect(rangeInputs[0]?.classList.contains('focus:border-[var(--ring)]')).toBe(true);

    cleanup();
    const slider = render(Slider, { value: 25, showInput: true, ariaLabel: 'Single' });
    const sliderThumb = slider.getByRole('slider');
    await fireEvent.pointerDown(sliderThumb, { clientX: 25, clientY: 10 });
    expect(sliderThumb.getAttribute('data-dragging')).toBe('true');
    expect(slider.container.querySelector('.svadmin-slider')?.getAttribute('data-dragging')).toBe('true');
    await fireEvent.pointerUp(window);
    expect(sliderThumb.getAttribute('data-dragging')).toBeNull();

    const sliderInput = slider.container.querySelector<HTMLInputElement>('.svadmin-slider input[type="number"]');
    expect(sliderInput?.classList.contains('rounded-[2px]')).toBe(true);
    expect(sliderInput?.classList.contains('border-transparent')).toBe(true);
    expect(sliderInput?.classList.contains('bg-[var(--svadmin-fill-2)]')).toBe(true);
    expect(sliderInput?.classList.contains('hover:bg-[var(--svadmin-fill-3)]')).toBe(true);
    expect(sliderInput?.classList.contains('focus:bg-[var(--card)]')).toBe(true);
    expect(sliderInput?.classList.contains('focus:border-[var(--ring)]')).toBe(true);

    const rangeSource = readSource('./RangeSlider.svelte');
    const sliderSource = readSource('./Slider.svelte');
    const progressSource = readSource('./ui/progress/progress.svelte');
    expect(rangeSource).not.toContain('<style');
    expect(sliderSource).not.toContain('<style');
    expect(progressSource).not.toContain('<style');
    expect(rangeSource).toContain('0_0_0_4px_var(--primary-light-2');
    expect(sliderSource).toContain('0_0_0_4px_var(--primary-light-2');
    expect(rangeSource).toContain('var(--danger-light-2,color-mix(in_srgb,var(--destructive)_20%,transparent))');
    expect(sliderSource).toContain('var(--danger-light-2,color-mix(in_srgb,var(--destructive)_20%,transparent))');
  });
});
