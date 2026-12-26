import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_QDRANT_SGLANG_LINKERD_TETRAGON_STDLIB_FUNCTIONS,
  computeLinkerdSuccessRateBudgetSummary,
  computeQdrantPayloadIndexSummary,
  computeSglangRadixCacheSummary,
  computeTetragonKprobeEnforcementSummary,
  corsOriginSecurityVerdictOpenUI,
  evaluateOpenUIComputed,
  gastwirthLocationValueOpenUI,
  generateOpenUIAgentGuide,
  meshRetryBudgetVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  promqlCardinalityVerdictOpenUI,
  qdrantPayloadDriftVerdictOpenUI,
  radixCacheHitVerdictOpenUI,
  tetragonKprobeVerdictOpenUI,
  traceparentSpecVerdictOpenUI,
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

describe('Horizon-56 Lane 2: OpenUI Qdrant/SGLang/Linkerd/Tetragon Widgets (191 Rich / 182 Chat / 203 Total) & 325-Fn Zero-Eval Stdlib', () => {
  it('registers >= 191 Rich / >= 182 Chat widgets and >= 325 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(191);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(191);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(182);
    expect(BUILTIN_QDRANT_SGLANG_LINKERD_TETRAGON_STDLIB_FUNCTIONS).toHaveLength(
      8,
    );
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(325);

    for (const spec of BUILTIN_QDRANT_SGLANG_LINKERD_TETRAGON_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('QdrantPayloadIndexDriftCard');
    expect(guide.markdown).toContain('SglangRadixCacheHitCard');
    expect(guide.markdown).toContain('LinkerdSuccessRateBudgetCard');
    expect(guide.markdown).toContain('TetragonKprobeEnforcementCard');
    expect(guide.markdown).toContain('@QdrantPayloadDriftVerdict');
    expect(guide.markdown).toContain('@GastwirthLocationValue');

    expect(qdrantPayloadDriftVerdictOpenUI(12, 4, 3)).toBe(
      'PAYLOAD_INDEXED_OPTIMAL',
    );
    expect(qdrantPayloadDriftVerdictOpenUI(148, 32, 0)).toBe(
      'FULL_SCAN_FILTER_LATENCY_RISK',
    );

    expect(radixCacheHitVerdictOpenUI(22, 24000, 920)).toBe(
      'CACHE_THRASH_PREFILL_STALL',
    );
    expect(radixCacheHitVerdictOpenUI(84, 300, 40)).toBe(
      'RADIX_PREFIX_HIT_OPTIMAL',
    );

    expect(meshRetryBudgetVerdictOpenUI(96.5, 28, 1)).toBe(
      'SUCCESS_BUDGET_BREACHED',
    );
    expect(meshRetryBudgetVerdictOpenUI(99.9, 2.5, 0)).toBe(
      'MTLS_RETRY_BUDGET_HEALTHY',
    );

    expect(tetragonKprobeVerdictOpenUI(2, 5, 1.2)).toBe(
      'UNPINNED_BINARY_ESCAPE_RISK',
    );
    expect(tetragonKprobeVerdictOpenUI(4, 0, 0)).toBe(
      'KPROBE_SIGKILL_ENFORCED',
    );

    expect(
      traceparentSpecVerdictOpenUI(
        '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
      ),
    ).toBe('SAMPLED_VALID_V00');
    expect(
      traceparentSpecVerdictOpenUI(
        'ff-00000000000000000000000000000000-00f067aa0ba902b7-01',
      ),
    ).toBe('ZERO_ID_OR_VERSION_FF_RISK');

    expect(
      corsOriginSecurityVerdictOpenUI(
        'https://console.corp.example; credentials=true',
      ),
    ).toBe('EXPLICIT_HTTPS_ORIGIN_HARDENED');
    expect(corsOriginSecurityVerdictOpenUI('*, null; credentials=true')).toBe(
      'WILDCARD_OR_NULL_ORIGIN_RISK',
    );

    expect(
      promqlCardinalityVerdictOpenUI(
        'sum(rate(http_requests_total{job="api",status=~"5.."}[5m])) > 0.05',
      ),
    ).toBe('BOUNDED_RATE_THRESHOLD_HARDENED');
    expect(
      promqlCardinalityVerdictOpenUI(
        'sum(rate(http_requests_total{pod=~".*"}[5m])) > 10',
      ),
    ).toBe('UNBOUNDED_REGEX_CARDINALITY_RISK');

    expect(gastwirthLocationValueOpenUI([10, 20, 30, 40, 50], undefined, 4)).toBe(
      30,
    );
    expect(gastwirthLocationValueOpenUI([{ v: 10 }], '__proto__', 4)).toBe(0);

    expect(
      evaluateOpenUIComputed(
        '@GastwirthLocationValue',
        [[10, 20, 30, 40, 50]],
        { data: {}, params: {} },
      ),
    ).toBe(30);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$shardId = ""',
      '$shardAct = ""',
      'q1 = QdrantPayloadIndexDriftCard("qd1", {"title":"Qdrant Payload Shards","param":"$shardId","actionLabel":"Reindex","actionParam":"$shardAct","shards":[{"id":"s1","collectionShard":"rag_docs/shard-01","unindexedFilterScanMs":154.2,"tombstoneRatioPct":33.4,"indexedPayloadFields":1,"posture":"full-scan-filter-latency-risk"}]})',
      'g1 = SglangRadixCacheHitCard("sg1", {"title":"SGLang Radix Pools","pools":[{"id":"p1","workerPool":"sglang-r1-tp8","hitRatioPct":28.5,"evictedTokensPerSec":26400,"prefillWaitMs":910,"posture":"cache-thrash-prefill-stall"}]})',
      'l1 = LinkerdSuccessRateBudgetCard("lk1", {"title":"Linkerd Retry Budgets","profiles":[{"id":"pr1","serviceProfile":"checkout.prod.svc","successRatePct":97.1,"retryAmplificationPct":29.4,"mtlsIdentitySkewCount":1,"posture":"success-budget-breached"}]})',
      't1 = TetragonKprobeEnforcementCard("tg1", {"title":"Tetragon Kprobes","policies":[{"id":"pol1","tracingPolicy":"tp-no-unpinned-exec","sigkillBlocks":9,"unpinnedExecCount":4,"ringLossPct":0.4,"posture":"unpinned-binary-escape-risk"}]})',
      'Stack("h56_radix_mesh_kprobe_ops", [q1, g1, l1, t1], "Horizon 56 Vector, Radix, Mesh & Kprobe Ops", "column")',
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
      'data-surface-widget="qdrant-payload-index-drift-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="sglang-radix-cache-hit-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="linkerd-success-rate-budget-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="tetragon-kprobe-enforcement-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('rag_docs/shard-01');
    expect(JSON.stringify(dc)).toContain('SGLang Radix Pools');
    expect(JSON.stringify(wa)).toContain('Tetragon Kprobes');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('qdrant-item-s1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ shardId: 's1' }),
    );
    await fireEvent.click(view.getByTestId('qdrant-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ shardAct: 's1' }),
    );

    expect(
      computeQdrantPayloadIndexSummary([
        {
          id: 's1',
          collectionShard: 'sh',
          unindexedFilterScanMs: 140,
          tombstoneRatioPct: 31,
          indexedPayloadFields: 1,
          posture: 'full-scan-filter-latency-risk',
        },
      ]).degradedShardCount,
    ).toBe(1);
    expect(
      computeSglangRadixCacheSummary([
        {
          id: 'p1',
          workerPool: 'pool',
          hitRatioPct: 24,
          evictedTokensPerSec: 25000,
          prefillWaitMs: 900,
          posture: 'cache-thrash-prefill-stall',
        },
      ]).thrashingPoolCount,
    ).toBe(1);
    expect(
      computeLinkerdSuccessRateBudgetSummary([
        {
          id: 'pr1',
          serviceProfile: 'svc',
          successRatePct: 97.2,
          retryAmplificationPct: 28,
          mtlsIdentitySkewCount: 1,
          posture: 'success-budget-breached',
        },
      ]).breachedProfileCount,
    ).toBe(1);
    expect(
      computeTetragonKprobeEnforcementSummary([
        {
          id: 'pol1',
          tracingPolicy: 'tp',
          sigkillBlocks: 5,
          unpinnedExecCount: 3,
          ringLossPct: 0.2,
          posture: 'unpinned-binary-escape-risk',
        },
      ]).escapeRiskPolicyCount,
    ).toBe(1);
  });
});
