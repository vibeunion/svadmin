import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MetricBlock from './MetricBlock.svelte';

afterEach(cleanup);

describe('MetricBlock', () => {
  it('renders a static region with truncation tooltips by default', () => {
    const { container } = render(MetricBlock, {
      label: 'OAuth Issuer',
      value: 'https://auth.example.com/v1',
      valueTitle: 'https://auth.example.com/v1',
      detail: 'Migrated to ES256',
      detailTitle: 'Migrated to ES256 signing',
    });

    const card = container.querySelector('[data-svadmin-metric-card]') as HTMLElement;
    const value = container.querySelector('[data-svadmin-metric-value]') as HTMLElement;
    expect(card.tagName).toBe('DIV');
    expect(card.getAttribute('role')).toBe('region');
    expect(card.getAttribute('data-interactive')).toBeNull();
    expect(value.getAttribute('title')).toBe('https://auth.example.com/v1');
    expect(screen.getByText('Migrated to ES256').getAttribute('title')).toBe('Migrated to ES256 signing');
  });

  it('renders an anchor link when href is provided', () => {
    const { container } = render(MetricBlock, {
      label: 'Applications',
      value: 12,
      href: '/admin/applications',
    });

    const card = container.querySelector('[data-svadmin-metric-card]') as HTMLAnchorElement;
    expect(card.tagName).toBe('A');
    expect(card.getAttribute('href')).toBe('/admin/applications');
    expect(card.getAttribute('data-interactive')).toBe('true');
  });

  it('renders a button and handles clicks when onclick is provided without href', async () => {
    const handleClick = vi.fn();
    const { container } = render(MetricBlock, {
      label: 'Users',
      value: 128,
      onclick: handleClick,
    });

    const card = container.querySelector('[data-svadmin-metric-card]') as HTMLButtonElement;
    expect(card.tagName).toBe('BUTTON');
    expect(card.getAttribute('type')).toBe('button');
    expect(card.getAttribute('data-interactive')).toBe('true');
    await fireEvent.click(card);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('keeps skeleton state without crashing when interactive', () => {
    const { container } = render(MetricBlock, {
      label: 'Loading KPI',
      value: '--',
      href: '/admin/users',
      loading: true,
    });
    expect(container.querySelector('[data-svadmin-metric-value]')).toBeNull();
  });
});
