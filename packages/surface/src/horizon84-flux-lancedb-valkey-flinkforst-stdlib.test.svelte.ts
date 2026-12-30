import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeFlinkForstDisaggregatedWatermarkIdlenessSummary,
  computeFluxOciCosignDriftRemediationSummary,
  computeLancedbV2FragmentCompactionRetentionSummary,
  computeValkeyEvictionDefragReplbufferAclSummary,
} from './flux-lancedb-valkey-flinkforst-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  HUBER_MAD_GAUSSIAN_CONSISTENCY,
  HUBER_ONESTEP_LOCATION_BREAKDOWN_POINT,
  HUBER_ONESTEP_LOCATION_DEFAULT_K,
  flinkForstDisaggregatedWatermarkIdlenessVerdictOpenUI,
  fluxOciCosignDriftRemediationVerdictOpenUI,
  fluxOciVerifyDriftRemediationPolicyVerdictOpenUI,
  huberOneStepLocationValueOpenUI,
  lancedbFragmentCompactionVersionRetentionPolicyVerdictOpenUI,
  lancedbV2FragmentCompactionRetentionVerdictOpenUI,
  valkeyEvictionDefragReplBufferAclVerdictOpenUI,
  valkeyMemoryEvictionLuaAclPolicyVerdictOpenUI,
} from './openui-flux-lancedb-valkey-flinkforst-stdlib.js';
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

