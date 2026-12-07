import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LitePasswordInput from './LitePasswordInput.svelte';
import LiteMoneyInput from './LiteMoneyInput.svelte';
import LiteNumberInput from './LiteNumberInput.svelte';
import LitePercentInput from './LitePercentInput.svelte';
import LitePhoneInput from './LitePhoneInput.svelte';
import LiteDigitRangeInput from './LiteDigitRangeInput.svelte';
import LiteDateRangeInput from './LiteDateRangeInput.svelte';

describe('Lite core form inputs part 1', () => {
  it('LitePasswordInput renders a native password input', () => {
    const view = render(LitePasswordInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="password-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('password');
  });
  it('LiteMoneyInput renders a native number input', () => {
    const view = render(LiteMoneyInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="money-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('number');
  });
  it('LiteNumberInput renders a native number input', () => {
    const view = render(LiteNumberInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="number-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('number');
  });
  it('LitePercentInput renders a native number input', () => {
    const view = render(LitePercentInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="percent-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('number');
  });
  it('LitePhoneInput renders a native tel input', () => {
    const view = render(LitePhoneInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="phone-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('tel');
  });
  it('LiteDigitRangeInput renders a native number input', () => {
    const view = render(LiteDigitRangeInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="digit-range-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('number');
  });
  it('LiteDateRangeInput renders a native date input', () => {
    const view = render(LiteDateRangeInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="date-range-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('date');
  });
});
