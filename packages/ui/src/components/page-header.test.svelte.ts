import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../test/legacy-locale';
import PageHeader from './PageHeader.svelte';

afterEach(() => {
  setLocale('en');
});

describe('PageHeader', () => {
  it('renders title and description cleanly', () => {
    render(PageHeader, {
      title: 'Order Management',
      description: 'Review and approve customer orders',
      showBreadcrumbs: false,
    });

    expect(screen.getByRole('heading', { level: 1 }).textContent?.trim()).toBe('Order Management');
    expect(screen.getByText('Review and approve customer orders')).toBeTruthy();
  });

  it('supports back button and invokes onBack callback', async () => {
    const onBack = vi.fn();
    render(PageHeader, {
      title: 'Order #1024',
      onBack,
      backLabel: 'Back to orders',
      showBreadcrumbs: false,
    });

    const backBtn = screen.getByRole('button', { name: 'Back to orders' });
    expect(backBtn).toBeTruthy();
    await fireEvent.click(backBtn);
    expect(onBack).toHaveBeenCalled();
  });

  it('localizes the default back label when backLabel is omitted', () => {
    const onBack = vi.fn();

    setLocale('en');
    const english = render(PageHeader, {
      title: 'Order #1024',
      onBack,
      showBreadcrumbs: false,
    });
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
    english.unmount();

    setLocale('zh-CN');
    render(PageHeader, {
      title: '订单 #1024',
      onBack,
      showBreadcrumbs: false,
    });
    expect(screen.getByRole('button', { name: '返回' })).toBeTruthy();
  });

  it('renders the page title with the stable title hook', () => {
    const { container } = render(PageHeader, {
      title: 'Comfortable View',
      showBreadcrumbs: false,
    });

    expect(container.querySelector('h1')?.classList.contains('svadmin-page-header__title')).toBe(true);
    expect(container.querySelector('h1')?.className).toContain('min-w-0');
    expect(screen.getByRole('heading', { level: 1 }).textContent?.trim()).toBe('Comfortable View');
  });

  it('preserves consumer classes and omits unused controls', () => {
    const { container } = render(PageHeader, { title: 'Orders', class: 'host-header', showBreadcrumbs: false });
    expect(container.querySelector('.svadmin-page-header.host-header')).not.toBeNull();
    expect(container.querySelector('.svadmin-page-header__actions')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
