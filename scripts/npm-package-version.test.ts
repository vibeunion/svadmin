import { describe, expect, test } from 'bun:test';
import { MIN_CLI_PROPAGATION_WAIT_SECONDS, npmPackageVersionStatus, resolveCliWaitBudgetMs, waitForNpmPackageVersion } from './npm-package-version';

const packageVersion = {
  name: '@svadmin/refine-adapter',
  version: '0.10.0',
};

describe('npm package version status', () => {
  test('accepts only the exact published version', () => {
    expect(
      npmPackageVersionStatus({
        ...packageVersion,
        runNpmView: () => ({ status: 0, stdout: '0.10.0\n', stderr: '' }),
      }),
    ).toBe('published');

    expect(() =>
      npmPackageVersionStatus({
        ...packageVersion,
        runNpmView: () => ({ status: 0, stdout: '0.9.4\n', stderr: '' }),
      }),
    ).toThrow('npm returned 0.9.4 for @svadmin/refine-adapter, expected 0.10.0');
  });

  test('treats only an explicit E404 as missing', () => {
    expect(
      npmPackageVersionStatus({
        ...packageVersion,
        runNpmView: () => ({ status: 1, stdout: '', stderr: 'npm error code E404' }),
      }),
    ).toBe('missing');

    expect(() =>
      npmPackageVersionStatus({
        ...packageVersion,
        runNpmView: () => ({ status: 1, stdout: '', stderr: 'npm error code ECONNRESET' }),
      }),
    ).toThrow('npm registry lookup failed for @svadmin/refine-adapter@0.10.0 (exit 1)');
  });

  test('fails closed when the registry command times out', () => {
    expect(() =>
      npmPackageVersionStatus({
        ...packageVersion,
        runNpmView: () => ({
          status: null,
          stdout: '',
          stderr: '',
          error: new Error('ETIMEDOUT'),
        }),
      }),
    ).toThrow('npm registry lookup could not start for @svadmin/refine-adapter@0.10.0');
  });
});

describe('npm package version bounded wait', () => {
  const missing = { status: 1, stdout: '', stderr: 'npm error code E404' };
  const published = { status: 0, stdout: '0.10.0\n', stderr: '' };

  test('retries registry propagation lag until the version appears', async () => {
    const responses = [missing, missing, published];
    const sleeps: number[] = [];
    let clock = 0;

    const result = await waitForNpmPackageVersion({
      ...packageVersion,
      budgetMs: 60_000,
      intervalMs: 10_000,
      runNpmView: () => responses.shift() ?? published,
      sleep: (ms) => {
        sleeps.push(ms);
        clock += ms;
        return Promise.resolve();
      },
      now: () => clock,
    });

    expect(result).toEqual({ status: 'published', attempts: 3, waitedMs: 20_000 });
    expect(sleeps).toEqual([10_000, 10_000]);
  });

  test('stops at the budget and reports the final missing status', async () => {
    const sleeps: number[] = [];
    let clock = 0;

    const result = await waitForNpmPackageVersion({
      ...packageVersion,
      budgetMs: 25_000,
      intervalMs: 10_000,
      runNpmView: () => missing,
      sleep: (ms) => {
        sleeps.push(ms);
        clock += ms;
        return Promise.resolve();
      },
      now: () => clock,
    });

    expect(result.status).toBe('missing');
    expect(result.attempts).toBe(3);
    expect(result.waitedMs).toBe(20_000);
    expect(sleeps).toEqual([10_000, 10_000]);
  });

  test('does not retry an already published version or a failing lookup', async () => {
    let lookups = 0;
    const immediate = await waitForNpmPackageVersion({
      ...packageVersion,
      budgetMs: 30_000,
      runNpmView: () => {
        lookups += 1;
        return published;
      },
      sleep: () => Promise.reject(new Error('must not sleep')),
    });
    expect(immediate.status).toBe('published');
    expect(immediate.attempts).toBe(1);
    expect(lookups).toBe(1);

    const sleeps: number[] = [];
    await expect(waitForNpmPackageVersion({
      ...packageVersion,
      budgetMs: 30_000,
      runNpmView: () => ({ status: 1, stdout: '', stderr: 'npm error code ECONNRESET' }),
      sleep: (ms) => {
        sleeps.push(ms);
        return Promise.resolve();
      },
    })).rejects.toThrow('npm registry lookup failed for @svadmin/refine-adapter@0.10.0 (exit 1)');
    expect(sleeps).toEqual([]);
  });

  test('enforces a 300s minimum CLI propagation wait floor for positive --wait budgets', () => {
    expect(MIN_CLI_PROPAGATION_WAIT_SECONDS).toBe(300);
    expect(resolveCliWaitBudgetMs([])).toBe(0);
    expect(resolveCliWaitBudgetMs(['--wait', '0'])).toBe(0);
    expect(resolveCliWaitBudgetMs(['--wait', '120'])).toBe(300_000);
    expect(resolveCliWaitBudgetMs(['--wait', '300'])).toBe(300_000);
    expect(resolveCliWaitBudgetMs(['--wait', '420'])).toBe(420_000);
    expect(() => resolveCliWaitBudgetMs(['--wait', '-1'])).toThrow(
      '--wait requires a non-negative number of seconds',
    );
    expect(() => resolveCliWaitBudgetMs(['--wait'])).toThrow(
      '--wait requires a non-negative number of seconds',
    );
  });
});
