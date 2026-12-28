import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeAiMcpMrtrInputRequiredLoopGuardSummary,
  isUnsafeOrDeprecatedMcpMrtrFlow,
  type AiMcpMrtrExchangeAuditItem,
} from './components/AiMcpMrtrInputRequiredLoopGuardCard.svelte';
import Host from './horizon72-mcp-mrtr.test-host.svelte';

afterEach(() => {
  cleanup();
});

const VERIFIED_COMPLETE_EXCHANGE: AiMcpMrtrExchangeAuditItem = {
  id: 'mrtr-ok-1',
  toolName: 'ledger.approve_payout',
  resultType: 'complete',
  roundTripDepth: 2,
  issuedInputRequestIds: ['req-otp-1'],
  submittedInputResponseIds: ['req-otp-1'],
  sep2567ToolArgHandleVerified: true,
  callerPrincipalSub: 'sub:alice@corp.example',
  handleBoundToolName: 'ledger.approve_payout',
  handleBoundPrincipalSub: 'sub:alice@corp.example',
  deprecatedPushOrRemovedRpcAttempt: 'none',
  threatVector: 'mrtr-correlated-sep2567-handle-bounded',
  verdict: 'mrtr-roundtrip-verified',
};

const MULTI_TURN_WATCH_EXCHANGE: AiMcpMrtrExchangeAuditItem = {
  id: 'mrtr-watch-2',
  toolName: 'deploy.rollout_canary',
  resultType: 'input_required',
  roundTripDepth: 3,
  issuedInputRequestIds: ['req-region-1', 'req-approver-2'],
  submittedInputResponseIds: ['req-region-1'],
  sep2567ToolArgHandleVerified: true,
  callerPrincipalSub: 'sub:alice@corp.example',
  handleBoundToolName: 'deploy.rollout_canary',
  handleBoundPrincipalSub: 'sub:alice@corp.example',
  deprecatedPushOrRemovedRpcAttempt: 'none',
  threatVector: 'multi-turn-input-required-near-cap-watch',
  verdict: 'multi-turn-depth-watch',
};

const RUNAWAY_LOOP_AND_FORGED_RESP_EXCHANGE: AiMcpMrtrExchangeAuditItem = {
  id: 'mrtr-loop-3',
  toolName: 'agent.recursive_plan',
  resultType: 'input_required',
  roundTripDepth: 7,
  issuedInputRequestIds: ['req-1'],
  submittedInputResponseIds: ['forged-resp-99'],
  sep2567ToolArgHandleVerified: true,
  callerPrincipalSub: 'sub:alice@corp.example',
  handleBoundToolName: 'agent.recursive_plan',
  handleBoundPrincipalSub: 'sub:alice@corp.example',
  deprecatedPushOrRemovedRpcAttempt: 'none',
  threatVector: 'runaway-input-required-loop-or-uncorrelated-response',
  verdict: 'input-required-loop-or-correlation-blocked',
};

const SEP2567_REPLAY_AND_DEPRECATED_PUSH_EXCHANGE: AiMcpMrtrExchangeAuditItem = {
  id: 'mrtr-replay-4',
  toolName: 'vault.export_kek',
  resultType: 'input_required',
  roundTripDepth: 1,
  issuedInputRequestIds: ['req-confirm-1'],
  submittedInputResponseIds: [],
  sep2567ToolArgHandleVerified: false,
  callerPrincipalSub: 'sub:mallory@corp.example',
  handleBoundToolName: 'ledger.read_balance',
  handleBoundPrincipalSub: 'sub:alice@corp.example',
  deprecatedPushOrRemovedRpcAttempt: 'sampling/createMessage',
  threatVector: 'sep2567-cross-tool-handle-replay-or-deprecated-push-rpc',
  verdict: 'sep2567-handle-replay-or-deprecated-rpc-blocked',
};

