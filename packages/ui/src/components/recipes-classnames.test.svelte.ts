import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import Card from './ui/card/card.svelte';
import Alert from './ui/alert/alert.svelte';
import Input from './ui/input/input.svelte';
import Select from './ui/select/select.svelte';
import ContentPageHeader from './content/ContentPageHeader.svelte';
import SettingsGroup from './content/SettingsGroup.svelte';

const textSnippet = (text: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));

describe('semantic slot classNames across recipe-backed components', () => {
  it('applies Card classNames to root, header, title, and body slots', () => {
    const view = render(Card, {
      title: 'Overview',
      hoverable: true,
      classNames: {
        root: 'custom-card-root',
        header: 'pb-6',
        title: 'custom-card-title',
        body: 'custom-card-body',
      },
      children: textSnippet('Body content'),
    });

    const root = view.container.querySelector('[data-slot="card"]');
    const header = view.container.querySelector('[data-slot="card-header"]');
    const title = view.container.querySelector('[data-slot="card-title"]');
    const body = view.container.querySelector('[data-slot="card-content"]');

    expect(root?.className).toContain('svadmin-card--hoverable');
    expect(root?.className).toContain('custom-card-root');
    expect(header?.className).toContain('pb-6');
    expect(header?.className).not.toContain('pb-2');
    expect(title?.className).toContain('custom-card-title');
    expect(body?.className).toContain('custom-card-body');
  });

  it('applies Alert classNames to root, title, description, and action slots', () => {
    const view = render(Alert, {
      variant: 'warning',
      title: 'Maintenance',
      description: 'Window starts at 02:00',
      action: textSnippet('Details'),
      classNames: {
        root: 'custom-alert-root',
        title: 'custom-alert-title',
        description: 'custom-alert-desc',
        action: 'custom-alert-action',
      },
    });

    expect(view.container.querySelector('[data-slot="alert"]')?.className).toContain('custom-alert-root');
    expect(view.container.querySelector('[data-slot="alert-title"]')?.className).toContain('custom-alert-title');
    expect(view.container.querySelector('[data-slot="alert-description"]')?.className).toContain('custom-alert-desc');
    expect(view.container.querySelector('.svadmin-alert__action')?.className).toContain('custom-alert-action');
  });

  it('applies Input and Select classNames to wrapper, input, prefix, count, and select slots', () => {
    const inputView = render(Input, {
      value: 'hello',
      prefix: textSnippet('$'),
      showCount: true,
      maxLength: 20,
      classNames: {
        wrapper: 'custom-input-wrap',
        input: 'custom-input-el',
        prefix: 'custom-input-prefix',
        count: 'custom-input-count',
      },
    });

    expect(inputView.container.querySelector('[data-slot="input-wrapper"]')?.className).toContain('custom-input-wrap');
    expect(inputView.container.querySelector('[data-slot="input"]')?.className).toContain('custom-input-el');
    expect(inputView.container.querySelector('.svadmin-input-prefix')?.className).toContain('custom-input-prefix');
    expect(inputView.container.querySelector('[data-svadmin-input-count]')?.className).toContain('custom-input-count');

    const selectView = render(Select, {
      classNames: { root: 'custom-select-root' },
      children: createRawSnippet(() => ({
        render: () => '<option value="a">A</option>',
      })),
    });
    expect(selectView.container.querySelector('[data-slot="select"]')?.className).toContain('custom-select-root');
  });

  it('applies ContentPageHeader and SettingsGroup semantic classNames overrides', () => {
    const headerView = render(ContentPageHeader, {
      title: 'Orders',
      description: 'Daily operational ledger',
      classNames: {
        title: 'text-lg custom-header-title',
        description: 'custom-header-desc',
      },
    });
    const heading = headerView.container.querySelector('h1');
    expect(heading?.className).toContain('text-lg');
    expect(heading?.className).toContain('custom-header-title');
    expect(heading?.className).not.toContain('text-sv-title');
    expect(headerView.container.querySelector('p')?.className).toContain('custom-header-desc');

    const groupView = render(SettingsGroup, {
      title: 'General',
      description: 'Core workspace settings',
      classNames: {
        header: 'custom-group-header',
        body: 'custom-group-body',
      },
      children: textSnippet('Row'),
    });
    expect(groupView.container.querySelector('header')?.className).toContain('custom-group-header');
    expect(groupView.container.querySelector('section > div')?.className).toContain('custom-group-body');
  });
});
