import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_SLSA_DLQ_QUOTA_STDLIB_FUNCTIONS,
  computeQueueDeadLetterSummary,
  computeSearchRelevanceBenchSummary,
  computeSupplyChainAttestationSummary,
  computeTenantQuotaAnomalySummary,
  dlqPoisonRatePctOpenUI,
  evaluateOpenUIComputed,
  exponentialBackoffMsOpenUI,
  generateOpenUIAgentGuide,
  groupCvPctOpenUI,
  ndcgGradeOpenUI,
  noisyNeighborScoreOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  slsaProvenanceVerdictOpenUI,
  tokenCostUsdOpenUI,
  topKSharePctOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy, SurfaceSpec } from './types.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<!&)#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

function buildSampleSpec(catalogVersion: string): SurfaceSpec {
  return {
    schemaVersion: 'surface/v1',
    catalogVersion,
    surfaceId: 'h43_slsa_dlq_quota_search',
    title: 'Horizon-43 SLSA Provenance, Event-Bus DLQ, Tenant Quota & Search Relevance',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [],
    widgets: [
      {
        id: 'slsa1',
        type: 'supply-chain-attestation-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'SLSA Build Provenance & Signature Gate',
          param: '$selectedArtifactId',
          actionLabel: 'Promote Verified Bundle',
          actionParam: '$promoteBundleAction',
          artifacts: [
            {
              id: 'art-gateway',
              artifactName: 'oci://registry.internal/edge-gateway:v2.19.0',
              digestShort: 'sha256:9f4c2e81b0a7',
              slsaLevel: 'L3',
              signed: true,
              hermeticBuild: true,
              provenanceIssuer: 'oidc://ci.internal/release-workflow',
              gateStatus: 'verified',
            },
            {
              id: 'art-worker',
              artifactName: 'oci://registry.internal/async-indexer:v2.19.0',
              digestShort: 'sha256:3b18a74d5c09',
              slsaLevel: 'L1',
              signed: false,
              hermeticBuild: false,
              provenanceIssuer: 'unverified-local-runner',
              gateStatus: 'unsigned',
            },
          ],
        },
      },
      {
        id: 'dlq1',
        type: 'queue-dead-letter-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Event-Bus Dead-Letter Queue Triage',
          param: '$selectedDlqId',
          actionLabel: 'Redrive Eligible Batches',
          actionParam: '$dlqRedriveAction',
          queues: [
            {
              id: 'dlq-billing-webhook',
              queueName: 'events.billing.invoice-settled.dlq',
              consumerGroup: 'cg-ledger-writer',
              deadLetterCount: 48,
              oldestAgeMinutes: 34.5,
              failureClass: 'downstream-timeout',
              redriveEligible: true,
            },
            {
              id: 'dlq-audit-ingest',
              queueName: 'events.security.audit-span.dlq',
              consumerGroup: 'cg-compliance-sink',
              deadLetterCount: 12,
              oldestAgeMinutes: 112,
              failureClass: 'schema-decode',
              redriveEligible: false,
            },
          ],
        },
      },
      {
        id: 'tqa1',
        type: 'tenant-quota-anomaly-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Multi-Tenant Noisy-Neighbor & Quota Telemetry',
          param: '$selectedTenantQuotaId',
          actionLabel: 'Enforce Adaptive Cap',
          actionParam: '$tenantQuotaCapAction',
          tenants: [
            {
              id: 'ten-settlement',
              tenantName: 'Global Settlement Corp',
              tier: 'enterprise',
              baselineRps: 400,
              burstRps: 2000,
              throttleRejectPercent: 18.4,
              posture: 'noisy-alert',
            },
            {
              id: 'ten-logistics',
              tenantName: 'Pacific Retail Logistics',
              tier: 'growth',
              baselineRps: 150,
              burstRps: 180,
              throttleRejectPercent: 0,
              posture: 'isolated',
            },
          ],
        },
      },
      {
        id: 'srb1',
        type: 'search-relevance-bench-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Hybrid Search & RAG Retrieval Relevance Benchmark',
          param: '$selectedSearchCohortId',
          actionLabel: 'Tune RRF Weights',
          actionParam: '$searchTuneAction',
          cohorts: [
            {
              id: 'coh-policy-exact',
              cohortName: 'Regulatory Clause Exact Lookup',
              retrieverMode: 'cross-encoder-rerank',
              ndcgAt10: 0.9,
              mrrAt10: 0.88,
              zeroResultPercent: 1.0,
              latencyP95Ms: 68,
              verdict: 'optimal',
            },
            {
              id: 'coh-multilingual',
              cohortName: 'Multilingual Troubleshooting Long-Tail',
              retrieverMode: 'dense-vector',
              ndcgAt10: 0.6,
              mrrAt10: 0.58,
              zeroResultPercent: 8.0,
              latencyP95Ms: 94,
              verdict: 'degraded',
            },
          ],
        },
      },
    ],
  };
}

