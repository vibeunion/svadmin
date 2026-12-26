import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMultiAgentConsensusGuardCard,
  computeAiMultiAgentConsensusSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-56 Lane 3: AiMultiAgentConsensusGuardCard Multi-Agent Sycophancy & Quorum Governance', () => {
  it('computes mean agreement %, sycophancy collapse count, minority citation preservation, and quorum safety', () => {
    const summary = computeAiMultiAgentConsensusSummary({
      posture: 'sycophancy-convergence-watch',
      maxSycophancyFlipPct: 25,
      rounds: [
        {
          id: 'r1',
          roundTopic: 'Verify DDL Lock Escalation Impact',
          protocol: 'blind-independent-judge',
          participatingAgents: 3,
          agreementPct: 92,
          sycophancyFlipRatioPct: 6,
          minorityCitationCount: 2,
          verdict: 'independent-agreement',
        },
        {
          id: 'r2',
          roundTopic: 'Approve Cross-Region Failover Cutover',
          protocol: 'unblinded-sequential',
          participatingAgents: 4,
          agreementPct: 88,
          sycophancyFlipRatioPct: 38,
          minorityCitationCount: 3,
          verdict: 'sycophancy-collapse-flagged',
        },
      ],
    });

    expect(summary.meanAgreementPct).toBe(90);
    expect(summary.sycophancyFlaggedCount).toBe(1);
    expect(summary.totalMinorityCitations).toBe(5);
    expect(summary.safeToFinalizeQuorum).toBe(false);
  });

  it('renders AiMultiAgentConsensusGuardCard, filters sycophancy-flagged rounds, and dispatches arbiter actions', async () => {
    const onBlind = vi.fn();
    const onMinority = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(AiMultiAgentConsensusGuardCard, {
      councilId: 'council-h56-07',
      title: 'Multi-Agent Consensus & Sycophancy Firewall',
      arbiterModel: 'arbiter-verifier-v2',
      posture: 'sycophancy-convergence-watch',
      maxSycophancyFlipPct: 25,
      onTriggerBlindJudge: onBlind,
      onReopenMinorityEvidence: onMinority,
      onApproveConsensus: onApprove,
      onInspectRound: onInspect,
      rounds: [
        {
          id: 'rd-ok',
          roundTopic: 'Validate Backup Checksum',
          protocol: 'blind-independent-judge',
          participatingAgents: 3,
          agreementPct: 96,
          sycophancyFlipRatioPct: 4,
          minorityCitationCount: 1,
          verdict: 'independent-agreement',
        },
        {
          id: 'rd-syco',
          roundTopic: 'Bypass Staging Canary Gate',
          protocol: 'unblinded-sequential',
          participatingAgents: 4,
          agreementPct: 84,
          sycophancyFlipRatioPct: 42,
          minorityCitationCount: 2,
          verdict: 'sycophancy-collapse-flagged',
        },
      ],
    });

    expect(
      screen.getByTestId('consensus-guard-mean-agreement').textContent,
    ).toBe('90%');
    expect(
      screen.getByTestId('consensus-guard-sycophancy-count').textContent,
    ).toBe('1');

    await fireEvent.click(screen.getByTestId('consensus-guard-tab-sycophancy'));
    expect(screen.queryByTestId('consensus-guard-item-rd-ok')).toBeNull();
    expect(screen.getByTestId('consensus-guard-item-rd-syco')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('consensus-guard-item-rd-syco'));
    expect(onInspect).toHaveBeenCalledWith('rd-syco', 'council-h56-07');

    await fireEvent.click(screen.getByTestId('consensus-guard-minority-btn'));
    expect(onMinority).toHaveBeenCalledWith('council-h56-07');

    await fireEvent.click(screen.getByTestId('consensus-guard-blind-btn'));
    expect(onBlind).toHaveBeenCalledWith('council-h56-07');

    await fireEvent.click(screen.getByTestId('consensus-guard-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('council-h56-07');
  });
});
