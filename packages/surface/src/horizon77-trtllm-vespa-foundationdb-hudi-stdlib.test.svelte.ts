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
  apacheHudiMorCompactionVerdictOpenUI,
  foundationdbQuorumTlogPolicyVerdictOpenUI,
  foundationdbRatekeeperTlogVerdictOpenUI,
  hodgesLehmannLocationValueOpenUI,
  tensorrtLlmEnginePolicyVerdictOpenUI,
  tensorrtLlmInflightKvcacheVerdictOpenUI,
  vespaProtonFeedBlockVerdictOpenUI,
  vespaRankProtonPolicyVerdictOpenUI,
} from './openui-trtllm-vespa-foundationdb-hudi-stdlib.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import {
  computeApacheHudiMorCompactionRliSummary,
  computeFoundationdbRatekeeperTlogLagSummary,
  computeTensorrtLlmInflightKvcacheBatchSummary,
  computeVespaProtonHnswFeedBlockSummary,
} from './trtllm-vespa-foundationdb-hudi-definitions.js';
import type { SurfacePolicy } from './types.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-77 OpenUI 275-Rich / 266-Chat dual-surface widgets & 493-function zero-eval stdlib', () => {
  it('registers 275 rich widgets, 266 chat widgets, and 493 zero-eval stdlib functions including Hodges-Lehmann (1963) Walsh-average location', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(275);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(266);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(493);

    expect(tensorrtLlmInflightKvcacheVerdictOpenUI(76.4, 0, 148)).toBe(
      'TRTLLM-FP8-INFLIGHT-BATCH-ZERO-EVICT-FAST',
    );
    expect(tensorrtLlmInflightKvcacheVerdictOpenUI(87.0, 2, 340)).toBe(
      'CHUNKED-CONTEXT-STALL-OR-KV-EVICTION-WATCH',
    );
    expect(tensorrtLlmInflightKvcacheVerdictOpenUI(96.5, 22, 2100)).toBe(
      'KVCACHE-OOM-REJECT-OR-LORA-ISOLATION-RISK',
    );

    expect(vespaProtonFeedBlockVerdictOpenUI(68.5, 61.2, 0)).toBe(
      'VESPA-HYBRID-HNSW-PROTON-HEADROOM-HEALTHY',
    );
    expect(vespaProtonFeedBlockVerdictOpenUI(81.0, 74.0, 0)).toBe(
      'PROTON-FLUSH-PRESSURE-OR-ANN-OVERSCAN-WATCH',
    );
    expect(vespaProtonFeedBlockVerdictOpenUI(91.2, 89.4, 14)).toBe(
      'PROTON-FEED-BLOCKED-OR-UNFILTERED-ANN-RISK',
    );

    expect(foundationdbRatekeeperTlogVerdictOpenUI(140, 0, 910)).toBe(
      'FDB-REDWOOD-QUORUM-MVCC-WINDOW-HEALTHY',
    );
    expect(foundationdbRatekeeperTlogVerdictOpenUI(780, 32, 2700)).toBe(
      'RATEKEEPER-THROTTLE-OR-TLOG-SPILL-WATCH',
    );
    expect(foundationdbRatekeeperTlogVerdictOpenUI(1920, 1200, 4650)).toBe(
      'MVCC-5S-FREEZE-OR-COORDINATOR-QUORUM-RISK',
    );

    expect(apacheHudiMorCompactionVerdictOpenUI(3, 14.5, 0)).toBe(
      'HUDI-MOR-COMPACTED-RLI-METADATA-SYNCED',
    );
    expect(apacheHudiMorCompactionVerdictOpenUI(10, 36.0, 2)).toBe(
      'DELTA-LOG-AMPLIFICATION-OR-CLEAN-LAG-WATCH',
    );
    expect(apacheHudiMorCompactionVerdictOpenUI(26, 72.0, 7)).toBe(
      'UNCOMPACTED-LOG-EXPLOSION-OR-RLI-DESYNC-RISK',
    );

    expect(
      tensorrtLlmEnginePolicyVerdictOpenUI(
        'engineProfile=trtllm-llama3-70b-tp4-prod; kvCacheQuantMode=fp8_e4m3; maxNumTokens=16384; kvCacheFreeGpuMemFraction=0.85; schedulerPolicy=guaranteed_no_evict; enableChunkedContext=true; enforceLoraCacheIsolation=true',
      ),
    ).toBe('TRTLLM-ENGINE-POLICY-HARDENED');
    expect(
      vespaRankProtonPolicyVerdictOpenUI(
        'schemaRankProfile=hybrid_bm25_colbert_prod; tensorCellPrecision=bfloat16; hnswMaxLinksPerNode=16; resourceDiskLimitFraction=0.75; resourceMemoryLimitFraction=0.80; matchingMaxHitsPerNode=1000; enforceTenantAttributeFilterFirst=true',
      ),
    ).toBe('VESPA-PROTON-POLICY-HARDENED');
    expect(
      foundationdbQuorumTlogPolicyVerdictOpenUI(
        'clusterRedundancyProfile=fdb-core-meta-prod; redundancyMode=three_data_hall; storageEngine=ssd_redwood_1; coordinatorsCount=5; tlogSpillPolicy=reference_spill_v2; maxStorageQueueLagMb=512; enforceFiveSecondMvccRatekeeper=true',
      ),
    ).toBe('FDB-QUORUM-POLICY-HARDENED');

    // Hodges-Lehmann (1963): series [1, 2, 4, 7, 100] resists the outlier 100!
    // Walsh averages: (1,1)=1, (1,2)=1.5, (1,4)=2.5, (1,7)=4, (1,100)=50.5,
    // (2,2)=2, (2,4)=3, (2,7)=4.5, (2,100)=51, (4,4)=4, (4,7)=5.5, (4,100)=52,
    // (7,7)=7, (7,100)=53.5, (100,100)=100 -> 15 values sorted:
    // [1, 1.5, 2, 2.5, 3, 4, 4, 4.5, 5.5, 7, 50.5, 51, 52, 53.5, 100] -> median (8th) = 4.5
    expect(hodgesLehmannLocationValueOpenUI([1, 2, 4, 7, 100], undefined, 2)).toBe(4.5);
    expect(
      hodgesLehmannLocationValueOpenUI([{ lat: 10 }, { lat: 20 }, { lat: 30 }], 'lat', 2),
    ).toBe(20);
    expect(hodgesLehmannLocationValueOpenUI([{ x: 10 }], '__proto__')).toBe(0);

    const fnReg = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(fnReg.has('@HodgesLehmannLocationValue')).toBe(true);
    expect(
      readFileSync(
        resolve(HERE, './components/TrtllmVespaFoundationdbHudiSurfaceWidget.svelte'),
        'utf8',
      ),
    ).not.toContain('<style');
  });

  it('parses, renders, emits reactive $param bindings, compiles zero-<style> Svelte 5 codegen, and formats 8-channel IM summaries', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selTrt = ""',
      '$actTrt = ""',
      '$selVsp = ""',
      '$selFdb = ""',
      '$selHudi = ""',
      'trtCard = TensorrtLlmInflightKvcacheBatchCard("trtCard", {"title":"TRT-LLM Engines","param":"$selTrt","actionLabel":"Rebalance KV","actionParam":"$actTrt","engines":[{"id":"t1","clusterEngineTpGroup":"trtllm-prod :: llama3-70b","kvCacheUsedPct":76.4,"inflightEvictedReqsPerMin":0,"ttftP99Ms":148,"posture":"fp8-inflight-batch-zero-evict-fast"}]})',
      'vspCard = VespaProtonHnswFeedBlockCard("vspCard", {"title":"Vespa Proton","param":"$selVsp","clusters":[{"id":"v1","clusterContentSchemaGroup":"vespa-prod :: rag_docs","protonMemoryUsedPct":68.5,"protonDiskUsedPct":61.2,"feedBlockedOpsPerMin":0,"posture":"hybrid-hnsw-proton-headroom-healthy"}]})',
      'fdbCard = FoundationdbRatekeeperTlogLagCard("fdbCard", {"title":"FoundationDB Quorum","param":"$selFdb","clusters":[{"id":"f1","clusterHallStorageGroup":"fdb-prod :: 3-hall","storageQueueLagMb":142,"tlogSpillBytesMb":0,"worstMvccWindowAgeMs":920,"posture":"redwood-quorum-mvcc-window-healthy"}]})',
      'hudiCard = ApacheHudiMorCompactionRliCard("hudiCard", {"title":"Hudi MOR Tables","param":"$selHudi","tables":[{"id":"h1","catalogDatabaseHudiTable":"lake_prod.pay.events_mor","pendingCompactionCommits":3,"deltaLogToBaseRatioPct":14.5,"rliMetadataLagCommits":0,"posture":"mor-delta-compacted-rli-metadata-synced"}]})',
      'Stack("h77_ops_stack", [trtCard, vspCard, fdbCard, hudiCard], "Horizon 77 Ops", "column")',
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

    await fireEvent.click(screen.getByText('trtllm-prod :: llama3-70b'));
    expect(onParamChange).toHaveBeenCalled();
    await fireEvent.click(screen.getByText('Rebalance KV'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'tensorrt-llm-inflight-kvcache-batch-card',
      'vespa-proton-hnsw-feed-block-card',
      'foundationdb-ratekeeper-tlog-lag-card',
      'apache-hudi-mor-compaction-rli-card',
    ]);
    for (const w of parsed.spec.widgets.filter((it) => leafTypes.has(it.type))) {
      const codegen = renderExtendedSurfaceWidgetMarkup(w, '  ', String(w.props['title'] ?? ''));
      expect(codegen).not.toBeNull();
      expect((codegen ?? []).join('\n')).not.toContain('<style');
      const im = summarizeH65EnterpriseWidget(w, String(w.props['title'] ?? ''));
      expect(im).not.toBeNull();
      expect(im?.markdown).toContain(String(w.props['title'] ?? ''));
    }

    expect(
      computeTensorrtLlmInflightKvcacheBatchSummary([
        {
          id: 't1',
          clusterEngineTpGroup: 'trtllm-prod',
          kvCacheUsedPct: 95,
          inflightEvictedReqsPerMin: 20,
          ttftP99Ms: 1900,
          posture: 'kvcache-oom-reject-or-lora-isolation-risk',
        },
      ]).oomOrEvictionRiskCount,
    ).toBe(1);
    expect(
      computeVespaProtonHnswFeedBlockSummary([
        {
          id: 'v1',
          clusterContentSchemaGroup: 'vespa-prod',
          protonMemoryUsedPct: 91,
          protonDiskUsedPct: 89,
          feedBlockedOpsPerMin: 8,
          posture: 'proton-feed-blocked-or-unfiltered-ann-risk',
        },
      ]).feedBlockedOrAnnRiskCount,
    ).toBe(1);
    expect(
      computeFoundationdbRatekeeperTlogLagSummary([
        {
          id: 'f1',
          clusterHallStorageGroup: 'fdb-prod',
          storageQueueLagMb: 1800,
          tlogSpillBytesMb: 512,
          worstMvccWindowAgeMs: 4500,
          posture: 'mvcc-5s-freeze-or-coordinator-quorum-risk',
        },
      ]).mvccFreezeOrQuorumRiskCount,
    ).toBe(1);
    expect(
      computeApacheHudiMorCompactionRliSummary([
        {
          id: 'h1',
          catalogDatabaseHudiTable: 'lake.pay.mor',
          pendingCompactionCommits: 24,
          deltaLogToBaseRatioPct: 70,
          rliMetadataLagCommits: 6,
          posture: 'uncompacted-log-explosion-or-rli-desync-risk',
        },
      ]).compactionOrRliRiskCount,
    ).toBe(1);
  });
});
