import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import { createOpenUIFunctionRegistry } from './openui-lang-v1.js';
import {
  giniMeanDifferenceScaleValueOpenUI,
  qdrantCollectionPolicyVerdictOpenUI,
  qdrantHnswQuantizationVerdictOpenUI,
  redpandaRackTieredPolicyVerdictOpenUI,
  redpandaTieredStorageVerdictOpenUI,
  starrocksCnDatacacheSpillVerdictOpenUI,
  tailscaleAclSshPolicyVerdictOpenUI,
  tailscaleSshRecorderVerdictOpenUI,
} from './openui-qdrant-redpanda-tailscale-starrocks-stdlib.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import {
  computeQdrantHnswQuantizationRecallSummary,
  computeRedpandaTieredStorageRaftCacheSummary,
  computeStarrocksLakehouseCnSpillSummary,
  computeTailscaleSshRecorderPostureSummary,
} from './qdrant-redpanda-tailscale-starrocks-definitions.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-76 OpenUI 271-Rich / 262-Chat dual-surface widgets & 485-function zero-eval stdlib', () => {
  it('registers 271 rich widgets, 262 chat widgets, and 485 zero-eval stdlib functions including Gini (1912) / David (1968) L-moment scale', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(271);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(262);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(485);

    expect(qdrantHnswQuantizationVerdictOpenUI(98.4, 74.5, 0.4)).toBe(
      'QDRANT-HNSW-QUANTIZED-INDEXED-FAST',
    );
    expect(qdrantHnswQuantizationVerdictOpenUI(92.0, 40, 2)).toBe(
      'RESCORE-OVERSAMPLING-OR-RAM-DRIFT-WATCH',
    );
    expect(qdrantHnswQuantizationVerdictOpenUI(84.0, 50, 31)).toBe(
      'RECALL-COLLAPSE-OR-UNINDEXED-PAYLOAD-OOM-RISK',
    );

    expect(redpandaTieredStorageVerdictOpenUI(18, 96.2, 0)).toBe(
      'REDPANDA-TIERED-S3-NVME-RAFT-FAST',
    );
    expect(redpandaTieredStorageVerdictOpenUI(180, 88, 0)).toBe(
      'UPLOAD-LAG-OR-CACHE-EVICTION-WATCH',
    );
    expect(redpandaTieredStorageVerdictOpenUI(720, 48, 16)).toBe(
      'TIERED-BACKLOG-DISK-FULL-OR-RAFT-STALL-RISK',
    );

    expect(tailscaleSshRecorderVerdictOpenUI(0, 1, 0)).toBe(
      'TAILSCALE-SSH-FAILCLOSED-POSTURE-VERIFIED',
    );
    expect(tailscaleSshRecorderVerdictOpenUI(0, 6, 2)).toBe(
      'CHECK-REAUTH-DUE-OR-RECORDER-LATENCY-WATCH',
    );
    expect(tailscaleSshRecorderVerdictOpenUI(3, 30, 0)).toBe(
      'FAILOPEN-UNRECORDED-OR-POSTURE-BYPASS-RISK',
    );

    expect(starrocksCnDatacacheSpillVerdictOpenUI(94.6, 1.2, 22)).toBe(
      'STARROCKS-CN-DATACACHE-ZERO-SPILL-FAST',
    );
    expect(starrocksCnDatacacheSpillVerdictOpenUI(78, 12, 95)).toBe(
      'MODERATE-SPILL-OR-REMOTE-SCAN-WATCH',
    );
    expect(starrocksCnDatacacheSpillVerdictOpenUI(48, 55, 310)).toBe(
      'CN-SPILL-THRASH-OR-OBJECT-IO-SATURATION-RISK',
    );

    expect(
      qdrantCollectionPolicyVerdictOpenUI(
        'collectionName=rag_chunks_prod; quantizationMode=scalar_int8; hnswM=16; efConstruct=128; onDiskVectors=true; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=true',
      ),
    ).toBe('QDRANT-HNSW-POLICY-HARDENED');
    expect(
      redpandaRackTieredPolicyVerdictOpenUI(
        'topicClusterProfile=rp-payments-ledger-prod; cloudStorageMode=read_write; replicationFactor=3; localCacheMaxPercent=70; uploadLagAlertSec=60; enforceRackAwareness=true; writeCachingMode=false',
      ),
    ).toBe('REDPANDA-TIERED-RACK-HARDENED');
    expect(
      tailscaleAclSshPolicyVerdictOpenUI(
        'tailnetRuleName=prod-sre-bastion-ssh; sshAction=check; checkPeriodMinutes=120; recorderFailureMode=fail_closed; requireDevicePostureTag=true; allowRootPrincipal=false',
      ),
    ).toBe('TAILSCALE-SSH-RECORDER-HARDENED');

    // Gini Mean Difference on [0, 5, 10]: GMD = 20/3 = 6.6666667; sigma_Gini = 0.88622692545 * 20/3 = 5.9082
    expect(giniMeanDifferenceScaleValueOpenUI([10, 0, 5], undefined, 4)).toBe(5.9082);
    expect(
      giniMeanDifferenceScaleValueOpenUI(
        [{ p99: 10 }, { p99: 0 }, { p99: 5 }],
        'p99',
        4,
      ),
    ).toBe(5.9082);
    expect(giniMeanDifferenceScaleValueOpenUI([{ p99: 10 }], '__proto__', 4)).toBe(0);

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(registry.has('@GiniMeanDifferenceScaleValue')).toBe(true);
    expect(registry.has('@QdrantHnswQuantizationVerdict')).toBe(true);
  });

  it('parses, renders, binds $param/actionParam, emits zero-<style> Svelte 5 codegen, and formats IM summaries for all 4 Horizon-76 widgets', async () => {
    const widgetSrc = readFileSync(
      resolve(HERE, './components/QdrantRedpandaTailscaleStarrocksSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSrc).not.toContain('<style');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$qdrantCol = ""',
      '$qdrantAct = ""',
      'qCard = QdrantHnswQuantizationRecallCard("qCard", {"title":"Qdrant Recall","param":"$qdrantCol","actionLabel":"Reindex HNSW","actionParam":"$qdrantAct","collections":[{"id":"qd1","clusterCollectionShardGroup":"qdrant-prod :: rag_chunks","recallAt10Pct":98.4,"quantizedRamSavingsPct":74.5,"unindexedPayloadScanPct":0.4,"posture":"quantized-hnsw-high-recall-indexed-fast"}]})',
      'rCard = RedpandaTieredStorageRaftCacheCard("rCard", {"title":"Redpanda Tiered","param":"$rpCluster","clusters":[{"id":"rp1","clusterTopicPartitionRack":"rp-prod :: payments","cloudUploadLagSec":18,"localNvmeCacheHitPct":96.2,"raftWriteBlockedPerMin":0,"posture":"tiered-s3-synced-nvme-cache-raft-fast"}]})',
      'tCard = TailscaleSshRecorderPostureCard("tCard", {"title":"Tailscale SSH","param":"$tsRule","tailnets":[{"id":"ts1","tailnetBastionRuleTarget":"corp.ts.net :: tag:sre","unrecordedFailOpenSessions":0,"devicePostureRejectsPerMin":1,"checkReauthOverdueSessions":0,"posture":"failclosed-recorder-check-posture-verified"}]})',
      'sCard = StarrocksLakehouseCnSpillCard("sCard", {"title":"StarRocks CN","param":"$srWh","warehouses":[{"id":"sr1","warehouseCatalogCnGroup":"sr-prod :: iceberg_bi","datacacheHitPct":94.6,"diskSpillGbPerMin":1.2,"remoteIoQueueLatencyMs":22,"posture":"cn-datacache-hot-zero-spill-fast"}]})',
      'Stack("h76_ops_stack", [qCard, rCard, tCard, sCard], "Horizon 76 Ops", "column")',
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

    await fireEvent.click(screen.getByText('qdrant-prod :: rag_chunks'));
    expect(onParamChange).toHaveBeenCalled();
    await fireEvent.click(screen.getByText('Reindex HNSW'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'qdrant-hnsw-quantization-recall-card',
      'redpanda-tiered-storage-raft-cache-card',
      'tailscale-ssh-recorder-posture-card',
      'starrocks-lakehouse-cn-spill-card',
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
      computeQdrantHnswQuantizationRecallSummary([
        {
          id: 'qd1',
          clusterCollectionShardGroup: 'qdrant-prod',
          recallAt10Pct: 85,
          quantizedRamSavingsPct: 70,
          unindexedPayloadScanPct: 30,
          posture: 'recall-collapse-or-unindexed-payload-oom-risk',
        },
      ]).recallOrOomRiskCount,
    ).toBe(1);
    expect(
      computeRedpandaTieredStorageRaftCacheSummary([
        {
          id: 'rp1',
          clusterTopicPartitionRack: 'rp-prod',
          cloudUploadLagSec: 650,
          localNvmeCacheHitPct: 50,
          raftWriteBlockedPerMin: 12,
          posture: 'tiered-backlog-disk-full-or-raft-stall-risk',
        },
      ]).raftOrBacklogRiskCount,
    ).toBe(1);
    expect(
      computeTailscaleSshRecorderPostureSummary([
        {
          id: 'ts1',
          tailnetBastionRuleTarget: 'corp.ts.net',
          unrecordedFailOpenSessions: 2,
          devicePostureRejectsPerMin: 4,
          checkReauthOverdueSessions: 1,
          posture: 'failopen-unrecorded-or-posture-bypass-risk',
        },
      ]).unrecordedOrBypassRiskCount,
    ).toBe(1);
    expect(
      computeStarrocksLakehouseCnSpillSummary([
        {
          id: 'sr1',
          warehouseCatalogCnGroup: 'sr-prod',
          datacacheHitPct: 52,
          diskSpillGbPerMin: 48,
          remoteIoQueueLatencyMs: 280,
          posture: 'cn-spill-thrash-or-object-io-saturation-risk',
        },
      ]).spillOrIoSaturationRiskCount,
    ).toBe(1);
  });
});
