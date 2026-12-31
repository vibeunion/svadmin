import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeGravitinoMetalakeFilesetCredentialVendingSummary,
  computeKarmadaMulticlusterPropagationFailoverSummary,
  computeOpensearchOndiskVectorRemoteStoreSummary,
  computeSeaweedfsErasureVolumeFilerMetaSummary,
} from './gravitino-karmada-opensearch-seaweedfs-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  ROUSSEEUW_CROUX_SN_BREAKDOWN_POINT,
  ROUSSEEUW_CROUX_SN_GAUSSIAN_CONSISTENCY,
  ROUSSEEUW_CROUX_SN_GAUSSIAN_EFFICIENCY,
  gravitinoMetalakeCredentialVendingVerdictOpenUI,
  gravitinoMetalakeVendingPolicyVerdictOpenUI,
  karmadaPropagationFailoverPolicyVerdictOpenUI,
  karmadaPropagationFailoverVerdictOpenUI,
  opensearchOndiskVectorPolicyVerdictOpenUI,
  opensearchOndiskVectorRemoteLagVerdictOpenUI,
  resolveRousseeuwCrouxSnFiniteCorrection,
  crouxRousseeuwFiniteSampleSnScaleValueOpenUI,
  seaweedfsErasureFilerMetaVerdictOpenUI,
} from './openui-gravitino-karmada-opensearch-seaweedfs-stdlib.js';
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

