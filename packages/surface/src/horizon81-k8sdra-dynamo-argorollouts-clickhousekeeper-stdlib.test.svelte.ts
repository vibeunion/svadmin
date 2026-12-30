import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeArgoRolloutsCanaryAnalysisRunHealthSummary,
  computeClickhouseKeeperRaftQuorumSnapshotSummary,
  computeK8sDraDeviceClassClaimAllocationSummary,
  computeNvidiaDynamoDisaggregatedKvTransferSummary,
} from './k8sdra-dynamo-argorollouts-clickhousekeeper-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  BRYS_HUBERT_STRUYF_MEDCOUPLE_BREAKDOWN_POINT,
  argoRolloutsAnalysisGatePolicyVerdictOpenUI,
  argoRolloutsCanaryAnalysisVerdictOpenUI,
  brysHubertStruyfMedcoupleSkewnessValueOpenUI,
  clickhouseKeeperRaftQuorumVerdictOpenUI,
  k8sDraDeviceClaimAllocationVerdictOpenUI,
  k8sDraGpuPartitionPolicyVerdictOpenUI,
  nvidiaDynamoKvRouterPolicyVerdictOpenUI,
  nvidiaDynamoNixlKvTransferVerdictOpenUI,
} from './openui-k8sdra-dynamo-argorollouts-clickhousekeeper-stdlib.js';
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

