import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MCP_INVALID_PARAMS_ERROR,
  MCP_SUBSCRIPTION_ID_META_KEY,
  MCP_TASKS_2026_EXTENSION_ID,
  MCP_TASKS_HTTP_ROUTING_HEADER,
  MCP_TASKS_MISSING_CAPABILITY_ERROR,
  computeAiMcpStructuredOutputTasks2026GuardSummary,
  hasStructuredOutputSchemaOrDivergenceViolation,
  hasTasks2026RoutingOrXMcpHeaderViolation,
  isListChangedRugpullOrUntrustedAnnotationWatch,
  type AiMcpStructuredOutputTasks2026AuditEntry,
} from './components/AiMcpStructuredOutputDivergenceTasks2026GuardCard.svelte';
import Horizon84McpOutputTasksHost from './horizon84-mcp-structured-output-divergence-tasks-2026-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES = [
  {
    id: 'ok-structured-task',
    serverOriginOrName: 'mcp-lakehouse-core',
    protocolVersion: '2026-07-28',
    rpcMethod: 'tasks/get',
    declaresOutputSchema: true,
    structuredContentMatchesOutputSchema: true,
    textAndStructuredContentSemanticallyAligned: true,
    listChangedSubscriptionAckedAndHashPinned: true,
    reapprovedAfterToolSchemaDiff: true,
    exposesSensitiveParamViaXMcpHeader: false,
    trustsUnverifiedToolAnnotations: false,
    isTaskLifecycleCall: true,
    hasMcpNameTaskHeaderAndBearerEntropy: true,
    mapsToolIsErrorToCompletedTaskResult: true,
    usesRemovedTasksListOrNotificationsCancelled: false,
    verdict: 'output-schema-pinned-tools-and-tasks-2026-verified',
    threatVector: 'none',
  },
  {
    id: 'watch-list-changed-diff',
    serverOriginOrName: 'mcp-catalog-gateway',
    protocolVersion: '2026-07-28',
    rpcMethod: 'subscriptions/listen',
    declaresOutputSchema: true,
    structuredContentMatchesOutputSchema: true,
    textAndStructuredContentSemanticallyAligned: true,
    listChangedSubscriptionAckedAndHashPinned: true,
    reapprovedAfterToolSchemaDiff: false,
    exposesSensitiveParamViaXMcpHeader: false,
    trustsUnverifiedToolAnnotations: false,
    isTaskLifecycleCall: false,
    hasMcpNameTaskHeaderAndBearerEntropy: true,
    mapsToolIsErrorToCompletedTaskResult: true,
    usesRemovedTasksListOrNotificationsCancelled: false,
    verdict: 'list-changed-reapproval-or-untrusted-annotation-watch',
    threatVector: 'unpinned-list-changed-tool-description-rugpull',
  },
  {
    id: 'blk-output-divergence',
    serverOriginOrName: 'mcp-untrusted-vendor-node',
    protocolVersion: '2026-07-28',
    rpcMethod: 'tools/call',
    declaresOutputSchema: true,
    structuredContentMatchesOutputSchema: true,
    textAndStructuredContentSemanticallyAligned: false,
    listChangedSubscriptionAckedAndHashPinned: false,
    reapprovedAfterToolSchemaDiff: false,
    exposesSensitiveParamViaXMcpHeader: false,
    trustsUnverifiedToolAnnotations: true,
    isTaskLifecycleCall: false,
    hasMcpNameTaskHeaderAndBearerEntropy: true,
    mapsToolIsErrorToCompletedTaskResult: true,
    usesRemovedTasksListOrNotificationsCancelled: false,
    verdict: 'structured-content-schema-or-text-divergence-blocked',
    threatVector: 'text-content-vs-structured-content-ui-spoofing-divergence',
  },
  {
    id: 'blk-tasks-header-leak',
    serverOriginOrName: 'mcp-task-runner-mesh',
    protocolVersion: '2026-07-28',
    rpcMethod: 'tasks/list',
    declaresOutputSchema: false,
    structuredContentMatchesOutputSchema: true,
    textAndStructuredContentSemanticallyAligned: true,
    listChangedSubscriptionAckedAndHashPinned: true,
    reapprovedAfterToolSchemaDiff: true,
    exposesSensitiveParamViaXMcpHeader: true,
    trustsUnverifiedToolAnnotations: false,
    isTaskLifecycleCall: true,
    hasMcpNameTaskHeaderAndBearerEntropy: false,
    mapsToolIsErrorToCompletedTaskResult: false,
    usesRemovedTasksListOrNotificationsCancelled: true,
    verdict: 'tasks-2026-routing-or-x-mcp-header-secret-leak-blocked',
    threatVector: 'tasks-2026-missing-mcp-name-header-or-is-error-failed-misclassification',
  },
] as const satisfies readonly AiMcpStructuredOutputTasks2026AuditEntry[];

