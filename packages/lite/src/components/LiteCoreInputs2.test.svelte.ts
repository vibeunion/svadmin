import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LiteDateTimeInput from './LiteDateTimeInput.svelte';
import LiteTimeInput from './LiteTimeInput.svelte';
import LiteTimeRangePicker from './LiteTimeRangePicker.svelte';
import LiteComboboxInput from './LiteComboboxInput.svelte';
import LiteRadioItem from './LiteRadioItem.svelte';
import LiteImportDropzone from './LiteImportDropzone.svelte';
import LiteFileList from './LiteFileList.svelte';

describe('Lite core form inputs part 2', () => {
  it('LiteDateTimeInput renders a native datetime-local input', () => {
    const view = render(LiteDateTimeInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="datetime-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('datetime-local');
  });
  it('LiteTimeInput renders a native time input', () => {
    const view = render(LiteTimeInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="time-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('time');
  });
  it('LiteTimeRangePicker renders a native time input', () => {
    const view = render(LiteTimeRangePicker, { name: 'field' });
    const root = view.container.querySelector('[data-kind="time-range-picker"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('time');
  });
  it('LiteComboboxInput renders a native text input', () => {
    const view = render(LiteComboboxInput, { name: 'field' });
    const root = view.container.querySelector('[data-kind="combobox-input"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('text');
  });
  it('LiteRadioItem renders a native radio input', () => {
    const view = render(LiteRadioItem, { name: 'field' });
    const root = view.container.querySelector('[data-kind="radio-item"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('radio');
  });
  it('LiteImportDropzone renders a native file input', () => {
    const view = render(LiteImportDropzone, { name: 'field' });
    const root = view.container.querySelector('[data-kind="import-dropzone"]');
    expect(root).toBeTruthy();
    expect(root?.querySelector('input')?.getAttribute('type')).toBe('file');
  });
  it('LiteFileList renders a file-list surface', () => {
    const view = render(LiteFileList, {});
    const root = view.container.querySelector('[data-kind="file-list"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('SECTION');
  });
});
