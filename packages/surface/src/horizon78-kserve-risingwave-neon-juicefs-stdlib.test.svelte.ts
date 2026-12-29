import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeJuicefsMetadataTikvBlockCacheSummary,
  computeKserveInferenceGraphCanaryGpuSummary,
  computeNeonPageserverWalSafekeeperLagSummary,
  computeRisingwaveStreamingBarrierStateLagSummary,
} from './kserve-risingwave-neon-juicefs-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  bickelLehmannTrimmedMeanValueOpenUI,
  juicefsMetaBlockCacheVerdictOpenUI,
  kserveCanaryGpuVerdictOpenUI,
  milvusKnowhereCompactionPolicyVerdictOpenUI,
  natsJetstreamRaftPolicyVerdictOpenUI,
  neonPageserverWalLagVerdictOpenUI,
  risingwaveBarrierHummockVerdictOpenUI,
  sglangRadixSchedulePolicyVerdictOpenUI,
} from './openui-kserve-risingwave-neon-juicefs-stdlib.js';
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

describe('Horizon-78 OpenUI 279-Rich / 270-Chat dual-surface widgets & 501-function zero-eval stdlib milestone', () => {
  it('registers 279 rich widgets, 270 chat widgets, and 501 zero-eval stdlib functions including Bickel-Lehmann (1975) continuous symmetric trimmed mean', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(279);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(270);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(501);

    expect(kserveCanaryGpuVerdictOpenUI(20, 62.5, 0.1)).toBe(
      'KSERVE-CANARY-SLO-WITHIN-BUDGET-HEALTHY',
    );
    expect(kserveCanaryGpuVerdictOpenUI(25, 81.0, 0.6)).toBe(
      'CANARY-QUEUE-SATURATION-OR-LATENCY-WATCH',
    );
    expect(kserveCanaryGpuVerdictOpenUI(50, 94.2, 3.1)).toBe(
      'CANARY-ERROR-SPIKE-OR-COLD-START-STALL-RISK',
    );

    expect(risingwaveBarrierHummockVerdictOpenUI(850, 5, 6.2)).toBe(
      'RISINGWAVE-BARRIER-ALIGNED-HUMMOCK-COMPACTED-HEALTHY',
    );
    expect(risingwaveBarrierHummockVerdictOpenUI(3400, 14, 18.0)).toBe(
      'BACKPRESSURE-BARRIER-STRETCH-OR-CACHE-MISS-WATCH',
    );
    expect(risingwaveBarrierHummockVerdictOpenUI(12500, 28, 51.0)).toBe(
      'BARRIER-CHECKPOINT-STALL-OR-L0-WRITE-STOP-RISK',
    );

    expect(neonPageserverWalLagVerdictOpenUI(32, 4, 9.5)).toBe(
      'NEON-QUORUM-WAL-REPLAYED-L0-COMPACTED-FAST',
    );
    expect(neonPageserverWalLagVerdictOpenUI(180, 16, 42.0)).toBe(
      'WAL-INGEST-BACKLOG-OR-COLD-LAYER-FETCH-WATCH',
    );
    expect(neonPageserverWalLagVerdictOpenUI(640, 36, 155.0)).toBe(
      'GETPAGE-TIMEOUT-OR-SAFEKEEPER-QUORUM-LAG-RISK',
    );

    expect(juicefsMetaBlockCacheVerdictOpenUI(4.2, 18.0, 96.4)).toBe(
      'JUICEFS-TIKV-META-FAST-NVME-CACHE-WARM',
    );
    expect(juicefsMetaBlockCacheVerdictOpenUI(19.0, 64.0, 78.0)).toBe(
      'STAGING-FLUSH-BACKLOG-OR-CACHE-CHURN-WATCH',
    );
    expect(juicefsMetaBlockCacheVerdictOpenUI(58.0, 91.0, 42.0)).toBe(
      'META-TXN-STALL-OR-UNFLUSHED-WRITEBACK-RISK',
    );

    expect(
      sglangRadixSchedulePolicyVerdictOpenUI(
        'runtimeProfile=sglang-deepseek-r1-tp8-prod; schedulePolicy=lpm; memFractionStatic=0.84; chunkedPrefillSize=8192; scheduleConservativeness=1.0; disableRadixCache=false; enforceTenantCacheNamespace=true',
      ),
    ).toBe('SGLANG-RADIX-POLICY-HARDENED');
    expect(
      milvusKnowhereCompactionPolicyVerdictOpenUI(
        'collectionIndexProfile=milvus-rag-embeddings-prod; knowhereIndexType=diskann; maxSegmentSizeMb=1024; searchListSize=128; mmapEnabled=true; compactionL0TriggerCount=8; enforcePartitionKeyIsolation=true',
      ),
    ).toBe('MILVUS-KNOWHERE-POLICY-HARDENED');
    expect(
      natsJetstreamRaftPolicyVerdictOpenUI(
        'streamProfile=js-orders-ledger-prod; storageBackend=file; raftReplicas=3; ackPolicy=explicit; dedupWindowSec=120; maxAckPending=2048; enforcePlacementDomainAntiAffinity=true',
      ),
    ).toBe('JETSTREAM-RAFT-POLICY-HARDENED');

    // Bickel & Lehmann (1975): [1, 10, 12, 14, 1000] with alpha=0.2 (g=1, r=0) -> (10+12+14)/3 = 12
    expect(bickelLehmannTrimmedMeanValueOpenUI([1, 10, 12, 14, 1000], undefined, 0.2, 4)).toBe(12);
    // Continuous fractional boundary alpha=0.1 on n=5 (alpha*n = 0.5 -> g=0, r=0.5, denom=4):
    // ((1 - 0.5)*(10 + 50) + (20 + 30 + 40)) / 4 = (30 + 90) / 4 = 30
    expect(bickelLehmannTrimmedMeanValueOpenUI([10, 20, 30, 40, 50], undefined, 0.1, 4)).toBe(30);
    expect(
      bickelLehmannTrimmedMeanValueOpenUI(
        [{ p99: 1 }, { p99: 20 }, { p99: 22 }, { p99: 24 }, { p99: 999 }],
        'p99',
        0.2,
        2,
      ),
    ).toBe(22);
    expect(bickelLehmannTrimmedMeanValueOpenUI([{ x: 10 }], '__proto__')).toBe(0);

    const fnReg = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(fnReg.has('@BickelLehmannTrimmedMeanValue')).toBe(true);
    expect(
      readFileSync(
        resolve(HERE, './components/KserveRisingwaveNeonJuicefsSurfaceWidget.svelte'),
        'utf8',
      ),
    ).not.toContain('<style');
  });

  it('parses, renders, emits reactive $param bindings, compiles zero-<style> Svelte 5 codegen, and formats 8-channel IM summaries', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selKs = ""',
      '$actKs = ""',
      '$selRw = ""',
      '$selNe = ""',
      '$selJf = ""',
      'ksCard = KserveInferenceGraphCanaryGpuCard("ksCard", {"title":"KServe Canary","param":"$selKs","actionLabel":"Rollback Canary","actionParam":"$actKs","services":[{"id":"k1","namespaceIsvcCanaryRoute":"ai-prod :: deepseek-r1-v2","canaryTrafficWeightPct":20,"gpuKvQueueSaturationPct":62.5,"fallbackErrorRatePct":0.1,"posture":"canary-slo-within-budget-healthy"}]})',
      'rwCard = RisingwaveStreamingBarrierStateLagCard("rwCard", {"title":"RisingWave Barrier","param":"$selRw","pipelines":[{"id":"r1","clusterMvFragmentGroup":"rw-prod :: mv_realtime_risk","barrierIntervalLagMs":850,"hummockL0SublevelCount":5,"stateCacheMissPct":6.2,"posture":"barrier-aligned-hummock-compacted-healthy"}]})',
      'neCard = NeonPageserverWalSafekeeperLagCard("neCard", {"title":"Neon Pageserver","param":"$selNe","timelines":[{"id":"n1","projectBranchTimelineShard":"neon-prod :: main/0000","safekeeperWalReplayLagMb":32,"l0ImageLayerPendingCount":4,"getpageP99LatencyMs":9.5,"posture":"quorum-wal-replayed-l0-compacted-fast"}]})',
      'jfCard = JuicefsMetadataTikvBlockCacheCard("jfCard", {"title":"JuiceFS TiKV Cache","param":"$selJf","volumes":[{"id":"j1","volumeMetaEngineMountGroup":"jfs-lake :: tikv-nvme-01","metaTxnP99LatencyMs":4.2,"stagingDirtyCachePct":18,"blockCacheHitPct":96.4,"posture":"tikv-meta-fast-nvme-cache-warm"}]})',
      'Stack("h78_ops_stack", [ksCard, rwCard, neCard, jfCard], "Horizon 78 Ops", "column")',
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

    await fireEvent.click(screen.getByText('ai-prod :: deepseek-r1-v2'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Rollback Canary'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'kserve-inference-graph-canary-gpu-card',
      'risingwave-streaming-barrier-state-lag-card',
      'neon-pageserver-wal-safekeeper-lag-card',
      'juicefs-metadata-tikv-block-cache-card',
    ]);
    for (const w of parsed.spec.widgets.filter((it) => leafTypes.has(it.type))) {
      const cg = renderExtendedSurfaceWidgetMarkup(w, '  ', String(w.props['title'] ?? ''));
      expect(cg).not.toBeNull();
      expect((cg ?? []).join('\n')).not.toContain('<style');

      const ch = summarizeH65EnterpriseWidget(w, String(w.props['title'] ?? ''));
      expect(ch).not.toBeNull();
      expect(ch?.markdown).toContain(String(w.props['title'] ?? ''));
    }

    expect(
      computeKserveInferenceGraphCanaryGpuSummary([
        {
          id: 'k1',
          namespaceIsvcCanaryRoute: 'ai-prod :: deepseek-r1-v2',
          canaryTrafficWeightPct: 20,
          gpuKvQueueSaturationPct: 62.5,
          fallbackErrorRatePct: 0.1,
          posture: 'canary-slo-within-budget-healthy',
        },
      ]).serviceCount,
    ).toBe(1);
    expect(
      computeRisingwaveStreamingBarrierStateLagSummary([
        {
          id: 'r1',
          clusterMvFragmentGroup: 'rw-prod :: mv_realtime_risk',
          barrierIntervalLagMs: 850,
          hummockL0SublevelCount: 5,
          stateCacheMissPct: 6.2,
          posture: 'barrier-aligned-hummock-compacted-healthy',
        },
      ]).pipelineCount,
    ).toBe(1);
    expect(
      computeNeonPageserverWalSafekeeperLagSummary([
        {
          id: 'n1',
          projectBranchTimelineShard: 'neon-prod :: main/0000',
          safekeeperWalReplayLagMb: 32,
          l0ImageLayerPendingCount: 4,
          getpageP99LatencyMs: 9.5,
          posture: 'quorum-wal-replayed-l0-compacted-fast',
        },
      ]).timelineCount,
    ).toBe(1);
    expect(
      computeJuicefsMetadataTikvBlockCacheSummary([
        {
          id: 'j1',
          volumeMetaEngineMountGroup: 'jfs-lake :: tikv-nvme-01',
          metaTxnP99LatencyMs: 4.2,
          stagingDirtyCachePct: 18,
          blockCacheHitPct: 96.4,
          posture: 'tikv-meta-fast-nvme-cache-warm',
        },
      ]).volumeCount,
    ).toBe(1);
  });
});
