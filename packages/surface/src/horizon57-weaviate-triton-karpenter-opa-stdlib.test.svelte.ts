import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_WEAVIATE_TRITON_KARPENTER_OPA_STDLIB_FUNCTIONS,
  cloudEventsEnvelopeVerdictOpenUI,
  computeKarpenterConsolidationSummary,
  computeOpaBundleDecisionSummary,
  computeTritonDynamicBatchSummary,
  computeWeaviateShardReplicationSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  jsonPatchSafetyVerdictOpenUI,
  karpenterDriftVerdictOpenUI,
  moorsOctileKurtosisOpenUI,
  opaBundleLatencyVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  systemdSandboxingVerdictOpenUI,
  tritonBatchQueueVerdictOpenUI,
  weaviateShardQuorumVerdictOpenUI,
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

describe('Horizon-57 Lane 2: OpenUI Weaviate/Triton/Karpenter/OPA Widgets (195 Rich / 186 Chat / 207 Total) & 333-Fn Zero-Eval Stdlib', () => {
  it('registers >= 195 Rich / >= 186 Chat widgets and >= 333 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(195);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(195);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(186);
    expect(BUILTIN_WEAVIATE_TRITON_KARPENTER_OPA_STDLIB_FUNCTIONS).toHaveLength(
      8,
    );
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(333);

    for (const spec of BUILTIN_WEAVIATE_TRITON_KARPENTER_OPA_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('WeaviateShardReplicationLagCard');
    expect(guide.markdown).toContain('TritonDynamicBatchQueueCard');
    expect(guide.markdown).toContain('KarpenterConsolidationDriftCard');
    expect(guide.markdown).toContain('OpaBundleDecisionLatencyCard');
    expect(guide.markdown).toContain('@WeaviateShardQuorumVerdict');
    expect(guide.markdown).toContain('@MoorsOctileKurtosis');

    expect(weaviateShardQuorumVerdictOpenUI(18, 12, 3)).toBe(
      'RAFT_QUORUM_SYNCED',
    );
    expect(weaviateShardQuorumVerdictOpenUI(420, 1840, 1)).toBe(
      'QUORUM_DEGRADED_READ_REPAIR_RISK',
    );

    expect(tritonBatchQueueVerdictOpenUI(14.2, 82.5, 0)).toBe(
      'DYNAMIC_BATCH_SATURATED_OPTIMAL',
    );
    expect(tritonBatchQueueVerdictOpenUI(145, 95, 12)).toBe(
      'QUEUE_TIMEOUT_REJECTION_RISK',
    );

    expect(karpenterDriftVerdictOpenUI(0, 0, 78)).toBe(
      'NODEPOOL_BINPACKED_ALIGNED',
    );
    expect(karpenterDriftVerdictOpenUI(4, 2, 68)).toBe(
      'PDB_BLOCKED_SPOT_INTERRUPTION_RISK',
    );

    expect(opaBundleLatencyVerdictOpenUI(0.74, 18, true)).toBe(
      'WASM_BUNDLE_SIGNED_SUBMS',
    );
    expect(opaBundleLatencyVerdictOpenUI(22, 1200, false)).toBe(
      'UNSIGNED_BUNDLE_OR_EVAL_TIMEOUT_RISK',
    );

    expect(
      cloudEventsEnvelopeVerdictOpenUI(
        'specversion=1.0; id=evt_1; source=urn:svadmin:bus:orders; type=com.svadmin.orders.paid.v1',
      ),
    ).toBe('CLOUDEVENTS_V1_REVERSE_DNS_HARDENED');
    expect(
      cloudEventsEnvelopeVerdictOpenUI(
        'specversion=0.3; id=evt_2; source=urn:legacy:bus:orders; type=com.svadmin.*',
      ),
    ).toBe('WILDCARD_TYPE_OR_LEGACY_V03_RISK');

    expect(
      jsonPatchSafetyVerdictOpenUI(
        '[{"op":"test","path":"/rev","value":1},{"op":"replace","path":"/replicas","value":3}]',
      ),
    ).toBe('TESTED_ATOMIC_POINTER_HARDENED');
    expect(jsonPatchSafetyVerdictOpenUI('[{"op":"remove","path":""}]')).toBe(
      'ROOT_WIPE_OR_WILDCARD_POINTER_RISK',
    );

    expect(
      systemdSandboxingVerdictOpenUI(
        'User=svadmin; NoNewPrivileges=yes; ProtectSystem=strict; ProtectHome=yes; PrivateTmp=yes',
      ),
    ).toBe('STRICT_SANDBOX_NO_NEW_PRIVS_HARDENED');
    expect(
      systemdSandboxingVerdictOpenUI(
        'User=root; NoNewPrivileges=no; CapabilityBoundingSet=CAP_SYS_ADMIN',
      ),
    ).toBe('ROOT_OR_CAP_SYS_ADMIN_ESCAPE_RISK');

    expect(
      moorsOctileKurtosisOpenUI([0, 1, 2, 3, 4, 5, 6, 7, 8], undefined, 4),
    ).toBe(1);
    expect(moorsOctileKurtosisOpenUI([{ v: 10 }], '__proto__', 4)).toBe(0);

    expect(
      evaluateOpenUIComputed(
        '@MoorsOctileKurtosis',
        [[0, 1, 2, 3, 4, 5, 6, 7, 8]],
        { data: {}, params: {} },
      ),
    ).toBe(1);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$wvShard = ""',
      '$wvAct = ""',
      'w1 = WeaviateShardReplicationLagCard("wv1", {"title":"Weaviate Quorum Shards","param":"$wvShard","actionLabel":"Repair","actionParam":"$wvAct","shards":[{"id":"ws1","tenantShard":"DocsV4/tenant-ap-02","replicationLagMs":410.5,"pendingAsyncObjects":1520,"replicaFactorReady":1,"posture":"quorum-degraded-read-repair-risk"}]})',
      't1 = TritonDynamicBatchQueueCard("tr1", {"title":"Triton Dynamic Batchers","instances":[{"id":"ti1","modelInstance":"reranker-v2/gpu-1","p99QueueDelayMs":138.4,"avgBatchFillPct":94.0,"rejectedRequestsPerMin":18,"posture":"queue-timeout-rejection-risk"}]})',
      'k1 = KarpenterConsolidationDriftCard("kp1", {"title":"Karpenter NodePools","nodePools":[{"id":"np1","nodePoolName":"gpu-spot-h100","driftedNodeCount":5,"pdbBlockedEvictions":2,"cpuAllocationPct":61.5,"posture":"pdb-blocked-spot-interruption-risk"}]})',
      'o1 = OpaBundleDecisionLatencyCard("op1", {"title":"OPA Policy Bundles","bundles":[{"id":"bd1","bundleRealm":"authz/pci-dss-v3","p99EvalMs":19.4,"bundleAgeSec":980,"signatureVerified":false,"posture":"unsigned-bundle-or-eval-timeout-risk"}]})',
      'Stack("h57_vector_batch_nodepool_opa_ops", [w1, t1, k1, o1], "Horizon 57 Weaviate, Triton, Karpenter & OPA Ops", "column")',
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
      'data-surface-widget="weaviate-shard-replication-lag-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="triton-dynamic-batch-queue-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="karpenter-consolidation-drift-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="opa-bundle-decision-latency-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('DocsV4/tenant-ap-02');
    expect(JSON.stringify(dc)).toContain('Triton Dynamic Batchers');
    expect(JSON.stringify(wa)).toContain('OPA Policy Bundles');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('weaviate-item-ws1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ wvShard: 'ws1' }),
    );
    await fireEvent.click(view.getByTestId('weaviate-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ wvAct: 'ws1' }),
    );

    expect(
      computeWeaviateShardReplicationSummary([
        {
          id: 'ws1',
          tenantShard: 'sh',
          replicationLagMs: 410,
          pendingAsyncObjects: 1500,
          replicaFactorReady: 1,
          posture: 'quorum-degraded-read-repair-risk',
        },
      ]).degradedQuorumCount,
    ).toBe(1);
    expect(
      computeTritonDynamicBatchSummary([
        {
          id: 'ti1',
          modelInstance: 'inst',
          p99QueueDelayMs: 140,
          avgBatchFillPct: 92,
          rejectedRequestsPerMin: 8,
          posture: 'queue-timeout-rejection-risk',
        },
      ]).overloadedInstanceCount,
    ).toBe(1);
    expect(
      computeKarpenterConsolidationSummary([
        {
          id: 'np1',
          nodePoolName: 'pool',
          driftedNodeCount: 5,
          pdbBlockedEvictions: 1,
          cpuAllocationPct: 60,
          posture: 'pdb-blocked-spot-interruption-risk',
        },
      ]).blockedPoolCount,
    ).toBe(1);
    expect(
      computeOpaBundleDecisionSummary([
        {
          id: 'bd1',
          bundleRealm: 'authz',
          p99EvalMs: 20,
          bundleAgeSec: 950,
          signatureVerified: false,
          posture: 'unsigned-bundle-or-eval-timeout-risk',
        },
      ]).unsignedBundleCount,
    ).toBe(1);
  });
});
