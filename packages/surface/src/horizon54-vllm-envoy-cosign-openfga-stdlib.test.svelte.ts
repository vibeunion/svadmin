import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_VLLM_ENVOY_COSIGN_OPENFGA_STDLIB_FUNCTIONS,
  celExpressionSafetyVerdictOpenUI,
  computeCosignRekorAttestationSummary,
  computeEnvoyOutlierCircuitSummary,
  computeOpenfgaRebacTupleLagSummary,
  computeVllmSpeculativeDecodeSummary,
  cosignRekorVerdictOpenUI,
  envoyOutlierVerdictOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  kafkaTopicUriVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  pemBundleSafetyVerdictOpenUI,
  rebacCheckDepthVerdictOpenUI,
  speculativeAcceptVerdictOpenUI,
  trimmedRangeValueOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import {
  createRichSurfaceCatalog,
  createRichSurfaceDefinitions,
} from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-54 Lane 2: OpenUI vLLM/Envoy/Cosign/OpenFGA Widgets (183 Rich / 174 Chat / 195 Total) & 309-Fn Zero-Eval Stdlib', () => {
  it('registers >= 183 Rich / >= 174 Chat widgets and >= 309 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(183);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(183);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(174);
    expect(BUILTIN_VLLM_ENVOY_COSIGN_OPENFGA_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(309);

    for (const spec of BUILTIN_VLLM_ENVOY_COSIGN_OPENFGA_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('VllmSpeculativeDecodeCard');
    expect(guide.markdown).toContain('EnvoyOutlierCircuitCard');
    expect(guide.markdown).toContain('CosignRekorAttestationCard');
    expect(guide.markdown).toContain('OpenfgaRebacTupleLagCard');
    expect(guide.markdown).toContain('@SpeculativeAcceptVerdict');
    expect(guide.markdown).toContain('@TrimmedRangeValue');

    expect(speculativeAcceptVerdictOpenUI(80, 2.2, 5)).toBe('SPEEDUP_OPTIMAL');
    expect(speculativeAcceptVerdictOpenUI(20, 0.9, 5)).toBe(
      'VERIFIER_OVERHEAD_DEGRADED',
    );

    expect(envoyOutlierVerdictOpenUI(55, 12, 50)).toBe(
      'PANIC_THRESHOLD_OR_OVERFLOW',
    );
    expect(envoyOutlierVerdictOpenUI(0, 0, 50)).toBe('CIRCUIT_CLOSED_HEALTHY');

    expect(cosignRekorVerdictOpenUI(2, true, 0)).toBe('REKOR_ANCHORED_VERIFIED');
    expect(cosignRekorVerdictOpenUI(0, false, 1)).toBe(
      'UNSIGNED_OR_ATTESTATION_MISSING',
    );

    expect(rebacCheckDepthVerdictOpenUI(24, 1800, 1)).toBe(
      'DEPTH_CUTOFF_OR_CYCLE_RISK',
    );
    expect(rebacCheckDepthVerdictOpenUI(4, 15, 0)).toBe(
      'REBAC_GRAPH_CONSISTENT',
    );

    expect(
      celExpressionSafetyVerdictOpenUI('request.auth.tid == resource.tid'),
    ).toBe('DETERMINISTIC_BOUNDED_CEL');
    expect(celExpressionSafetyVerdictOpenUI('true')).toBe(
      'TAUTOLOGY_OR_UNSAFE_RISK',
    );
    expect(celExpressionSafetyVerdictOpenUI('req.__proto__ == 1')).toBe(
      'INVALID_CEL',
    );

    expect(
      kafkaTopicUriVerdictOpenUI('kafka://prod-eu1/orders.v1/3@49102'),
    ).toBe('PINNED_PARTITION_OFFSET');
    expect(
      kafkaTopicUriVerdictOpenUI('kafka://prod-eu1/__consumer_offsets/0@earliest'),
    ).toBe('EARLIEST_OR_INTERNAL_RISK');

    const leaf = 'MIIBkTCB+wIJAKHHIG5vcm1hbCBsZWFmIGNlcnRpZmljYXRlIGJsb2NrIGZvciBtdGxz';
    expect(
      pemBundleSafetyVerdictOpenUI(
        `-----BEGIN CERTIFICATE-----\n${leaf}\n-----END CERTIFICATE-----`,
      ),
    ).toBe('SINGLE_LEAF_UNCHAINED_WATCH');
    expect(
      pemBundleSafetyVerdictOpenUI(
        '-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----',
      ),
    ).toBe('PRIVATE_KEY_LEAK_RISK');

    expect(trimmedRangeValueOpenUI([10, 20, 30, 40, 50], 0.25, undefined, 4)).toBe(
      20,
    );
    expect(trimmedRangeValueOpenUI([{ v: 10 }], 0.1, '__proto__', 4)).toBe(0);

    expect(
      evaluateOpenUIComputed(
        '@TrimmedRangeValue',
        [[10, 20, 30, 40, 50], 0.25],
        { data: {}, params: {} },
      ),
    ).toBe(20);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$specId = ""',
      '$specAct = ""',
      'v1 = VllmSpeculativeDecodeCard("vs1", {"title":"Speculative Decoders","param":"$specId","actionLabel":"Bypass","actionParam":"$specAct","decoders":[{"id":"d1","modelPair":"qwen3-72b+eagle3","acceptancePct":22.4,"speedupRatio":0.91,"draftTokensPerStep":5,"posture":"verifier-overhead-degraded"}]})',
      'e1 = EnvoyOutlierCircuitCard("ev1", {"title":"Envoy Breakers","clusters":[{"id":"c1","clusterName":"cds_ledger_grpc","ejectedPct":54.0,"overflowCount":92,"pendingRequests":640,"posture":"panic-threshold-or-overflow"}]})',
      'c1 = CosignRekorAttestationCard("cs1", {"title":"Cosign Attestations","artifacts":[{"id":"a1","artifactDigest":"registry.internal/gw@sha256:deadbeef","verifiedSignatures":0,"rekorAnchored":false,"slsaProvenancePresent":false,"posture":"unsigned-or-attestation-missing"}]})',
      'f1 = OpenfgaRebacTupleLagCard("fg1", {"title":"OpenFGA Stores","stores":[{"id":"s1","storeModel":"doc-hierarchy-v14","maxGraphDepth":23,"changelogLagMs":1920,"cycleCount":1,"posture":"depth-cutoff-or-cycle-risk"}]})',
      'Stack("h54_ai_mesh_ops", [v1, e1, c1, f1], "Horizon 54 Speculative Decode, Mesh & ReBAC Ops", "column")',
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
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="vllm-speculative-decode-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="envoy-outlier-circuit-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="cosign-rekor-attestation-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="openfga-rebac-tuple-lag-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('qwen3-72b+eagle3');
    expect(JSON.stringify(dc)).toContain('Envoy Breakers');
    expect(JSON.stringify(wa)).toContain('OpenFGA Stores');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('vllm-spec-item-d1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ specId: 'd1' }),
    );
    await fireEvent.click(view.getByTestId('vllm-spec-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ specAct: 'd1' }),
    );

    expect(
      computeVllmSpeculativeDecodeSummary([
        {
          id: 'd1',
          modelPair: 'm',
          acceptancePct: 20,
          speedupRatio: 0.9,
          draftTokensPerStep: 5,
          posture: 'verifier-overhead-degraded',
        },
      ]).degradedDecoderCount,
    ).toBe(1);
    expect(
      computeEnvoyOutlierCircuitSummary([
        {
          id: 'c1',
          clusterName: 'cls',
          ejectedPct: 55,
          overflowCount: 15,
          pendingRequests: 100,
          posture: 'panic-threshold-or-overflow',
        },
      ]).trippedClusterCount,
    ).toBe(1);
    expect(
      computeCosignRekorAttestationSummary([
        {
          id: 'a1',
          artifactDigest: 'img@sha256:1',
          verifiedSignatures: 0,
          rekorAnchored: false,
          slsaProvenancePresent: false,
          posture: 'unsigned-or-attestation-missing',
        },
      ]).unverifiedArtifactCount,
    ).toBe(1);
    expect(
      computeOpenfgaRebacTupleLagSummary([
        {
          id: 's1',
          storeModel: 'm',
          maxGraphDepth: 22,
          changelogLagMs: 1800,
          cycleCount: 1,
          posture: 'depth-cutoff-or-cycle-risk',
        },
      ]).riskyStoreCount,
    ).toBe(1);
  });
});
