import { cleanup, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import ContentPageHeader from './ContentPageHeader.svelte';
import ContentPageShell from './ContentPageShell.svelte';
import DashboardPage from './DashboardPage.svelte';

afterEach(cleanup);

describe('content page layout contract', () => {
  it('propagates shell width to its generated header and keeps host hooks', () => {
    const children = createRawSnippet(() => ({
      render: () => '<section data-testid="page-child">Primary work area</section>',
    }));
    const view = render(ContentPageShell, {
      title: 'Access review',
      pageId: 'access-review',
      width: 'wide',
      class: 'host-shell',
      children,
    });

    const shell = view.container.querySelector<HTMLElement>('[data-svadmin-content-page]');
    const header = view.container.querySelector<HTMLElement>('[data-svadmin-content-header]');

    expect(shell?.dataset['svadminContentPage']).toBe('access-review');
    expect(shell?.dataset['svadminContentPageWidth']).toBe('wide');
    expect(shell?.className).toContain('host-shell');
    expect(shell?.className).toContain('space-y-[var(--svadmin-space-5)]');
    expect(header?.getAttribute('data-svadmin-page-header')).toBe('');
    expect(header?.className).toContain('space-y-[var(--svadmin-space-3)]');
    expect(view.getByTestId('page-child').textContent).toBe('Primary work area');
  });

  it('supports standalone headers with a consumer class', () => {
    const view = render(ContentPageHeader, {
      title: 'Exceptions',
      breadcrumbs: ['Access review', 'Exceptions'],
      class: 'host-header',
    });

    const header = view.container.querySelector<HTMLElement>('[data-svadmin-content-header]');
    expect(header?.className).toContain('host-header');
    expect(header?.className).toContain('space-y-[var(--svadmin-space-3)]');
    expect(view.getByRole('heading', { level: 1 }).textContent).toBe('Exceptions');
    expect(view.getByRole('navigation', { name: 'Breadcrumb' })).not.toBeNull();
  });

  it('forwards headingLevel, eyebrow and toolbar slot on DashboardPage', () => {
    const toolbar = createRawSnippet(() => ({
      render: () => '<div data-testid="dash-toolbar">Perspective Switcher</div>',
    }));
    const children = createRawSnippet(() => ({
      render: () => '<section>Main Workspace</section>',
    }));
    render(DashboardPage, {
      title: 'Dashboard',
      eyebrow: 'Identity Overview',
      headingLevel: 'h2',
      toolbar,
      children,
    });

    expect(screen.getByRole('heading', { level: 2, name: 'Dashboard' })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.getByText('Identity Overview')).toBeTruthy();
    expect(screen.getByTestId('dash-toolbar')).toBeTruthy();
  });
});
