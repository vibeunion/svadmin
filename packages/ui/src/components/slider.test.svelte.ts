import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Slider from './Slider.svelte';

afterEach(() => cleanup());

describe('Slider', () => {
  it('keeps numeric bounds, hidden form input, and emits number values via keyboard and track click', async () => {
    const onchange = vi.fn();
    const view = render(Slider, {
      value: 25,
      min: 10,
      max: 50,
      step: 5,
      name: 'priority',
      ariaLabel: 'Priority',
      showValue: true,
      onchange,
    });
    expect(view.container.querySelector('input[type="range"]')).toBeNull();
    const hidden = view.container.querySelector<HTMLInputElement>('input[type="hidden"][name="priority"]');
    expect(hidden?.value).toBe('25');

    const thumb = view.getByRole('slider', { name: 'Priority' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('25');
    expect(thumb.getAttribute('aria-valuemin')).toBe('10');
    expect(thumb.getAttribute('aria-valuemax')).toBe('50');

    await fireEvent.keyDown(thumb, { key: 'PageUp' });
    expect(onchange).toHaveBeenCalledWith(30);

    const track = view.container.querySelector<HTMLElement>('[data-slot="slider-track"]');
    if (!track) throw new Error('Expected slider track');
    Object.defineProperty(track, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 }),
    });
    await fireEvent.pointerDown(track, { clientX: 75, clientY: 10 });
    await fireEvent.pointerUp(window, { clientX: 75, clientY: 10 });
    expect(onchange).toHaveBeenCalledWith(40);
  });

  it('clamps an out-of-range bound value, preserves invalid semantics, and controls tooltipVisible', async () => {
    const view = render(Slider, {
      value: 999,
      min: 0,
      max: 10,
      invalid: true,
      ariaLabel: 'Score',
    });
    const thumb = view.getByRole('slider', { name: 'Score' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('10');
    expect(thumb.getAttribute('aria-invalid')).toBe('true');

    // tooltipVisible=undefined shows tooltip only on hover/drag
    expect(view.container.querySelector('[data-slot="slider-tooltip"]')).toBeNull();
    const track = view.container.querySelector<HTMLElement>('[data-slot="slider-track"]');
    if (!track) throw new Error('Expected slider track');
    await fireEvent.pointerEnter(track);
    expect(view.container.querySelector('[data-slot="slider-tooltip"]')?.textContent?.trim()).toBe('10');
    await fireEvent.pointerLeave(track);
    expect(view.container.querySelector('[data-slot="slider-tooltip"]')).toBeNull();
  });
});
