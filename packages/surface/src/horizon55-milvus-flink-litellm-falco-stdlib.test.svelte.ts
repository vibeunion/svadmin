import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_MILVUS_FLINK_LITELLM_FALCO_STDLIB_FUNCTIONS,
  computeFalcoRuntimeSyscallDriftSummary,
  computeFlinkCheckpointBackpressureSummary,
  computeLitellmRouterTpmQuotaSummary,
  computeMilvusHnswSegmentSummary,
  cspPolicySecurityVerdictOpenUI,
  evaluateOpenUIComputed,
  flinkCheckpointVerdictOpenUI,
  generateOpenUIAgentGuide,
  graphqlSelectionRiskVerdictOpenUI,
  interdecileRangeValueOpenUI,
  llmRouterTpmVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  redisUriSecurityVerdictOpenUI,
  runtimeSyscallDriftVerdictOpenUI,
  vectorSegmentBacklogVerdictOpenUI,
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

describe('Horizon-55 Lane 2: OpenUI Milvus/Flink/LiteLLM/Falco Widgets (187 Rich / 178 Chat / 199 Total) & 317-Fn Zero-Eval Stdlib', () => {
  it('registers >= 187 Rich / >= 178 Chat widgets and >= 317 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(187);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(187);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(178);
    expect(BUILTIN_MILVUS_FLINK_LITELLM_FALCO_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(317);

    for (const spec of BUILTIN_MILVUS_FLINK_LITELLM_FALCO_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('MilvusHnswSegmentHealthCard');
    expect(guide.markdown).toContain('FlinkCheckpointBackpressureCard');
    expect(guide.markdown).toContain('LitellmRouterTpmQuotaCard');
    expect(guide.markdown).toContain('FalcoRuntimeSyscallDriftCard');
    expect(guide.markdown).toContain('@VectorSegmentBacklogVerdict');
    expect(guide.markdown).toContain('@InterdecileRangeValue');

    expect(vectorSegmentBacklogVerdictOpenUI(2, 98.5, 60)).toBe(
      'SEALED_INDEXED_OPTIMAL',
    );
    expect(vectorSegmentBacklogVerdictOpenUI(42, 84.0, 94)).toBe(
      'RECALL_DRIFT_OR_OOM_RISK',
    );

    expect(flinkCheckpointVerdictOpenUI(88, 42000, 2)).toBe(
      'CHECKPOINT_TIMEOUT_STALLED',
    );
    expect(flinkCheckpointVerdictOpenUI(10, 120, 0)).toBe(
      'ALIGNED_BARRIER_HEALTHY',
    );

    expect(llmRouterTpmVerdictOpenUI(98, 40, 2)).toBe(
      'QUOTA_EXHAUSTED_429_TRIPPED',
    );
    expect(llmRouterTpmVerdictOpenUI(35, 0, 0)).toBe(
      'PRIMARY_HEADROOM_HEALTHY',
    );

    expect(runtimeSyscallDriftVerdictOpenUI(3, 8, 0.2)).toBe(
      'PRIVILEGE_ESCALATION_CRITICAL',
    );
    expect(runtimeSyscallDriftVerdictOpenUI(0, 0, 0)).toBe(
      'BASELINE_SECCOMP_CLEAN',
    );

    expect(
      graphqlSelectionRiskVerdictOpenUI('query Q { order { id status } }'),
    ).toBe('BOUNDED_PERSISTED_QUERY');
    expect(
      graphqlSelectionRiskVerdictOpenUI('query P { __schema { types { name } } }'),
    ).toBe('INTROSPECTION_OR_DEPTH_BOMB_RISK');
    expect(
      graphqlSelectionRiskVerdictOpenUI('query B { __proto__ { id } }'),
    ).toBe('INVALID_GRAPHQL');

    expect(
      redisUriSecurityVerdictOpenUI(
        'rediss://svc_app@cache.corp.internal:6379/0?protocol=3',
      ),
    ).toBe('TLS_ACL_AUTHENTICATED');
    expect(
      redisUriSecurityVerdictOpenUI('redis://default:pw@10.0.0.5:6379/0'),
    ).toBe('CLEARTEXT_OR_INLINE_SECRET_RISK');

    expect(
      cspPolicySecurityVerdictOpenUI(
        "default-src 'none'; script-src 'nonce-abc' 'strict-dynamic'; frame-ancestors 'none'",
      ),
    ).toBe('NONCE_STRICT_DYNAMIC_HARDENED');
    expect(
      cspPolicySecurityVerdictOpenUI("default-src *; script-src 'unsafe-eval'"),
    ).toBe('UNSAFE_EVAL_OR_WILDCARD_RISK');

    expect(
      interdecileRangeValueOpenUI(
        [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
        undefined,
        4,
      ),
    ).toBe(80);
    expect(interdecileRangeValueOpenUI([{ v: 10 }], '__proto__', 4)).toBe(0);

    expect(
      evaluateOpenUIComputed(
        '@InterdecileRangeValue',
        [[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]],
        { data: {}, params: {} },
      ),
    ).toBe(80);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$colId = ""',
      '$colAct = ""',
      'm1 = MilvusHnswSegmentHealthCard("mv1", {"title":"Milvus HNSW Segments","param":"$colId","actionLabel":"Compact","actionParam":"$colAct","collections":[{"id":"c1","collectionName":"rag_chunks_1536d","unindexedSegments":42,"recallAt10Pct":84.2,"mmapResidentRatioPct":93.5,"posture":"recall-drift-or-oom-risk"}]})',
      'f1 = FlinkCheckpointBackpressureCard("fk1", {"title":"Flink Checkpoints","operators":[{"id":"o1","operatorJob":"fraud-window-rocksdb","backpressurePct":88.5,"checkpointAlignMs":42500,"failedCheckpoints":3,"posture":"checkpoint-timeout-stalled"}]})',
      'l1 = LitellmRouterTpmQuotaCard("ll1", {"title":"LiteLLM Router Quotas","routes":[{"id":"r1","routeGroup":"tier1-reasoning-eu","tpmUtilizationPct":97.8,"rateLimit429Count":64,"cooldownDeployments":2,"posture":"quota-exhausted-429-tripped"}]})',
      's1 = FalcoRuntimeSyscallDriftCard("fc1", {"title":"Falco eBPF Syscalls","workloads":[{"id":"w1","workloadPod":"ns-pay/worker-7d9f","criticalAlerts":4,"warningAlerts":11,"ringdropPct":0.2,"posture":"privilege-escalation-critical"}]})',
      'Stack("h55_vector_stream_ops", [m1, f1, l1, s1], "Horizon 55 Vector, Stream, Router & eBPF Ops", "column")',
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
      'data-surface-widget="milvus-hnsw-segment-health-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="flink-checkpoint-backpressure-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="litellm-router-tpm-quota-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="falco-runtime-syscall-drift-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('rag_chunks_1536d');
    expect(JSON.stringify(dc)).toContain('Flink Checkpoints');
    expect(JSON.stringify(wa)).toContain('Falco eBPF Syscalls');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('milvus-item-c1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ colId: 'c1' }),
    );
    await fireEvent.click(view.getByTestId('milvus-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ colAct: 'c1' }),
    );

    expect(
      computeMilvusHnswSegmentSummary([
        {
          id: 'c1',
          collectionName: 'col',
          unindexedSegments: 40,
          recallAt10Pct: 84,
          mmapResidentRatioPct: 92,
          posture: 'recall-drift-or-oom-risk',
        },
      ]).degradedCollectionCount,
    ).toBe(1);
    expect(
      computeFlinkCheckpointBackpressureSummary([
        {
          id: 'o1',
          operatorJob: 'job',
          backpressurePct: 90,
          checkpointAlignMs: 40000,
          failedCheckpoints: 2,
          posture: 'checkpoint-timeout-stalled',
        },
      ]).stalledOperatorCount,
    ).toBe(1);
    expect(
      computeLitellmRouterTpmQuotaSummary([
        {
          id: 'r1',
          routeGroup: 'grp',
          tpmUtilizationPct: 98,
          rateLimit429Count: 50,
          cooldownDeployments: 2,
          posture: 'quota-exhausted-429-tripped',
        },
      ]).exhaustedRouteCount,
    ).toBe(1);
    expect(
      computeFalcoRuntimeSyscallDriftSummary([
        {
          id: 'w1',
          workloadPod: 'pod',
          criticalAlerts: 3,
          warningAlerts: 5,
          ringdropPct: 0.1,
          posture: 'privilege-escalation-critical',
        },
      ]).criticalWorkloadCount,
    ).toBe(1);
  });
});
