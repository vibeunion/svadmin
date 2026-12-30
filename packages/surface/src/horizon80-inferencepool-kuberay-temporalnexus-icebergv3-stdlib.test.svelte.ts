import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeGatewayInferencepoolEppKvRoutingSummary,
  computeIcebergV3DeletionVectorManifestHealthSummary,
  computeKuberayServeGcsAutoscalingHealthSummary,
  computeTemporalStickyCacheNexusBacklogSummary,
} from './inferencepool-kuberay-temporalnexus-icebergv3-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  SIEGEL_REPEATED_MEDIAN_GAUSSIAN_EFFICIENCY,
  dragonflyP2pOciPreheatPolicyVerdictOpenUI,
  gatewayInferencepoolEppKvVerdictOpenUI,
  gatewayInferencepoolEppPolicyVerdictOpenUI,
  icebergV3DeletionVectorHealthVerdictOpenUI,
  kuberayServeGcsFtPolicyVerdictOpenUI,
  kuberayServeGcsHealthVerdictOpenUI,
  siegelRepeatedMedianSlopeValueOpenUI,
  temporalStickyNexusBacklogVerdictOpenUI,
} from './openui-inferencepool-kuberay-temporalnexus-icebergv3-stdlib.js';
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

describe('Horizon-80 OpenUI 287-Rich / 278-Chat dual-surface widgets & 517-function zero-eval Siegel Repeated Median stdlib', () => {
  it('registers 287 rich widgets, 278 chat widgets, and 517 zero-eval stdlib functions including Siegel (1982) 50%-breakdown repeated-median slope estimator', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(287);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(278);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(517);
    expect(SIEGEL_REPEATED_MEDIAN_GAUSSIAN_EFFICIENCY).toBeCloseTo(4 / (Math.PI * Math.PI), 8);

    expect(gatewayInferencepoolEppKvVerdictOpenUI(68.4, 81.2, 6.4)).toBe(
      'EPP-KV-PREFIX-BALANCED-OBJECTIVE-SLO-HEALTHY',
    );
    expect(gatewayInferencepoolEppKvVerdictOpenUI(84.0, 55.0, 28.0)).toBe(
      'KV-UTILIZATION-CLIMB-OR-POD-QUEUE-SKEW-WATCH',
    );
    expect(gatewayInferencepoolEppKvVerdictOpenUI(95.0, 20.0, 85.0)).toBe(
      'KV-SATURATED-HOL-STALL-OR-EPP-OVERLOAD-RISK',
    );

    expect(kuberayServeGcsHealthVerdictOpenUI(3, 0.2, 41.5)).toBe(
      'GCS-SENTINEL-QUORUM-HEALTHY-DAMPED-REPLICAS',
    );
    expect(kuberayServeGcsHealthVerdictOpenUI(60, 3.0, 80.0)).toBe(
      'QUEUED-QUERIES-CLIMB-OR-REDIS-BACKLOG-WATCH',
    );
    expect(kuberayServeGcsHealthVerdictOpenUI(320, 12.0, 94.0)).toBe(
      'GCS-SENTINEL-OR-REPLICA-CHURN-RISK',
    );

    expect(temporalStickyNexusBacklogVerdictOpenUI(8420, 1.5, 42.0)).toBe(
      'STICKY-CACHE-WARM-NEXUS-CODEC-ENCRYPTED-HEALTHY',
    );
    expect(temporalStickyNexusBacklogVerdictOpenUI(400, 35.0, 420.0)).toBe(
      'FORCED-STICKY-EVICTION-OR-LOCK-CONTENTION-WATCH',
    );
    expect(temporalStickyNexusBacklogVerdictOpenUI(0, 180.0, 2200.0)).toBe(
      'STICKY-CACHE-COLD-REPLAY-OR-LOCK-DEADLOCK-RISK',
    );

    expect(icebergV3DeletionVectorHealthVerdictOpenUI(24, 68, 10)).toBe(
      'V3-PUFFIN-DV-COMPACTED-MANIFESTS-BOUNDED-HEALTHY',
    );
    expect(icebergV3DeletionVectorHealthVerdictOpenUI(800, 220, 10)).toBe(
      'MOR-DELETE-ACCUMULATION-OR-MANIFEST-DRIFT-WATCH',
    );
    expect(icebergV3DeletionVectorHealthVerdictOpenUI(6000, 720, 3)).toBe(
      'MANIFEST-EXPLOSION-OR-UNSAFE-ORPHAN-GC-RISK',
    );

    expect(
      gatewayInferencepoolEppPolicyVerdictOpenUI(
        'inferencePoolProfile=gw-epp-llm-prod; eppFailureMode=FailClose; kvCacheSaturationThresholdPct=82; objectivePriorityTier=100; prefixCacheScorerWeight=60; requireObjectiveHeaderMatch=true; rejectLegacyInferenceModelCrdMix=true',
      ),
    ).toBe('GATEWAY-INFERENCEPOOL-EPP-HARDENED');
    expect(
      kuberayServeGcsFtPolicyVerdictOpenUI(
        'rayServiceClusterProfile=kuberay-llm-serve-prod; targetOngoingRequests=4; maxOngoingRequests=6; metricsIntervalSec=10; lookBackPeriodSec=30; upscaleDelaySec=30; aggregationMode=mean; redisTcpKeepaliveSec=30; enableGcsFtRedisCleanup=true',
      ),
    ).toBe('KUBERAY-SERVE-GCS-FT-HARDENED');
    expect(
      dragonflyP2pOciPreheatPolicyVerdictOpenUI(
        'seedPeerClusterProfile=dfly-oci-safetensors-prod; pieceLengthMiB=16; concurrentPeerPieceLimit=16; parentLoadLimit=80; backToSourceLimitPerSec=12; verifyPieceBlake3Digest=true; disablePlaintextHttpRegistryFallback=true',
      ),
    ).toBe('DRAGONFLY-P2P-OCI-PREHEAT-HARDENED');

    // Siegel (1982, Biometrika 69(1), 242-244) 50%-breakdown test:
    // True line y = 3*x + 10 over 7 points [10, 13, 16, 19, 22, 25, 28];
    // even when 3 of 7 points (42.86% > Theil-Sen's 29.29% breakdown!) are corrupted to 99999,
    // 4 clean anchors each have 3 clean partners out of 6 -> exact nested median slope = 3!
    const cleanRm = siegelRepeatedMedianSlopeValueOpenUI([10, 13, 16, 19, 22, 25, 28]);
    const fortyThreePctCorruptedRm = siegelRepeatedMedianSlopeValueOpenUI([
      10, 13, 16, 19, 99999, -88888, 77777,
    ]);
    expect(cleanRm).toBe(3);
    expect(fortyThreePctCorruptedRm).toBe(3);
    expect(
      siegelRepeatedMedianSlopeValueOpenUI(
        [
          { step: 0, p99: 10 },
          { step: 2, p99: 15 },
          { step: 4, p99: 20 },
          { step: 6, p99: 25 },
          { step: 8, p99: 50000 },
        ],
        'p99',
        4,
        'step',
      ),
    ).toBe(2.5);
    expect(siegelRepeatedMedianSlopeValueOpenUI([{ x: 10 }, { x: 20 }], '__proto__')).toBe(0);
    expect(siegelRepeatedMedianSlopeValueOpenUI([{ x: 10, t: 1 }, { x: 20, t: 2 }], 'x', 4, 'prototype')).toBe(0);

    const fnReg = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(fnReg.has('@SiegelRepeatedMedianSlopeValue')).toBe(true);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(517);
    expect(fnReg.invoke('@SiegelRepeatedMedianSlopeValue', [[10, 13, 16, 19, 99999, -88888, 77777]])).toEqual({ ok: true, value: 3 });
    expect(
      readFileSync(
        resolve(HERE, './components/InferencepoolKuberayTemporalnexusIcebergv3SurfaceWidget.svelte'),
        'utf8',
      ),
    ).not.toContain('<style');
  });

  it('parses, renders, emits reactive $param bindings, compiles zero-<style> Svelte 5 codegen, and formats 8-channel IM summaries', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selEpp = ""',
      '$actEpp = ""',
      '$selRay = ""',
      '$selTmp = ""',
      '$selIce = ""',
      'eppCard = GatewayInferencepoolEppKvRoutingCard("eppCard", {"title":"Gateway InferencePool EPP","param":"$selEpp","actionLabel":"Rebalance EPP","actionParam":"$actEpp","pools":[{"id":"p1","poolObjectiveModelRoute":"llm-prod :: qwen3-72b/p100","avgKvCacheUtilizationPct":68.4,"prefixIndexerHitRatioPct":81.2,"eppSchedulerE2eP99Ms":6.4,"posture":"epp-kv-prefix-balanced-objective-slo-healthy"}]})',
      'rayCard = KuberayServeGcsAutoscalingHealthCard("rayCard", {"title":"KubeRay GCS Health","param":"$selRay","deployments":[{"id":"r1","rayServiceDeploymentCluster":"ray-llm :: Router","queuedQueriesCount":3,"replicaStartsPerMin":0.2,"gcsRedisMemoryUsedPct":41.5,"posture":"gcs-sentinel-quorum-healthy-damped-replicas"}]})',
      'tmpCard = TemporalStickyCacheNexusBacklogCard("tmpCard", {"title":"Temporal Sticky Nexus","param":"$selTmp","taskQueues":[{"id":"t1","namespaceTaskQueueNexusEndpoint":"pay-prod :: tq-settle/nexus","stickyCacheSize":8420,"forcedStickyEvictionsPerMin":1.5,"workflowLockUserLatencyP99Ms":42.0,"posture":"sticky-cache-warm-nexus-codec-encrypted-healthy"}]})',
      'iceCard = IcebergV3DeletionVectorManifestHealthCard("iceCard", {"title":"Iceberg v3 DV Health","param":"$selIce","tables":[{"id":"i1","catalogNamespaceTableSpec":"rest-prod :: telemetry.traces_v3","deleteFileOrVectorCount":24,"activeManifestCount":68,"orphanRetentionDays":10,"posture":"v3-puffin-dv-compacted-manifests-bounded-healthy"}]})',
      'Stack("h80_ops_stack", [eppCard, rayCard, tmpCard, iceCard], "Horizon 80 Ops", "column")',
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

    await fireEvent.click(screen.getByText('llm-prod :: qwen3-72b/p100'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Rebalance EPP'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'gateway-inferencepool-epp-kv-routing-card',
      'kuberay-serve-gcs-autoscaling-health-card',
      'temporal-sticky-cache-nexus-backlog-card',
      'iceberg-v3-deletion-vector-manifest-health-card',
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
      computeGatewayInferencepoolEppKvRoutingSummary([
        {
          id: 'p1',
          poolObjectiveModelRoute: 'llm-prod :: qwen3-72b/p100',
          avgKvCacheUtilizationPct: 68.4,
          prefixIndexerHitRatioPct: 81.2,
          eppSchedulerE2eP99Ms: 6.4,
          posture: 'epp-kv-prefix-balanced-objective-slo-healthy',
        },
      ]).poolCount,
    ).toBe(1);
    expect(
      computeKuberayServeGcsAutoscalingHealthSummary([
        {
          id: 'r1',
          rayServiceDeploymentCluster: 'ray-llm :: Router',
          queuedQueriesCount: 3,
          replicaStartsPerMin: 0.2,
          gcsRedisMemoryUsedPct: 41.5,
          posture: 'gcs-sentinel-quorum-healthy-damped-replicas',
        },
      ]).deploymentCount,
    ).toBe(1);
    expect(
      computeTemporalStickyCacheNexusBacklogSummary([
        {
          id: 't1',
          namespaceTaskQueueNexusEndpoint: 'pay-prod :: tq-settle/nexus',
          stickyCacheSize: 8420,
          forcedStickyEvictionsPerMin: 1.5,
          workflowLockUserLatencyP99Ms: 42.0,
          posture: 'sticky-cache-warm-nexus-codec-encrypted-healthy',
        },
      ]).taskQueueCount,
    ).toBe(1);
    expect(
      computeIcebergV3DeletionVectorManifestHealthSummary([
        {
          id: 'i1',
          catalogNamespaceTableSpec: 'rest-prod :: telemetry.traces_v3',
          deleteFileOrVectorCount: 24,
          activeManifestCount: 68,
          orphanRetentionDays: 10,
          posture: 'v3-puffin-dv-compacted-manifests-bounded-healthy',
        },
      ]).tableCount,
    ).toBe(1);
  });
});
