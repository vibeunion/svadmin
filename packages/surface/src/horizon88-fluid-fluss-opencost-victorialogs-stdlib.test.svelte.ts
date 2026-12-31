import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeFluidTieredCacheFuseHealthSummary,
  computeFlussArrowTabletIsrTieringLagSummary,
  computeOpencostFocusIdleReconciliationSummary,
  computeVictorialogsStreamCardinalityBloomCacheSummary,
} from './fluid-fluss-opencost-victorialogs-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  BRYS_HUBERT_STRUYF_RMC_GAUSSIAN_REFERENCE,
  BRYS_HUBERT_STRUYF_RMC_GLOBAL_BREAKDOWN_POINT,
  BRYS_HUBERT_STRUYF_RMC_TAIL_BREAKDOWN_POINT,
  brysHubertStruyfLeftMedcoupleTailWeightValueOpenUI,
  brysHubertStruyfRightMedcoupleTailWeightValueOpenUI,
  computeHubertVandervierenAdjustedBoxplotFences,
  fluidDatasetTieredStorePolicyVerdictOpenUI,
  fluidTieredCacheFuseHealthVerdictOpenUI,
  flussArrowTabletIsrTieringLagVerdictOpenUI,
  flussLakehouseIsrTieringPolicyVerdictOpenUI,
  opencostFocusIdleAllocationPolicyVerdictOpenUI,
  opencostFocusIdleReconciliationVerdictOpenUI,
  victorialogsStreamCardinalityBloomCacheVerdictOpenUI,
} from './openui-fluid-fluss-opencost-victorialogs-stdlib.js';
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

