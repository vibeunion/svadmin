import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  harborImmutabilityPolicyVerdictOpenUI,
  harborOciCosignGateVerdictOpenUI,
  pulsarBookkeeperAckVerdictOpenUI,
  pulsarBookkeeperPolicyVerdictOpenUI,
  rookcephBluestoreCrushVerdictOpenUI,
  rookcephCrushPolicyVerdictOpenUI,
  rousseeuwCrouxSnScaleValueOpenUI,
  supersetCelerySqlTimeoutVerdictOpenUI,
} from './openui-rookceph-pulsar-harbor-superset-stdlib.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import {
  computeHarborOciCosignImmutabilitySummary,
  computePulsarBookkeeperEnsembleAckSummary,
  computeRookcephBluestoreCrushQuorumSummary,
  computeSupersetCelerySqlQueryTimeoutSummary,
} from './rookceph-pulsar-harbor-superset-definitions.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-71 OpenUI 251-Rich / 242-Chat dual-surface widgets & 445-function zero-eval stdlib', () => {
  it('registers 251 rich widgets, 242 chat widgets, and 447/445+ zero-eval stdlib functions including Rousseeuw-Croux Sn scale', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(251);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(242);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(445);

    expect(rookcephBluestoreCrushVerdictOpenUI(0, 62.4, 0)).toBe('ROOKCEPH-CRUSH-QUORUM-CLEAN');
    expect(rookcephBluestoreCrushVerdictOpenUI(2, 78, 0)).toBe('NEARFULL-OSD-OR-BACKFILL-WATCH');
    expect(rookcephBluestoreCrushVerdictOpenUI(0, 65, 1)).toBe(
      'UNDERSIZED-PG-OR-SCRUB-INCONSISTENT-RISK',
    );

    expect(pulsarBookkeeperAckVerdictOpenUI(0, 3.8, 24.5)).toBe('PULSAR-BOOKIE-QUORUM-HEALTHY');
    expect(pulsarBookkeeperAckVerdictOpenUI(1, 25, 40)).toBe('JOURNAL-FSYNC-OR-BACKLOG-WATCH');
    expect(pulsarBookkeeperAckVerdictOpenUI(6, 95, 93)).toBe(
      'UNDERREPLICATED-LEDGER-OR-QUOTA-BLOCK-RISK',
    );

    expect(harborOciCosignGateVerdictOpenUI(0, 0, 4.2)).toBe('HARBOR-OCI-COSIGN-VERIFIED');
    expect(harborOciCosignGateVerdictOpenUI(2, 0, 12)).toBe('HIGH-CVE-OR-GC-BACKLOG-WATCH');
    expect(harborOciCosignGateVerdictOpenUI(0, 1, 10)).toBe(
      'UNSIGNED-DIGEST-OR-CRITICAL-CVE-RISK',
    );

    expect(supersetCelerySqlTimeoutVerdictOpenUI(4, 6.4, 0)).toBe('SUPERSET-CELERY-SQL-HEALTHY');
    expect(supersetCelerySqlTimeoutVerdictOpenUI(20, 35, 0)).toBe(
      'CELERY-QUEUE-OR-SLOW-QUERY-WATCH',
    );
    expect(supersetCelerySqlTimeoutVerdictOpenUI(72, 140, 6)).toBe(
      'SQL-TIMEOUT-SPIKE-OR-WORKER-STARVATION-RISK',
    );

    expect(
      rookcephCrushPolicyVerdictOpenUI(
        'poolName=rbd-nvme-prod; replicaSize=3; minSize=2; failureDomain=zone; pgAutoscaleMode=on; deepScrubIntervalHours=168',
      ),
    ).toBe('ROOKCEPH-CRUSH-HARDENED');
    expect(rookcephCrushPolicyVerdictOpenUI('__proto__=bad')).toBe('INVALID-ROOKCEPH-SPEC');

    expect(
      pulsarBookkeeperPolicyVerdictOpenUI(
        'topicNamespace=persistent.payments/ledger-events; ensembleSize=3; writeQuorum=3; ackQuorum=2; deduplicationEnabled=true; backlogQuotaRetentionPolicy=producer_request_hold',
      ),
    ).toBe('PULSAR-BOOKIE-HARDENED');

    expect(
      harborImmutabilityPolicyVerdictOpenUI(
        'projectRepo=prod-core/payment-gateway; severityGate=high; requireCosignSignature=true; immutableReleaseTags=true; preventUnsignedPull=true; untaggedGcWindowHours=72',
      ),
    ).toBe('HARBOR-OCI-COSIGN-HARDENED');

    // Rousseeuw & Croux (1993) Sn on [1, 2, 3, 4, 5] => inner himeds [2, 1, 1, 1, 2] => lomed 1 => 1.1926
    expect(rousseeuwCrouxSnScaleValueOpenUI([1, 2, 3, 4, 5])).toBe(1.1926);
    // 50%-breakdown resistance against gross outlier 1000 => inner himeds [2, 1, 1, 2, 997] => lomed 2 => 2.3852
    expect(
      rousseeuwCrouxSnScaleValueOpenUI(
        [{ v: 1 }, { v: 2 }, { v: 3 }, { v: 4 }, { v: 1000 }],
        'v',
        4,
      ),
    ).toBe(2.3852);
    expect(rousseeuwCrouxSnScaleValueOpenUI([{ v: 1 }], '__proto__')).toBe(0);
  });

  it('summarizes, code-generates, formats IM channel notifications, and renders OpenUI 1.x programs with $param & actionParam', async () => {
    const pools = [
      {
        id: 'p1',
        clusterPoolCrushDomain: 'ceph-prod :: rbd-nvme-prod (zone 3/2)',
        undersizedOrDegradedPgs: 0,
        maxOsdNearfullUsedPct: 62.4,
        scrubInconsistentObjects: 0,
        posture: 'crush-zone-active-clean-scrubbed' as const,
      },
      {
        id: 'p2',
        clusterPoolCrushDomain: 'ceph-scratch :: rbd-legacy (osd 2/1)',
        undersizedOrDegradedPgs: 12,
        maxOsdNearfullUsedPct: 91.2,
        scrubInconsistentObjects: 2,
        posture: 'undersized-pg-or-scrub-inconsistent-risk' as const,
      },
    ];
    expect(computeRookcephBluestoreCrushQuorumSummary(pools).crushOrScrubRiskCount).toBe(1);
    expect(
      computePulsarBookkeeperEnsembleAckSummary([
        {
          id: 't1',
          tenantNamespaceTopicQuorum: 'payments/ledger-events (3/3/2)',
          underReplicatedLedgers: 6,
          bookieJournalSyncP99Ms: 92,
          backlogQuotaUsedPct: 94,
          posture: 'underreplicated-ledger-or-quota-block-risk',
        },
      ]).ledgerOrQuotaRiskCount,
    ).toBe(1);
    expect(
      computeHarborOciCosignImmutabilitySummary([
        {
          id: 'a1',
          projectRepositoryDigestTag: 'legacy-ci/app:latest',
          criticalHighCvesCount: 4,
          unsignedPullAttemptsCount: 2,
          untaggedBlobsGib: 18,
          posture: 'unsigned-digest-or-critical-cve-pull-risk',
        },
      ]).unsignedOrCveRiskCount,
    ).toBe(1);
    expect(
      computeSupersetCelerySqlQueryTimeoutSummary([
        {
          id: 'q1',
          databaseEngineCeleryQueue: 'trino-adhoc :: sql_lab_heavy',
          queuedAsyncQueriesCount: 70,
          queryExecutionP95Sec: 135,
          timedOutQueriesPerHour: 7,
          posture: 'sql-timeout-spike-or-worker-starvation-risk',
        },
      ]).timeoutOrStarvationRiskCount,
    ).toBe(1);

    const codegen = renderExtendedSurfaceWidgetMarkup(
      {
        id: 'ceph_card',
        type: 'rookceph-bluestore-crush-quorum-card',
        props: { title: 'Rook-Ceph CRUSH', pools },
      },
      '  ',
      'Rook-Ceph CRUSH',
    );
    expect(codegen?.join('\n')).toContain(
      'data-surface-widget="rookceph-bluestore-crush-quorum-card"',
    );

    const channel = summarizeH65EnterpriseWidget(
      {
        id: 'ceph_card',
        type: 'rookceph-bluestore-crush-quorum-card',
        props: { title: 'Rook-Ceph CRUSH', pools },
      },
      'Rook-Ceph CRUSH',
    );
    expect(channel?.markdown).toContain('rbd-nvme-prod');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedPool = ""',
      '$cephAction = ""',
      'cephCard = RookcephBluestoreCrushQuorumCard("cephCard", {"title":"Rook-Ceph CRUSH Quorum","param":"$selectedPool","actionLabel":"Reweight CRUSH & Scrub","actionParam":"$cephAction","pools":[{"id":"p1","clusterPoolCrushDomain":"ceph-prod :: rbd-nvme-prod (zone 3/2)","undersizedOrDegradedPgs":0,"maxOsdNearfullUsedPct":62.4,"scrubInconsistentObjects":0,"posture":"crush-zone-active-clean-scrubbed"}]})',
      'pulCard = PulsarBookkeeperEnsembleAckCard("pulCard", {"title":"Pulsar BookKeeper Quorum","topics":[{"id":"t1","tenantNamespaceTopicQuorum":"payments/ledger-events (3/3/2)","underReplicatedLedgers":0,"bookieJournalSyncP99Ms":3.8,"backlogQuotaUsedPct":24.5,"posture":"ensemble-quorum-synced-dedup-clean"}]})',
      'harCard = HarborOciCosignImmutabilityCard("harCard", {"title":"Harbor OCI Cosign Gate","artifacts":[{"id":"a1","projectRepositoryDigestTag":"prod-core/payment-gateway:v2.14.0","criticalHighCvesCount":0,"unsignedPullAttemptsCount":0,"untaggedBlobsGib":4.2,"posture":"cosign-verified-zero-critical-immutable"}]})',
      'supCard = SupersetCelerySqlQueryTimeoutCard("supCard", {"title":"Superset Celery SQL","queues":[{"id":"q1","databaseEngineCeleryQueue":"trino-finops :: sql_lab_async_fast","queuedAsyncQueriesCount":4,"queryExecutionP95Sec":6.4,"timedOutQueriesPerHour":0,"posture":"async-celery-bounded-cache-warm"}]})',
      'Stack("h71_ops_stack", [cephCard, pulCard, harCard, supCard], "Horizon 71 Ops", "column")',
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
    await fireEvent.click(screen.getByText('Reweight CRUSH & Scrub'));
    expect(onParamChange).toHaveBeenCalled();
  });
});
