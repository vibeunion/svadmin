import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiA2aAgentCardTrustCard,
  computeAiA2aAgentCardTrustSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-51 Lane 3: AiA2aAgentCardTrustCard Enterprise A2A Peer Agent Card & JWS Delegation Trust', () => {
  it('computes verified peers, skill escalations, invalid JWS signatures, and delegation gating', () => {
    const summary = computeAiA2aAgentCardTrustSummary({
      posture: 'peer-quarantined',
      maxAllowedDepth: 2,
      peers: [
        {
          id: 'a1',
          agentId: 'agent://billing-reconciler',
          wellKnownOrigin: 'https://billing.internal',
          authScheme: 'did-web-jws',
          jwsSignatureValid: true,
          claimedSkillCount: 4,
          maxDelegationDepth: 2,
          piiForwardingRequested: false,
          verdict: 'verified-peer',
        },
        {
          id: 'a2',
          agentId: 'agent://partner-unverified',
          wellKnownOrigin: 'https://partner.example.org',
          authScheme: 'bearer-unpinned',
          jwsSignatureValid: false,
          claimedSkillCount: 7,
          maxDelegationDepth: 5,
          piiForwardingRequested: true,
          verdict: 'jws-signature-invalid',
        },
      ],
    });

    expect(summary.verifiedPeerCount).toBe(1);
    expect(summary.invalidSignatureCount).toBe(1);
    expect(summary.piiForwardingPeerCount).toBe(1);
    expect(summary.totalClaimedSkills).toBe(11);
    expect(summary.delegationAllowed).toBe(false);
  });

  it('renders AiA2aAgentCardTrustCard, filters untrusted/PII peers, and invokes governance callbacks', async () => {
    const onApprove = vi.fn();
    const onQuarantine = vi.fn();
    const onRefresh = vi.fn();
    const onInspect = vi.fn();

    render(AiA2aAgentCardTrustCard, {
      federationId: 'fed-prod-mesh',
      title: 'A2A Federation Peer Capability Trust',
      posture: 'capability-escalation-review',
      maxAllowedDepth: 2,
      onApproveFederation: onApprove,
      onQuarantineUntrustedPeers: onQuarantine,
      onRefreshAgentCards: onRefresh,
      onInspectPeer: onInspect,
      peers: [
        {
          id: 'peer-ok',
          agentId: 'agent://risk-auditor',
          wellKnownOrigin: 'https://risk.internal',
          authScheme: 'mtls-spiffe-svid',
          jwsSignatureValid: true,
          claimedSkillCount: 3,
          maxDelegationDepth: 1,
          piiForwardingRequested: false,
          verdict: 'verified-peer',
        },
        {
          id: 'peer-pii',
          agentId: 'agent://crm-enrichment',
          wellKnownOrigin: 'https://crm.internal',
          authScheme: 'did-web-jws',
          jwsSignatureValid: true,
          claimedSkillCount: 5,
          maxDelegationDepth: 4,
          piiForwardingRequested: true,
          verdict: 'unapproved-skill-claim',
        },
      ],
    });

    expect(screen.getByTestId('a2a-trust-verified-count').textContent).toBe('1/2');
    expect(screen.getByTestId('a2a-trust-escalated-count').textContent).toBe('1');
    expect(screen.getByTestId('a2a-trust-skills-count').textContent).toBe('8');

    await fireEvent.click(screen.getByTestId('a2a-trust-tab-pii'));
    expect(screen.queryByTestId('a2a-trust-item-peer-ok')).toBeNull();
    expect(screen.getByTestId('a2a-trust-item-peer-pii')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('a2a-trust-item-peer-pii'));
    expect(onInspect).toHaveBeenCalledWith('peer-pii', 'fed-prod-mesh');

    await fireEvent.click(screen.getByTestId('a2a-trust-refresh-btn'));
    expect(onRefresh).toHaveBeenCalledWith('fed-prod-mesh');

    await fireEvent.click(screen.getByTestId('a2a-trust-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('fed-prod-mesh');

    await fireEvent.click(screen.getByTestId('a2a-trust-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('fed-prod-mesh');
  });
});