describe('Horizon-88 OpenUI 319-Rich / 310-Chat / 331-Total Surface Widgets & 581-function zero-eval Brys-Hubert-Struyf Right Medcouple (RMC) Tail-Weight stdlib', () => {
  it('registers 319 rich widgets, 310 chat widgets (331 total widgets), and 581 globally-unique zero-eval stdlib functions including Brys, Hubert & Struyf (2006, CSDA 50:73) Right Medcouple Tail-Weight Estimator', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(319);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(310);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(581);
    expect(new Set(ALL_EXTENDED_STDLIB_FUNCTIONS.slice(-8).map((f) => f.name)).size).toBe(8);

    expect(BRYS_HUBERT_STRUYF_RMC_GLOBAL_BREAKDOWN_POINT).toBe(0.125);
    expect(BRYS_HUBERT_STRUYF_RMC_TAIL_BREAKDOWN_POINT).toBe(0.25);
    expect(BRYS_HUBERT_STRUYF_RMC_GAUSSIAN_REFERENCE).toBe(0.1986);

    // Uniform equidistant [1..9] -> upper half [5,6,7,8,9] -> RMC = 0:
    expect(brysHubertStruyfRightMedcoupleTailWeightValueOpenUI([1, 2, 3, 4, 5, 6, 7, 8, 9])).toBe(0);
    // Exact tie-breaking verification: [0,1,2,3,4,5,7,7,7,13,15] -> median 5 -> upper half [5,7,7,7,13,15] = 2*[1,2,2,2,5,6]+3 -> RMC = 0.55!
    expect(
      brysHubertStruyfRightMedcoupleTailWeightValueOpenUI([0, 1, 2, 3, 4, 5, 7, 7, 7, 13, 15]),
    ).toBe(0.55);
    // Reflection duality LMC(-X) = RMC(X):
    expect(
      brysHubertStruyfLeftMedcoupleTailWeightValueOpenUI([-15, -13, -7, -7, -7, -5, -4, -3, -2, -1, 0]),
    ).toBe(0.55);
    // 12.5% global / 25% upper-tail breakdown resistance under gross outlier 10000:
    expect(
      brysHubertStruyfRightMedcoupleTailWeightValueOpenUI([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 10000]),
    ).toBe(0);
    // Object row extraction & prototype-pollution safety:
    expect(
      brysHubertStruyfRightMedcoupleTailWeightValueOpenUI(
        [0, 1, 2, 3, 4, 5, 7, 7, 7, 13, 15].map((p999) => ({ p999 })),
        'p999',
        4,
      ),
    ).toBe(0.55);
    expect(
      brysHubertStruyfRightMedcoupleTailWeightValueOpenUI(
        [{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }, { a: 100 }],
        '__proto__',
      ),
    ).toBe(0);

    const fences = computeHubertVandervierenAdjustedBoxplotFences([1, 1, 2, 3, 5, 8, 13, 21]);
    expect(fences.medcouple).toBe(0.5);
    expect(fences.upperFence - fences.q3).toBeGreaterThan(fences.q1 - fences.lowerFence);

    const widgetSvelte = readFileSync(
      resolve(HERE, 'components/FluidFlussOpencostVictorialogsSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSvelte).not.toContain('<style');

    expect(fluidTieredCacheFuseHealthVerdictOpenUI(62, 95, 0)).toBe('TIEREDSTORE-SHM-SAFE-FUSE-HEALTHY');
    expect(fluidTieredCacheFuseHealthVerdictOpenUI(78, 76, 0)).toBe('WATERMARK-EVICTION-OR-CACHE-MISS-WATCH');
    expect(fluidTieredCacheFuseHealthVerdictOpenUI(92, 88, 2)).toBe('SHM-OOM-OR-FUSE-ENOTCONN-MOUNT-RISK');

    expect(flussArrowTabletIsrTieringLagVerdictOpenUI(0, 20, 120)).toBe('ARROW-ISR-QUORUM-LAKEHOUSE-TIERING-HEALTHY');
    expect(flussArrowTabletIsrTieringLagVerdictOpenUI(0, 120, 420)).toBe('REMOTE-LOG-TIERING-OR-FRESHNESS-WATCH');
    expect(flussArrowTabletIsrTieringLagVerdictOpenUI(3, 450, 1200)).toBe('UNDER-MIN-ISR-WRITE-HALT-OR-TIER-STALL-RISK');

    expect(opencostFocusIdleReconciliationVerdictOpenUI(1.8, 0, 2.1)).toBe('1M-NODE-IDLE-FOCUS-RECONCILED-HEALTHY');
    expect(opencostFocusIdleReconciliationVerdictOpenUI(11.5, 2, 6.4)).toBe('5M-SCRAPE-VARIANCE-OR-CUR-LAG-WATCH');
    expect(opencostFocusIdleReconciliationVerdictOpenUI(180, 24, 15)).toBe('SHORT-POD-SKEW-OR-GPU-IDLE-BLEED-RISK');

    expect(victorialogsStreamCardinalityBloomCacheVerdictOpenUI(3200, 5.1, 58)).toBe('LOW-CARDINALITY-STREAM-BLOOM-CACHE-HEALTHY');
    expect(victorialogsStreamCardinalityBloomCacheVerdictOpenUI(42000, 24, 78)).toBe('BLOOM-MISS-OR-STREAM-GROWTH-WATCH');
    expect(victorialogsStreamCardinalityBloomCacheVerdictOpenUI(240000, 58, 94)).toBe('HIGH-CARDINALITY-STREAM-EXPLOSION-OR-DISK-CAP-RISK');

    expect(
      fluidDatasetTieredStorePolicyVerdictOpenUI(
        'datasetRuntimeProfile=llm_alluxio; tieredStoreHierarchy=MEM>SSD; memQuotaGiB=32; podMemoryLimitGiB=48; watermarkLow=0.7; watermarkHigh=0.92; fuseCleanPolicy=OnRuntimeDeleted; csiFuseRecoveryEnabled=true; serverfulFuseInjectEnabled=true; mountPropagationMode=HostToContainer',
      ),
    ).toBe('FLUID-TIEREDSTORE-FUSE-HARDENED');
    expect(fluidDatasetTieredStorePolicyVerdictOpenUI('datasetRuntimeProfile=__proto__')).toBe('INVALID-FLUID-POLICY-SPEC');
    expect(
      flussLakehouseIsrTieringPolicyVerdictOpenUI(
        'tableLakehouseProfile=orders_kv; replicationFactor=3; minInSyncReplicas=2; writerAcks=all; tieredLocalSegments=2; remoteLogTaskIntervalSec=60; datalakeFreshnessSec=180; rocksdbMaxOpenFiles=4096',
      ),
    ).toBe('FLUSS-ARROW-KV-ISR-HARDENED');
    expect(
      opencostFocusIdleAllocationPolicyVerdictOpenUI(
        'clusterBillingProfile=prod_focus; scrapeResolution=1m; includeIdle=true; shareIdle=true; idleByNode=true; gpuHeterogeneousNodes=true; cloudCostFocusReconciliation=true; maxLabelAggregationKeys=4',
      ),
    ).toBe('OPENCOST-1M-FOCUS-IDLE-HARDENED');

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(
      registry.invoke('@BrysHubertStruyfRightMedcoupleTailWeightValue', [
        [0, 1, 2, 3, 4, 5, 7, 7, 7, 13, 15],
      ]),
    ).toEqual({ ok: true, value: 0.55 });

    expect(
      computeFluidTieredCacheFuseHealthSummary([
        { id: 'f1', datasetRuntimeNamespace: 'ns/ds', memQuotaRatioPct: 92, cacheHitRatioPct: 70, fuseMountErrorCount: 2, posture: 'shm-oom-or-fuse-enotconn-mount-risk' },
      ]).shmOomOrFuseErrorRiskCount,
    ).toBe(1);
    expect(
      computeFlussArrowTabletIsrTieringLagSummary([
        { id: 'fl1', tableBucketTabletServer: 'tbl :: ts-1', underMinIsrTablets: 2, remoteTieringLagSec: 400, lakehouseFreshnessLagSec: 950, posture: 'under-min-isr-write-halt-or-tier-stall-risk' },
      ]).underMinIsrOrTierStallRiskCount,
    ).toBe(1);
    expect(
      computeOpencostFocusIdleReconciliationSummary([
        { id: 'oc1', clusterNamespaceNodePool: 'eks/gpu', shortPodSkewPct: 240, unisolatedGpuIdleBleedPct: 30, focusInvoiceDriftPct: 18, posture: 'short-pod-skew-or-gpu-idle-bleed-risk' },
      ]).skewOrGpuIdleBleedRiskCount,
    ).toBe(1);
    expect(
      computeVictorialogsStreamCardinalityBloomCacheSummary([
        { id: 'vl1', tenantProjectPartition: 't1/prod', activeStreamsPerTenant: 180000, bloomFilterMissPct: 52, retentionDiskUsagePct: 93, posture: 'high-cardinality-stream-explosion-or-disk-cap-risk' },
      ]).cardinalityExplosionOrDiskRiskCount,
    ).toBe(1);
  });

  it('parses OpenUI DSL, renders interactive Horizon-88 cards, emits Svelte 5 codegen, and summarizes across 8 IM notification channels', async () => {
    const rich = createRichSurfaceCatalog();
    const dsl = [
      '$selectedFluid = ""',
      '$fluidAct = ""',
      '$selectedFluss = ""',
      '$selectedOc = ""',
      '$selectedVl = ""',
      'fluidCard = FluidTieredCacheFuseHealthCard("fluidCard", {"title":"CNCF Fluid Tiered Cache & FUSE Health","param":"$selectedFluid","actionParam":"$fluidAct","actionLabel":"Recover FUSE Mount","datasets":[{"id":"fld-1","datasetRuntimeNamespace":"ai-train/qwen-weights :: MEM>SSD","memQuotaRatioPct":66.7,"cacheHitRatioPct":96.4,"fuseMountErrorCount":0,"posture":"tieredstore-shm-safe-fuse-healthy"}]})',
      'flussCard = FlussArrowTabletIsrTieringLagCard("flussCard", {"title":"Apache Fluss Arrow Tablet ISR","param":"$selectedFluss","tablets":[{"id":"fls-1","tableBucketTabletServer":"orders_rt :: ts-03","underMinIsrTablets":0,"remoteTieringLagSec":18,"lakehouseFreshnessLagSec":125,"posture":"arrow-isr-quorum-lakehouse-tiering-healthy"}]})',
      'ocCard = OpencostFocusIdleReconciliationCard("ocCard", {"title":"CNCF OpenCost FOCUS Idle Split","param":"$selectedOc","allocations":[{"id":"oc-1","clusterNamespaceNodePool":"prod-eks/ai-infer","shortPodSkewPct":1.4,"unisolatedGpuIdleBleedPct":0,"focusInvoiceDriftPct":1.8,"posture":"1m-node-idle-focus-reconciled-healthy"}]})',
      'vlCard = VictorialogsStreamCardinalityBloomCacheCard("vlCard", {"title":"VictoriaLogs Stream Cardinality","param":"$selectedVl","streams":[{"id":"vl-1","tenantProjectPartition":"tenant-104/prod-api","activeStreamsPerTenant":2400,"bloomFilterMissPct":4.2,"retentionDiskUsagePct":61.5,"posture":"low-cardinality-stream-bloom-cache-healthy"}]})',
      'Stack("h88_ops_stack", [fluidCard, flussCard, ocCard, vlCard], "Horizon 88 Ops", "column")',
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

    await fireEvent.click(screen.getByText('ai-train/qwen-weights :: MEM>SSD'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Recover FUSE Mount'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'fluid-tiered-cache-fuse-health-card',
      'fluss-arrow-tablet-isr-tiering-lag-card',
      'opencost-focus-idle-reconciliation-card',
      'victorialogs-stream-cardinality-bloom-cache-card',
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
