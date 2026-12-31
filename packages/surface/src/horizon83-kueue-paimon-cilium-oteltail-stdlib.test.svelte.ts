import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeCiliumWireguardStrictmodeDnsProxySummary,
  computeKueueMultikueueTasDispatcherLagSummary,
  computeOtelTailSamplingTraceidRoutingSummary,
  computePaimonDeletionVectorLookupCacheSummary,
} from './kueue-paimon-cilium-oteltail-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  TUKEY_BIWEIGHT_LOCATION_BREAKDOWN_POINT,
  TUKEY_BIWEIGHT_LOCATION_DEFAULT_C,
  ciliumWireguardStrictModeDnsProxyPolicyVerdictOpenUI,
  ciliumWireguardStrictModeDnsProxyVerdictOpenUI,
  kueueMultiKueueTopologyAwarePolicyVerdictOpenUI,
  kueueMultikueueTasDispatcherVerdictOpenUI,
  otelTailSamplingTraceIdRoutingVerdictOpenUI,
  paimonDeletionVectorLookupCacheVerdictOpenUI,
  paimonDeletionVectorLookupChangelogPolicyVerdictOpenUI,
  tukeyBiweightLocationValueOpenUI,
} from './openui-kueue-paimon-cilium-oteltail-stdlib.js';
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