describe('Horizon-43 Wave 2: OpenUI SLSA/DLQ/TenantQuota/SearchBench Widgets (139 Rich / 130 Chat / 151 Total) & 221-Function Zero-Eval Stdlib', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, <= 800L, and 139 Rich / 130 Chat / 151 Total catalog counts', () => {
    const svelteSrc = readFileSync(
      resolve(SRC_DIR, 'components/SlsaDlqQuotaSearchSurfaceWidget.svelte'),
      'utf8',
    );
    expect(svelteSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(svelteSrc).not.toContain('<style');
    expect(svelteSrc).not.toMatch(RAW_PALETTE_RE);
    expect(svelteSrc).not.toMatch(HEX_OR_RGB_RE);

    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(139);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(130);

    const sampleSpec = buildSampleSpec(richDefs.version);
    const compiled = compileSurfaceToSvelte(sampleSpec, {
      componentName: 'SlsaDlqQuotaSearchCockpit',
    });
    expect(compiled.svelteCode).not.toContain('<style');
    expect(compiled.svelteCode).toContain('data-surface-widget="supply-chain-attestation-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="queue-dead-letter-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="tenant-quota-anomaly-card"');
    expect(compiled.svelteCode).toContain('data-surface-widget="search-relevance-bench-card"');

    const discord = compileSurfaceToDiscordComponentsV2(sampleSpec);
    const telegram = compileSurfaceToTelegramMessage(sampleSpec);
    const whatsapp = compileSurfaceToWhatsAppInteractive(sampleSpec);
    expect(JSON.stringify(discord)).toContain('edge-gateway:v2.19.0');
    expect(telegram.text).toContain('events.billing.invoice-settled.dlq');
    expect(whatsapp.interactive.body.text).toContain('Global Settlement Corp');
    expect(whatsapp.interactive.body.text).toContain('Regulatory Clause Exact Lookup');
  });

  it('registers 221 total zero-eval extended stdlib functions and blocks prototype-pollution keys', () => {
    expect(BUILTIN_SLSA_DLQ_QUOTA_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(221);

    const guide = generateOpenUIAgentGuide();
    expect(guide.markdown).toContain('@SlsaProvenanceVerdict');
    expect(guide.markdown).toContain('@TopKSharePct');

    expect(slsaProvenanceVerdictOpenUI('L3', true, true, 3)).toBe('SLSA_VERIFIED');
    expect(slsaProvenanceVerdictOpenUI('L3', true, false, 3)).toBe('HERMETIC_REQUIRED');
    expect(slsaProvenanceVerdictOpenUI('L2', true, true, 3)).toBe('LEVEL_INSUFFICIENT');
    expect(slsaProvenanceVerdictOpenUI('L4', false, true, 3)).toBe('UNSIGNED_BLOCKED');

    expect(dlqPoisonRatePctOpenUI(50, 9950, 2)).toBe(0.5);
    expect(noisyNeighborScoreOpenUI(1500, 500, 10, 1)).toBe(52);
    expect(ndcgGradeOpenUI(0.91, 0.88, 0.8)).toBe('EXCELLENT');
    expect(ndcgGradeOpenUI(0.76, 0.72, 2.5)).toBe('ACCEPTABLE');
    expect(ndcgGradeOpenUI(0.65, 0.61, 1.0)).toBe('RELEVANCE_DRIFT');
    expect(exponentialBackoffMsOpenUI(3, 200, 5000)).toBe(1600);
    expect(exponentialBackoffMsOpenUI(12, 200, 5000)).toBe(5000);
    expect(tokenCostUsdOpenUI(100_000, 20_000, 2.5, 10, 50_000, 4)).toBe(0.3375);

    const rows = [
      { cluster: 'ap', rps: 100 },
      { cluster: 'ap', rps: 300 },
      { cluster: '__proto__', rps: 900 },
    ];
    expect(groupCvPctOpenUI(rows, 'cluster', 'rps', 2)).toEqual({ ap: 50 });
    expect(groupCvPctOpenUI(rows, '__proto__', 'rps', 2)).toEqual({});
    expect(topKSharePctOpenUI([{ spend: 700 }, { spend: 200 }, { spend: 100 }], 1, 'spend', 1)).toBe(70);
    expect(topKSharePctOpenUI(rows, 1, '__proto__', 1)).toBe(0);

    const ctx = { data: { rows }, params: {} };
    expect(
      evaluateOpenUIComputed('@TokenCostUsd', [100_000, 20_000, 2.5, 10, 50_000, 4], ctx),
    ).toBe(0.3375);
    expect(evaluateOpenUIComputed('@GroupCvPct', ['rows', 'cluster', 'rps', 2], ctx)).toEqual({
      ap: 50,
    });
  });

  it('computes widget summaries and dispatches in-canvas $param and actionParam bindings via SurfaceRenderer', async () => {
    expect(
      computeSupplyChainAttestationSummary([
        {
          id: 'a1',
          artifactName: 'gateway',
          digestShort: 'sha256:111111',
          slsaLevel: 'L3',
          signed: true,
          hermeticBuild: true,
          provenanceIssuer: 'ci',
          gateStatus: 'verified',
        },
        {
          id: 'a2',
          artifactName: 'worker',
          digestShort: 'sha256:222222',
          slsaLevel: 'L1',
          signed: false,
          hermeticBuild: false,
          provenanceIssuer: 'local',
          gateStatus: 'unsigned',
        },
      ]),
    ).toEqual({
      totalArtifacts: 2,
      verifiedCount: 1,
      blockedCount: 1,
      hermeticPercent: 50,
      promotionReady: false,
    });

    expect(
      computeQueueDeadLetterSummary([
        {
          id: 'q1',
          queueName: 'billing.dlq',
          consumerGroup: 'cg-1',
          deadLetterCount: 40,
          oldestAgeMinutes: 25.5,
          failureClass: 'downstream-timeout',
          redriveEligible: true,
        },
        {
          id: 'q2',
          queueName: 'audit.dlq',
          consumerGroup: 'cg-2',
          deadLetterCount: 10,
          oldestAgeMinutes: 90,
          failureClass: 'schema-decode',
          redriveEligible: false,
        },
      ]),
    ).toEqual({
      totalQueues: 2,
      totalDeadLetters: 50,
      redriveableQueues: 1,
      maxOldestAgeMinutes: 90,
    });

    expect(
      computeTenantQuotaAnomalySummary([
        {
          id: 't1',
          tenantName: 'Settlement',
          tier: 'enterprise',
          baselineRps: 400,
          burstRps: 2000,
          throttleRejectPercent: 18,
          posture: 'noisy-alert',
        },
        {
          id: 't2',
          tenantName: 'Logistics',
          tier: 'growth',
          baselineRps: 200,
          burstRps: 250,
          throttleRejectPercent: 2,
          posture: 'throttled',
        },
      ]),
    ).toEqual({
      totalTenants: 2,
      noisyAlertCount: 1,
      throttledCount: 1,
      maxBurstMultiplier: 5,
    });

    expect(
      computeSearchRelevanceBenchSummary([
        {
          id: 'c1',
          cohortName: 'Exact',
          retrieverMode: 'cross-encoder-rerank',
          ndcgAt10: 0.9,
          mrrAt10: 0.88,
          zeroResultPercent: 1,
          latencyP95Ms: 65,
          verdict: 'optimal',
        },
        {
          id: 'c2',
          cohortName: 'Long-Tail',
          retrieverMode: 'dense-vector',
          ndcgAt10: 0.6,
          mrrAt10: 0.58,
          zeroResultPercent: 7,
          latencyP95Ms: 95,
          verdict: 'degraded',
        },
      ]),
    ).toEqual({
      totalCohorts: 2,
      degradedCount: 1,
      avgNdcgAt10: 0.75,
      avgZeroResultPercent: 4,
    });

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedArtifactId = ""',
      '$promoteBundleAction = ""',
      '$selectedDlqId = ""',
      '$dlqRedriveAction = ""',
      '$selectedTenantQuotaId = ""',
      '$tenantQuotaCapAction = ""',
      '$selectedSearchCohortId = ""',
      '$searchTuneAction = ""',
      'a1 = SupplyChainAttestationCard("slsa1", {"title":"SLSA Gate","param":"$selectedArtifactId","actionLabel":"Promote","actionParam":"$promoteBundleAction","artifacts":[{"id":"art-gw","artifactName":"oci://edge-gw:v2.19","digestShort":"sha256:9f4c2e","slsaLevel":"L3","signed":true,"hermeticBuild":true,"provenanceIssuer":"oidc://ci","gateStatus":"verified"}]})',
      'q1 = QueueDeadLetterCard("dlq1", {"title":"DLQ Triage","param":"$selectedDlqId","actionLabel":"Redrive","actionParam":"$dlqRedriveAction","queues":[{"id":"dlq-bill","queueName":"billing.dlq","consumerGroup":"cg-ledger","deadLetterCount":48,"oldestAgeMinutes":34.5,"failureClass":"downstream-timeout","redriveEligible":true}]})',
      't1 = TenantQuotaAnomalyCard("tqa1", {"title":"Tenant Quota","param":"$selectedTenantQuotaId","actionLabel":"Enforce Cap","actionParam":"$tenantQuotaCapAction","tenants":[{"id":"ten-fin","tenantName":"Settlement Corp","tier":"enterprise","baselineRps":400,"burstRps":2000,"throttleRejectPercent":18.4,"posture":"noisy-alert"}]})',
      'r1 = SearchRelevanceBenchCard("srb1", {"title":"Search Bench","param":"$selectedSearchCohortId","actionLabel":"Tune RRF","actionParam":"$searchTuneAction","cohorts":[{"id":"coh-exact","cohortName":"Policy Exact","retrieverMode":"cross-encoder-rerank","ndcgAt10":0.912,"mrrAt10":0.884,"zeroResultPercent":0.6,"latencyP95Ms":68,"verdict":"optimal"}]})',
      'Stack("h43_ops_live", [a1, q1, t1, r1], "Horizon 43 Enterprise Operations", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-slsa-row-slsa1-art-gw'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedArtifactId: 'art-gw' }),
    );
    await fireEvent.click(view.getByTestId('surface-slsa-action-slsa1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ promoteBundleAction: 'promote_verified_bundle' }),
    );

    await fireEvent.click(view.getByTestId('surface-dlq-row-dlq1-dlq-bill'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedDlqId: 'dlq-bill' }),
    );
    await fireEvent.click(view.getByTestId('surface-dlq-action-dlq1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ dlqRedriveAction: 'redrive_eligible_dlq_batches' }),
    );

    await fireEvent.click(view.getByTestId('surface-tenant-row-tqa1-ten-fin'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedTenantQuotaId: 'ten-fin' }),
    );
    await fireEvent.click(view.getByTestId('surface-tenant-action-tqa1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ tenantQuotaCapAction: 'enforce_adaptive_quota_cap' }),
    );

    await fireEvent.click(view.getByTestId('surface-search-row-srb1-coh-exact'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedSearchCohortId: 'coh-exact' }),
    );
    await fireEvent.click(view.getByTestId('surface-search-action-srb1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ searchTuneAction: 'tune_rrf_reranker_weights' }),
    );
  });
});
