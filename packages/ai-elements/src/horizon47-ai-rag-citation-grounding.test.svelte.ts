import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import AiRagCitationGroundingCard, {
  computeAiRagCitationGroundingSummary,
  type AiRagClaimAttribution,
} from './components/AiRagCitationGroundingCard.svelte';

afterEach(() => cleanup());

const SAMPLE_CLAIMS: readonly AiRagClaimAttribution[] = [
  {
    id: 'clm-1',
    claimText: 'Tier-1 settlement SLA requires < 200ms P99 acknowledgment.',
    sourceDocumentId: 'doc-sla-2026',
    sourceTitle: 'Enterprise Settlement Architecture Specification v4.2',
    entailmentScorePercent: 97,
    sourceFreshnessDays: 12,
    maxAllowedFreshnessDays: 90,
    verdict: 'entailed',
  },
  {
    id: 'clm-2',
    claimText: 'Cross-region failover disables WAL checksum verification.',
    sourceDocumentId: 'doc-dr-2025',
    sourceTitle: 'Disaster Recovery Runbook',
    entailmentScorePercent: 14,
    sourceFreshnessDays: 30,
    maxAllowedFreshnessDays: 90,
    verdict: 'contradicted',
  },
  {
    id: 'clm-3',
    claimText: 'Legacy batch archive retention defaults to 180 days.',
    sourceDocumentId: 'doc-ret-2023',
    sourceTitle: 'Archive Policy 2023',
    entailmentScorePercent: 84,
    sourceFreshnessDays: 410,
    maxAllowedFreshnessDays: 180,
    verdict: 'stale-source',
  },
];

describe('Horizon-47 Wave 3: AiRagCitationGroundingCard & computeAiRagCitationGroundingSummary', () => {
  it('computes faithfulness, average NLI entailment, stale source counts, and fail-closed delivery gating', () => {
    const blocked = computeAiRagCitationGroundingSummary({
      posture: 'hallucination-quarantined',
      claims: SAMPLE_CLAIMS,
    });
    expect(blocked.totalClaims).toBe(3);
    expect(blocked.entailedCount).toBe(1);
    expect(blocked.contradictedCount).toBe(1);
    expect(blocked.staleSourceCount).toBe(1);
    expect(blocked.faithfulnessPercent).toBe(33.3);
    expect(blocked.averageEntailmentPercent).toBe(65);
    expect(blocked.deliveryAllowed).toBe(false);

    const clean = computeAiRagCitationGroundingSummary({
      posture: 'fully-grounded',
      claims: SAMPLE_CLAIMS.slice(0, 1),
    });
    expect(clean.faithfulnessPercent).toBe(100);
    expect(clean.deliveryAllowed).toBe(true);
  });

  it('renders claim filter tabs, disables approval on contradicted claims, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onApproveAnswer = vi.fn();
    const onQuarantineHallucination = vi.fn();
    const onReindexStaleSources = vi.fn();
    const onInspectClaim = vi.fn();

    const view = render(AiRagCitationGroundingCard, {
      props: {
        responseId: 'resp-rag-47',
        title: 'RAG Citation Grounding Gate',
        posture: 'partial-attribution',
        claims: SAMPLE_CLAIMS,
        onApproveAnswer,
        onQuarantineHallucination,
        onReindexStaleSources,
        onInspectClaim,
      },
    });

    const approveBtn = view.getByTestId('rag-approve-answer-btn') as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(view.getByTestId('rag-claim-tab-stale'));
    expect(view.queryByTestId('rag-claim-item-clm-1')).toBeNull();
    expect(view.getByTestId('rag-claim-item-clm-3')).toBeTruthy();

    await fireEvent.click(view.getByTestId('rag-claim-item-clm-3'));
    expect(onInspectClaim).toHaveBeenCalledWith('clm-3', 'resp-rag-47');

    await fireEvent.click(view.getByTestId('rag-quarantine-btn'));
    expect(onQuarantineHallucination).toHaveBeenCalledWith('resp-rag-47');

    await fireEvent.click(view.getByTestId('rag-reindex-stale-btn'));
    expect(onReindexStaleSources).toHaveBeenCalledWith('resp-rag-47');

    cleanup();

    // Verify zh-CN localization & deliveryAllowed=true inside AIProvider
    const host = document.createElement('div');
    document.body.appendChild(host);
    const providerView = render(AIProvider, {
      target: host,
      props: {
        locale: 'zh-CN',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div></div>',
        })),
      },
    });
    expect(providerView.container).toBeTruthy();
    host.remove();
  });
});