describe('Horizon-84 OpenUI 303-Rich / 294-Chat / 315-Total Surface Widgets & 549-function zero-eval Huber One-Step M-Location stdlib', () => {
  it('registers 303 rich widgets, 294 chat widgets (315 total widgets), and 549 zero-eval stdlib functions including Huber (1964) / Bickel (1975) 50%-breakdown One-Step Huber M-Estimator of Location', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(303);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(294);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(549);
    expect(HUBER_ONESTEP_LOCATION_DEFAULT_K).toBe(1.345);
    expect(HUBER_ONESTEP_LOCATION_BREAKDOWN_POINT).toBe(0.5);
    expect(HUBER_MAD_GAUSSIAN_CONSISTENCY).toBe(1.4826);

    const widgetSvelte = readFileSync(
      resolve(HERE, 'components/FluxLancedbValkeyFlinkforstSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSvelte).not.toContain('<style');

    expect(fluxOciCosignDriftRemediationVerdictOpenUI(18, 0, 48.5)).toBe(
      'OCI-COSIGN-PINNED-DRIFT-REMEDIATION-HEALTHY',
    );
    expect(fluxOciCosignDriftRemediationVerdictOpenUI(180, 2, 76.0)).toBe(
      'KEYLESS-ROOT-WARN-DRIFT-OR-CONCURRENCY-WATCH',
    );
    expect(fluxOciCosignDriftRemediationVerdictOpenUI(900, 7, 91.0)).toBe(
      'UNVERIFIED-OCI-FORCE-PRUNE-OR-OOM-STALL-RISK',
    );

    expect(lancedbV2FragmentCompactionRetentionVerdictOpenUI(14, 4.2, 0.3)).toBe(
      'V2-COMPACTED-VERIFIED-GC-HNSW-HEALTHY',
    );
    expect(lancedbV2FragmentCompactionRetentionVerdictOpenUI(140, 18.0, 3.0)).toBe(
      'SMALL-FRAGMENT-BACKLOG-OR-TOMBSTONE-WATCH',
    );
    expect(lancedbV2FragmentCompactionRetentionVerdictOpenUI(720, 42.0, 11.0)).toBe(
      'TINY-FRAGMENT-IOPS-STORM-OR-UNVERIFIED-GC-RISK',
    );

    expect(valkeyEvictionDefragReplBufferAclVerdictOpenUI(62.4, 1.14, 19.0)).toBe(
      'LFU-DEFRAG-BOUNDED-REPLBUFFER-ACL-HEALTHY',
    );
    expect(valkeyEvictionDefragReplBufferAclVerdictOpenUI(81.0, 1.65, 62.0)).toBe(
      'MEMORY-PRESSURE-FRAG-RATIO-OR-REPLBUFFER-WATCH',
    );
    expect(valkeyEvictionDefragReplBufferAclVerdictOpenUI(95.0, 2.5, 91.0)).toBe(
      'NOEVICTION-STALL-REPL-RESYNC-LOOP-OR-LUA-ACL-RISK',
    );

    expect(flinkForstDisaggregatedWatermarkIdlenessVerdictOpenUI(96.2, 0, 420)).toBe(
      'FORST-SSD-CACHE-IDLE-WATERMARK-UNALIGNED-HEALTHY',
    );
    expect(flinkForstDisaggregatedWatermarkIdlenessVerdictOpenUI(88.5, 45, 7500)).toBe(
      'FORST-CACHE-DIP-OR-CHECKPOINT-ALIGNMENT-WATCH',
    );
    expect(flinkForstDisaggregatedWatermarkIdlenessVerdictOpenUI(81.0, 180, 42000)).toBe(
      'IDLE-PARTITION-FROZEN-WATERMARK-OR-STATE-OOM-RISK',
    );

    expect(
      fluxOciVerifyDriftRemediationPolicyVerdictOpenUI(
        'reconciliationProfile=flux-prod-clusters; ociVerifyProvider=cosign; trustedRootPinned=true; pruneEnabled=true; statefulPruneDisabledAnnotation=true; forceRecreateEnabled=false; helmDriftDetectionMode=enabled; upgradeRemediationRetries=3; kustomizeConcurrentWorkers=8; sourceControllerCve202647680Patched=true',
      ),
    ).toBe('OCI-COSIGN-PINNED-DRIFT-REMEDIATION-CVE2026-47680-HARDENED');
    expect(
      lancedbFragmentCompactionVersionRetentionPolicyVerdictOpenUI(
        'datasetProfile=lance-rag-embeddings-prod; dataStorageVersion=2.1; targetRowsPerFragment=1048576; materializeDeletionsThreshold=0.10; maxOverlaysPerFragment=8; cleanupOlderThanHours=168; deleteUnverifiedEnabled=false; shallowCloneSourceTagged=true; vectorIndexType=IVF_HNSW_SQ',
      ),
    ).toBe('LANCE-V2-COMPACTED-VERIFIED-RETENTION-HNSW-SQ-HARDENED');
    expect(
      valkeyMemoryEvictionLuaAclPolicyVerdictOpenUI(
        'clusterProfile=valkey9-session-cache-prod; maxmemoryPolicy=allkeys-lfu; activeDefragIgnoreMb=128; activeDefragThresholdLowerPct=10; replicaOutputBufferHardMb=1024; pubsubOutputBufferHardMb=64; luaEvalScriptingDisabledForApps=true; valkeyVersionCve202549844Patched=true; tlsResp3Enforced=true',
      ),
    ).toBe('LFU-BOUNDED-REPLBUFFER-LUA-ACL-CVE2025-49844-HARDENED');

    // Symmetric clean sample [10, 12, 14, 16, 18] -> exact center 14
    expect(huberOneStepLocationValueOpenUI([10, 12, 14, 16, 18])).toBe(14);
    // Asymmetric clean + extreme outlier [21, 22, 24, 26, 9500]: T0=24, MAD=2, S0=2.9652 -> 24.247
    expect(huberOneStepLocationValueOpenUI([21, 22, 24, 26, 9500], 1.345, 3)).toBe(24.247);
    // Tied/constant observations -> S0 = 0 fallback to T0
    expect(huberOneStepLocationValueOpenUI([42, 42, 42, 42])).toBe(42);
    // Prototype-pollution field rejected safely -> 0
    expect(
      huberOneStepLocationValueOpenUI([{ latencyMs: 12 }], '__proto__'),
    ).toBe(0);

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(
      registry.invoke('@HuberOneStepLocationValue', [
        [
          { latencyMs: 21 },
          { latencyMs: 22 },
          { latencyMs: 24 },
          { latencyMs: 26 },
          { latencyMs: 9500 },
        ],
        'latencyMs',
        1.345,
        3,
      ]),
    ).toEqual({
      ok: true,
      value: 24.247,
    });
  });

  it('parses OpenUI 1.x positional programs, binds $param & actionParam, emits zero-<style> Svelte 5 codegen, and formats IM channel lines for all 4 Horizon-84 widgets', async () => {
    const rich = createRichSurfaceCatalog();
    const program = [
      '$selectedFlux = ""',
      '$fluxAct = ""',
      '$selectedLance = ""',
      '$selectedValkey = ""',
      '$selectedFlink = ""',
      'fluxCard = FluxOciCosignDriftRemediationCard("fluxCard", {"title":"Flux OCI Monitor","param":"$selectedFlux","actionLabel":"Reconcile OCI","actionParam":"$fluxAct","reconcilers":[{"id":"flx-1","clusterNamespaceWorkload":"prod-eu :: billing-helm","reconcileLagSeconds":22,"driftedResourceCount":0,"controllerMemoryUsagePct":49.0,"posture":"oci-cosign-pinned-drift-remediation-healthy"}]})',
      'lanceCard = LancedbV2FragmentCompactionRetentionCard("lanceCard", {"title":"LanceDB V2 Compaction","param":"$selectedLance","datasets":[{"id":"lnc-1","tableUriPartitionShard":"s3://lake/emb_v2 :: p0","uncompactedSmallFragmentCount":16,"deletionTombstoneRatioPct":5.0,"occCommitConflictRatePct":0.2,"posture":"v2-compacted-verified-gc-hnsw-healthy"}]})',
      'valkeyCard = ValkeyEvictionDefragReplbufferAclCard("valkeyCard", {"title":"Valkey v9.0 Buffer Guard","param":"$selectedValkey","shards":[{"id":"vk-1","shardPrimaryReplicaPair":"valkey9 :: shard-01","usedMemoryRatioPct":64.0,"memFragmentationRatio":1.12,"replicaBufferUtilizationPct":18.0,"posture":"lfu-defrag-bounded-replbuffer-acl-healthy"}]})',
      'flinkCard = FlinkForstDisaggregatedWatermarkIdlenessCard("flinkCard", {"title":"Flink ForSt Watermark","param":"$selectedFlink","operators":[{"id":"flk-1","jobOperatorSubtaskGroup":"attrib :: join-0","forstBlockCacheHitRatePct":96.5,"idlePartitionFrozenWatermarkSec":0,"checkpointAlignmentDurationMs":380,"posture":"forst-ssd-cache-idle-watermark-unaligned-healthy"}]})',
      'Stack("h84_ops_stack", [fluxCard, lanceCard, valkeyCard, flinkCard], "Horizon 84 Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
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

    await fireEvent.click(screen.getByText('prod-eu :: billing-helm'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Reconcile OCI'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'flux-oci-cosign-drift-remediation-card',
      'lancedb-v2-fragment-compaction-retention-card',
      'valkey-eviction-defrag-replbuffer-acl-card',
      'flink-forst-disaggregated-watermark-idleness-card',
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
      computeFluxOciCosignDriftRemediationSummary([
        {
          id: 'flx-r',
          clusterNamespaceWorkload: 'prod :: app',
          reconcileLagSeconds: 750,
          driftedResourceCount: 6,
          controllerMemoryUsagePct: 91,
          posture: 'unverified-oci-force-prune-or-oom-stall-risk',
        },
      ]).unverifiedOrOomRiskCount,
    ).toBe(1);
    expect(
      computeLancedbV2FragmentCompactionRetentionSummary([
        {
          id: 'lnc-r',
          tableUriPartitionShard: 's3://lake/t',
          uncompactedSmallFragmentCount: 620,
          deletionTombstoneRatioPct: 40,
          occCommitConflictRatePct: 10,
          posture: 'tiny-fragment-iops-storm-or-unverified-gc-risk',
        },
      ]).iopsStormOrUnverifiedGcRiskCount,
    ).toBe(1);
    expect(
      computeValkeyEvictionDefragReplbufferAclSummary([
        {
          id: 'vk-r',
          shardPrimaryReplicaPair: 'vk :: s1',
          usedMemoryRatioPct: 94,
          memFragmentationRatio: 2.4,
          replicaBufferUtilizationPct: 89,
          posture: 'noeviction-stall-repl-resync-loop-or-lua-acl-risk',
        },
      ]).stallOrResyncLoopRiskCount,
    ).toBe(1);
    expect(
      computeFlinkForstDisaggregatedWatermarkIdlenessSummary([
        {
          id: 'fk-r',
          jobOperatorSubtaskGroup: 'job :: op',
          forstBlockCacheHitRatePct: 80,
          idlePartitionFrozenWatermarkSec: 200,
          checkpointAlignmentDurationMs: 45000,
          posture: 'idle-partition-frozen-watermark-or-state-oom-risk',
        },
      ]).frozenWatermarkOrOomRiskCount,
    ).toBe(1);
  });
});
