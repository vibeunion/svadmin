import { render, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import FormDependencyAsyncHarness from '../../test/fixtures/FormDependencyAsyncHarness.svelte';

function deferred<T>() {
  let resolve!: (val: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('FormDependency async loading & anti-race', () => {
  it('ignores stale async responses when dependency changes quickly and forwards AbortSignal', async () => {
    const firstReq = deferred<string[]>();
    const secondReq = deferred<string[]>();
    const signals: AbortSignal[] = [];

    const loadOptions = vi.fn((watched: Record<string, unknown>, signal: AbortSignal) => {
      signals.push(signal);
      return watched['country'] === 'CN' ? firstReq.promise : secondReq.promise;
    });
    const onDependencyChange = vi.fn();

    const { getByTestId, rerender } = render(FormDependencyAsyncHarness, {
      props: {
        name: 'country',
        values: { country: 'CN' },
        loadOptions,
        onDependencyChange,
      },
    });

    await waitFor(() => {
      expect(getByTestId('loading').textContent).toBe('true');
      expect(loadOptions).toHaveBeenCalledTimes(1);
    });
    expect(onDependencyChange).not.toHaveBeenCalled();

    // Rapid change to US before CN resolves
    await rerender({
      name: 'country',
      values: { country: 'US' },
      loadOptions,
      onDependencyChange,
    });

    await waitFor(() => {
      expect(loadOptions).toHaveBeenCalledTimes(2);
    });
    expect(signals[0]?.aborted).toBe(true);
    expect(onDependencyChange).toHaveBeenCalledWith({ country: 'US' }, { country: 'CN' });

    // Resolve newer request first
    secondReq.resolve(['NYC', 'SFO']);
    await waitFor(() => {
      expect(getByTestId('options').textContent).toBe('["NYC","SFO"]');
      expect(getByTestId('loading').textContent).toBe('false');
    });

    // Late resolution of aborted stale request must NOT overwrite newer options
    firstReq.resolve(['Beijing', 'Shanghai']);
    await new Promise((r) => setTimeout(r, 20));
    expect(getByTestId('options').textContent).toBe('["NYC","SFO"]');
  });

  it('debounces rapid changes when debounce > 0 and exposes error state on failure', async () => {
    const loadOptions = vi.fn(async (watched: Record<string, unknown>) => {
      if (watched['country'] === 'FAIL') throw new Error('Network unavailable');
      return [`City for ${String(watched['country'])}`];
    });

    const { getByTestId, rerender } = render(FormDependencyAsyncHarness, {
      props: {
        name: 'country',
        values: { country: 'A' },
        loadOptions,
        debounce: 40,
      },
    });

    await rerender({ name: 'country', values: { country: 'B' }, loadOptions, debounce: 40 });
    await rerender({ name: 'country', values: { country: 'C' }, loadOptions, debounce: 40 });

    expect(loadOptions).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(loadOptions).toHaveBeenCalledTimes(1);
      expect(getByTestId('options').textContent).toBe('["City for C"]');
    });

    await rerender({ name: 'country', values: { country: 'FAIL' }, loadOptions, debounce: 10 });
    await waitFor(() => {
      expect(getByTestId('error').textContent).toBe('Network unavailable');
      expect(getByTestId('loading').textContent).toBe('false');
    });
  });
});
