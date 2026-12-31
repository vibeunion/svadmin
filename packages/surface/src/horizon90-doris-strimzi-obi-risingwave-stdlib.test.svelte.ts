import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeDorisComputeVaultFileCacheSummary,
  computeOtelEbpfObiCapabilityTraceSummary,
  computeRisingwaveHummockL0CompactionStallSummary,
  computeStrimziKraftNodepoolQuorumSummary,
} from './doris-strimzi-obi-risingwave-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  ROUSSEEUW_SHORTH_BREAKDOWN_POINT,
  ROUSSEEUW_SHORTH_GAUSSIAN_CONSISTENCY,
  ROUSSEEUW_SHORTH_GROSS_ERROR_SENSITIVITY,
  ROUSSEEUW_SHORTH_Z075,
  computeRousseeuwShortestHalfLocationAndScale,
  dorisComputeVaultFileCachePolicyVerdictOpenUI,
  dorisComputeVaultFileCacheVerdictOpenUI,
  otelEbpfObiCapabilityTracePolicyVerdictOpenUI,
  otelEbpfObiCapabilityTraceVerdictOpenUI,
  risingwaveHummockL0CompactionStallVerdictOpenUI,
  rousseeuwShortestHalfScaleValueOpenUI,
  strimziKraftNodepoolQuorumPolicyVerdictOpenUI,
  strimziKraftNodepoolQuorumVerdictOpenUI,
} from './openui-doris-strimzi-obi-risingwave-stdlib.js';
import { createOpenUIFunctionRegistry } from './openui-lang-v1.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-90 OpenUI 1.x Apache Doris Decoupled Vault/FileCache, CNCF Strimzi KRaft Quorum, OTel eBPF OBI & RisingWave Hummock L0 widgets (327 Rich / 318 Chat / 339 Total) + Rousseeuw Shortest Half (Shorth) stdlib (597 functions)', () => {
  it('registers 327 Rich / 318 Chat widgets and 597 unique zero-eval stdlib functions with Rousseeuw & Leroy (1988) Shortest Half invariants', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(327);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(318);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(597);
    const priorNames = new Set(ALL_EXTENDED_STDLIB_FUNCTIONS.slice(0, -8).map((f) => f.name));
    const h90Names = ALL_EXTENDED_STDLIB_FUNCTIONS.slice(-8).map((f) => f.name);
    expect(new Set(h90Names).size).toBe(8);
    expect(h90Names.every((n) => !priorNames.has(n))).toBe(true);

    expect(ROUSSEEUW_SHORTH_BREAKDOWN_POINT).toBe(0.5);
    expect(ROUSSEEUW_SHORTH_Z075).toBeCloseTo(0.6744897501960817, 12);
    expect(ROUSSEEUW_SHORTH_GAUSSIAN_CONSISTENCY).toBeCloseTo(
      1 / (2 * 0.6744897501960817),
      12,
    );
    expect(ROUSSEEUW_SHORTH_GROSS_ERROR_SENSITIVITY).toBeCloseTo(1.166387133679, 9);

    // Exact n=2 property: h = floor(2/2)+1 = 2, LSH = x2 - x1 = 6, consistentScale = 6 * 0.741301109252801
    const twoPt = computeRousseeuwShortestHalfLocationAndScale([10, 16], undefined, 6);
    expect(twoPt.halfWindowLength).toBe(2);
    expect(twoPt.shortestHalfSpan).toBe(6);
    expect(twoPt.shorthMeanLocation).toBe(13);
    expect(twoPt.gaussianConsistentShorthScale).toBeCloseTo(6 * ROUSSEEUW_SHORTH_GAUSSIAN_CONSISTENCY, 6);

    // Zero-span all-equal sample guard (minSpan === 0): ties all windows without floating tolerance drift
    const equalPt = computeRousseeuwShortestHalfLocationAndScale([7, 7, 7, 7, 7], undefined, 6);
    expect(equalPt.shortestHalfSpan).toBe(0);
    expect(equalPt.gaussianConsistentShorthScale).toBe(0);
    expect(equalPt.shorthMeanLocation).toBe(7);

    // Bioconductor genefilter::shorth tie-averaging: [0, 1, 2, 10, 11, 12] -> n=6, h=4 -> windows:
    // [0,1,2,10] span=10; [1,2,10,11] span=10; [2,10,11,12] span=10 -> 3 tied windows!
    // means = (3.25 + 6.0 + 8.75)/3 = 6.0, midpoints = (5 + 6 + 7)/3 = 6.0
    const tied = computeRousseeuwShortestHalfLocationAndScale([0, 1, 2, 10, 11, 12], undefined, 6);
    expect(tied.halfWindowLength).toBe(4);
    expect(tied.tiedShortestWindowCount).toBe(3);
    expect(tied.shortestHalfSpan).toBe(10);
    expect(tied.shorthMeanLocation).toBe(6);
    expect(tied.shorthMidpointLocation).toBe(6);

    // 50% breakdown gross-outlier exact invariance: floor(7/2)=3 contaminated outliers (42.8%) cannot alter LSH!
    // Clean core [10, 11, 12, 13] (4 observations = h for n=7) + 3 arbitrary outliers [500, 9999, 1e9]
    const shorthModOutliers = computeRousseeuwShortestHalfLocationAndScale(
      [10, 11, 12, 13, 50, 80, 120],
      undefined,
      6,
    );
    const shorthAstronomical = computeRousseeuwShortestHalfLocationAndScale(
      [10, 11, 12, 13, 999_999, 50_000_000, 1_000_000_000],
      undefined,
      6,
    );
    expect(shorthModOutliers.shortestHalfSpan).toBe(3);
    expect(shorthAstronomical.shortestHalfSpan).toBe(3);
    expect(shorthModOutliers.shorthMeanLocation).toBe(11.5);
    expect(shorthAstronomical.shorthMeanLocation).toBe(11.5);
    expect(shorthModOutliers.gaussianConsistentShorthScale).toBe(
      shorthAstronomical.gaussianConsistentShorthScale,
    );

    // Location-scale equivariance: shorthScale(3 * X + 100) == 3 * shorthScale(X)
    const baseSeries = [2, 4, 5, 7, 8, 11, 13, 15, 19];
    const scaledSeries = baseSeries.map((v) => 3 * v + 100);
    const sBase = rousseeuwShortestHalfScaleValueOpenUI(baseSeries, undefined, 6);
    const sScaled = rousseeuwShortestHalfScaleValueOpenUI(scaledSeries, undefined, 6);
    expect(sScaled).toBeCloseTo(3 * sBase, 5);

    // Object row extraction & prototype-pollution safety
    expect(
      rousseeuwShortestHalfScaleValueOpenUI(
        baseSeries.map((fdbLatencyMs) => ({ fdbLatencyMs })),
        'fdbLatencyMs',
        6,
      ),
    ).toBe(sBase);
    expect(
      rousseeuwShortestHalfScaleValueOpenUI(
        [{ a: 1 }, { a: 2 }, { a: 3 }, { a: 100 }],
        '__proto__',
      ),
    ).toBe(0);

    const widgetSvelte = readFileSync(
      resolve(HERE, 'components/DorisStrimziObiRisingwaveSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSvelte).not.toContain('<style');
    expect(widgetSvelte.split('\n').length).toBeLessThan(800);

    expect(dorisComputeVaultFileCacheVerdictOpenUI(72.4, 3.8, 2.1)).toBe(
      'VAULT-FILECACHE-FDB-HEALTHY',
    );
    expect(dorisComputeVaultFileCacheVerdictOpenUI(86.2, 8.0, 5.0)).toBe(
      'PRE-EVICT-HYSTERESIS-OR-FDB-LATENCY-WATCH',
    );
    expect(dorisComputeVaultFileCacheVerdictOpenUI(91.5, 55, 42)).toBe(
      'FILECACHE-THRASHING-OR-COLD-STORM-RISK',
    );

    expect(strimziKraftNodepoolQuorumVerdictOpenUI(14, 0, 0)).toBe(
      'KRAFT-DEDICATED-QUORUM-ISR-HEALTHY',
    );
    expect(strimziKraftNodepoolQuorumVerdictOpenUI(1800, 3, 12)).toBe(
      'COMBINED-QUORUM-STARVATION-OR-ISR-LOSS-RISK',
    );

    expect(otelEbpfObiCapabilityTraceVerdictOpenUI(0.12, 184, 98.6)).toBe(
      'LEAST-PRIV-BPF-LOW-CARDINALITY-HEALTHY',
    );
    expect(otelEbpfObiCapabilityTraceVerdictOpenUI(4.8, 25000, 45)).toBe(
      'RINGBUF-DROP-OR-ROUTE-CARDINALITY-EXPLOSION-RISK',
    );

    expect(risingwaveHummockL0CompactionStallVerdictOpenUI(18, 320, 6.4)).toBe(
      'CHANDY-LAMPORT-HUMMOCK-L0-HEALTHY',
    );
    expect(risingwaveHummockL0CompactionStallVerdictOpenUI(118, 6400, 310)).toBe(
      'L0-WRITE-STALL-128-OR-BARRIER-TIMEOUT-RISK',
    );

    expect(
      dorisComputeVaultFileCachePolicyVerdictOpenUI(
        'computeVaultProfile=prod_s3_decoupled_mow; vaultStorageType=S3; authMechanism=iam_assume_role; fdbVersion=7.1.37; fdbNodes=3; fdbStorageBackend=local_ssd; enableFileCache=true; cachePreEvictExitPct=85; cachePreEvictEnterPct=88; cacheDiskUtilPct=72; fileCacheTtlSec=86400; warmupOnScaleOut=true; uniqueKeyMowEnabled=true',
      ),
    ).toBe('DORIS-DECOUPLED-VAULT-FILECACHE-HARDENED');
    expect(dorisComputeVaultFileCachePolicyVerdictOpenUI('computeVaultProfile=__proto__')).toBe(
      'INVALID-DORIS-VAULT-CACHE-SPEC',
    );
    expect(
      strimziKraftNodepoolQuorumPolicyVerdictOpenUI(
        'clusterNodepoolProfile=payments_kraft_prod; kraftMode=enabled; poolRoleSeparation=dedicated; controllerVoterReplicas=3; brokerReplicas=6; defaultReplicationFactor=3; minInsyncReplicas=2; underReplicatedPartitions=0; cruiseControlAutoRebalance=true; drainCleanerEnabled=true',
      ),
    ).toBe('STRIMZI-KRAFT-DEDICATED-QUORUM-HARDENED');
    expect(
      otelEbpfObiCapabilityTracePolicyVerdictOpenUI(
        'ebpfAgentProfile=k8s_mesh_obi_daemonset; kernelVersion=6.6; perfEventParanoid=2; privilegedContainer=false; enforceSysCaps=true; contextPropagation=headers; routesUnmatchMode=low-cardinality; tracingMountPresent=true',
      ),
    ).toBe('OBI-LEAST-PRIV-CAP-BPF-HEADERS-HARDENED');

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(
      registry.invoke('@RousseeuwShortestHalfScaleValue', [
        [10, 11, 12, 13, 999_999, 50_000_000, 1_000_000_000],
        6,
      ]),
    ).toEqual({ ok: true, value: shorthAstronomical.gaussianConsistentShorthScale });

    expect(
      computeDorisComputeVaultFileCacheSummary([
        {
          id: 'd1',
          computeGroupVaultName: 'cg :: s3-vault',
          cacheDiskUtilPct: 92,
          fdbMetaLatencyMs: 48,
          coldReadMissPct: 40,
          posture: 'filecache-thrashing-or-cold-storm-risk',
        },
      ]).thrashingOrColdStormRiskCount,
    ).toBe(1);
    expect(
      computeStrimziKraftNodepoolQuorumSummary([
        {
          id: 's1',
          clusterNodepoolRole: 'kafka :: combined',
          quorumFetchLagMs: 1900,
          underMinIsrPartitions: 4,
          pendingRebalanceMovements: 600,
          posture: 'combined-quorum-starvation-or-isr-loss-risk',
        },
      ]).quorumStarvationOrIsrLossRiskCount,
    ).toBe(1);
    expect(
      computeOtelEbpfObiCapabilityTraceSummary([
        {
          id: 'o1',
          nodeDaemonsetKernel: 'obi :: 6.1',
          ringbufDropPct: 5.2,
          activeRouteCardinality: 20000,
          traceparentCoveragePct: 50,
          posture: 'ringbuf-drop-or-route-cardinality-explosion-risk',
        },
      ]).ringbufDropOrCardinalityRiskCount,
    ).toBe(1);
    expect(
      computeRisingwaveHummockL0CompactionStallSummary([
        {
          id: 'r1',
          databaseCompactorGroup: 'db :: s3',
          l0OverlappingSubLevels: 122,
          barrierLatencyMs: 6200,
          pendingCompactionGb: 290,
          posture: 'l0-write-stall-128-or-barrier-timeout-risk',
        },
      ]).writeStallOrBarrierRiskCount,
    ).toBe(1);
  });

  it('parses OpenUI DSL, renders interactive Horizon-90 cards, emits Svelte 5 codegen, and summarizes across 8 IM notification channels', async () => {
    const rich = createRichSurfaceCatalog();
    const dsl = [
      '$selectedDoris = ""',
      '$dorisAct = ""',
      '$selectedStrimzi = ""',
      '$selectedObi = ""',
      '$selectedRw = ""',
      'dorisCard = DorisComputeVaultFileCacheCard("dorisCard", {"title":"Doris Decoupled Vault & FileCache Monitor","param":"$selectedDoris","actionParam":"$dorisAct","actionLabel":"Warm Up Compute Group","vaultClusters":[{"id":"doris-1","computeGroupVaultName":"cg-realtime-mow :: s3-prod-vault","cacheDiskUtilPct":72.4,"fdbMetaLatencyMs":3.8,"coldReadMissPct":2.1,"posture":"vault-filecache-fdb-healthy"}]})',
      'strimziCard = StrimziKraftNodepoolQuorumCard("strimziCard", {"title":"Strimzi KRaft Quorum & ISR Monitor","param":"$selectedStrimzi","nodepools":[{"id":"strimzi-1","clusterNodepoolRole":"payments-kafka :: controller(3v)+broker(6b)","quorumFetchLagMs":14,"underMinIsrPartitions":0,"pendingRebalanceMovements":0,"posture":"kraft-dedicated-quorum-isr-healthy"}]})',
      'obiCard = OtelEbpfObiCapabilityTraceCard("obiCard", {"title":"OTel eBPF OBI Capability & Trace Monitor","param":"$selectedObi","collectors":[{"id":"obi-1","nodeDaemonsetKernel":"obi-az1 :: kernel-6.6 (CAP_BPF)","ringbufDropPct":0.12,"activeRouteCardinality":184,"traceparentCoveragePct":98.6,"posture":"least-priv-bpf-low-cardinality-healthy"}]})',
      'rwCard = RisingwaveHummockL0CompactionStallCard("rwCard", {"title":"RisingWave Barrier & Hummock L0 Monitor","param":"$selectedRw","databases":[{"id":"rw-1","databaseCompactorGroup":"risk_realtime_db :: hummock-s3-cg1","l0OverlappingSubLevels":18,"barrierLatencyMs":320,"pendingCompactionGb":6.4,"posture":"chandy-lamport-hummock-l0-healthy"}]})',
      'Stack("h90_ops_stack", [dorisCard, strimziCard, obiCard, rwCard], "Horizon 90 Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(dsl, {
      catalog: rich,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog: rich,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(screen.getByText('cg-realtime-mow :: s3-prod-vault'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Warm Up Compute Group'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'doris-compute-vault-file-cache-card',
      'strimzi-kraft-nodepool-quorum-card',
      'otel-ebpf-obi-capability-trace-card',
      'risingwave-hummock-l0-compaction-stall-card',
    ]);
    const matched = parsed.spec.widgets.filter((it) => leafTypes.has(it.type));
    expect(matched.length).toBe(4);
    for (const w of matched) {
      const codeLines = renderExtendedSurfaceWidgetMarkup(w, '  ', String(w.props['title'] ?? w.type));
      expect(codeLines?.join('\n')).toContain(`data-surface-widget="${w.type}"`);
      expect(codeLines?.join('\n')).not.toContain('<style');
      const channelLine = summarizeH65EnterpriseWidget(w, String(w.props['title'] ?? w.type));
      expect(channelLine?.markdown).toContain(String(w.props['title']));
      expect(channelLine?.html).toContain('<b>');
    }
  });
});
