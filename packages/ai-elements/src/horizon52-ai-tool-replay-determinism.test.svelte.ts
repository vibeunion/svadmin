import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiToolReplayDeterminismCard,
  computeAiToolReplayDeterminismSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-52 Lane 3: AiToolReplayDeterminismCard Enterprise Tool-Execution Replay & Idempotency Governance', () => {
  it('computes exact matches, nondeterministic divergences, unkeyed side-effects, and promotion gating', () => {
    const summary = computeAiToolReplayDeterminismSummary({
      posture: 'unkeyed-mutation-blocked',
      minSimilarityPct: 95,
      traces: [
        {
          id: 't1',
          toolName: 'ledger.getBalance',
          executionClass: 'idempotent-read',
          argsHashMatched: true,
          hasIdempotencyKey: true,
          rollbackCompensatorReady: true,
          outputSimilarityPct: 100,
          verdict: 'exact-digest-match',
        },
        {
          id: 't2',
          toolName: 'payout.submitWire',
          executionClass: 'non-idempotent-external',
          argsHashMatched: true,
          hasIdempotencyKey: false,
          rollbackCompensatorReady: false,
          outputSimilarityPct: 100,
          verdict: 'unkeyed-side-effect',
        },
      ],
    });

    expect(summary.exactMatchCount).toBe(1);
    expect(summary.unkeyedMutationCount).toBe(1);
    expect(summary.rollbackReadyCount).toBe(1);
    expect(summary.replaySafeToPromote).toBe(false);
  });

  it('renders AiToolReplayDeterminismCard, filters unkeyed/mutation traces, and invokes governance callbacks', async () => {
    const onFreeze = vi.fn();
    const onQuarantine = vi.fn();
    const onRerun = vi.fn();
    const onInspect = vi.fn();

    render(AiToolReplayDeterminismCard, {
      sessionId: 'sess-replay-42',
      title: 'Agent Tool Execution Cassette Replay',
      posture: 'deterministic-verified',
      minSimilarityPct: 95,
      onFreezeReplaySnapshot: onFreeze,
      onQuarantineDivergedTools: onQuarantine,
      onRerunDeterministicVerify: onRerun,
      onInspectTrace: onInspect,
      traces: [
        {
          id: 'tr-read',
          toolName: 'orders.fetchInvoice',
          executionClass: 'idempotent-read',
          argsHashMatched: true,
          hasIdempotencyKey: true,
          rollbackCompensatorReady: true,
          outputSimilarityPct: 100,
          verdict: 'exact-digest-match',
        },
        {
          id: 'tr-mut',
          toolName: 'orders.captureCharge',
          executionClass: 'keyed-mutation',
          argsHashMatched: true,
          hasIdempotencyKey: true,
          rollbackCompensatorReady: true,
          outputSimilarityPct: 100,
          verdict: 'exact-digest-match',
        },
      ],
    });

    expect(screen.getByTestId('tool-replay-exact-count').textContent).toBe('2/2');
    expect(screen.getByTestId('tool-replay-unkeyed-count').textContent).toBe('0');

    await fireEvent.click(screen.getByTestId('tool-replay-tab-mutations'));
    expect(screen.queryByTestId('tool-replay-item-tr-read')).toBeNull();
    expect(screen.getByTestId('tool-replay-item-tr-mut')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('tool-replay-item-tr-mut'));
    expect(onInspect).toHaveBeenCalledWith('tr-mut', 'sess-replay-42');

    await fireEvent.click(screen.getByTestId('tool-replay-rerun-btn'));
    expect(onRerun).toHaveBeenCalledWith('sess-replay-42');

    await fireEvent.click(screen.getByTestId('tool-replay-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('sess-replay-42');

    await fireEvent.click(screen.getByTestId('tool-replay-freeze-btn'));
    expect(onFreeze).toHaveBeenCalledWith('sess-replay-42');
  });
});
