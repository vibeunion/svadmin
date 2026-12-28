import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import AiMcpAsyncTaskLifecycleQuotaGuardCard, {
  computeAiMcpAsyncTaskLifecycleQuotaGuardSummary,
  isRunawayOrHijackedMcpTask,
  type AiMcpAsyncTaskAuditItem,
} from './components/AiMcpAsyncTaskLifecycleQuotaGuardCard.svelte';
import Horizon69Host from './horizon69-mcp-async-task.test-host.svelte';

const HEALTHY_TASK: AiMcpAsyncTaskAuditItem = {
  id: 'task-ok',
  serverTaskQualifiedName: 'warehouse-sql::export_parquet_batch#t-901',
  status: 'working',
  elapsedMs: 12_000,
  ttlMs: 60_000,
  clientPollIntervalMs: 2000,
  serverAdvisedPollIntervalMs: 2000,
  crossSessionAccessAttempted: false,
  threatVector: 'session-principal-bound-ttl-compliant',
  verdict: 'task-lease-healthy',
};

const WATCH_TASK: AiMcpAsyncTaskAuditItem = {
  id: 'task-watch',
  serverTaskQualifiedName: 'approvals-flow::deploy_canary#t-902',
  status: 'input_required',
  elapsedMs: 25_000,
  ttlMs: 120_000,
  clientPollIntervalMs: 1200,
  serverAdvisedPollIntervalMs: 2000,
  crossSessionAccessAttempted: false,
  threatVector: 'input-required-idle-hold-or-poll-watch',
  verdict: 'poll-backoff-or-input-watch',
};

const RUNAWAY_TASK: AiMcpAsyncTaskAuditItem = {
  id: 'task-runaway',
  serverTaskQualifiedName: 'gpu-indexer::embed_corpus#t-903',
  status: 'working',
  elapsedMs: 95_000,
  ttlMs: 60_000,
  clientPollIntervalMs: 1500,
  serverAdvisedPollIntervalMs: 1500,
  crossSessionAccessAttempted: false,
  threatVector: 'ttl-lease-expired-runaway-compute',
  verdict: 'ttl-runaway-cancel-enforced',
};

const HIJACK_TASK: AiMcpAsyncTaskAuditItem = {
  id: 'task-hijack',
  serverTaskQualifiedName: 'secrets-audit::scan_repo#t-904',
  status: 'completed',
  elapsedMs: 8000,
  ttlMs: 30_000,
  clientPollIntervalMs: 120,
  serverAdvisedPollIntervalMs: 2000,
  crossSessionAccessAttempted: true,
  threatVector: 'cross-session-task-hijack-or-poll-storm',
  verdict: 'cross-session-hijack-blocked',
};

const SAMPLE_TASKS: readonly AiMcpAsyncTaskAuditItem[] = [
  HEALTHY_TASK,
  WATCH_TASK,
  RUNAWAY_TASK,
  HIJACK_TASK,
];

describe('Horizon-69 AiMcpAsyncTaskLifecycleQuotaGuardCard MCP 2025-11-25 SEP-1686 async task firewall', () => {
  it('detects TTL lease overruns, poll-interval DoS storms, and cross-session task result hijacking', () => {
    expect(isRunawayOrHijackedMcpTask(HEALTHY_TASK)).toBe(false);
    expect(isRunawayOrHijackedMcpTask(WATCH_TASK)).toBe(false);
    expect(isRunawayOrHijackedMcpTask(RUNAWAY_TASK)).toBe(true);
    expect(isRunawayOrHijackedMcpTask(HIJACK_TASK)).toBe(true);

    const blockedSummary = computeAiMcpAsyncTaskLifecycleQuotaGuardSummary({
      posture: 'runaway-ttl-or-cross-session-hijack-blocked',
      tasks: SAMPLE_TASKS,
    });
    expect(blockedSummary.healthyBoundCount).toBe(1);
    expect(blockedSummary.pollOrInputWatchCount).toBe(1);
    expect(blockedSummary.blockedRunawayOrHijackCount).toBe(2);
    expect(blockedSummary.activeWorkingOrWaitingCount).toBe(3);
    expect(blockedSummary.safeToDispatchAsyncTasks).toBe(false);

    const cleanSummary = computeAiMcpAsyncTaskLifecycleQuotaGuardSummary({
      posture: 'async-task-leases-principal-bound-healthy',
      tasks: [HEALTHY_TASK],
    });
    expect(cleanSummary.safeToDispatchAsyncTasks).toBe(true);
  });

  it('filters blocked/watch/healthy tabs and dispatches AIProvider telemetry callbacks in zh-CN', async () => {
    expect(AIProvider).toBeTruthy();
    expect(AiMcpAsyncTaskLifecycleQuotaGuardCard).toBeTruthy();

    const onFeedback = vi.fn();
    const onCancel = vi.fn();
    const onBackoff = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon69Host, {
      props: {
        tasks: SAMPLE_TASKS,
        onFeedback,
        onCancel,
        onBackoff,
        onApprove,
        onInspect,
      },
    });

    expect(screen.getByTestId('mcp-async-task-posture-badge').textContent).toContain(
      'TTL 超时失控任务或跨会话劫持已阻断',
    );
    expect(screen.getByTestId('mcp-async-task-blocked-count').textContent).toBe('2');

    await fireEvent.click(screen.getByTestId('mcp-async-task-tab-blocked'));
    expect(screen.queryByTestId('mcp-async-task-item-task-ok')).toBeNull();
    expect(screen.getByTestId('mcp-async-task-item-task-runaway')).toBeTruthy();
    expect(screen.getByTestId('mcp-async-task-item-task-hijack')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-async-task-item-task-runaway'));
    expect(onInspect).toHaveBeenCalledWith('task-runaway', 'mcp-sess-69');

    await fireEvent.click(screen.getByTestId('mcp-async-task-cancel-btn'));
    expect(onCancel).toHaveBeenCalledWith('mcp-sess-69');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiMcpAsyncTaskLifecycleQuotaGuardCard',
        value: 'mcp_async_task_cancel_runaway_or_hijacked',
        targetId: 'mcp-sess-69',
      }),
    );

    await fireEvent.click(screen.getByTestId('mcp-async-task-backoff-btn'));
    expect(onBackoff).toHaveBeenCalledWith('mcp-sess-69');

    await fireEvent.click(screen.getByTestId('mcp-async-task-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-69');
  });
});
