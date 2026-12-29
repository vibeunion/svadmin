import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeFeastOnlineFeatureStoreFreshnessDriftSummary,
  computeKueueClusterqueueGpuCohortPreemptionSummary,
  computeLmcacheDisaggregatedKvOffloadTransferSummary,
  computeTurbopufferObjectStorageAnnCacheTemperatureSummary,
} from './kueue-lmcache-turbopuffer-feast-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  ciliumGatewayMtlsExtAuthzPolicyVerdictOpenUI,
  clickhouseTieredTtlZeroCopyPolicyVerdictOpenUI,
  feastFeatureFreshnessDriftVerdictOpenUI,
  kueueClusterQueueGpuPolicyVerdictOpenUI,
  kueueGpuCohortPreemptionVerdictOpenUI,
  lmcacheKvOffloadTransferVerdictOpenUI,
  theilSenSlopeEstimatorValueOpenUI,
  turbopufferAnnCacheTempVerdictOpenUI,
} from './openui-kueue-lmcache-turbopuffer-feast-stdlib.js';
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

describe('Horizon-79 OpenUI 283-Rich / 274-Chat dual-surface widgets & 509-function zero-eval Theil-Sen stdlib', () => {
  it('registers 283 rich widgets, 274 chat widgets, and 509 zero-eval stdlib functions including Theil-Sen (1950/1968) nonparametric slope estimator', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(283);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(274);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(509);

    expect(kueueGpuCohortPreemptionVerdictOpenUI(34, 45, 0.5)).toBe(
      'KUEUE-TAS-GANG-SCHEDULED-FAIRSHARE-BALANCED',
    );
    expect(kueueGpuCohortPreemptionVerdictOpenUI(72, 240, 6.0)).toBe(
      'COHORT-BORROWING-STRETCH-OR-GANG-WAIT-WATCH',
    );
    expect(kueueGpuCohortPreemptionVerdictOpenUI(94, 850, 22.0)).toBe(
      'COHORT-STARVATION-OR-TAS-GANG-TIMEOUT-RISK',
    );

    expect(lmcacheKvOffloadTransferVerdictOpenUI(312.4, 84.5, 9.2)).toBe(
      'LMCACHE-RDMA-KV-OFFLOAD-SATURATED-PREFIX-WARM',
    );
    expect(lmcacheKvOffloadTransferVerdictOpenUI(98.0, 58.0, 31.0)).toBe(
      'PCIE-OFFLOAD-BACKPRESSURE-OR-PREFIX-MISS-WATCH',
    );
    expect(lmcacheKvOffloadTransferVerdictOpenUI(24.0, 22.0, 125.0)).toBe(
      'DECODE-KV-STALL-OR-RDMA-TRANSFER-DROP-RISK',
    );

    expect(turbopufferAnnCacheTempVerdictOpenUI(97.2, 28.4, 2400)).toBe(
      'TURBOPUFFER-NVME-CENTROID-CACHE-HOT-LOW-TAIL',
    );
    expect(turbopufferAnnCacheTempVerdictOpenUI(82.0, 145.0, 32000)).toBe(
      'WARM-TIER-EVICTION-OR-WAL-TAIL-SCAN-WATCH',
    );
    expect(turbopufferAnnCacheTempVerdictOpenUI(48.0, 460.0, 180000)).toBe(
      'COLD-OBJECT-FETCH-SPIKE-OR-UNINDEXED-WAL-RISK',
    );

    expect(feastFeatureFreshnessDriftVerdictOpenUI(18, 0.04, 3.1)).toBe(
      'FEAST-ONLINE-STORE-FRESH-PSI-STABLE-LOW-P99',
    );
    expect(feastFeatureFreshnessDriftVerdictOpenUI(240, 0.14, 24.0)).toBe(
      'MATERIALIZATION-LAG-OR-MODERATE-PSI-DRIFT-WATCH',
    );
    expect(feastFeatureFreshnessDriftVerdictOpenUI(1200, 0.38, 110.0)).toBe(
      'STALE-ONLINE-FEATURES-OR-SEVERE-PSI-SKEW-RISK',
    );

    expect(
      clickhouseTieredTtlZeroCopyPolicyVerdictOpenUI(
        'clusterStoragePolicy=ch-otel-nvme-s3-prod; engineFamily=replicated_mergetree; hotNvmeMoveFactor=0.15; keeperSessionTimeoutMs=30000; maxBackgroundMerges=16; allowRemoteFsZeroCopyReplication=false; enforceTenantRowPolicy=true',
      ),
    ).toBe('CLICKHOUSE-TIERED-TTL-POLICY-HARDENED');
    expect(
      ciliumGatewayMtlsExtAuthzPolicyVerdictOpenUI(
        'gatewayListenerProfile=cilium-gw-ai-ingress-prod; clientTlsMode=strict_spiffe_mtls; extAuthzTimeoutMs=250; maxHttp2RapidResetPerMin=120; failureModeAllow=false; sanitizeXfccHeader=true',
      ),
    ).toBe('CILIUM-GATEWAY-MTLS-EXTAUTHZ-HARDENED');
    expect(
      kueueClusterQueueGpuPolicyVerdictOpenUI(
        'clusterQueueCohort=kueue-h200-training-prod; reclaimWithinCohort=LowerPriority; maxBorrowingLimitPct=40; waitForPodsReadyTimeoutSec=300; fairSharingWeight=100; requireTopologyAwareTasDomain=true',
      ),
    ).toBe('KUEUE-GPU-COHORT-POLICY-HARDENED');

    // Theil (1950) & Sen (1968): linear trend y = 10 + 3*t with one huge gross outlier at index 4 -> exact median pairwise slope = 3
    expect(theilSenSlopeEstimatorValueOpenUI([10, 13, 16, 19, 9999, 25, 28], undefined, 1, 4)).toBe(
      3,
    );
    expect(
      theilSenSlopeEstimatorValueOpenUI(
        [{ ms: 20 }, { ms: 25 }, { ms: 30 }, { ms: 35 }, { ms: 40 }],
        'ms',
        0.5,
        2,
      ),
    ).toBe(10);
    expect(theilSenSlopeEstimatorValueOpenUI([{ x: 10 }, { x: 20 }], '__proto__')).toBe(0);

    const fnReg = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(fnReg.has('@TheilSenSlopeEstimatorValue')).toBe(true);
    expect(
      readFileSync(
        resolve(HERE, './components/KueueLmcacheTurbopufferFeastSurfaceWidget.svelte'),
        'utf8',
      ),
    ).not.toContain('<style');
  });

  it('parses, renders, emits reactive $param bindings, compiles zero-<style> Svelte 5 codegen, and formats 8-channel IM summaries', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selKq = ""',
      '$actKq = ""',
      '$selLm = ""',
      '$selTp = ""',
      '$selFs = ""',
      'kqCard = KueueClusterqueueGpuCohortPreemptionCard("kqCard", {"title":"Kueue GPU Cohort","param":"$selKq","actionLabel":"Rebalance Cohort","actionParam":"$actKq","queues":[{"id":"q1","cohortClusterQueueFlavor":"ai-train :: cq-llm/h200","borrowedQuotaUtilizationPct":34,"pendingGangWaitSec":45,"preemptionEvictionsPerMin":0.5,"posture":"tas-gang-scheduled-fairshare-balanced"}]})',
      'lmCard = LmcacheDisaggregatedKvOffloadTransferCard("lmCard", {"title":"LMCache RDMA KV","param":"$selLm","channels":[{"id":"l1","prefillDecodePoolChannel":"pd-deepseek :: rocev2-0","rdmaTransferBandwidthGbps":312.4,"remoteKvPrefixHitPct":84.5,"decodeTransferStallP99Ms":9.2,"posture":"rdma-kv-offload-saturated-prefix-hit-warm"}]})',
      'tpCard = TurbopufferObjectStorageAnnCacheTemperatureCard("tpCard", {"title":"Turbopuffer ANN Cache","param":"$selTp","namespaces":[{"id":"t1","namespaceRegionStorageBucket":"rag-prod :: ap-se-1/s3-express","nvmeCentroidCacheHitPct":97.2,"coldObjectQueryP99Ms":28.4,"unindexedWalTailRows":2400,"posture":"nvme-centroid-cache-hot-low-tail-latency"}]})',
      'fsCard = FeastOnlineFeatureStoreFreshnessDriftCard("fsCard", {"title":"Feast Feature Drift","param":"$selFs","featureViews":[{"id":"f1","projectFeatureViewOnlineStore":"fraud-rt :: fv_velocity/valkey","materializationFreshnessLagSec":18,"populationStabilityPsiScore":0.04,"entityReadP99Ms":3.1,"posture":"online-store-fresh-psi-stable-low-p99"}]})',
      'Stack("h79_ops_stack", [kqCard, lmCard, tpCard, fsCard], "Horizon 79 Ops", "column")',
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

    await fireEvent.click(screen.getByText('ai-train :: cq-llm/h200'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Rebalance Cohort'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'kueue-clusterqueue-gpu-cohort-preemption-card',
      'lmcache-disaggregated-kv-offload-transfer-card',
      'turbopuffer-object-storage-ann-cache-temperature-card',
      'feast-online-feature-store-freshness-drift-card',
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
      computeKueueClusterqueueGpuCohortPreemptionSummary([
        {
          id: 'q1',
          cohortClusterQueueFlavor: 'ai-train :: cq-llm/h200',
          borrowedQuotaUtilizationPct: 34,
          pendingGangWaitSec: 45,
          preemptionEvictionsPerMin: 0.5,
          posture: 'tas-gang-scheduled-fairshare-balanced',
        },
      ]).queueCount,
    ).toBe(1);
    expect(
      computeLmcacheDisaggregatedKvOffloadTransferSummary([
        {
          id: 'l1',
          prefillDecodePoolChannel: 'pd-deepseek :: rocev2-0',
          rdmaTransferBandwidthGbps: 312.4,
          remoteKvPrefixHitPct: 84.5,
          decodeTransferStallP99Ms: 9.2,
          posture: 'rdma-kv-offload-saturated-prefix-hit-warm',
        },
      ]).channelCount,
    ).toBe(1);
    expect(
      computeTurbopufferObjectStorageAnnCacheTemperatureSummary([
        {
          id: 't1',
          namespaceRegionStorageBucket: 'rag-prod :: ap-se-1/s3-express',
          nvmeCentroidCacheHitPct: 97.2,
          coldObjectQueryP99Ms: 28.4,
          unindexedWalTailRows: 2400,
          posture: 'nvme-centroid-cache-hot-low-tail-latency',
        },
      ]).namespaceCount,
    ).toBe(1);
    expect(
      computeFeastOnlineFeatureStoreFreshnessDriftSummary([
        {
          id: 'f1',
          projectFeatureViewOnlineStore: 'fraud-rt :: fv_velocity/valkey',
          materializationFreshnessLagSec: 18,
          populationStabilityPsiScore: 0.04,
          entityReadP99Ms: 3.1,
          posture: 'online-store-fresh-psi-stable-low-p99',
        },
      ]).featureViewCount,
    ).toBe(1);
  });
});