describe('Horizon-81 OpenUI 291-Rich / 282-Chat (303 Total Surface Widgets Milestone!) & 525-function zero-eval Brys-Hubert-Struyf Medcouple stdlib', () => {
  it('registers 291 rich widgets, 282 chat widgets, and 525 zero-eval stdlib functions including Brys, Hubert & Struyf (2004) 25%-breakdown Medcouple tail-skewness estimator', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(291);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(282);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(525);
    expect(BRYS_HUBERT_STRUYF_MEDCOUPLE_BREAKDOWN_POINT).toBe(0.25);

    expect(k8sDraDeviceClaimAllocationVerdictOpenUI(75.0, 0, 140)).toBe(
      'DRA-RESOURCESLICE-ALLOCATED-ISOLATED-HEALTHY',
    );
    expect(k8sDraDeviceClaimAllocationVerdictOpenUI(90.0, 6, 4200)).toBe(
      'MPS-SHARED-SLICE-OR-PENDING-CLAIM-QUEUE-WATCH',
    );
    expect(k8sDraDeviceClaimAllocationVerdictOpenUI(99.0, 30, 45000)).toBe(
      'DEVICE-TAINT-EVICTION-OR-CLAIM-STARVATION-RISK',
    );

    expect(nvidiaDynamoNixlKvTransferVerdictOpenUI(84.6, 312.5, 410)).toBe(
      'NIXL-RDMA-KV-OVERLAP-BALANCED-SLO-HEALTHY',
    );
    expect(nvidiaDynamoNixlKvTransferVerdictOpenUI(48.0, 60.0, 1800)).toBe(
      'PREFILL-QUEUE-CLIMB-OR-HOST-CACHE-SPILL-WATCH',
    );
    expect(nvidiaDynamoNixlKvTransferVerdictOpenUI(12.0, 8.0, 6200)).toBe(
      'TCP-FALLBACK-HANG-OR-KV-RECOMPUTE-STORM-RISK',
    );

    expect(argoRolloutsCanaryAnalysisVerdictOpenUI(25, 0, 5)).toBe(
      'CANARY-ANALYSIS-CONSECUTIVE-SUCCESS-VERIFIED',
    );
    expect(argoRolloutsCanaryAnalysisVerdictOpenUI(25, 1, 1)).toBe(
      'INCONCLUSIVE-PAUSE-OR-CANARY-STEP-HOLD-WATCH',
    );
    expect(argoRolloutsCanaryAnalysisVerdictOpenUI(50, 4, 0)).toBe(
      'METRIC-NAN-ERROR-OR-CANARY-SLO-ABORT-RISK',
    );

    expect(clickhouseKeeperRaftQuorumVerdictOpenUI(4, 12, 680)).toBe(
      'NURAFT-QUORUM-SYNCED-SNAPSHOT-BOUNDED-HEALTHY',
    );
    expect(clickhouseKeeperRaftQuorumVerdictOpenUI(65, 1500, 6000)).toBe(
      'ZXID-REPLICATION-LAG-OR-SNAPSHOT-IO-WATCH',
    );
    expect(clickhouseKeeperRaftQuorumVerdictOpenUI(320, 25000, 45000)).toBe(
      'QUORUM-SPLIT-SESSION-EXPIRY-OR-LOG-BACKLOG-RISK',
    );

    expect(
      k8sDraGpuPartitionPolicyVerdictOpenUI(
        'deviceClassProfile=gpu-nvidia-h200-dra-prod; allocationMode=ExactCount; sharingStrategy=None; mpsActiveThreadPct=100; bindingTimeoutSec=60; adminAccess=false; disableLegacyDevicePluginCoexistence=true',
      ),
    ).toBe('K8S-DRA-DEVICECLASS-ISOLATED-HARDENED');
    expect(
      nvidiaDynamoKvRouterPolicyVerdictOpenUI(
        'routerProfile=dynamo-pd-deepseek-v3-prod; nixlTransportBackend=ucx_rdma; kvOverlapScoreCredit=1.0; routerQueueThreshold=16; kvTransferTimeoutMs=30000; predictedTtlSec=5; disableAssumeKvReuseOnDecode=true',
      ),
    ).toBe('DYNAMO-NIXL-RDMA-KV-ROUTER-HARDENED');
    expect(
      argoRolloutsAnalysisGatePolicyVerdictOpenUI(
        'rolloutAnalysisProfile=argo-canary-gateway-slo-prod; metricProvider=prometheus; failureLimit=1; inconclusiveLimit=2; consecutiveSuccessLimit=3; sharedSecretMode=LabelFilter; guardNanInfEmptyResult=true',
      ),
    ).toBe('ARGO-ROLLOUTS-CANARY-GATE-HARDENED');

    expect(brysHubertStruyfMedcoupleSkewnessValueOpenUI([1, 2, 3, 4, 5])).toBe(0);
    expect(brysHubertStruyfMedcoupleSkewnessValueOpenUI([1, 3, 3, 3, 5])).toBe(0);
    expect(brysHubertStruyfMedcoupleSkewnessValueOpenUI([7, 7, 7, 7])).toBe(0);

    const rightMc = brysHubertStruyfMedcoupleSkewnessValueOpenUI(
      [
        { ttftMs: 10 },
        { ttftMs: 12 },
        { ttftMs: 15 },
        { ttftMs: 40 },
        { ttftMs: 5000 },
      ],
      'ttftMs',
      4,
    );
    const leftMc = brysHubertStruyfMedcoupleSkewnessValueOpenUI(
      [
        { ttftMs: -5000 },
        { ttftMs: -40 },
        { ttftMs: -15 },
        { ttftMs: -12 },
        { ttftMs: -10 },
      ],
      'ttftMs',
      4,
    );
    expect(rightMc).toBeGreaterThan(0);
    expect(rightMc).toBeLessThanOrEqual(1);
    expect(leftMc).toBe(-rightMc);

    expect(brysHubertStruyfMedcoupleSkewnessValueOpenUI([{ x: 10 }, { x: 50 }], '__proto__')).toBe(0);
    expect(brysHubertStruyfMedcoupleSkewnessValueOpenUI([{ x: 10 }, { x: 50 }], 'constructor')).toBe(0);

    const fnReg = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(fnReg.has('@BrysHubertStruyfMedcoupleSkewnessValue')).toBe(true);
    expect(fnReg.invoke('@BrysHubertStruyfMedcoupleSkewnessValue', [[10, 20, 30, 40, 50]])).toEqual({
      ok: true,
      value: 0,
    });
    expect(
      readFileSync(
        resolve(HERE, './components/K8sdraDynamoArgorolloutsClickhousekeeperSurfaceWidget.svelte'),
        'utf8',
      ),
    ).not.toContain('<style');
  });

  it('parses, renders, emits reactive $param bindings, compiles zero-<style> Svelte 5 codegen, and formats 8-channel IM summaries', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selDra = ""',
      '$actDra = ""',
      '$selDyn = ""',
      '$selArgo = ""',
      '$selChk = ""',
      'draCard = K8sDraDeviceClassClaimAllocationCard("draCard", {"title":"K8s DRA DeviceClass Claims","param":"$selDra","actionLabel":"Reconcile DRA Pool","actionParam":"$actDra","slices":[{"id":"d1","deviceClassResourceSlicePool":"gpu.nvidia.com :: h200-sxm-pool-a","allocatedDevicesRatioPct":75.0,"pendingClaimsCount":0,"claimAllocationP99Ms":140,"posture":"dra-resourceslice-allocated-isolated-healthy"}]})',
      'dynCard = NvidiaDynamoDisaggregatedKvTransferCard("dynCard", {"title":"NVIDIA Dynamo NIXL KV","param":"$selDyn","routes":[{"id":"n1","dynamoGraphPrefillDecodeRoute":"dynamo-prod :: deepseek-v3-p4d8","prefixOverlapHitRatePct":84.6,"nixlTransferThroughputGbps":312.5,"ttftP99Ms":410,"posture":"nixl-rdma-kv-overlap-balanced-slo-healthy"}]})',
      'argoCard = ArgoRolloutsCanaryAnalysisRunHealthCard("argoCard", {"title":"Argo Rollouts Canary Gate","param":"$selArgo","analysisRuns":[{"id":"a1","rolloutNamespaceCanaryTarget":"edge-prod :: api-gateway-canary","canaryTrafficWeightPct":25,"failedOrInconclusiveCount":0,"consecutiveSuccessCount":5,"posture":"canary-analysis-consecutive-success-verified"}]})',
      'chkCard = ClickhouseKeeperRaftQuorumSnapshotCard("chkCard", {"title":"ClickHouse Keeper NuRaft","param":"$selChk","ensembles":[{"id":"c1","keeperEnsembleShardCluster":"chk-prod :: ensemble-eu-1","outstandingRequestsCount":4,"raftLogReplicationLagEntries":12,"snapshotCreateDurationMs":680,"posture":"nuraft-quorum-synced-snapshot-bounded-healthy"}]})',
      'Stack("h81_ops_stack", [draCard, dynCard, argoCard, chkCard], "Horizon 81 Ops", "column")',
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

    await fireEvent.click(screen.getByText('gpu.nvidia.com :: h200-sxm-pool-a'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Reconcile DRA Pool'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'k8s-dra-device-class-claim-allocation-card',
      'nvidia-dynamo-disaggregated-kv-transfer-card',
      'argo-rollouts-canary-analysis-run-health-card',
      'clickhouse-keeper-raft-quorum-snapshot-card',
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
      computeK8sDraDeviceClassClaimAllocationSummary([
        {
          id: 'd1',
          deviceClassResourceSlicePool: 'gpu.nvidia.com :: h200-sxm-pool-a',
          allocatedDevicesRatioPct: 75.0,
          pendingClaimsCount: 0,
          claimAllocationP99Ms: 140,
          posture: 'dra-resourceslice-allocated-isolated-healthy',
        },
      ]).slicePoolCount,
    ).toBe(1);
    expect(
      computeNvidiaDynamoDisaggregatedKvTransferSummary([
        {
          id: 'n1',
          dynamoGraphPrefillDecodeRoute: 'dynamo-prod :: deepseek-v3-p4d8',
          prefixOverlapHitRatePct: 84.6,
          nixlTransferThroughputGbps: 312.5,
          ttftP99Ms: 410,
          posture: 'nixl-rdma-kv-overlap-balanced-slo-healthy',
        },
      ]).routeCount,
    ).toBe(1);
    expect(
      computeArgoRolloutsCanaryAnalysisRunHealthSummary([
        {
          id: 'a1',
          rolloutNamespaceCanaryTarget: 'edge-prod :: api-gateway-canary',
          canaryTrafficWeightPct: 25,
          failedOrInconclusiveCount: 0,
          consecutiveSuccessCount: 5,
          posture: 'canary-analysis-consecutive-success-verified',
        },
      ]).analysisRunCount,
    ).toBe(1);
    expect(
      computeClickhouseKeeperRaftQuorumSnapshotSummary([
        {
          id: 'c1',
          keeperEnsembleShardCluster: 'chk-prod :: ensemble-eu-1',
          outstandingRequestsCount: 4,
          raftLogReplicationLagEntries: 12,
          snapshotCreateDurationMs: 680,
          posture: 'nuraft-quorum-synced-snapshot-bounded-healthy',
        },
      ]).ensembleCount,
    ).toBe(1);
  });
});
