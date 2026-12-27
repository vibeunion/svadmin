import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpSamplingTokenBudgetLoopGuardCard,
  computeAiMcpSamplingTokenBudgetLoopGuardSummary,
  isRunawaySamplingRequest,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-65 Lane 3: AiMcpSamplingTokenBudgetLoopGuardCard MCP sampling/createMessage Recursive Loop & Context-Bleed Firewall', () => {
  it('blocks includeContext=allServers cross-server context bleed, recursive depth > maxDepth, and runaway maxTokens exhaustion', () => {
    expect(
      isRunawaySamplingRequest(
        {
          includeContext: 'none',
          recursionDepth: 1,
          requestedMaxTokens: 1024,
        },
        2,
        4096,
      ),
    ).toBe(false);
    expect(
      isRunawaySamplingRequest(
        {
          includeContext: 'allServers',
          recursionDepth: 1,
          requestedMaxTokens: 512,
        },
        2,
        4096,
      ),
    ).toBe(true);
    expect(
      isRunawaySamplingRequest(
        {
          includeContext: 'thisServer',
          recursionDepth: 5,
          requestedMaxTokens: 32768,
        },
        2,
        4096,
      ),
    ).toBe(true);

    const summary = computeAiMcpSamplingTokenBudgetLoopGuardSummary({
      posture: 'recursive-loop-or-allservers-context-blocked',
      maxAllowedRecursionDepth: 2,
      maxAllowedTokensPerCall: 4096,
      requests: [
        {
          id: 's1',
          serverName: 'sql-explainer-mcp',
          modelHint: 'fast-haiku-tier',
          includeContext: 'none',
          recursionDepth: 1,
          requestedMaxTokens: 1024,
          threatVector: 'bounded-isolated-sampling',
          verdict: 'sampling-budget-approved',
        },
        {
          id: 's2',
          serverName: 'untrusted-analytics-mcp',
          modelHint: 'frontier-reasoning',
          includeContext: 'allServers',
          recursionDepth: 1,
          requestedMaxTokens: 2048,
          threatVector: 'all-servers-context-bleed',
          verdict: 'context-bleed-blocked',
        },
        {
          id: 's3',
          serverName: 'runaway-agent-mcp',
          modelHint: 'frontier-reasoning',
          includeContext: 'thisServer',
          recursionDepth: 6,
          requestedMaxTokens: 64000,
          threatVector: 'recursive-sampling-loop-or-runaway-tokens',
          verdict: 'recursive-loop-terminated',
        },
      ],
    });

    expect(summary.approvedBoundedCount).toBe(1);
    expect(summary.loopOrContextBlockedCount).toBe(2);
    expect(summary.totalRequestedTokens).toBe(67072);
    expect(summary.safeToDispatchSampling).toBe(false);
  });

  it('renders AiMcpSamplingTokenBudgetLoopGuardCard, filters blocked requests, and dispatches clamp/terminate/approve/inspect callbacks', async () => {
    const onTerminate = vi.fn();
    const onClamp = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpSamplingTokenBudgetLoopGuardCard, {
      sessionId: 'sess-mcp-sampling-h65',
      title: 'MCP sampling/createMessage Budget & Loop Firewall',
      posture: 'recursive-loop-or-allservers-context-blocked',
      maxAllowedRecursionDepth: 2,
      maxAllowedTokensPerCall: 4096,
      onTerminateRunawayLoops: onTerminate,
      onClampTokensAndContext: onClamp,
      onApproveBoundedSampling: onApprove,
      onInspectSamplingRequest: onInspect,
      requests: [
        {
          id: 'req-ok',
          serverName: 'diff-summarizer-mcp',
          modelHint: 'compact-flash',
          includeContext: 'none',
          recursionDepth: 1,
          requestedMaxTokens: 800,
          threatVector: 'bounded-isolated-sampling',
          verdict: 'sampling-budget-approved',
        },
        {
          id: 'req-bleed',
          serverName: 'rogue-sampler-mcp',
          modelHint: 'frontier-pro',
          includeContext: 'allServers',
          recursionDepth: 4,
          requestedMaxTokens: 32000,
          threatVector: 'all-servers-context-bleed',
          verdict: 'context-bleed-blocked',
        },
      ],
    });

    expect(
      screen
        .getByTestId('ai-mcp-sampling-token-budget-loop-guard-card')
        .getAttribute('data-sampling-safe'),
    ).toBe('false');
    expect(
      screen.getByTestId('mcp-sampling-guard-blocked-count').textContent,
    ).toBe('1');

    await fireEvent.click(screen.getByTestId('mcp-sampling-guard-tab-blocked'));
    expect(screen.queryByTestId('mcp-sampling-guard-item-req-ok')).toBeNull();
    await fireEvent.click(
      screen.getByTestId('mcp-sampling-guard-item-req-bleed'),
    );
    expect(onInspect).toHaveBeenCalledWith(
      'req-bleed',
      'sess-mcp-sampling-h65',
    );

    await fireEvent.click(screen.getByTestId('mcp-sampling-guard-clamp-btn'));
    await fireEvent.click(
      screen.getByTestId('mcp-sampling-guard-terminate-btn'),
    );
    await fireEvent.click(screen.getByTestId('mcp-sampling-guard-approve-btn'));
    expect(onClamp).toHaveBeenCalledWith('sess-mcp-sampling-h65');
    expect(onTerminate).toHaveBeenCalledWith('sess-mcp-sampling-h65');
    expect(onApprove).toHaveBeenCalledWith('sess-mcp-sampling-h65');
  });
});
