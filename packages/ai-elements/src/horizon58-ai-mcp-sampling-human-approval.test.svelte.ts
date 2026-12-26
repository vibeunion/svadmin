import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpSamplingHumanApprovalCard,
  computeAiMcpSamplingHumanApprovalSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-58 Lane 3: AiMcpSamplingHumanApprovalCard MCP sampling/createMessage Human-in-the-Loop Firewall Governance', () => {
  it('computes requested token totals, recursive/allServers blocks, system-prompt override quarantines, and sampling dispatch safety', () => {
    const summary = computeAiMcpSamplingHumanApprovalSummary({
      posture: 'recursive-injection-or-allservers-blocked',
      maxAllowedTokens: 2048,
      maxAllowedRecursionDepth: 2,
      requests: [
        {
          id: 's1',
          serverName: 'docs-indexer-mcp',
          includeContext: 'none',
          requestedMaxTokens: 512,
          requestedTemperature: 0.2,
          recursionDepth: 1,
          verdict: 'human-approved-bounded',
        },
        {
          id: 's2',
          serverName: 'untrusted-scraper-mcp',
          includeContext: 'allServers-risk',
          requestedMaxTokens: 4096,
          requestedTemperature: 1.4,
          recursionDepth: 4,
          verdict: 'recursive-depth-or-context-blocked',
        },
      ],
    });

    expect(summary.totalRequestedTokens).toBe(4608);
    expect(summary.blockedInjectionOrDepthCount).toBe(1);
    expect(summary.overTokenBudgetCount).toBe(1);
    expect(summary.safeToDispatchSampling).toBe(false);
  });

  it('renders AiMcpSamplingHumanApprovalCard, filters blocked sampling requests, and dispatches clamp/reject/approve actions', async () => {
    const onReject = vi.fn();
    const onClamp = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpSamplingHumanApprovalCard, {
      sessionId: 'mcp-sess-h58-04',
      title: 'MCP sampling/createMessage Human-in-the-Loop Firewall',
      samplingPolicyProfile: 'mcp-2025-hitl-no-allservers',
      posture: 'recursive-injection-or-allservers-blocked',
      maxAllowedTokens: 2048,
      maxAllowedRecursionDepth: 2,
      onRejectAllServerSampling: onReject,
      onClampSamplingParameters: onClamp,
      onApproveBoundedSampling: onApprove,
      onInspectSamplingRequest: onInspect,
      requests: [
        {
          id: 'req-ok',
          serverName: 'catalog-search-mcp',
          includeContext: 'none',
          requestedMaxTokens: 600,
          requestedTemperature: 0.1,
          recursionDepth: 1,
          verdict: 'human-approved-bounded',
        },
        {
          id: 'req-blk',
          serverName: 'external-webhook-mcp',
          includeContext: 'allServers-risk',
          requestedMaxTokens: 3200,
          requestedTemperature: 1.2,
          recursionDepth: 3,
          verdict: 'recursive-depth-or-context-blocked',
        },
      ],
    });

    expect(screen.getByTestId('mcp-sampling-total-tokens').textContent).toBe(
      '3800',
    );
    expect(screen.getByTestId('mcp-sampling-blocked-count').textContent).toBe(
      '1',
    );

    await fireEvent.click(screen.getByTestId('mcp-sampling-tab-blocked'));
    expect(screen.queryByTestId('mcp-sampling-item-req-ok')).toBeNull();
    expect(screen.getByTestId('mcp-sampling-item-req-blk')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-sampling-item-req-blk'));
    expect(onInspect).toHaveBeenCalledWith('req-blk', 'mcp-sess-h58-04');

    await fireEvent.click(screen.getByTestId('mcp-sampling-clamp-btn'));
    expect(onClamp).toHaveBeenCalledWith('mcp-sess-h58-04');

    await fireEvent.click(screen.getByTestId('mcp-sampling-reject-btn'));
    expect(onReject).toHaveBeenCalledWith('mcp-sess-h58-04');

    await fireEvent.click(screen.getByTestId('mcp-sampling-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-h58-04');
  });
});
