import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteCheckCardGroup from './LiteCheckCardGroup.svelte';
import LiteDescriptionList from './LiteDescriptionList.svelte';
import LiteDropdownButton from './LiteDropdownButton.svelte';
import LiteFilterTagBar from './LiteFilterTagBar.svelte';
import LiteTableToolbar from './LiteTableToolbar.svelte';
import LiteTypography from './LiteTypography.svelte';

afterEach(() => cleanup());

describe('Lite core primitive semantics', () => {
  it('renders check-card-group options as native checkboxes', () => {
    const view = render(LiteCheckCardGroup, {
      title: 'Plans',
      name: 'plan',
      options: [{ value: 'pro', title: 'Pro' }],
      value: ['pro'],
    });
    expect(view.getByRole('checkbox', { name: /Pro/u })).toBeTruthy();
    expect((view.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
  });

  it('renders description lists as dt/dd pairs', () => {
    const view = render(LiteDescriptionList, { title: 'Detail', items: [{ label: 'Owner', value: 'Ada' }] });
    expect(view.getByText('Owner').tagName).toBe('DT');
    expect(view.getByText('Ada').tagName).toBe('DD');
  });

  it('renders table toolbar selection count', () => {
    const view = render(LiteTableToolbar, { title: 'Records', selectedCount: 3 });
    expect(view.getByText('Records')).toBeTruthy();
    expect(view.getByText(/3 selected/u)).toBeTruthy();
  });

  it('renders filter tags with remove links', () => {
    const view = render(LiteFilterTagBar, {
      tags: [{ label: 'Status', value: 'open', href: '/?status=' }],
      clearHref: '/',
    });
    expect(view.getByRole('link', { name: 'remove' })).toBeTruthy();
    expect(view.getByRole('link', { name: 'clear all' })).toBeTruthy();
  });

  it('renders typography variants with the expected element', () => {
    const title = render(LiteTypography, { variant: 'title', text: 'Heading' });
    expect(title.getByRole('heading', { name: 'Heading' })).toBeTruthy();
    cleanup();
    const paragraph = render(LiteTypography, { variant: 'paragraph', text: 'Body' });
    expect(paragraph.getByText('Body').tagName).toBe('P');
  });

  it('renders dropdown items as links or disabled text', () => {
    const view = render(LiteDropdownButton, {
      title: 'Actions',
      items: [{ label: 'Edit', href: '/edit' }, { label: 'Delete', disabled: true }],
    });
    expect(view.getByRole('link', { name: 'Edit' })).toBeTruthy();
    expect(view.getByText('Delete').getAttribute('data-disabled')).toBe('true');
  });
});