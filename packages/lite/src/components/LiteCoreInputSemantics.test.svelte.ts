import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteComboboxInput from './LiteComboboxInput.svelte';
import LiteFileList from './LiteFileList.svelte';
import LiteImportDropzone from './LiteImportDropzone.svelte';
import LiteRadioItem from './LiteRadioItem.svelte';

afterEach(() => cleanup());

describe('Lite core input semantics', () => {
  it('renders radio items in the same native group', () => {
    const view = render(LiteRadioItem, { label: 'Pro', name: 'plan', value: 'pro', checked: true });
    const radio = view.getByRole('radio', { name: /Pro/u }) as HTMLInputElement;
    expect(radio.checked).toBe(true);
    expect(radio.name).toBe('plan');
  });

  it('renders combobox suggestions through a datalist', () => {
    const view = render(LiteComboboxInput, { name: 'city', options: ['Beijing', { value: 'sh', label: 'Shanghai' }] });
    const input = view.getByRole('combobox') as HTMLInputElement;
    expect(input.getAttribute('list')).toBe('city-options');
    expect(view.container.querySelectorAll('datalist option')).toHaveLength(2);
  });

  it('renders import dropzones as multi-file inputs with templates', () => {
    const view = render(LiteImportDropzone, { name: 'files', templateUrl: '/template.csv' });
    const input = view.container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.multiple).toBe(true);
    expect(view.getByRole('link', { name: 'Download template' }).getAttribute('href')).toBe('/template.csv');
  });

  it('renders file lists with download links', () => {
    const view = render(LiteFileList, { files: [{ name: 'a.csv', size: '2 KB', href: '/a.csv' }] });
    expect(view.getByRole('link', { name: 'a.csv' }).getAttribute('href')).toBe('/a.csv');
    expect(view.getByRole('cell', { name: '2 KB' })).toBeTruthy();
  });
});