describe('Horizon-83 OpenUI 299-Rich / 290-Chat / 311-Total Surface Widgets & 541-function zero-eval Tukey Biweight Location stdlib', () => {
  it('registers 299 rich widgets, 290 chat widgets (311 total widgets), and 541 zero-eval stdlib functions including Beers, Flynn & Gebhardt (1990) / Astropy v8.0.3 50%-breakdown Tukey Biweight Location', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(299);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(290);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(541);
    expect(TUKEY_BIWEIGHT_LOCATION_DEFAULT_C).toBe(6.0);
    expect(TUKEY_BIWEIGHT_LOCATION_BREAKDOWN_POINT).toBe(0.5);

    expect(kueueMultikueueTasDispatcherVerdictOpenUI(420, 100, 0)).toBe(
      'MULTIKUEUE-INCREMENTAL-TAS-HOTSWAP-HEALTHY',
    );
    expect(kueueMultikueueTasDispatcherVerdictOpenUI(4500, 115, 2)).toBe(
      'DISPATCH-STEP-DELAY-OR-QUOTA-SKEW-WATCH',
    );
    expect(kueueMultikueueTasDispatcherVerdictOpenUI(18000, 180, 10)).toBe(
      'WORKER-DISCONNECT-OR-TAS-RECOVERY-DEADLOCK-RISK',
    );

    expect(paimonDeletionVectorLookupCacheVerdictOpenUI(4, 6.4, 41.2)).toBe(
      'DV-MOW-BOUNDED-LSM-LOOKUP-CACHE-HEALTHY',
    );
    expect(paimonDeletionVectorLookupCacheVerdictOpenUI(7, 18.0, 70.0)).toBe(
      'SORTED-RUN-CLIMB-OR-LOOKUP-DISK-SPILL-WATCH',
    );
    expect(paimonDeletionVectorLookupCacheVerdictOpenUI(12, 42.0, 92.0)).toBe(
      'STOP-TRIGGER-STALL-OR-LOOKUP-DISK-EXHAUSTION-RISK',
    );

    expect(ciliumWireguardStrictModeDnsProxyVerdictOpenUI(0, 18.5, 24.0)).toBe(
      'WIREGUARD-STRICT-BIDIRECTIONAL-DNS-FAST-HEALTHY',
    );
    expect(ciliumWireguardStrictModeDnsProxyVerdictOpenUI(3, 95.0, 65.0)).toBe(
      'EGRESS-ONLY-STRICT-OR-DNS-PROXY-DELAY-WATCH',
    );
    expect(ciliumWireguardStrictModeDnsProxyVerdictOpenUI(40, 820.0, 91.0)).toBe(
      'UNENCRYPTED-FALLBACK-OR-DNS-PROXY-TIMEOUT-RISK',
    );

    expect(otelTailSamplingTraceIdRoutingVerdictOpenUI(54.0, 0.05, 61.5)).toBe(
      'TRACEID-ROUTED-BOUNDED-BUFFER-MEMORY-HEALTHY',
    );
    expect(otelTailSamplingTraceIdRoutingVerdictOpenUI(78.0, 0.5, 76.0)).toBe(
      'TRACE-CACHE-OCCUPANCY-OR-SOFT-LIMIT-WATCH',
    );
    expect(otelTailSamplingTraceIdRoutingVerdictOpenUI(94.0, 3.5, 89.0)).toBe(
      'SPLIT-BRAIN-SPAN-EVICTION-OR-OOM-REFUSAL-RISK',
    );

    expect(
      kueueMultiKueueTopologyAwarePolicyVerdictOpenUI(
        'clusterQueueProfile=mk-gpu-train-prod; dispatcherMode=Incremental; incrementalStepSize=3; kubeConfigLocationType=Secret; kubeConfigPathValidation=true; managerWorkerQuotaParityRatio=1.0; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=180; cve202610840RbacHardened=true',
      ),
    ).toBe('MULTIKUEUE-INCREMENTAL-SECRET-TAS-RBAC-HARDENED');
    expect(
      paimonDeletionVectorLookupChangelogPolicyVerdictOpenUI(
        'tableProfile=paimon-orders-rt-prod; deletionVectorsEnabled=true; mergeEngine=deduplicate; changelogProducer=lookup; fullCompactionDeltaCommits=0; numSortedRunCompactionTrigger=5; numSortedRunStopTrigger=10; lookupCacheMaxMemoryMb=512; lookupCacheDiskBounded=true',
      ),
    ).toBe('PAIMON-DV-LOOKUP-BOUNDED-LSM-COMPACTION-HARDENED');
    expect(
      ciliumWireguardStrictModeDnsProxyPolicyVerdictOpenUI(
        'dataplaneProfile=cilium-wg-prod; encryptionType=wireguard; strictModeEgressEnabled=true; strictModeIngressEnabled=true; allowRemoteNodeIdentities=true; dnsProxyResponseMaxDelayMs=100; wildcardToFqdnsWithoutWorldRule=false; envoyAdminSocket0660Hardened=true',
      ),
    ).toBe('WIREGUARD-BIDIRECTIONAL-STRICT-DNS-ENVOY-SOCKET-HARDENED');

    // Symmetric clean sample [1..9] -> exact center 5
    const cleanLoc = tukeyBiweightLocationValueOpenUI([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(cleanLoc).toBe(5);

    // Extreme outlier resistance: 30% contaminated sample [10, 11, 12, 13, 14, 15, 16, 5000, 9999]
    const contaminatedLoc = tukeyBiweightLocationValueOpenUI([
      10, 11, 12, 13, 14, 15, 16, 5000, 9999,
    ]);
    expect(contaminatedLoc).toBeGreaterThanOrEqual(12.5);
    expect(contaminatedLoc).toBeLessThanOrEqual(14.5);

    // Zero-MAD tie resilience (>50% identical values -> returns median 42)
    expect(tukeyBiweightLocationValueOpenUI([42, 42, 42, 42, 100])).toBe(42);

    // Field extraction + prototype-pollution rejection
    expect(
      tukeyBiweightLocationValueOpenUI(
        [{ lat: 20 }, { lat: 21 }, { lat: 22 }, { lat: 23 }, { lat: 9999 }],
        'lat',
        6.0,
        3,
      ),
    ).toBeCloseTo(21.571, 3);
    expect(
      tukeyBiweightLocationValueOpenUI([{ x: 1 }, { x: 2 }], '__proto__'),
    ).toBe(0);

    const fnReg = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(fnReg.has('@TukeyBiweightLocationValue')).toBe(true);
    expect(
      fnReg.invoke('@TukeyBiweightLocationValue', [
        [1, 2, 3, 4, 5, 6, 7, 8, 9],
        6.0,
        4,
      ]),
    ).toEqual({
      ok: true,
      value: 5,
    });
  });

  it('parses OpenUI Lang positional programs, renders zero-<style> dual-surface cards with $param & actionParam bindings, emits Svelte 5 codegen, and formats multi-channel IM notifications', async () => {
    const widgetSource = readFileSync(
      resolve(HERE, './components/KueuePaimonCiliumOteltailSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSource).not.toContain('<style');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$mkCluster = ""',
      '$mkAct = ""',
      '$paimonBkt = ""',
      '$ciliumSeg = ""',
      '$otelPipe = ""',
      'mkCard = KueueMultikueueTasDispatcherLagCard("mkCard", {"title":"Kueue MultiKueue TAS","param":"$mkCluster","actionLabel":"Rebalance MultiKueue","actionParam":"$mkAct","clusters":[{"id":"mk-1","managerQueueWorkerCluster":"mk-gpu-train :: worker-eu-west-2","dispatchSyncLagMs":18200,"quotaOversubscriptionRatioPct":160,"tasPendingReplacementPods":9,"posture":"worker-disconnect-or-tas-recovery-deadlock-risk"}]})',
      'paimonCard = PaimonDeletionVectorLookupCacheCard("paimonCard", {"title":"Paimon DV Lookup","param":"$paimonBkt","buckets":[{"id":"pm-1","catalogDatabaseBucketTable":"lakehouse.orders_rt :: bucket-07","activeSortedRunCount":4,"dvBitmapCardinalityRatioPct":6.4,"lookupLocalDiskUsagePct":41.2,"posture":"dv-mow-bounded-lsm-lookup-cache-healthy"}]})',
      'ciliumCard = CiliumWireguardStrictmodeDnsProxyCard("ciliumCard", {"title":"Cilium WireGuard DNS","param":"$ciliumSeg","segments":[{"id":"wg-1","nodeTunnelPeerSegment":"wg0-mesh :: az-a-to-az-b","unencryptedStrictDropCount":0,"dnsProxyP99LatencyMs":18.5,"fqdnZombieCacheUtilizationPct":24.0,"posture":"wireguard-strict-bidirectional-dns-fast-healthy"}]})',
      'otelCard = OtelTailSamplingTraceidRoutingCard("otelCard", {"title":"OTel Tail Sampling","param":"$otelPipe","pipelines":[{"id":"ot-1","collectorTierPipelineGroup":"otel-tail-tier :: traces/prod","activeTraceBufferOccupancyPct":93.5,"droppedOrOrphanSpanRatePct":3.1,"memoryLimiterHeapUsagePct":88.0,"posture":"split-brain-span-eviction-or-oom-refusal-risk"}]})',
      'Stack("h83_ops_stack", [mkCard, paimonCard, ciliumCard, otelCard], "Horizon 83 Ops", "column")',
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

    await fireEvent.click(screen.getByText('mk-gpu-train :: worker-eu-west-2'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Rebalance MultiKueue'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'kueue-multikueue-tas-dispatcher-lag-card',
      'paimon-deletion-vector-lookup-cache-card',
      'cilium-wireguard-strictmode-dns-proxy-card',
      'otel-tail-sampling-traceid-routing-card',
    ]);
    for (const w of parsed.spec.widgets.filter((it) => leafTypes.has(it.type))) {
      const codegenLines = renderExtendedSurfaceWidgetMarkup(
        w,
        '  ',
        String(w.props['title'] ?? ''),
      );
      expect(codegenLines).not.toBeNull();
      expect((codegenLines ?? []).join('\n')).not.toContain('<style');

      const channelLine = summarizeH65EnterpriseWidget(
        w,
        String(w.props['title'] ?? ''),
      );
      expect(channelLine).not.toBeNull();
      expect(channelLine?.markdown).toContain(String(w.props['title'] ?? ''));
    }

    expect(
      computeKueueMultikueueTasDispatcherLagSummary([
        {
          id: 'mk-1',
          managerQueueWorkerCluster: 'mk-gpu :: worker-1',
          dispatchSyncLagMs: 18200,
          quotaOversubscriptionRatioPct: 160,
          tasPendingReplacementPods: 9,
          posture: 'worker-disconnect-or-tas-recovery-deadlock-risk',
        },
      ]).workerDisconnectOrTasDeadlockRiskCount,
    ).toBe(1);
    expect(
      computePaimonDeletionVectorLookupCacheSummary([
        {
          id: 'pm-1',
          catalogDatabaseBucketTable: 'lake :: bkt-07',
          activeSortedRunCount: 12,
          dvBitmapCardinalityRatioPct: 40.0,
          lookupLocalDiskUsagePct: 89.0,
          posture: 'stop-trigger-stall-or-lookup-disk-exhaustion-risk',
        },
      ]).stopTriggerOrDiskExhaustionRiskCount,
    ).toBe(1);
    expect(
      computeCiliumWireguardStrictmodeDnsProxySummary([
        {
          id: 'wg-1',
          nodeTunnelPeerSegment: 'wg0 :: az-a',
          unencryptedStrictDropCount: 30,
          dnsProxyP99LatencyMs: 310,
          fqdnZombieCacheUtilizationPct: 88,
          posture: 'unencrypted-fallback-or-dns-proxy-timeout-risk',
        },
      ]).unencryptedOrDnsTimeoutRiskCount,
    ).toBe(1);
    expect(
      computeOtelTailSamplingTraceidRoutingSummary([
        {
          id: 'ot-1',
          collectorTierPipelineGroup: 'otel :: traces',
          activeTraceBufferOccupancyPct: 92,
          droppedOrOrphanSpanRatePct: 2.5,
          memoryLimiterHeapUsagePct: 87,
          posture: 'split-brain-span-eviction-or-oom-refusal-risk',
        },
      ]).splitBrainOrOomRefusalRiskCount,
    ).toBe(1);
  });
});
