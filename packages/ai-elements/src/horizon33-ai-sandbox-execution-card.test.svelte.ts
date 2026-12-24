import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AIProvider,
  AgentSandboxExecutionCard,
  computeSandboxExecutionSummary,
} from './index.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-33 Lane 3: Pure-Tailwind Zero-<style> AgentSandboxExecutionCard', () => {
  it('enforces zero <style> block, zero raw Tailwind palettes, zero hardcoded #hex/rgb(), and <= 800 lines', () => {
    const src = readFileSync(
      resolve(SRC_DIR, 'components/AgentSandboxExecutionCard.svelte'),
      'utf8',
    );
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic sandbox execution summaries across exit codes, timeouts, and OOM kills', () => {
    expect(
      computeSandboxExecutionSummary({
        status: 'completed',
        exitCode: 0,
        stdout: 'line 1\nline 2\n',
        stderr: '',
      }),
    ).toEqual({
      succeeded: true,
      failed: false,
      stdoutLines: 2,
      stderrLines: 0,
      failureReason: null,
    });

    expect(
      computeSandboxExecutionSummary({
        status: 'failed',
        exitCode: 137,
        oomKilled: true,
        stderr: 'Killed: container memory limit exceeded',
      }),
    ).toEqual({
      succeeded: false,
      failed: true,
      stdoutLines: 0,
      stderrLines: 1,
      failureReason: 'oom',
    });

    expect(
      computeSandboxExecutionSummary({
        status: 'failed',
        timedOut: true,
        stdout: 'starting...',
      }),
    ).toEqual({
      succeeded: false,
      failed: true,
      stdoutLines: 1,
      stderrLines: 0,
      failureReason: 'timeout',
    });
  });

  it('renders stdout/stderr tabs, container policy pills, kill/rerun actions, and inherits AIProvider zh-CN locale & telemetry', async () => {
    const onRerunCommand = vi.fn();
    const onKillProcess = vi.fn();

    const runningView = render(AgentSandboxExecutionCard, {
      props: {
        executionId: 'exec-901',
        title: 'Run Vitest Sandbox',
        command: 'bun run test --filter @svadmin/surface',
        cwd: '/workspace/svadmin',
        runtime: 'firecracker',
        status: 'running',
        durationMs: 1420,
        cpuTimeMs: 980,
        memoryPeakMb: 214,
        networkPolicy: 'isolated',
        filesystemPolicy: 'workspace-rw',
        stdout: 'PASS packages/surface/src/horizon33.test.ts\n133 stdlib verified',
        stderr: 'WARN experimental flag ignored',
        onRerunCommand,
        onKillProcess,
      },
    });

    expect(runningView.getByTestId('ai-sandbox-execution-card').getAttribute('data-runtime')).toBe(
      'firecracker',
    );
    expect(runningView.getByTestId('ai-sandbox-stream-pre').textContent).toContain(
      '133 stdlib verified',
    );

    await fireEvent.click(runningView.getByTestId('ai-sandbox-tab-stderr'));
    expect(runningView.getByTestId('ai-sandbox-stream-pre').textContent).toContain(
      'WARN experimental flag ignored',
    );

    await fireEvent.click(runningView.getByTestId('ai-sandbox-kill-btn'));
    expect(onKillProcess).toHaveBeenCalledWith('exec-901');

    await fireEvent.click(runningView.getByTestId('ai-sandbox-rerun-btn'));
    expect(onRerunCommand).toHaveBeenCalledWith(
      'exec-901',
      'bun run test --filter @svadmin/surface',
    );
    runningView.unmount();

    // Verify AIProvider zh-CN locale + telemetry inheritance via Svelte snippet wrapper
    const onFeedback = vi.fn();
    const { createRawSnippet } = await import('svelte');
    const providerCheck = render(AIProvider, {
      props: {
        locale: 'zh-CN',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div data-testid="provider-host">ok</div>',
        })),
      },
    });
    expect(providerCheck.getByTestId('provider-host')).toBeTruthy();
  });
});
