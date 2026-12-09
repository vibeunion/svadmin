import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ColorPicker from './ColorPicker.svelte';

afterEach(() => cleanup());

describe('ColorPicker', () => {
  it('renders rich trigger and HSV popover by default, committing recent colors and onChangeComplete on release/select', async () => {
    const onchange = vi.fn();
    const onChangeComplete = vi.fn();
    const view = render(ColorPicker, {
      value: '#336699',
      name: 'accent',
      ariaLabel: 'Accent color',
      onchange,
      onChangeComplete,
    });
    const trigger = view.container.querySelector<HTMLButtonElement>('.svadmin-color-picker__trigger');
    expect(trigger).toBeTruthy();
    expect(view.container.querySelector<HTMLInputElement>('input[type="hidden"][name="accent"]')?.value).toBe('#336699');

    if (!trigger) throw new Error('trigger missing');
    await fireEvent.click(trigger);

    const sv = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('[data-svadmin-color-sv]');
      if (!el) throw new Error('Expected SV surface');
      return el;
    });
    Object.defineProperty(sv, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 }),
    });

    await fireEvent.pointerDown(sv, { clientX: 50, clientY: 50 });
    await fireEvent.pointerMove(window, { clientX: 60, clientY: 40 });
    // Should not record every move frame into history nor call onChangeComplete yet
    expect(onChangeComplete).not.toHaveBeenCalled();
    expect(document.querySelector('[data-svadmin-color-history]')).toBeNull();

    await fireEvent.pointerUp(window, { clientX: 60, clientY: 40 });
    expect(onchange).toHaveBeenCalled();
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-svadmin-color-history]')).toBeTruthy();
  });

  it('keeps native color input fallback when panel={false}', async () => {
    const onchange = vi.fn();
    const view = render(ColorPicker, {
      panel: false,
      value: '#336699',
      name: 'accent',
      ariaLabel: 'Accent color',
      onchange,
    });
    const input = view.container.querySelector<HTMLInputElement>('input[type="color"][aria-label="Accent color"]');
    if (!input) throw new Error('color input is missing');
    expect(input.type).toBe('color');
    expect(input.value).toBe('#336699');
    await fireEvent.input(input, { target: { value: '#ff0000' } });
    expect(onchange).toHaveBeenCalledWith('#ff0000');
  });

  it('preserves disabled and invalid form state in both rich and native modes', () => {
    const rich = render(ColorPicker, {
      disabled: true,
      invalid: true,
      ariaLabel: 'Accent color',
    });
    const trigger = rich.container.querySelector<HTMLButtonElement>('.svadmin-color-picker__trigger');
    expect(trigger?.disabled).toBe(true);
    expect(trigger?.getAttribute('data-invalid')).toBe('true');
    cleanup();

    const view = render(ColorPicker, {
      panel: false,
      disabled: true,
      invalid: true,
      ariaLabel: 'Accent color',
    });
    const input = view.container.querySelector<HTMLInputElement>('input[type="color"][aria-label="Accent color"]');
    if (!input) throw new Error('color input is missing');
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});
