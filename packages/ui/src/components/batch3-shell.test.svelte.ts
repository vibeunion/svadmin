import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import Batch3ShellHost from './batch3-shell.test-host.svelte';
import Access from './Access.svelte';
import LayoutKeepAliveViewport from './LayoutKeepAliveViewport.svelte';
import NotificationCenter from './NotificationCenter.svelte';
import FooterToolbar from './FooterToolbar.svelte';

beforeEach(() => {
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
  });
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
});

const textSnippet = (value: string) =>
  createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

describe('Batch 3 shell & Access parity', () => {
  it('renders Access children or fallback conditionally', () => {
    const view = render(Access, {
      props: {
        accessible: true,
        children: textSnippet('VisibleContent'),
        fallback: textSnippet('BlockedFallback'),
      },
    });
    expect(screen.getByText('VisibleContent')).toBeTruthy();
    view.unmount();

    render(Access, {
      props: {
        accessible: false,
        children: textSnippet('VisibleContent'),
        fallback: textSnippet('BlockedFallback'),
      },
    });
    expect(screen.getByText('BlockedFallback')).toBeTruthy();
  });

  it('applies keepAlive transition preset without losing pane attribute', () => {
    const { container } = render(LayoutKeepAliveViewport, {
      props: {
        keepAlive: true,
        activePath: '/orders',
        activePaths: ['/', '/orders'],
        pageTransition: true,
        pageTransitionPreset: 'scale',
        renderRoute: createRawSnippet(() => ({ render: () => '<div>Route</div>' })),
        children: textSnippet('Child'),
      },
    });
    const pane = container.querySelector('[data-svadmin-keep-alive-pane="/orders"]');
    expect(pane?.getAttribute('data-active')).toBe('true');
    expect(pane?.getAttribute('data-transition-preset')).toBe('scale');
  });

  it('renders NotificationCenter per-tab unread badges and clear button', async () => {
    let cleared = false;
    render(NotificationCenter, {
      props: {
        open: true,
        showFilters: true,
        showTabBadges: true,
        items: [
          { id: '1', title: 'Unread notice', category: 'TASKS', read: false },
          { id: '2', title: 'Read notice', category: 'TASKS', read: true },
        ],
        onclear: () => {
          cleared = true;
        },
      },
    });

    const clearBtn = await screen.findByText('Clear read');
    expect(document.body.querySelectorAll('.svadmin-notification-center__tab-badge').length).toBeGreaterThanOrEqual(2);
    await fireEvent.click(clearBtn);
    expect(cleared).toBe(true);
  });

  it('supports FooterToolbar renderContent custom wrapper', () => {
    render(FooterToolbar, {
      props: {
        renderContent: createRawSnippet(() => ({ render: () => '<span>RenderedCustom</span>' })),
      },
    });
    expect(screen.getByText('RenderedCustom')).toBeTruthy();
  });

  it('wires AdminApp initialState, access, models, getDict, and avoids nested main in PageContainer', async () => {
    const { container } = render(Batch3ShellHost);

    await waitFor(() => {
      expect(screen.getByTestId('access-granted').textContent).toContain('Allowed:Studio:Ready');
      expect(screen.getByTestId('footer-custom').textContent).toBe('CustomFooter:0');
    });

    // Ensure PageContainer renders role="region" instead of nesting <main> inside Layout's <main>
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(container.querySelector('[data-svadmin-page-content]')?.getAttribute('role')).toBe('region');
    expect(container.querySelector('[data-svadmin-sidebar-resize]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-layout]')?.getAttribute('style')).toContain('--svadmin-sidebar-width');
  });
});
