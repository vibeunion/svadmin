import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Slider from './Slider.svelte';
import RangeSlider from './RangeSlider.svelte';

describe('Slider and RangeSlider option parity', () => {
  it('Slider supports defaultValue, tooltipVisible without duplicate output, and reverse direction without flipping sibling controls', async () => {
    const onchange = vi.fn();
    const { container, getByRole } = render(Slider, {
      props: {
        defaultValue: 35,
        tooltipVisible: true,
        showInput: true,
        reverse: true,
        onchange,
      },
    });

    const root = container.querySelector<HTMLElement>('.svadmin-slider');
    expect(root?.getAttribute('data-reverse')).toBe('true');
    expect(root?.style.direction).not.toBe('rtl');

    const thumb = getByRole('slider');
    expect(thumb.getAttribute('aria-valuenow')).toBe('35');
    expect((thumb as HTMLElement).style.left).toBe('65%');

    // tooltipVisible=true shows floating tooltip without duplicate <output>
    expect(container.querySelector('output')).toBeNull();
    const tooltip = container.querySelector('[data-slot="slider-tooltip"]');
    expect(tooltip?.textContent?.trim()).toBe('35');

    // In reverse horizontal mode, ArrowLeft moves visually left towards higher value
    await fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
    expect(onchange).toHaveBeenCalledWith(36);
    expect(tooltip?.textContent?.trim()).toBe('36');
  });

  it('RangeSlider supports defaultValue, tooltipVisible without duplicate output, and reverse direction', async () => {
    const onchange = vi.fn();
    const { container, getAllByRole } = render(RangeSlider, {
      props: {
        defaultValue: { min: 15, max: 85 },
        tooltipVisible: true,
        reverse: true,
        onchange,
      },
    });

    const root = container.querySelector<HTMLElement>('.svadmin-range-slider');
    expect(root?.getAttribute('data-reverse')).toBe('true');
    expect(root?.style.direction).not.toBe('rtl');

    const sliders = getAllByRole('slider');
    expect(sliders[0]?.getAttribute('aria-valuenow')).toBe('15');
    expect(sliders[1]?.getAttribute('aria-valuenow')).toBe('85');
    expect((sliders[0] as HTMLElement).style.left).toBe('85%');
    expect((sliders[1] as HTMLElement).style.left).toBe('15%');

    expect(container.querySelector('output')).toBeNull();
    const tooltips = container.querySelectorAll('[data-slot="slider-tooltip"]');
    expect(tooltips).toHaveLength(2);
    expect(tooltips[0]?.textContent?.trim()).toBe('15');
    expect(tooltips[1]?.textContent?.trim()).toBe('85');

    const firstSlider = sliders[0];
    if (firstSlider === undefined) throw new Error('expected a slider thumb');
    await fireEvent.keyDown(firstSlider, { key: 'ArrowLeft' });
    expect(onchange).toHaveBeenCalledWith({ min: 16, max: 85 });
    expect(tooltips[0]?.textContent?.trim()).toBe('16');
  });
});
