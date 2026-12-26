import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_SPIFFE_GRAPHQL_STORAGE_NEIGHBOR_STDLIB_FUNCTIONS,
  coefficientOfVariationOpenUI,
  computeGraphqlQueryComplexitySummary,
  computeMtlsSpiffeTrustSummary,
  computeObjectStorageLifecycleSummary,
  computeTenantNoisyNeighborSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  graphqlComplexityVerdictOpenUI,
  httpHeaderSecurityRiskOpenUI,
  jainsFairnessIndexOpenUI,
  noisyNeighborVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  spiffeTrustVerdictOpenUI,
  storageTierSavingsPctOpenUI,
  urnBlastRadiusOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => cleanup());

describe('Horizon-47 Wave 2: OpenUI MtlsSpiffeTrustCard, GraphqlQueryComplexityCard, ObjectStorageLifecycleCard, TenantNoisyNeighborCard & 253-Function Zero-Eval Stdlib', () => {
  it('registers 155+ Rich widgets, 146+ Chat widgets, and 253+ unique zero-eval prototype-safe stdlib functions', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(155);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(146);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(155);
    expect(BUILTIN_SPIFFE_GRAPHQL_STORAGE_NEIGHBOR_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(253);

    for (const spec of BUILTIN_SPIFFE_GRAPHQL_STORAGE_NEIGHBOR_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({ catalog: openuiChatSurfaceCatalog });
    expect(guide.markdown).toContain('MtlsSpiffeTrustCard');
    expect(guide.markdown).toContain('GraphqlQueryComplexityCard');
    expect(guide.markdown).toContain('ObjectStorageLifecycleCard');
    expect(guide.markdown).toContain('TenantNoisyNeighborCard');
    expect(guide.markdown).toContain('@SpiffeTrustVerdict');
    expect(guide.markdown).toContain('@CoefficientOfVariation');
  });

  it('evaluates all 8 zero-eval stdlib functions with prototype-pollution immunity and compiles OpenUI Lang + Svelte codegen + IM summaries', async () => {
    expect(spiffeTrustVerdictOpenUI(48, 6, true)).toBe('VERIFIED_STRICT');
    expect(spiffeTrustVerdictOpenUI(10, 6, true)).toBe('SVID_ROTATION_DUE');
    expect(spiffeTrustVerdictOpenUI(45, 80, false)).toBe('FEDERATION_BROKEN');

    expect(graphqlComplexityVerdictOpenUI(4, 8, 220, 1000, 5)).toBe('WITHIN_BUDGET');
    expect(graphqlComplexityVerdictOpenUI(7, 8, 850, 1000, 12)).toBe('COST_WARNING');
    expect(graphqlComplexityVerdictOpenUI(11, 8, 1300, 1000, 40)).toBe('DEPTH_OR_COST_REJECTED');

    expect(storageTierSavingsPctOpenUI(100, 50, 20, 4, 1)).toBe(40);
    expect(noisyNeighborVerdictOpenUI(900, 1500, 18, 0)).toBe('FAIR_SHARE');
    expect(noisyNeighborVerdictOpenUI(1800, 1500, 25, 2)).toBe('BURST_THROTTLED');
    expect(noisyNeighborVerdictOpenUI(4500, 1500, 64, 38)).toBe('NOISY_ISOLATION_NEEDED');

    expect(httpHeaderSecurityRiskOpenUI('Content-Type', 'application/json')).toBe('STANDARD_SAFE');
    expect(httpHeaderSecurityRiskOpenUI('Authorization', 'Bearer tok')).toBe('SENSITIVE_CREDENTIAL');
    expect(httpHeaderSecurityRiskOpenUI('Transfer-Encoding', 'chunked')).toBe('HOP_BY_HOP_RESTRICTED');
    expect(httpHeaderSecurityRiskOpenUI('Bad Header', 'v')).toBe('INVALID_HEADER_TOKEN');
    expect(httpHeaderSecurityRiskOpenUI('__proto__', 'v')).toBe('INVALID_HEADER_TOKEN');

    expect(urnBlastRadiusOpenUI('urn:enterprise:kms:ap-east-1:t1:key/k1')).toBe('EXACT_RESOURCE');
    expect(urnBlastRadiusOpenUI('urn:enterprise:storage:ap-east-1:t1:bucket/logs/*')).toBe('SCOPED_PREFIX');
    expect(urnBlastRadiusOpenUI('urn:enterprise:iam:*:t1:*')).toBe('WILDCARD_CRITICAL');
    expect(urnBlastRadiusOpenUI('not-a-urn')).toBe('INVALID_URN');

    expect(jainsFairnessIndexOpenUI([25, 25, 25, 25])).toBe(1);
    expect(jainsFairnessIndexOpenUI([{ s: 80 }, { s: 10 }, { s: 10 }], '__proto__')).toBe(0);
    expect(coefficientOfVariationOpenUI([10, 20, 30], undefined, 4)).toBeCloseTo(0.4082, 3);
    expect(coefficientOfVariationOpenUI([{ v: 10 }, { v: 20 }], 'constructor')).toBe(0);

    expect(
      evaluateOpenUIComputed('@SpiffeTrustVerdict', [48, 6, true], { data: {}, params: {} }),
    ).toBe('VERIFIED_STRICT');
    expect(
      evaluateOpenUIComputed('@JainsFairnessIndex', [[20, 20, 20]], { data: {}, params: {} }),
    ).toBe(1);

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$spiffeWl = ""',
      '$rotAct = ""',
      'm1 = MtlsSpiffeTrustCard("sp1", {"title":"Zero-Trust SPIFFE","param":"$spiffeWl","actionLabel":"Rotate","actionParam":"$rotAct","workloads":[{"id":"w1","spiffeId":"spiffe://prod/ns/core/sa/api","trustDomain":"prod","svidTtlMinutes":48,"bundleAgeHours":6,"federationHealthy":true,"posture":"verified-strict"}]})',
      'g1 = GraphqlQueryComplexityCard("gq1", {"title":"GraphQL Complexity","operations":[{"id":"op1","operationName":"GetLedger","queryDepth":4,"maxAllowedDepth":8,"costPoints":200,"costBudget":1000,"resolverFanout":4,"posture":"within-budget"}]})',
      'o1 = ObjectStorageLifecycleCard("st1", {"title":"Storage Lifecycle","buckets":[{"id":"b1","bucketName":"raw-otel","hotStorageTb":80,"coldEligibleTb":60,"staleMultipartGb":120,"estimatedMonthlySavingsUsd":1100,"posture":"multipart-leak"}]})',
      't1 = TenantNoisyNeighborCard("nn1", {"title":"Noisy Neighbor","tenants":[{"id":"t1","tenantKey":"etl-09","burstRps":4500,"quotaRps":1500,"cpuSharePct":62,"throttleRatePct":35,"posture":"noisy-isolation-needed"}]})',
      'Stack("h47_ops_live", [m1, g1, o1, t1], "Horizon 47 Enterprise Operations", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const svelteOut = compileSurfaceToSvelte(parsed.spec);
    expect(svelteOut.svelteCode).not.toContain('<style');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="mtls-spiffe-trust-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="graphql-query-complexity-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="object-storage-lifecycle-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="tenant-noisy-neighbor-card"');

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('spiffe://prod/ns/core/sa/api');
    expect(JSON.stringify(dc)).toContain('Zero-Trust SPIFFE');
    expect(JSON.stringify(wa)).toContain('Noisy Neighbor');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('spiffe-item-w1'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ spiffeWl: 'w1' }));
    await fireEvent.click(view.getByTestId('spiffe-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(expect.objectContaining({ rotAct: 'w1' }));

    expect(
      computeMtlsSpiffeTrustSummary([
        {
          id: 'w1',
          spiffeId: 'spiffe://prod/sa/a',
          trustDomain: 'prod',
          svidTtlMinutes: 12,
          bundleAgeHours: 4,
          federationHealthy: true,
          posture: 'svid-rotation-due',
        },
      ]).minSvidTtlMinutes,
    ).toBe(12);
    expect(
      computeGraphqlQueryComplexitySummary([
        {
          id: 'op1',
          operationName: 'Export',
          queryDepth: 10,
          maxAllowedDepth: 8,
          costPoints: 1200,
          costBudget: 1000,
          resolverFanout: 50,
          posture: 'depth-rejected',
        },
      ]).maxCostUtilizationPct,
    ).toBe(120);
    expect(
      computeObjectStorageLifecycleSummary([
        {
          id: 'b1',
          bucketName: 'logs',
          hotStorageTb: 50,
          coldEligibleTb: 30,
          staleMultipartGb: 150,
          estimatedMonthlySavingsUsd: 600,
          posture: 'multipart-leak',
        },
      ]).multipartLeakBuckets,
    ).toBe(1);
    expect(
      computeTenantNoisyNeighborSummary([
        {
          id: 't1',
          tenantKey: 'ten-1',
          burstRps: 2000,
          quotaRps: 1000,
          cpuSharePct: 50,
          throttleRatePct: 0,
          posture: 'fair-share',
        },
        {
          id: 't2',
          tenantKey: 'ten-2',
          burstRps: 2000,
          quotaRps: 1000,
          cpuSharePct: 50,
          throttleRatePct: 0,
          posture: 'fair-share',
        },
      ]).jainsFairnessIndex,
    ).toBe(1);
  });
});
