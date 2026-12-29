import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import { createOpenUIFunctionRegistry } from './openui-lang-v1.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import {
  cockroachSurvivalClosedtsVerdictOpenUI,
  cockroachSurvivalGoalPolicyVerdictOpenUI,
  dorisBeCompactionMemtableVerdictOpenUI,
  shamosBickelPairwiseScaleValueOpenUI,
  tetragonEbpfEnforcementPolicyVerdictOpenUI,
  tetragonRingbufSigkillVerdictOpenUI,
  vllmKvcachePreemptionVerdictOpenUI,
  vllmPagedattentionPolicyVerdictOpenUI,
} from './openui-vllm-cockroachdb-tetragon-doris-stdlib.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';
import {
  computeApacheDorisBeCompactionMemtableSummary,
  computeCockroachdbMultiregionSurvivalClosedtsSummary,
  computeTetragonRingbufSigkillRatelimitSummary,
  computeVllmPagedattentionKvcachePreemptionSummary,
} from './vllm-cockroachdb-tetragon-doris-definitions.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-75 OpenUI 267-Rich / 258-Chat dual-surface widgets & 477-function zero-eval stdlib', () => {
  it('registers 267 rich widgets, 258 chat widgets, and 477 zero-eval stdlib functions including Shamos-Bickel pairwise Walsh-difference scale', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(267);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(258);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(477);

    expect(vllmKvcachePreemptionVerdictOpenUI(74.2, 0, 86.5)).toBe(
      'VLLM-PAGEDATTENTION-PREFIX-FAST',
    );
    expect(vllmKvcachePreemptionVerdictOpenUI(89, 2, 65)).toBe(
      'ELEVATED-KVCACHE-OR-PREFIX-MISS-WATCH',
    );
    expect(vllmKvcachePreemptionVerdictOpenUI(97, 24, 15)).toBe(
      'PREEMPTION-RECOMPUTE-THRASH-OR-OOM-RISK',
    );

    expect(cockroachSurvivalClosedtsVerdictOpenUI(2400, 4.5, 0)).toBe(
      'COCKROACH-REGION-SURVIVAL-DOMICILED-FAST',
    );
    expect(cockroachSurvivalClosedtsVerdictOpenUI(6800, 18, 0)).toBe(
      'ELEVATED-CLOSEDTS-OR-LEASE-SKEW-WATCH',
    );
    expect(cockroachSurvivalClosedtsVerdictOpenUI(18500, 42, 7)).toBe(
      'REGION-QUORUM-FRAGILE-OR-DOMICILE-DRIFT-RISK',
    );

    expect(tetragonRingbufSigkillVerdictOpenUI(0, 2, 0)).toBe(
      'TETRAGON-ZERO-DROP-SIGKILL-SCOPED',
    );
    expect(tetragonRingbufSigkillVerdictOpenUI(4, 30, 0)).toBe(
      'MINOR-RINGBUF-PRESSURE-OR-BURST-WATCH',
    );
    expect(tetragonRingbufSigkillVerdictOpenUI(45, 160, 2)).toBe(
      'RINGBUF-EVENT-DROP-OR-SIGKILL-STORM-RISK',
    );

    expect(dorisBeCompactionMemtableVerdictOpenUI(118, 4, 0)).toBe(
      'DORIS-BE-COMPACTION-MEMTABLE-CLEAN',
    );
    expect(dorisBeCompactionMemtableVerdictOpenUI(520, 26, 0)).toBe(
      'COMPACTION-BACKLOG-OR-FLUSH-QUEUE-WATCH',
    );
    expect(dorisBeCompactionMemtableVerdictOpenUI(1450, 72, 9)).toBe(
      'STATUS-E-235-VERSION-STALL-OR-OOM-RISK',
    );

    expect(
      vllmPagedattentionPolicyVerdictOpenUI(
        'engineProfile=vllm-deepseek-r1-prod; kvCacheDtype=fp8_e4m3; gpuMemoryUtilizationPct=90; blockSizeTokens=16; maxNumBatchedTokens=16384; prefixCachingHashAlgo=sha256; enforceTenantLoraIsolation=true',
      ),
    ).toBe('VLLM-PAGEDATTENTION-HARDENED');
    expect(vllmPagedattentionPolicyVerdictOpenUI('__proto__=1')).toBe('INVALID-VLLM-SPEC');

    expect(
      cockroachSurvivalGoalPolicyVerdictOpenUI(
        'databaseName=ledger_global_prod; survivalGoal=region; numRegions=3; replicationFactor=5; closedTimestampTargetMs=3000; followerReadStalenessSec=5; requireSuperRegionDataDomicile=true',
      ),
    ).toBe('COCKROACH-SURVIVAL-HARDENED');
    expect(cockroachSurvivalGoalPolicyVerdictOpenUI('constructor=1')).toBe(
      'INVALID-COCKROACH-SPEC',
    );

    expect(
      tetragonEbpfEnforcementPolicyVerdictOpenUI(
        'tracingPolicyName=tp-priv-esc-kprobe-prod; enforcementAction=Sigkill; ringBufferSizeMb=64; sigkillRateLimitPerMin=60; kprobeBinaryAllowlistCount=12; enforceNamespacePodSelector=true',
      ),
    ).toBe('TETRAGON-EBPF-HARDENED');
    expect(tetragonEbpfEnforcementPolicyVerdictOpenUI('prototype=1')).toBe(
      'INVALID-TETRAGON-SPEC',
    );

    // Shamos-Bickel pairwise Walsh-difference scale on [10, 12, 14, 16, 1000] resists the 1000 outlier!
    // Pairwise diffs: |10-12|=2, |10-14|=4, |10-16|=6, |10-1000|=990, |12-14|=2, |12-16|=4, |12-1000|=988, |14-16|=2, |14-1000|=986, |16-1000|=984
    // Sorted 10 diffs: [2, 2, 2, 4, 4, 6, 984, 986, 988, 990] -> median = (4 + 6)/2 = 5 -> 5 * 1.0483579772 = 5.2418
    const sbScale = shamosBickelPairwiseScaleValueOpenUI(
      [
        { latencyMs: 10 },
        { latencyMs: 12 },
        { latencyMs: 14 },
        { latencyMs: 16 },
        { latencyMs: 1000 },
      ],
      'latencyMs',
      4,
    );
    expect(sbScale).toBe(5.2418);
    expect(shamosBickelPairwiseScaleValueOpenUI([{ a: 1 }, { a: 2 }], '__proto__', 4)).toBe(0);

    const fnReg = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(fnReg.has('@ShamosBickelPairwiseScaleValue')).toBe(true);
    expect(fnReg.has('@VllmKvcachePreemptionVerdict')).toBe(true);
  });

  it('parses OpenUI Lang 1.x programs, renders interactive zero-<style> cards, emits Svelte 5 codegen, and formats 8-channel IM summaries', async () => {
    expect(
      readFileSync(
        resolve(HERE, './components/VllmCockroachdbTetragonDorisSurfaceWidget.svelte'),
        'utf8',
      ),
    ).not.toContain('<style');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$vllmPick = ""',
      '$vllmAct = ""',
      'vlCard = VllmPagedattentionKvcachePreemptionCard("vlCard", {"title":"vLLM KV-Cache & Prefix Hit","param":"$vllmPick","actionLabel":"Rebalance FP8","actionParam":"$vllmAct","engines":[{"id":"vl-1","engineModelReplicaGroup":"vllm-deepseek-r1 :: tp8","kvCacheUsagePct":96.4,"preemptionRecomputePerMin":22,"prefixCacheHitPct":84.1,"posture":"preemption-recompute-thrash-or-oom-risk"}]})',
      'crCard = CockroachdbMultiregionSurvivalClosedtsCard("crCard", {"title":"CockroachDB Survival & Closed-TS","param":"$crdbPick","databases":[{"id":"cr-1","databaseSurvivalRegionTopology":"ledger_global_prod :: REGION","closedTimestampLagMs":2400,"crossRegionLeaseholderSkewPct":4.5,"nonDomiciledRangesCount":0,"posture":"region-survival-closedts-domiciled-fast"}]})',
      'tgCard = TetragonRingbufSigkillRatelimitCard("tgCard", {"title":"Tetragon eBPF RingBuf Guard","param":"$tgPick","policies":[{"id":"tg-1","clusterNodeTracingPolicy":"prod-eu :: tp-priv-esc","ringbufLostEventsPerMin":0,"sigkillEnforcementsPerMin":2,"unratelimitedOverridesCount":0,"posture":"zero-ringbuf-drop-scoped-sigkill-clean"}]})',
      'drCard = ApacheDorisBeCompactionMemtableCard("drCard", {"title":"Apache Doris BE Compaction","param":"$drPick","tablets":[{"id":"dr-1","clusterDatabaseTabletGroup":"doris-prod :: dwd.events","maxTabletCompactionScore":1240,"memtableFlushQueueDepth":68,"tooManyVersionErrorsPerMin":5,"posture":"status-e-235-version-stall-or-oom-risk"}]})',
      'Stack("h75_ops_stack", [vlCard, crCard, tgCard, drCard], "Horizon 75 Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(screen.getByText('vllm-deepseek-r1 :: tp8'));
    expect(onParamChange).toHaveBeenCalled();
    await fireEvent.click(screen.getByText('Rebalance FP8'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'vllm-pagedattention-kvcache-preemption-card',
      'cockroachdb-multiregion-survival-closedts-card',
      'tetragon-ringbuf-sigkill-ratelimit-card',
      'apache-doris-be-compaction-memtable-card',
    ]);
    const leaves = parsed.spec.widgets.filter((item) => leafTypes.has(item.type));
    expect(leaves.length).toBeGreaterThanOrEqual(4);
    for (const w of leaves) {
      const codegen = renderExtendedSurfaceWidgetMarkup(w, '  ', String(w.props['title'] ?? ''));
      expect(codegen?.join('\n')).toContain(`data-surface-widget="${w.type}"`);
      expect(codegen?.join('\n')).not.toContain('<style');
      const im = summarizeH65EnterpriseWidget(w, String(w.props['title'] ?? ''));
      expect(im?.markdown.length).toBeGreaterThan(10);
      expect(im?.html).toContain('<b>');
    }

    expect(
      computeVllmPagedattentionKvcachePreemptionSummary([
        {
          id: '1',
          engineModelReplicaGroup: 'g',
          kvCacheUsagePct: 96,
          preemptionRecomputePerMin: 18,
          prefixCacheHitPct: 80,
          posture: 'preemption-recompute-thrash-or-oom-risk',
        },
      ]).preemptionRiskCount,
    ).toBe(1);
    expect(
      computeCockroachdbMultiregionSurvivalClosedtsSummary([
        {
          id: '1',
          databaseSurvivalRegionTopology: 'd',
          closedTimestampLagMs: 2000,
          crossRegionLeaseholderSkewPct: 3,
          nonDomiciledRangesCount: 0,
          posture: 'region-survival-closedts-domiciled-fast',
        },
      ]).quorumOrDomicileRiskCount,
    ).toBe(0);
    expect(
      computeTetragonRingbufSigkillRatelimitSummary([
        {
          id: '1',
          clusterNodeTracingPolicy: 'p',
          ringbufLostEventsPerMin: 25,
          sigkillEnforcementsPerMin: 5,
          unratelimitedOverridesCount: 1,
          posture: 'ringbuf-event-drop-or-sigkill-storm-risk',
        },
      ]).ringbufOrSigkillRiskCount,
    ).toBe(1);
    expect(
      computeApacheDorisBeCompactionMemtableSummary([
        {
          id: '1',
          clusterDatabaseTabletGroup: 't',
          maxTabletCompactionScore: 1200,
          memtableFlushQueueDepth: 70,
          tooManyVersionErrorsPerMin: 4,
          posture: 'status-e-235-version-stall-or-oom-risk',
        },
      ]).versionStallRiskCount,
    ).toBe(1);
  });
});
