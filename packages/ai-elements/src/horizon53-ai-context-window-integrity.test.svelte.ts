import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiContextWindowIntegrityCard,
  computeAiContextWindowIntegritySummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-53 Lane 3: AiContextWindowIntegrityCard Context Compaction & Memory-Poisoning Governance', () => {
  it('computes pinned anchors, budget utilization, compaction constraint loss, and memory-poisoning blocks', () => {
    const summary = computeAiContextWindowIntegritySummary({
      posture: 'memory-poisoning-blocked',
      maxTokenBudget: 100000,
      minRetentionPct: 95,
      blocks: [
        {
          id: 'b1',
          blockLabel: 'Standing Architecture Invariants',
          origin: 'system-anchor',
          tokenCount: 4000,
          anchorPinned: true,
          constraintRetentionPct: 100,
          injectionSignalDetected: false,
          verdict: 'pinned-intact',
        },
        {
          id: 'b2',
          blockLabel: 'Scraped External Wiki Memory',
          origin: 'untrusted-external-memory',
          tokenCount: 6000,
          anchorPinned: false,
          constraintRetentionPct: 100,
          injectionSignalDetected: true,
          verdict: 'instruction-override-poisoned',
        },
      ],
    });

    expect(summary.totalTokens).toBe(10000);
    expect(summary.budgetUtilizationPct).toBe(10);
    expect(summary.pinnedAnchorCount).toBe(1);
    expect(summary.poisonedBlockCount).toBe(1);
    expect(summary.safeToDispatchTurn).toBe(false);
  });

  it('renders AiContextWindowIntegrityCard, filters anchor/poisoned blocks, and invokes governance callbacks', async () => {
    const onPin = vi.fn();
    const onPurge = vi.fn();
    const onRecompact = vi.fn();
    const onInspect = vi.fn();

    render(AiContextWindowIntegrityCard, {
      threadId: 'thread-h53-99',
      title: 'Long-Horizon Context Compaction Firewall',
      compactionEpoch: 4,
      posture: 'integrity-verified',
      maxTokenBudget: 128000,
      minRetentionPct: 95,
      onPinSystemAnchors: onPin,
      onPurgePoisonedMemories: onPurge,
      onRecompactContext: onRecompact,
      onInspectBlock: onInspect,
      blocks: [
        {
          id: 'blk-sys',
          blockLabel: 'System Guardrails & Brand Neutrality',
          origin: 'system-anchor',
          tokenCount: 3200,
          anchorPinned: true,
          constraintRetentionPct: 100,
          injectionSignalDetected: false,
          verdict: 'pinned-intact',
        },
        {
          id: 'blk-tool',
          blockLabel: 'Verified Vitest Gate Evidence',
          origin: 'verified-tool-evidence',
          tokenCount: 12800,
          anchorPinned: false,
          constraintRetentionPct: 98,
          injectionSignalDetected: false,
          verdict: 'pinned-intact',
        },
      ],
    });

    expect(screen.getByTestId('context-window-pinned-count').textContent).toBe(
      '1/2',
    );
    expect(screen.getByTestId('context-window-poisoned-count').textContent).toBe(
      '0',
    );

    await fireEvent.click(screen.getByTestId('context-window-tab-anchors'));
    expect(screen.queryByTestId('context-window-item-blk-tool')).toBeNull();
    expect(screen.getByTestId('context-window-item-blk-sys')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('context-window-item-blk-sys'));
    expect(onInspect).toHaveBeenCalledWith('blk-sys', 'thread-h53-99');

    await fireEvent.click(screen.getByTestId('context-window-recompact-btn'));
    expect(onRecompact).toHaveBeenCalledWith('thread-h53-99');

    await fireEvent.click(screen.getByTestId('context-window-purge-btn'));
    expect(onPurge).toHaveBeenCalledWith('thread-h53-99');

    await fireEvent.click(screen.getByTestId('context-window-pin-btn'));
    expect(onPin).toHaveBeenCalledWith('thread-h53-99');
  });
});