describe('Horizon-72 MCP 2026-07-28 MRTR input_required loop, SEP-2567 tool-arg state handle & deprecated push-RPC firewall', () => {
  it('detects runaway input_required loops, uncorrelated inputResponses, cross-tool SEP-2567 state handle replays, and deprecated 2026-07-28 push RPCs', () => {
    expect(isUnsafeOrDeprecatedMcpMrtrFlow(VERIFIED_COMPLETE_EXCHANGE, 4)).toBe(false);
    expect(isUnsafeOrDeprecatedMcpMrtrFlow(MULTI_TURN_WATCH_EXCHANGE, 4)).toBe(false);
    expect(isUnsafeOrDeprecatedMcpMrtrFlow(RUNAWAY_LOOP_AND_FORGED_RESP_EXCHANGE, 4)).toBe(true);
    expect(isUnsafeOrDeprecatedMcpMrtrFlow(SEP2567_REPLAY_AND_DEPRECATED_PUSH_EXCHANGE, 4)).toBe(
      true,
    );
    expect(
      isUnsafeOrDeprecatedMcpMrtrFlow(
        {
          ...VERIFIED_COMPLETE_EXCHANGE,
          deprecatedPushOrRemovedRpcAttempt: 'tasks/list',
        },
        4,
      ),
    ).toBe(true);
    expect(
      isUnsafeOrDeprecatedMcpMrtrFlow(
        {
          ...VERIFIED_COMPLETE_EXCHANGE,
          submittedInputResponseIds: ['unissued-id'],
        },
        4,
      ),
    ).toBe(true);

    const blockedSummary = computeAiMcpMrtrInputRequiredLoopGuardSummary({
      posture: 'runaway-mrtr-loop-or-deprecated-push-blocked',
      maxAllowedRoundTrips: 4,
      exchanges: [
        VERIFIED_COMPLETE_EXCHANGE,
        MULTI_TURN_WATCH_EXCHANGE,
        RUNAWAY_LOOP_AND_FORGED_RESP_EXCHANGE,
        SEP2567_REPLAY_AND_DEPRECATED_PUSH_EXCHANGE,
      ],
    });
    expect(blockedSummary.verifiedMrtrCount).toBe(1);
    expect(blockedSummary.multiTurnWatchCount).toBe(1);
    expect(blockedSummary.blockedLoopOrReplayCount).toBe(2);
    expect(blockedSummary.peakObservedRoundTrips).toBe(7);
    expect(blockedSummary.safeToContinueMrtrExchanges).toBe(false);

    const cleanSummary = computeAiMcpMrtrInputRequiredLoopGuardSummary({
      posture: 'mrtr-correlated-and-sep2567-handles-bounded',
      maxAllowedRoundTrips: 4,
      exchanges: [VERIFIED_COMPLETE_EXCHANGE],
    });
    expect(cleanSummary.safeToContinueMrtrExchanges).toBe(true);
  });

  it('renders bilingual zh-CN MRTR guard card, tab filters, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onTerminate = vi.fn();
    const onRebind = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Host, {
      exchanges: [
        VERIFIED_COMPLETE_EXCHANGE,
        MULTI_TURN_WATCH_EXCHANGE,
        RUNAWAY_LOOP_AND_FORGED_RESP_EXCHANGE,
        SEP2567_REPLAY_AND_DEPRECATED_PUSH_EXCHANGE,
      ],
      onFeedback,
      onTerminate,
      onRebind,
      onApprove,
      onInspect,
    });

    expect(screen.getByTestId('mcp-mrtr-posture-badge').textContent).toContain(
      'MRTR 递归风暴或已废弃反向推送 RPC 已阻断',
    );
    expect(screen.getByTestId('mcp-mrtr-blocked-count').textContent).toBe('2');
    expect(screen.getByTestId('mcp-mrtr-peak-depth').textContent).toBe('7');

    await fireEvent.click(screen.getByTestId('mcp-mrtr-tab-blocked'));
    expect(screen.getByTestId('mcp-mrtr-item-mrtr-loop-3')).toBeTruthy();
    expect(screen.queryByTestId('mcp-mrtr-item-mrtr-ok-1')).toBeNull();

    await fireEvent.click(screen.getByTestId('mcp-mrtr-item-mrtr-loop-3'));
    expect(onInspect).toHaveBeenCalledWith('mrtr-loop-3', 'mcp-sess-72');

    await fireEvent.click(screen.getByTestId('mcp-mrtr-rebind-btn'));
    expect(onRebind).toHaveBeenCalledWith('mcp-sess-72');

    await fireEvent.click(screen.getByTestId('mcp-mrtr-terminate-btn'));
    expect(onTerminate).toHaveBeenCalledWith('mcp-sess-72');

    await fireEvent.click(screen.getByTestId('mcp-mrtr-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-72');
    expect(onFeedback).toHaveBeenCalledTimes(4);
  });
});