describe('Horizon-85 OpenUI 307-Rich / 298-Chat / 319-Total Surface Widgets & 557-function zero-eval Rousseeuw-Croux Sn Scale stdlib', () => {
  it('registers 307 rich widgets, 298 chat widgets (319 total widgets), and 557 zero-eval stdlib functions including Rousseeuw & Croux (1993, JASA 88:1273) 50%-breakdown Pairwise-Median Sn Scale Estimator', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(307);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(298);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(557);
    expect(ROUSSEEUW_CROUX_SN_GAUSSIAN_CONSISTENCY).toBe(1.1926);
    expect(ROUSSEEUW_CROUX_SN_BREAKDOWN_POINT).toBe(0.5);
    expect(ROUSSEEUW_CROUX_SN_GAUSSIAN_EFFICIENCY).toBe(0.5823);
    expect(resolveRousseeuwCrouxSnFiniteCorrection(2)).toBe(0.743);
    expect(resolveRousseeuwCrouxSnFiniteCorrection(5)).toBe(1.351);
    expect(resolveRousseeuwCrouxSnFiniteCorrection(10)).toBe(1.0);
    expect(resolveRousseeuwCrouxSnFiniteCorrection(11)).toBeCloseTo(11 / 10.1, 6);

    const widgetSvelte = readFileSync(
      resolve(HERE, 'components/GravitinoKarmadaOpensearchSeaweedfsSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSvelte).not.toContain('<style');

    expect(gravitinoMetalakeCredentialVendingVerdictOpenUI(1800, 4.5, 0)).toBe(
      'METALAKE-RBAC-OWNER-VENDED-FILESET-HEALTHY',
    );
    expect(gravitinoMetalakeCredentialVendingVerdictOpenUI(7200, 22.0, 2)).toBe(
      'EXTENDED-VENDED-TTL-OR-GVFS-CACHE-WATCH',
    );
    expect(gravitinoMetalakeCredentialVendingVerdictOpenUI(36000, 55.0, 8)).toBe(
      'PASSTHROUGH-OWNERLESS-OR-STATIC-AKSK-LEAK-RISK',
    );

    expect(karmadaPropagationFailoverVerdictOpenUI(6, 0, 0)).toBe(
      'GRACEFUL-FAILOVER-ESTIMATOR-QUORUM-HEALTHY',
    );
    expect(karmadaPropagationFailoverVerdictOpenUI(65, 2, 16)).toBe(
      'SHORT-GRACE-OR-ESTIMATOR-SKEW-WATCH',
    );
    expect(karmadaPropagationFailoverVerdictOpenUI(240, 7, 42)).toBe(
      'IMMEDIATE-PURGE-SPLIT-BRAIN-OR-EVICTION-RISK',
    );

    expect(opensearchOndiskVectorRemoteLagVerdictOpenUI(42.0, 8, 98.4)).toBe(
      'ONDISK-FAISS-RESCORE-REMOTESTORE-HEALTHY',
    );
    expect(opensearchOndiskVectorRemoteLagVerdictOpenUI(68.0, 45, 93.0)).toBe(
      'KNN-MEMORY-PRESSURE-OR-REMOTE-LAG-WATCH',
    );
    expect(opensearchOndiskVectorRemoteLagVerdictOpenUI(88.0, 180, 82.0)).toBe(
      'KNN-CIRCUIT-BREAKER-TRIP-OR-REPLICATION-STALL-RISK',
    );

    expect(seaweedfsErasureFilerMetaVerdictOpenUI(8.2, 6.4, 1)).toBe(
      'EC-10PLUS4-VACUUMED-FILER-LEVELDB-HEALTHY',
    );
    expect(seaweedfsErasureFilerMetaVerdictOpenUI(28.0, 42.0, 9)).toBe(
      'GARBAGE-RATIO-OR-NEEDLE-EXTENT-BREAK-WATCH',
    );
    expect(seaweedfsErasureFilerMetaVerdictOpenUI(52.0, 160.0, 32)).toBe(
      'NO-FREE-EC-SLOTS-OR-FILER-META-STALL-RISK',
    );

    expect(
      gravitinoMetalakeVendingPolicyVerdictOpenUI(
        'metalakeProfile=gravitino-ai-lakehouse-prod; authorizationEnabled=true; authorizerMode=rbac-dac-enforced; metalakeOwnerAssigned=true; credentialVendingProvider=s3-sts; vendedCredentialTtlSec=1800; filesetLocationPrefixConfined=true; staticSecretsExcludedFromGetCredentials=true; modelPrivilegeMode=register-link-v2',
      ),
    ).toBe('METALAKE-RBAC-OWNER-PINNED-VENDED-FILESET-CREDENTIAL-HARDENED');
    expect(
      karmadaPropagationFailoverPolicyVerdictOpenUI(
        'propagationProfile=karmada-multicluster-prod; purgeMode=Gracefully; gracePeriodSeconds=300; preserveResourcesOnDeletion=true; schedulerEstimatorEnabled=true; minAvailableClusters=2; clusterTaintTolerationSec=120; conflictResolutionMode=Abort',
      ),
    ).toBe('GRACEFUL-FAILOVER-ESTIMATOR-STATEFUL-PRESERVED-HARDENED');
    expect(
      opensearchOndiskVectorPolicyVerdictOpenUI(
        'indexClusterProfile=opensearch-vector-rag-prod; vectorMemoryMode=on_disk; compressionLevel=16x; rescoreOversampleFactor=3.0; remoteStoreEnabled=true; segmentReplicationEnabled=true; maxRemoteStoreLagSec=15; knnCircuitBreakerLimitPct=50',
      ),
    ).toBe('ON-DISK-COMPRESSED-RESCORE-REMOTE-STORE-REPLICATION-HARDENED');

    // Clean sample [10, 12, 14, 16, 18] (n=5, c5=1.351): raw lomed_i(himed_j) = 2 -> 1.351 * 1.1926 * 2 = 3.2224
    expect(crouxRousseeuwFiniteSampleSnScaleValueOpenUI([10, 12, 14, 16, 18])).toBe(3.2224);
    // 40% extreme outlier contamination [10, 12, 14, 5000, 9999] (n=5, 2 of 5 corrupted): raw = 4 -> 6.4448
    expect(crouxRousseeuwFiniteSampleSnScaleValueOpenUI([10, 12, 14, 5000, 9999], 4)).toBe(6.4448);
    // Constant/tied sample -> 0; n <= 1 -> 0; prototype-pollution field -> 0
    expect(crouxRousseeuwFiniteSampleSnScaleValueOpenUI([42, 42, 42, 42])).toBe(0);
    expect(crouxRousseeuwFiniteSampleSnScaleValueOpenUI([42])).toBe(0);
    expect(crouxRousseeuwFiniteSampleSnScaleValueOpenUI([{ p99Ms: 12 }, { p99Ms: 18 }], '__proto__')).toBe(0);

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(
      registry.invoke('@CrouxRousseeuwFiniteSampleSnScaleValue', [
        [
          { p99Ms: 10 },
          { p99Ms: 12 },
          { p99Ms: 14 },
          { p99Ms: 5000 },
          { p99Ms: 9999 },
        ],
        'p99Ms',
        4,
      ]),
    ).toEqual({
      ok: true,
      value: 6.4448,
    });
  });

  it('parses OpenUI 1.x positional programs, binds $param & actionParam, emits zero-<style> Svelte 5 codegen, and formats IM channel lines for all 4 Horizon-85 widgets', async () => {
    const rich = createRichSurfaceCatalog();
    const program = [
      '$selectedGravitino = ""',
      '$gravitinoAct = ""',
      '$selectedKarmada = ""',
      '$selectedOpensearch = ""',
      '$selectedSeaweed = ""',
      'gravCard = GravitinoMetalakeFilesetCredentialVendingCard("gravCard", {"title":"Gravitino Vending Guard","param":"$selectedGravitino","actionLabel":"Rotate STS","actionParam":"$gravitinoAct","metalakes":[{"id":"grav-1","metalakeCatalogFileset":"ai_prod :: s3_fileset_embeddings","vendedCredentialTtlSec":1800,"gvfsFuseMetaCacheMissPct":4.5,"deniedStaticSecretLeakCount":0,"posture":"metalake-rbac-owner-vended-fileset-healthy"}]})',
      'karmadaCard = KarmadaMulticlusterPropagationFailoverCard("karmadaCard", {"title":"Karmada Failover Monitor","param":"$selectedKarmada","propagations":[{"id":"kmd-1","propagationMemberClusterWorkload":"member-ap-1 :: order-ledger","workSyncLagSeconds":6,"pendingFailoverEvictionCount":0,"estimatorUnschedulableRatioPct":0,"posture":"graceful-failover-estimator-quorum-healthy"}]})',
      'osCard = OpensearchOndiskVectorRemoteStoreCard("osCard", {"title":"OpenSearch on_disk Vector","param":"$selectedOpensearch","indices":[{"id":"os-1","indexShardCompressionGroup":"rag-v3 :: 16x-s0","knnOffHeapMemoryPct":42.0,"remoteStoreSegmentLagSec":8,"rescoreRecallAt10Pct":98.4,"posture":"ondisk-faiss-rescore-remotestore-healthy"}]})',
      'swCard = SeaweedfsErasureVolumeFilerMetaCard("swCard", {"title":"SeaweedFS 10+4 EC Monitor","param":"$selectedSeaweed","volumes":[{"id":"sw-1","rackCollectionVolumeGroup":"rack-eu-02 :: kvcache-ec","volumeGarbageRatioPct":8.2,"filerMetaP99LatencyMs":6.4,"needleFiemapExtentBreaks":1,"posture":"ec-10plus4-vacuumed-filer-leveldb-healthy"}]})',
      'Stack("h85_ops_stack", [gravCard, karmadaCard, osCard, swCard], "Horizon 85 Ops", "column")',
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

    await fireEvent.click(screen.getByText('ai_prod :: s3_fileset_embeddings'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Rotate STS'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'gravitino-metalake-fileset-credential-vending-card',
      'karmada-multicluster-propagation-failover-card',
      'opensearch-ondisk-vector-remote-store-card',
      'seaweedfs-erasure-volume-filer-meta-card',
    ]);
    for (const w of parsed.spec.widgets.filter((it) => leafTypes.has(it.type))) {
      const code = renderExtendedSurfaceWidgetMarkup(w, '  ', String(w.props['title'] ?? ''));
      expect(code).not.toBeNull();
      expect((code ?? []).join('\n')).not.toContain('<style');
      const line = summarizeH65EnterpriseWidget(w, String(w.props['title'] ?? ''));
      expect(line).not.toBeNull();
      expect(line?.markdown).toContain(String(w.props['title'] ?? ''));
    }

    expect(
      computeGravitinoMetalakeFilesetCredentialVendingSummary([
        {
          id: 'g1',
          metalakeCatalogFileset: 'm1',
          vendedCredentialTtlSec: 18000,
          gvfsFuseMetaCacheMissPct: 50,
          deniedStaticSecretLeakCount: 6,
          posture: 'passthrough-ownerless-or-static-aksk-leak-risk',
        },
      ]).staticAkskOrOwnerlessRiskCount,
    ).toBe(1);
    expect(
      computeKarmadaMulticlusterPropagationFailoverSummary([
        {
          id: 'k1',
          propagationMemberClusterWorkload: 'c1',
          workSyncLagSeconds: 220,
          pendingFailoverEvictionCount: 6,
          estimatorUnschedulableRatioPct: 40,
          posture: 'immediate-purge-split-brain-or-eviction-risk',
        },
      ]).splitBrainOrEvictionRiskCount,
    ).toBe(1);
    expect(
      computeOpensearchOndiskVectorRemoteStoreSummary([
        {
          id: 'o1',
          indexShardCompressionGroup: 'i1',
          knnOffHeapMemoryPct: 86,
          remoteStoreSegmentLagSec: 140,
          rescoreRecallAt10Pct: 85,
          posture: 'knn-circuit-breaker-trip-or-replication-stall-risk',
        },
      ]).breakerOrReplicationRiskCount,
    ).toBe(1);
    expect(
      computeSeaweedfsErasureVolumeFilerMetaSummary([
        {
          id: 's1',
          rackCollectionVolumeGroup: 'v1',
          volumeGarbageRatioPct: 50,
          filerMetaP99LatencyMs: 150,
          needleFiemapExtentBreaks: 30,
          posture: 'no-free-ec-slots-or-filer-meta-stall-risk',
        },
      ]).ecSlotOrFilerStallRiskCount,
    ).toBe(1);
  });
});
