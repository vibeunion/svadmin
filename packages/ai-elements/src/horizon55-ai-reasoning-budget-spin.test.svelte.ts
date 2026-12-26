import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiReasoningBudgetSpinCard,
  computeAiReasoningBudgetSpinSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-55 Lane 3: AiReasoningBudgetSpinCard Test-Time Reasoning Budget & Spin Loop Governance', () => {
  it('computes reasoning budget utilization %, circular n-gram spin count, and budget-exhausted truncation steps', () => {
    const summary = computeAiReasoningBudgetSpinSummary({
      posture: 'thought-loop-fenced',
      spinRepeatThresholdPct: 35,
      traces: [
        {
          id: 't1',
          stepLabel: 'Plan Schema Migration',
          effortTier: 'standard-cot',
          thinkingTokensUsed: 1200,
          thinkingTokenCap: 4000,
          repeatNgramRatioPct: 8.5,
          selfBacktrackCount: 1,
          verdict: 'converged-efficient',
        },
        {
          id: 't2',
          stepLabel: 'Resolve Circular FK Constraint',
          effortTier: 'deep-deliberation',
          thinkingTokensUsed: 7800,
          thinkingTokenCap: 8000,
          repeatNgramRatioPct: 48.2,
          selfBacktrackCount: 9,
          verdict: 'circular-spin-detected',
        },
      ],
    });

    expect(summary.totalThinkingTokens).toBe(9000);
    expect(summary.totalThinkingCap).toBe(12000);
    expect(summary.budgetUtilizationPct).toBe(75);
    expect(summary.spinningTraceCount).toBe(1);
    expect(summary.safeToContinueReasoning).toBe(false);
  });

  it('renders AiReasoningBudgetSpinCard, filters spinning/converged traces, and invokes circuit-breaker callbacks', async () => {
    const onForce = vi.fn();
    const onDownshift = vi.fn();
    const onReset = vi.fn();
    const onInspect = vi.fn();

    render(AiReasoningBudgetSpinCard, {
      sessionId: 'sess-h55-cot-09',
      title: 'Test-Time Reasoning Budget & Thought-Loop Breaker',
      modelProfile: 'reasoning-r1-64k',
      posture: 'overthinking-burn-watch',
      spinRepeatThresholdPct: 35,
      onForceFinalAnswer: onForce,
      onDownshiftEffort: onDownshift,
      onResetSpinBreaker: onReset,
      onInspectTrace: onInspect,
      traces: [
        {
          id: 'tr-conv',
          stepLabel: 'Synthesize Rollback SQL',
          effortTier: 'standard-cot',
          thinkingTokensUsed: 1000,
          thinkingTokenCap: 4000,
          repeatNgramRatioPct: 6.0,
          selfBacktrackCount: 0,
          verdict: 'converged-efficient',
        },
        {
          id: 'tr-spin',
          stepLabel: 'Re-verify Lock Order',
          effortTier: 'deep-deliberation',
          thinkingTokensUsed: 3000,
          thinkingTokenCap: 4000,
          repeatNgramRatioPct: 42.0,
          selfBacktrackCount: 7,
          verdict: 'circular-spin-detected',
        },
      ],
    });

    expect(screen.getByTestId('reasoning-spin-utilization').textContent).toBe(
      '50%',
    );
    expect(screen.getByTestId('reasoning-spin-loop-count').textContent).toBe(
      '1',
    );

    await fireEvent.click(screen.getByTestId('reasoning-spin-tab-spinning'));
    expect(screen.queryByTestId('reasoning-spin-item-tr-conv')).toBeNull();
    expect(screen.getByTestId('reasoning-spin-item-tr-spin')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('reasoning-spin-item-tr-spin'));
    expect(onInspect).toHaveBeenCalledWith('tr-spin', 'sess-h55-cot-09');

    await fireEvent.click(screen.getByTestId('reasoning-spin-reset-btn'));
    expect(onReset).toHaveBeenCalledWith('sess-h55-cot-09');

    await fireEvent.click(screen.getByTestId('reasoning-spin-downshift-btn'));
    expect(onDownshift).toHaveBeenCalledWith('sess-h55-cot-09');

    await fireEvent.click(screen.getByTestId('reasoning-spin-force-btn'));
    expect(onForce).toHaveBeenCalledWith('sess-h55-cot-09');
  });
});
