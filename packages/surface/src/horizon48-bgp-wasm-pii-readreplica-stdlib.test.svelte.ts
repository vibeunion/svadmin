import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_BGP_WASM_PII_READREPLICA_STDLIB_FUNCTIONS,
  bgpSessionVerdictOpenUI,
  computeBgpRouteHealthSummary,
  computePiiColumnClassificationSummary,
  computeReadReplicaRoutingSummary,
  computeWasmPluginSandboxSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  harmonicMeanOpenUI,
  hashDigestStrengthOpenUI,
  meanAbsoluteDeviationOpenUI,
  mimeSecurityRiskOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  piiMaskingVerdictOpenUI,
  replicaRoutingVerdictOpenUI,
  wasmSandboxVerdictOpenUI,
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

afterEach(() => cleanup());

describe('Horizon-48 Wave 2: OpenUI BgpRouteHealthCard, WasmPluginSandboxCard, PiiColumnClassificationCard, ReadReplicaRoutingCard & 261-Function Zero-Eval Stdlib', () => {
  it('registers 159+ Rich widgets, 150+ Chat widgets, and 261+ unique zero-eval prototype-safe stdlib functions', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(159);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(150);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(159);
    expect(BUILTIN_BGP_WASM_PII_READREPLICA_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(261);

    for (const spec of BUILTIN_BGP_WASM_PII_READREPLICA_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('BgpRouteHealthCard');
    expect(guide.markdown).toContain('WasmPluginSandboxCard');
    expect(guide.markdown).toContain('PiiColumnClassificationCard');
    expect(guide.markdown).toContain('ReadReplicaRoutingCard');
    expect(guide.markdown).toContain('@BgpSessionVerdict');
    expect(guide.markdown).toContain('@MeanAbsoluteDeviation');
  });

  it('evaluates all 8 zero-eval stdlib functions with prototype-pollution immunity and compiles OpenUI Lang + Svelte codegen + IM summaries', async () => {
    expect(bgpSessionVerdictOpenUI(800, 2000, 0, true)).toBe('ESTABLISHED_STABLE');
    expect(bgpSessionVerdictOpenUI(1600, 2000, 1, true)).toBe('FLAP_DAMPING_WATCH');
    expect(bgpSessionVerdictOpenUI(1900, 2000, 6, true)).toBe(
      'PREFIX_OR_SESSION_CRITICAL',
    );

    expect(wasmSandboxVerdictOpenUI(14, 64, 0, 20)).toBe('SANDBOX_HEALTHY');
    expect(wasmSandboxVerdictOpenUI(56, 64, 0, 85)).toBe('FUEL_THROTTLED');
    expect(wasmSandboxVerdictOpenUI(40, 64, 2, 50)).toBe('TRAP_QUARANTINED');

    expect(piiMaskingVerdictOpenUI('PUBLIC', false, false)).toBe(
      'LOW_SENSITIVITY_EXEMPT',
    );
    expect(piiMaskingVerdictOpenUI('PII-RESTRICTED', true, true)).toBe(
      'MASKED_AND_ENCRYPTED',
    );
    expect(piiMaskingVerdictOpenUI('PII-RESTRICTED', false, true)).toBe(
      'PARTIAL_PROTECTION_GAP',
    );
    expect(piiMaskingVerdictOpenUI('PII-RESTRICTED', false, false)).toBe(
      'UNMASKED_PII_EXPOSURE',
    );

    expect(replicaRoutingVerdictOpenUI(20, 150, true)).toBe('SERVING_FRESH');
    expect(replicaRoutingVerdictOpenUI(220, 150, true)).toBe('STALE_FENCED');
    expect(replicaRoutingVerdictOpenUI(500, 150, false)).toBe('PROMOTION_BLOCKED');

    expect(mimeSecurityRiskOpenUI('application/json')).toBe('SAFE_STRUCTURED');
    expect(mimeSecurityRiskOpenUI('image/*')).toBe('WILDCARD_MEDIA');
    expect(mimeSecurityRiskOpenUI('image/svg+xml')).toBe('ACTIVE_CONTENT_RISK');
    expect(mimeSecurityRiskOpenUI('bad-mime')).toBe('INVALID_MIME');

    expect(
      hashDigestStrengthOpenUI(
        'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      ),
    ).toBe('FIPS_STRONG');
    expect(
      hashDigestStrengthOpenUI('sha1:da39a3ee5e6b4b0d3255bfef95601890afd80709'),
    ).toBe('LEGACY_COLLISION_WEAK');
    expect(hashDigestStrengthOpenUI('sha256:1234')).toBe('INVALID_DIGEST');

    expect(harmonicMeanOpenUI([10, 20, 60], undefined, 4)).toBeCloseTo(18, 3);
    expect(harmonicMeanOpenUI([{ r: 10 }, { r: 20 }], '__proto__')).toBe(0);
    expect(meanAbsoluteDeviationOpenUI([10, 20, 30], undefined, 4)).toBeCloseTo(
      6.6667,
      3,
    );
    expect(
      meanAbsoluteDeviationOpenUI([{ r: 10 }, { r: 20 }], 'constructor'),
    ).toBe(0);

    expect(
      evaluateOpenUIComputed('@BgpSessionVerdict', [800, 2000, 0, true], {
        data: {},
        params: {},
      }),
    ).toBe('ESTABLISHED_STABLE');
    expect(
      evaluateOpenUIComputed('@HarmonicMean', [[10, 10, 10]], {
        data: {},
        params: {},
      }),
    ).toBe(10);

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$bgpPeer = ""',
      '$bgpAct = ""',
      'b1 = BgpRouteHealthCard("bg1", {"title":"BGP Peering","param":"$bgpPeer","actionLabel":"Dampen","actionParam":"$bgpAct","peers":[{"id":"p1","peerAsn":64512,"peerLabel":"dc-sg-01","acceptedPrefixes":840,"maxPrefixLimit":2000,"flapCount1h":0,"sessionEstablished":true,"posture":"established-stable"}]})',
      'w1 = WasmPluginSandboxCard("wm1", {"title":"Wasm Sandbox","plugins":[{"id":"pl1","pluginName":"jwt.wasm","memoryUsedMb":14,"memoryLimitMb":64,"fuelConsumedPct":22,"hostcallTrapCount":0,"posture":"sandbox-healthy"}]})',
      'p1 = PiiColumnClassificationCard("pi1", {"title":"PII Governance","columns":[{"id":"c1","tableColumn":"crm.leads.phone","sensitivityClass":"PII-RESTRICTED","dynamicMaskingActive":false,"columnEncrypted":true,"unmaskedQueryCount24h":12,"posture":"unmasked-exposure"}]})',
      'r1 = ReadReplicaRoutingCard("rr1", {"title":"Read Replicas","replicas":[{"id":"r1","replicaName":"pg-read-ap1","region":"ap-southeast-1","replayLagMs":18,"maxStaleReadMs":150,"readTrafficSharePct":55,"posture":"serving-fresh"}]})',
      'Stack("h48_ops_live", [b1, w1, p1, r1], "Horizon 48 Enterprise Operations", "column")',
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
    expect(svelteOut.svelteCode).toContain('data-surface-widget="bgp-route-health-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="wasm-plugin-sandbox-card"');
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="pii-column-classification-card"',
    );
    expect(svelteOut.svelteCode).toContain('data-surface-widget="read-replica-routing-card"');

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('AS64512');
    expect(JSON.stringify(dc)).toContain('BGP Peering');
    expect(JSON.stringify(wa)).toContain('Read Replicas');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('bgp-item-p1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ bgpPeer: 'p1' }),
    );
    await fireEvent.click(view.getByTestId('bgp-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ bgpAct: 'p1' }),
    );

    expect(
      computeBgpRouteHealthSummary([
        {
          id: 'p1',
          peerAsn: 64512,
          peerLabel: 'sg',
          acceptedPrefixes: 1000,
          maxPrefixLimit: 2000,
          flapCount1h: 0,
          sessionEstablished: true,
          posture: 'established-stable',
        },
      ]).peakPrefixUtilizationPct,
    ).toBe(50);
    expect(
      computeWasmPluginSandboxSummary([
        {
          id: 'pl1',
          pluginName: 'dlp.wasm',
          memoryUsedMb: 60,
          memoryLimitMb: 64,
          fuelConsumedPct: 95,
          hostcallTrapCount: 3,
          posture: 'trap-quarantined',
        },
      ]).totalTrapCount,
    ).toBe(3);
    expect(
      computePiiColumnClassificationSummary([
        {
          id: 'c1',
          tableColumn: 'users.email',
          sensitivityClass: 'PII',
          dynamicMaskingActive: true,
          columnEncrypted: true,
          unmaskedQueryCount24h: 0,
          posture: 'masked-encrypted',
        },
      ]).coveragePct,
    ).toBe(100);
    expect(
      computeReadReplicaRoutingSummary([
        {
          id: 'r1',
          replicaName: 'rep-1',
          region: 'sg',
          replayLagMs: 42,
          maxStaleReadMs: 150,
          readTrafficSharePct: 100,
          posture: 'serving-fresh',
        },
      ]).maxReplayLagMs,
    ).toBe(42);
  });
});
