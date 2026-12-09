import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { QueryClient } from '@tanstack/svelte-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataProvider, ResourceDefinition, RouterProvider } from '@svadmin/core';
import { keys, resetContext } from '@svadmin/core';
import ContextHost from '../admin-app.context.test-host.svelte';
import { createDevtoolsDiagnosticsController } from './devtools-diagnostics.svelte.js';

function createDataProvider(): DataProvider {
  return {
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: { id: '1' } }),
    create: async () => ({ data: { id: '1' } }),
    update: async () => ({ data: { id: '1' } }),
    deleteOne: async () => ({ data: { id: '1' } }),
    getApiUrl: () => 'https://api.example.test',
  } as DataProvider;
}

function createRouterProvider(): RouterProvider {
  return {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/orders', params: {} }),
  };
}

const resources: ResourceDefinition[] = [
  { name: 'orders', label: 'Orders', fields: [] },
];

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

describe('devtools-diagnostics controller & Self-Healing panel', () => {
  it('captures window error and unhandledrejection without leaking listeners after destroy', () => {
    const controller = createDevtoolsDiagnosticsController();
    const dispose = controller.attach({ targetWindow: window });

    window.dispatchEvent(new ErrorEvent('error', { error: new Error('Uncaught boom'), message: 'Uncaught boom' }));
    const rejectionEvent = new Event('unhandledrejection') as PromiseRejectionEvent;
    Object.defineProperty(rejectionEvent, 'reason', { value: new Error('403 Forbidden: token expired') });
    window.dispatchEvent(rejectionEvent);

    expect(controller.entries.length).toBe(2);
    expect(controller.entries[0]?.source).toBe('unhandled-rejection');
    expect(controller.entries[0]?.category).toBe('PERMISSION_DENIED');
    expect(controller.entries[1]?.source).toBe('window-error');
    expect(controller.errorCount).toBe(2);

    dispose();

    window.dispatchEvent(new ErrorEvent('error', { error: new Error('After destroy'), message: 'After destroy' }));
    expect(controller.entries.length).toBe(2);
  });

  it('tracks QueryCache/MutationCache failures and executes retry, stale clear, reset, and JSON export', async () => {
    let shouldFail = true;
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const controller = createDevtoolsDiagnosticsController();
    const dispose = controller.attach({ queryClient, targetWindow: null });

    const failingKey = keys({ provider: 'default', tenant: 'secret-tenant' }).data.list('orders', {
      token: 'secret-token-value',
    });

    await expect(
      queryClient.fetchQuery({
        queryKey: failingKey,
        queryFn: async () => {
          if (shouldFail) throw new Error('Network failed to fetch orders');
          return { data: [{ id: '1' }], total: 1 };
        },
      }),
    ).rejects.toThrow('Network failed to fetch orders');

    queryClient.setQueryData(keys().data.one('stale-resource', 'secret-id'), { data: { id: 'secret-id' } });
    await queryClient.invalidateQueries({ queryKey: keys().data.one('stale-resource', 'secret-id') });

    const mutation = queryClient.getMutationCache().build(queryClient, {
      mutationKey: ['orders', 'create'],
      mutationFn: async () => {
        throw new Error('Schema validation failed');
      },
    });
    await expect(mutation.execute({})).rejects.toThrow('Schema validation failed');

    await waitFor(() => {
      expect(controller.failedQueries.length).toBe(1);
      expect(controller.failedMutations.length).toBe(1);
    });

    expect(controller.failedQueries[0]?.resource).toBe('orders');
    expect(controller.staleQueryCount).toBeGreaterThanOrEqual(1);

    const exportedJson = controller.toDiagnosticJson();
    expect(exportedJson).toContain('Network failed to fetch orders');
    expect(exportedJson).not.toContain('secret-token-value');
    expect(exportedJson).not.toContain('secret-tenant');

    shouldFail = false;
    const retried = await controller.retryFailedQuery(controller.failedQueries[0]?.queryHash);
    expect(retried).toBe(1);
    await waitFor(() => expect(controller.failedQueries.length).toBe(0));

    const clearedStale = await controller.clearStaleCache();
    expect(clearedStale).toBeGreaterThanOrEqual(1);
    expect(controller.staleQueryCount).toBe(0);

    controller.resetErrorState();
    expect(controller.entries.length).toBe(0);
    expect(controller.failedMutations.length).toBe(0);
    expect(controller.errorCount).toBe(0);

    dispose();
  });

  it('renders DevTools Self-Healing tab with live error badge, inspector, and remediation buttons', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    let shouldFail = true;
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const view = render(ContextHost, {
      instance: 'selfhealing-ui',
      dataProvider: { default: createDataProvider() },
      routerProvider: createRouterProvider(),
      resources,
      queryClient,
    });

    await fireEvent.click(
      await view.findByRole('button', { name: /DevTools|开发者工具/ }, { timeout: 5000 }),
    );

    await expect(
      queryClient.fetchQuery({
        queryKey: keys().data.list('orders', {}),
        queryFn: async () => {
          if (shouldFail) throw new Error('500 Upstream timeout');
          return { data: [], total: 0 };
        },
      }),
    ).rejects.toThrow('500 Upstream timeout');

    await waitFor(() => {
      const badge = view.getByTestId('devtools-selfhealing-badge');
      expect(Number(badge.textContent?.trim())).toBeGreaterThan(0);
    });

    await fireEvent.click(view.getByRole('tab', { name: /Self-Healing/i }));
    expect(view.getByTestId('devtools-diagnostics-panel')).not.toBeNull();
    expect(view.getAllByTestId('devtools-failed-cache-row').length).toBeGreaterThan(0);
    expect(view.getAllByTestId('devtools-diagnostic-entry').length).toBeGreaterThan(0);

    await fireEvent.click(view.getByTestId('devtools-heal-copy-json'));
    await fireEvent.click(view.getByTestId('devtools-heal-copy-prompt'));
    expect(writeText).toHaveBeenCalledTimes(2);

    shouldFail = false;
    await fireEvent.click(view.getByTestId('devtools-heal-retry-all'));
    await waitFor(() => expect(view.queryAllByTestId('devtools-failed-cache-row')).toHaveLength(0));

    await fireEvent.click(view.getByTestId('devtools-heal-reset'));
    await waitFor(() => expect(view.queryAllByTestId('devtools-diagnostic-entry')).toHaveLength(0));
  });
});
