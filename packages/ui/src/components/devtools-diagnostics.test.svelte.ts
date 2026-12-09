import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { QueryClient } from '@tanstack/svelte-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataProvider, ResourceDefinition, RouterProvider } from '@svadmin/core';
import { keys, resetContext } from '@svadmin/core';
import ContextHost from './admin-app.context.test-host.svelte';

function createDataProvider(instance: string): DataProvider {
  return {
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: { id: 'test' } }),
    create: async () => ({ data: { id: 'test' } }),
    update: async () => ({ data: { id: 'test' } }),
    deleteOne: async () => ({ data: { id: 'test' } }),
    getApiUrl: () => `https://${instance}.example.test`,
  } as DataProvider;
}

function createRouterProvider(): RouterProvider {
  return {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: { instance: 'diagnostics' } }),
  };
}

const resources: ResourceDefinition[] = [{
  name: 'diagnostics-resource',
  label: 'Diagnostics resource',
  fields: [],
}];

beforeEach(() => {
  resetContext();
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
  });
});

afterEach(() => {
  resetContext();
});

describe('DevTools diagnostics', () => {
  it('reports provider and cache health while redacting endpoints, keys, and payloads', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(
      keys({ provider: 'default', tenant: 'sensitive-tenant' }).data.list(
        'diagnostics-resource',
        { token: 'sensitive-query-key' },
      ),
      { data: [{ id: 1, token: 'sensitive-cache-record' }] },
    );
    queryClient.getMutationCache().build(queryClient, {
      mutationKey: ['sensitive-mutation-key'],
      mutationFn: async () => ({ token: 'sensitive-mutation-result' }),
    });

    const view = render(ContextHost, {
      instance: 'diagnostics',
      dataProvider: {
        default: createDataProvider('secret-token'),
        analytics: createDataProvider('analytics'),
      },
      routerProvider: createRouterProvider(),
      resources,
      queryClient,
    });

    const trigger = await waitFor(() => view.getByRole('button', { name: /DevTools|开发者工具/ }));
    await fireEvent.click(trigger);
    await fireEvent.click(view.getByRole('tab', { name: 'Providers' }));

    expect(view.getByText('Data providers (2)')).not.toBeNull();
    expect(view.getAllByText('Endpoint hidden')).toHaveLength(2);
    expect(view.container.textContent).not.toContain('secret-token.example.test');

    await fireEvent.click(view.getByRole('tab', { name: 'Cache' }));
    expect(view.getByTestId('devtools-query-total').textContent).toBe('1');
    expect(view.getByTestId('devtools-mutation-total').textContent).toBe('1');
    expect(view.getByText(/Query keys, variables, cached records/)).not.toBeNull();
    expect(view.getByTestId('devtools-query-operation').textContent).toContain('default');
    expect(view.getByTestId('devtools-query-operation').textContent).toContain('diagnostics-resource');
    expect(view.getByTestId('devtools-query-operation').textContent).toContain('data:list');
    expect(view.getByTestId('devtools-query-operation').textContent).toContain('success');
    expect(view.container.textContent).not.toContain('sensitive-query-key');
    expect(view.container.textContent).not.toContain('sensitive-tenant');
    expect(view.container.textContent).not.toContain('sensitive-cache-record');
    expect(view.container.textContent).not.toContain('sensitive-mutation-key');

    await queryClient.invalidateQueries();
    await waitFor(() => expect(Number(view.getByTestId('devtools-invalidation-total').textContent)).toBeGreaterThan(0));
    expect(view.getByTestId('devtools-invalidation').textContent).toContain('diagnostics-resource');
    expect(view.container.textContent).not.toContain('sensitive-query-key');

    queryClient.setQueryData(['default', 'second-resource', 'list'], { data: [] });
    await waitFor(() => expect(view.getByTestId('devtools-query-total').textContent).toBe('2'));

    await queryClient.fetchQuery({
      queryKey: keys().data.one('timed-resource', 'hidden-record-id'),
      queryFn: async () => ({ data: { id: 'hidden-record-id' } }),
      staleTime: 0,
    });
    await waitFor(() => {
      const timedOperation = view.getAllByTestId('devtools-query-operation')
        .find((element) => element.textContent?.includes('timed-resource'));
      expect(timedOperation?.textContent).toMatch(/Duration\s*\d+ms/);
    });
    expect(view.container.textContent).not.toContain('hidden-record-id');

    const inspector = view.getAllByTestId('devtools-inspector-row');
    expect(inspector.some((row) => row.textContent?.includes('diagnostics-resource'))).toBe(true);
    expect(inspector.some((row) => row.textContent?.includes('Trigger'))).toBe(true);
    expect(view.container.textContent).not.toContain('sensitive-cache-record');
    expect(view.container.textContent).not.toContain('sensitive-query-key');

    await fireEvent.input(view.getByTestId('devtools-filter-query'), { target: { value: 'diagnostics-resource' } });
    await waitFor(() => {
      const visible = view.getAllByTestId('devtools-inspector-row');
      expect(visible.every((row) => row.textContent?.includes('diagnostics-resource') || row.textContent?.includes('[mutation]'))).toBe(true);
    });
    await fireEvent.input(view.getByTestId('devtools-filter-query'), { target: { value: 'no-such-resource' } });
    await waitFor(() => expect(view.queryAllByTestId('devtools-inspector-row')).toHaveLength(0));
    await fireEvent.input(view.getByTestId('devtools-filter-query'), { target: { value: '' } });

    const refetch = await waitFor(() => {
      const button = view.getAllByTestId('devtools-refetch')[0];
      if (!button) throw new Error('devtools refetch control is missing');
      return button;
    });
    await fireEvent.click(refetch);
    await waitFor(() => {
      const entries = view.getAllByTestId('devtools-timeline');
      expect(entries.some((entry) => entry.textContent?.includes('devtools-replay'))).toBe(true);
    });
    expect(view.container.textContent).not.toContain('hidden-record-id');
    expect(view.container.textContent).not.toContain('sensitive-cache-record');
  });

  it('tracks resources from the scoped AdminContext after rerender', async () => {
    const queryClient = new QueryClient();
    const routerProvider = createRouterProvider();
    const dataProvider = { default: createDataProvider('scoped') };
    const view = render(ContextHost, {
      instance: 'resource-rerender',
      dataProvider,
      routerProvider,
      resources,
      queryClient,
    });

    await fireEvent.click(await view.findByRole('button', { name: /DevTools|开发者工具/ }));
    expect(view.getByText('Resources (1)')).not.toBeNull();

    await view.rerender({
      instance: 'resource-rerender',
      dataProvider,
      routerProvider,
      resources: [
        ...resources,
        { name: 'second-resource', label: 'Second resource', fields: [] },
      ],
      queryClient,
    });

    await waitFor(() => expect(view.getByText('Resources (2)')).not.toBeNull());
    expect(view.getByText('second-resource')).not.toBeNull();
  });

  it('supports filtering, inspection actions, and clipboard copy across Access, Tokens, Network, and Route panels', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const queryClient = new QueryClient();
    queryClient.setQueryData(
      keys({ provider: 'default' }).data.list('diagnostics-resource', {}),
      { data: [] },
    );

    const view = render(ContextHost, {
      instance: 'panel-actions',
      dataProvider: { default: createDataProvider('panel-actions') },
      routerProvider: createRouterProvider(),
      resources: [
        ...resources,
        { name: 'orders', label: 'Orders', fields: [] },
      ],
      queryClient,
    });

    await fireEvent.click(await view.findByRole('button', { name: /DevTools|开发者工具/ }));

    // Access panel
    await fireEvent.click(view.getByRole('tab', { name: 'Access' }));
    await fireEvent.click(view.getByTestId('devtools-access-run'));
    await waitFor(() => expect(view.getByTestId('devtools-access-result').textContent).toContain('ALLOWED'));
    expect(view.getAllByTestId('devtools-access-history-row').length).toBeGreaterThan(0);
    await fireEvent.input(view.getByTestId('devtools-access-filter'), { target: { value: 'missing-res' } });
    await waitFor(() => expect(view.queryAllByTestId('devtools-access-history-row')).toHaveLength(0));
    await fireEvent.click(view.getByTestId('devtools-access-copy'));
    expect(writeText).toHaveBeenCalled();

    // Tokens panel
    await fireEvent.click(view.getByRole('tab', { name: 'Tokens' }));
    await fireEvent.input(view.getByTestId('devtools-token-search'), { target: { value: '--primary' } });
    await waitFor(() => {
      const rows = view.getAllByTestId('devtools-token-row');
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((r) => r.textContent?.includes('--primary'))).toBe(true);
    });
    await fireEvent.click(view.getByTestId('devtools-token-copy-all'));
    expect(writeText).toHaveBeenCalled();

    // Network panel
    await fireEvent.click(view.getByRole('tab', { name: 'Network' }));
    await waitFor(() => expect(view.getAllByTestId('devtools-network-row').length).toBeGreaterThan(0));
    await fireEvent.input(view.getByTestId('devtools-network-search'), { target: { value: 'no-match' } });
    await waitFor(() => expect(view.queryAllByTestId('devtools-network-row')).toHaveLength(0));
    await fireEvent.input(view.getByTestId('devtools-network-search'), { target: { value: 'diagnostics-resource' } });
    await waitFor(() => expect(view.getAllByTestId('devtools-network-row')).toHaveLength(1));
    await fireEvent.click(view.getByTestId('devtools-network-copy-summary'));
    expect(writeText).toHaveBeenCalled();

    // Route panel
    await fireEvent.click(view.getByRole('tab', { name: 'Route' }));
    await fireEvent.input(view.getByTestId('devtools-route-resource-search'), { target: { value: 'orders' } });
    await waitFor(() => {
      const rows = view.getAllByTestId('devtools-route-resource-row');
      expect(rows).toHaveLength(1);
      expect(rows[0]?.textContent).toContain('orders');
    });
    await fireEvent.click(view.getByTestId('devtools-route-copy-path'));
    await fireEvent.click(view.getByTestId('devtools-route-copy-snapshot'));
    expect(writeText).toHaveBeenCalled();
  });
});
