import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_DAPR_LANCEDB_REDPANDA_COREDNS_STDLIB_FUNCTIONS,
  computeCorednsUpstreamServfailSummary,
  computeDaprActorPlacementSummary,
  computeLancedbIvfPqRecallSummary,
  computeRedpandaRackPartitionSummary,
  corednsServfailVerdictOpenUI,
  daprActorSkewVerdictOpenUI,
  decileTailRatioValueOpenUI,
  evaluateOpenUIComputed,
  gatewayHttpRouteTimeoutVerdictOpenUI,
  generateOpenUIAgentGuide,
  lancedbRecallDriftVerdictOpenUI,
  openApiWebhookSecurityVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  redpandaRackSkewVerdictOpenUI,
  wireGuardPeerTunnelVerdictOpenUI,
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

describe('Horizon-60 Lane 2: OpenUI Dapr/LanceDB/Redpanda/CoreDNS Widgets (207 Rich / 198 Chat / 219 Total) & 357-Fn Zero-Eval Stdlib', () => {
  it('registers >= 207 Rich / >= 198 Chat widgets and >= 357 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(207);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(207);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(198);
    expect(BUILTIN_DAPR_LANCEDB_REDPANDA_COREDNS_STDLIB_FUNCTIONS).toHaveLength(
      8,
    );
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(357);

    for (const spec of BUILTIN_DAPR_LANCEDB_REDPANDA_COREDNS_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('DaprActorPlacementSkewCard');
    expect(guide.markdown).toContain('LancedbIvfPqRecallDriftCard');
    expect(guide.markdown).toContain('RedpandaRackPartitionSkewCard');
    expect(guide.markdown).toContain('CorednsUpstreamServfailCard');
    expect(guide.markdown).toContain('@DaprActorSkewVerdict');
    expect(guide.markdown).toContain('@DecileTailRatioValue');

    expect(daprActorSkewVerdictOpenUI(32, 1800, 260)).toBe(
      'TURN-QUEUE-HOTSPOT',
    );
    expect(daprActorSkewVerdictOpenUI(4, 120, 12)).toBe('VNODE-BALANCED');
    expect(lancedbRecallDriftVerdictOpenUI(86.5, 72, 50)).toBe(
      'ANN-RECALL-DEGRADED',
    );
    expect(lancedbRecallDriftVerdictOpenUI(97.2, 4, 11)).toBe(
      'IVFPQ-RECALL-LOCKED',
    );
    expect(redpandaRackSkewVerdictOpenUI(35, 2, 150)).toBe(
      'RACK-QUORUM-VIOLATION',
    );
    expect(corednsServfailVerdictOpenUI(3.2, 4.8, 70)).toBe(
      'SERVFAIL-STORM-RISK',
    );
    expect(
      gatewayHttpRouteTimeoutVerdictOpenUI(
        'parent=gw; path=/api; requestTimeoutMs=3000; backendTimeoutMs=1500',
      ),
    ).toBe('GEP1742-HARDENED');
    expect(
      wireGuardPeerTunnelVerdictOpenUI(
        'publicKey=xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=; allowedIPs=0.0.0.0/0; psk=none; keepaliveSec=0',
      ),
    ).toBe('FULL-TUNNEL-WILDCARD-RISK');
    expect(
      openApiWebhookSecurityVerdictOpenUI(
        'expr={$request.body#/cb}; scheme=tls; sigHeader=X-Sig; idempotencyHeader=X-Id; maxRetries=4',
      ),
    ).toBe('OAS31-WEBHOOK-HARDENED');

    const series = [
      { ms: 10 },
      { ms: 12 },
      { ms: 15 },
      { ms: 20 },
      { ms: 60 },
    ];
    expect(decileTailRatioValueOpenUI(series, 'ms')).toBeGreaterThan(2);
    expect(decileTailRatioValueOpenUI(series, '__proto__')).toBe(0);

    expect(
      evaluateOpenUIComputed(
        '@DaprActorSkewVerdict',
        [4.5, 100, 8],
        { data: {}, params: {} },
      ),
    ).toBe('VNODE-BALANCED');
  });

  it('parses OpenUI DSL, renders all 4 widgets interactively, emits zero-<style> Svelte codegen, and compiles multi-channel notifications', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedActor = ""',
      '$rebalanceAct = ""',
      'dapr1 = DaprActorPlacementSkewCard("dapr1", {"title":"Dapr Virtual Actor Placement","param":"$selectedActor","actionLabel":"Rebalance Ring","actionParam":"$rebalanceAct","actors":[{"id":"a1","actorType":"SettlementActor","vnodeSkewPct":29.4,"rebalanceLockMs":3400,"turnQueueDepth":240,"posture":"turn-queue-hotspot-risk"}]})',
      'lance1 = LancedbIvfPqRecallDriftCard("lance1", {"title":"LanceDB IVF-PQ Recall","tables":[{"id":"t1","datasetTable":"multimodal_chunks_v4","recallAt10Pct":97.6,"unindexedFragments":5,"p99QueryMs":10.4,"posture":"ivfpq-recall-locked"}]})',
      'rp1 = RedpandaRackPartitionSkewCard("rp1", {"title":"Redpanda Rack Skew","topics":[{"id":"r1","clusterTopic":"ledger.events","leaderSkewPct":4.8,"rackViolations":0,"tieredUploadLagMb":12.5,"posture":"rack-quorum-balanced"}]})',
      'dns1 = CorednsUpstreamServfailCard("dns1", {"title":"CoreDNS SERVFAIL Monitor","zones":[{"id":"z1","zoneForwarder":"cluster.local","servfailRatePct":2.8,"ndotsAmpRatio":4.5,"cacheHitPct":72.0,"posture":"servfail-storm-or-drop-risk"}]})',
      'Stack("h60_dapr_lancedb_redpanda_coredns_ops", [dapr1, lance1, rp1, dns1], "Horizon 60 Dapr, LanceDB, Redpanda & CoreDNS Ops", "column")',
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
      'data-surface-widget="dapr-actor-placement-skew-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="lancedb-ivf-pq-recall-drift-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="redpanda-rack-partition-skew-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="coredns-upstream-servfail-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('SettlementActor');
    expect(JSON.stringify(dc)).toContain('LanceDB IVF-PQ Recall');
    expect(JSON.stringify(wa)).toContain('CoreDNS SERVFAIL Monitor');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('dapr-actor-item-a1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedActor: 'SettlementActor' }),
    );
    await fireEvent.click(view.getByTestId('dapr-actor-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ rebalanceAct: 'a1' }),
    );

    expect(
      computeDaprActorPlacementSummary([
        {
          id: 'a1',
          actorType: 'SettlementActor',
          vnodeSkewPct: 29.4,
          rebalanceLockMs: 3400,
          turnQueueDepth: 240,
          posture: 'turn-queue-hotspot-risk',
        },
      ]).hotspotActorCount,
    ).toBe(1);
    expect(
      computeLancedbIvfPqRecallSummary([
        {
          id: 't1',
          datasetTable: 'multimodal_chunks_v4',
          recallAt10Pct: 97.6,
          unindexedFragments: 5,
          p99QueryMs: 10.4,
          posture: 'ivfpq-recall-locked',
        },
      ]).degradedTableCount,
    ).toBe(0);
    expect(
      computeRedpandaRackPartitionSummary([
        {
          id: 'r1',
          clusterTopic: 'ledger.events',
          leaderSkewPct: 4.8,
          rackViolations: 0,
          tieredUploadLagMb: 12.5,
          posture: 'rack-quorum-balanced',
        },
      ]).violatedTopicCount,
    ).toBe(0);
    expect(
      computeCorednsUpstreamServfailSummary([
        {
          id: 'z1',
          zoneForwarder: 'cluster.local',
          servfailRatePct: 2.8,
          ndotsAmpRatio: 4.5,
          cacheHitPct: 72.0,
          posture: 'servfail-storm-or-drop-risk',
        },
      ]).stormZoneCount,
    ).toBe(1);
  });
});