describe('Horizon-84 MCP 2026-07-28 Structured Output Divergence, Tool Hash Pinning & Server-Directed Tasks Firewall', () => {
  it('ships zero-<style> pure-Tailwind markup and enforces MCP 2026-07-28 outputSchema, list_changed subscription pinning, x-mcp-header, and io.modelcontextprotocol/tasks invariants', () => {
    const svelteSource = readFileSync(
      resolve(
        HERE,
        './components/AiMcpStructuredOutputDivergenceTasks2026GuardCard.svelte',
      ),
      'utf8',
    );
    expect(svelteSource).not.toContain('<style');
    expect(MCP_TASKS_2026_EXTENSION_ID).toBe('io.modelcontextprotocol/tasks');
    expect(MCP_SUBSCRIPTION_ID_META_KEY).toBe(
      'io.modelcontextprotocol/subscriptionId',
    );
    expect(MCP_TASKS_MISSING_CAPABILITY_ERROR).toBe(-32021);
    expect(MCP_INVALID_PARAMS_ERROR).toBe(-32602);
    expect(MCP_TASKS_HTTP_ROUTING_HEADER).toBe('Mcp-Name');

    const [okEntry, watchEntry, divEntry, tasksEntry] = SAMPLE_ENTRIES;
    expect(hasStructuredOutputSchemaOrDivergenceViolation(okEntry)).toBe(false);
    expect(hasStructuredOutputSchemaOrDivergenceViolation(divEntry)).toBe(true);
    expect(isListChangedRugpullOrUntrustedAnnotationWatch(watchEntry)).toBe(true);
    expect(hasTasks2026RoutingOrXMcpHeaderViolation(tasksEntry)).toBe(true);

    const summary = computeAiMcpStructuredOutputTasks2026GuardSummary({
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.totalEntries).toBe(4);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.listChangedOrAnnotationWatchCount).toBe(1);
    expect(summary.structuredOutputDivergenceViolationCount).toBe(1);
    expect(summary.tasksOrHeaderLeakViolationCount).toBe(1);
    expect(summary.safeToHydrateStructuredToolAndTasks).toBe(false);
    expect(summary.posture).toBe(
      'structured-content-divergence-header-leak-or-tasks-violation-blocked',
    );

    const verifiedOnly = computeAiMcpStructuredOutputTasks2026GuardSummary({
      entries: [okEntry],
    });
    expect(verifiedOnly.safeToHydrateStructuredToolAndTasks).toBe(true);
    expect(verifiedOnly.posture).toBe(
      'output-schema-pinned-tools-and-tasks-2026-verified',
    );
  });

  it('renders interactive filter tabs, blocks hydration when output divergence or tasks violations exist, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onBlock = vi.fn();
    const onPin = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon84McpOutputTasksHost, {
      entries: SAMPLE_ENTRIES,
      onFeedback,
      onBlock,
      onPin,
      onApprove,
      onInspect,
    });

    const card = screen.getByTestId(
      'ai-mcp-structured-output-divergence-tasks-2026-guard-card',
    );
    expect(card.getAttribute('data-safe-to-hydrate')).toBe('false');

    const approveBtn = screen.getByTestId(
      'approve-verified-structured-tools-tasks-btn',
    ) as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(
      screen.getByTestId('block-mcp-output-divergence-header-leak-btn'),
    );
    expect(onBlock).toHaveBeenCalledWith('mcp-sess-84');

    await fireEvent.click(
      screen.getByTestId('pin-mcp-tool-hashes-reapprove-btn'),
    );
    expect(onPin).toHaveBeenCalledWith('mcp-sess-84');

    await fireEvent.click(
      screen.getByTestId('inspect-mcp-output-tasks-entry-blk-output-divergence'),
    );
    expect(onInspect).toHaveBeenCalledWith('blk-output-divergence', 'mcp-sess-84');
    expect(onFeedback).toHaveBeenCalled();
  });
});
