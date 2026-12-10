import { cleanup, render, screen } from '@testing-library/svelte';
import { renderWithI18n } from '../../../test/fixtures/render-with-i18n';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import ContentPageHeader from './ContentPageHeader.svelte';
import ContentPageShell from './ContentPageShell.svelte';
import DashboardPage from './DashboardPage.svelte';
import ProjectCard from './ProjectCard.svelte';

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

  it('supports width="full", min-w-0 containment, and forwards host HTML attributes', () => {
    const children = createRawSnippet(() => ({
      render: () => '<section data-testid="full-child">Wide table workspace</section>',
    }));
    const view = render(ContentPageShell, {
      title: 'Orders',
      width: 'full',
      'data-host-section': 'directory',
      'aria-label': 'Orders workspace',
      children,
    });

    const shell = view.container.querySelector<HTMLElement>('[data-svadmin-content-page]');
    expect(shell?.dataset['svadminContentPageWidth']).toBe('full');
    expect(shell?.dataset['hostSection']).toBe('directory');
    expect(shell?.getAttribute('aria-label')).toBe('Orders workspace');
    expect(shell?.className).toContain('max-w-none');
    expect(shell?.className).toContain('min-w-0');
    expect(view.getByTestId('full-child').textContent).toBe('Wide table workspace');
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

  it('forwards DashboardPage eyebrow, toolbar and secondary layout options', () => {
    const children = createRawSnippet(() => ({
      render: () => '<div data-testid="dash-primary">Body</div>',
    }));
    const toolbar = createRawSnippet(() => ({
      render: () => '<div data-testid="dash-toolbar">Filter strip</div>',
    }));
    const secondary = createRawSnippet(() => ({
      render: () => '<div data-testid="dash-secondary">Aside</div>',
    }));
    const view = render(DashboardPage, {
      title: 'Project Overview',
      eyebrow: 'Workspace',
      secondaryWidth: '24rem',
      secondaryCollapsed: true,
      toolbar,
      secondary,
      children,
    });

    expect(view.getByText('Workspace')).toBeTruthy();
    expect(view.getByTestId('dash-toolbar').textContent).toBe('Filter strip');
    const layout = view.container.querySelector<HTMLElement>('[data-svadmin-workspace-layout]');
    expect(layout?.getAttribute('data-secondary-collapsed')).toBe('true');
    expect(view.getByTestId('dash-secondary').textContent).toBe('Aside');
  });

  it('localizes ProjectCard status and progress labels and supports explicit overrides', () => {
    const zhView = renderWithI18n(ProjectCard, {
      props: { project: { id: 'p1', name: 'SupaCloud', status: 'on-hold', progress: 45 } },
    }, 'zh-CN');
    expect(zhView.getByText('已暂停')).toBeTruthy();
    expect(zhView.getByText('进度')).toBeTruthy();

    const enView = renderWithI18n(ProjectCard, {
      props: {
        project: { id: 'p2', name: 'SupaCloud', status: 'active', progress: 80 },
        progressLabel: 'Completion',
        statusLabel: 'Healthy',
      },
    }, 'en');
    expect(enView.getByText('Healthy')).toBeTruthy();
    expect(enView.getByText('Completion')).toBeTruthy();
  });
});
