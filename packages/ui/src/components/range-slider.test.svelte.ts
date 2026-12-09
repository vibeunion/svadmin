import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RangeSlider from './RangeSlider.svelte';
import { requireValue } from '../../../../scripts/test-assertions';

afterEach(() => cleanup());

describe('RangeSlider', () => {
  it('keeps endpoints ordered, serializes both values, and jumps nearest thumb on track/mark click', async () => {
    const onchange = vi.fn();
    const view = render(RangeSlider, {
      value: { min: 20, max: 80 },
      min: 0,
      max: 100,
      minName: 'price_min',
      maxName: 'price_max',
      marks: { 0: '0', 60: '60', 100: '100' },
      ariaLabel: 'Price',
      onchange,
    });
    expect(view.container.querySelector('input[type="range"]')).toBeNull();
    const sliders = view.getAllByRole('slider');
    const minThumb = requireValue(sliders[0]);
    await fireEvent.keyDown(minThumb, { key: 'End' });
    expect(onchange).toHaveBeenLastCalledWith({ min: 80, max: 80 });
    expect([...view.container.querySelectorAll('input[type="hidden"]')].map(input => (input as HTMLInputElement).value))
      .toEqual(['80', '80']);

    const mark60 = view.getByRole('button', { name: '60' });
    await fireEvent.click(mark60);
    expect(onchange).toHaveBeenLastCalledWith({ min: 60, max: 80 });

    const track = view.container.querySelector<HTMLElement>('[data-slot="slider-track"]');
    if (!track) throw new Error('Expected range slider track');
    Object.defineProperty(track, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 }),
    });
    // 95 is nearest to max thumb (80)
    await fireEvent.pointerDown(track, { clientX: 95, clientY: 10 });
    await fireEvent.pointerUp(window, { clientX: 95, clientY: 10 });
    expect(onchange).toHaveBeenLastCalledWith({ min: 60, max: 95 });
  });

  it('clamps invalid initial endpoints to the configured bounds', () => {
    const view = render(RangeSlider, {
      value: { min: -10, max: 500 },
      min: 0,
      max: 100,
      ariaLabel: 'Score',
    });
    const sliders = view.getAllByRole('slider');
    expect(sliders.map(slider => slider.getAttribute('aria-valuenow'))).toEqual(['0', '100']);
  });
});
