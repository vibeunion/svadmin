import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_MEILISEARCH_MODAL_KEDA_STEPCA_STDLIB_FUNCTIONS,
  computeKedaScaledObjectLagSummary,
  computeMeilisearchIndexerTaskSummary,
  computeModalContainerColdStartSummary,
  computeStepcaAcmeRenewalDriftSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  kedaScalerLagVerdictOpenUI,
  meilisearchTaskLagVerdictOpenUI,
  modalColdStartVerdictOpenUI,
  nginxKeepaliveVerdictOpenUI,
  octileSkewnessValueOpenUI,
  openFeatureRolloutVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  stepcaRenewalDriftVerdictOpenUI,
  systemdTimerJitterVerdictOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import {
  createRichSurfaceCatalog,
  createRichSurfaceDefinitions,
} from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-59 Lane 2: OpenUI Meilisearch/Modal/KEDA/StepCA Widgets (203 Rich / 194 Chat / 215 Total) & 349-Fn Zero-Eval Stdlib', () => {
  it('registers >= 203 Rich / >= 194 Chat widgets and >= 349 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(203);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(203);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(194);
    expect(BUILTIN_MEILISEARCH_MODAL_KEDA_STEPCA_STDLIB_FUNCTIONS).toHaveLength(
      8,
    );
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(349);

    for (const spec of BUILTIN_MEILISEARCH_MODAL_KEDA_STEPCA_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('MeilisearchIndexerTaskLagCard');
    expect(guide.markdown).toContain('ModalContainerColdStartCard');
    expect(guide.markdown).toContain('KedaScaledObjectLagCard');
    expect(guide.markdown).toContain('StepcaAcmeRenewalDriftCard');
    expect(guide.markdown).toContain('@MeilisearchTaskLagVerdict');
    expect(guide.markdown).toContain('@OctileSkewnessValue');

    expect(meilisearchTaskLagVerdictOpenUI(12, 1.5, 42)).toBe(
      'AUTOBATCH_QUEUE_DRAINED',
    );
    expect(meilisearchTaskLagVerdictOpenUI(1420, 185, 90)).toBe(
      'ENQUEUED_BACKLOG_STALL_RISK',
    );

    expect(modalColdStartVerdictOpenUI(620, 4, 96)).toBe(
      'MEMORY_SNAPSHOT_WARM_POOL',
    );
    expect(modalColdStartVerdictOpenUI(6200, 0, 40)).toBe(
      'GPU_QUOTA_COLD_BOOT_SPIKE_RISK',
    );

    expect(kedaScalerLagVerdictOpenUI(80, 4, 24)).toBe(
      'EVENT_SCALER_PROPORTIONAL',
    );
    expect(kedaScalerLagVerdictOpenUI(14800, 32, 32)).toBe(
      'MAX_REPLICA_CEILING_BACKLOG_RISK',
    );

    expect(stepcaRenewalDriftVerdictOpenUI(16, 0, true)).toBe(
      'SHORT_LIVED_MTLS_AUTO_ROTATED',
    );
    expect(stepcaRenewalDriftVerdictOpenUI(1.2, 6, false)).toBe(
      'ACME_ORDER_FAIL_OR_EXPIRY_IMMINENT_RISK',
    );

    expect(
      openFeatureRolloutVerdictOpenUI(
        'flag=checkout.v3-settlement; contextKey=targetingKey; defaultVariant=control; weights=control:85,treatment:15',
      ),
    ).toBe('FRACTIONAL_BUCKETED_CANARY_HARDENED');
    expect(
      openFeatureRolloutVerdictOpenUI(
        'flag=billing.instant-payout; contextKey=none; defaultVariant=treatment; weights=treatment:100',
      ),
    ).toBe('FULL_BLAST_NO_CONTEXT_OR_WEIGHT_MISMATCH_RISK');

    expect(
      systemdTimerJitterVerdictOpenUI(
        'OnCalendar=*-*-* 02:15:00; RandomizedDelaySec=120s; AccuracySec=30s; Persistent=true',
      ),
    ).toBe('JITTERED_PERSISTENT_CALENDAR_HARDENED');
    expect(
      systemdTimerJitterVerdictOpenUI(
        'OnCalendar=*-*-* *:*:00/5; RandomizedDelaySec=0s; AccuracySec=1ms; Persistent=false',
      ),
    ).toBe('SUBMINUTE_STORM_OR_TIGHT_ACCURACY_RISK');

    expect(
      nginxKeepaliveVerdictOpenUI(
        'upstream=ledger_api; keepalive=64; keepalive_requests=1000; max_fails=3; proxy_http_version=1.1',
      ),
    ).toBe('HTTP11_POOLED_PASSIVE_HEALTH_HARDENED');
    expect(
      nginxKeepaliveVerdictOpenUI(
        'upstream=legacy_api; keepalive=0; keepalive_requests=100; max_fails=0; proxy_http_version=1.0',
      ),
    ).toBe('HTTP10_OR_ZERO_KEEPALIVE_PORT_EXHAUSTION_RISK');

    expect(
      octileSkewnessValueOpenUI([0, 1, 2, 3, 4, 5, 6, 7, 8], undefined, 4),
    ).toBe(0);
    expect(octileSkewnessValueOpenUI([{ v: 10 }], '__proto__', 4)).toBe(0);

    expect(
      evaluateOpenUIComputed(
        '@OctileSkewnessValue',
        [[0, 1, 2, 3, 4, 5, 6, 7, 8]],
        { data: {}, params: {} },
      ),
    ).toBe(0);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$msIdx = ""',
      '$msAct = ""',
      'ms1 = MeilisearchIndexerTaskLagCard("ms1", {"title":"Meilisearch Indexer Queues","param":"$msIdx","actionLabel":"Compact","actionParam":"$msAct","indexes":[{"id":"mi1","indexUid":"invoices_hybrid_v5","enqueuedTasks":1640,"oldestTaskAgeSec":210.5,"lmdbUsedPct":91.0,"posture":"enqueued-backlog-stall-risk"}]})',
      'md1 = ModalContainerColdStartCard("md1", {"title":"Serverless GPU Pools","pools":[{"id":"mp1","functionPool":"embedder-v3/h100","p95ColdStartMs":5820,"warmBufferContainers":0,"snapshotRestoreHitPct":42.0,"posture":"gpu-quota-cold-boot-spike-risk"}]})',
      'kd1 = KedaScaledObjectLagCard("kd1", {"title":"KEDA ScaledObjects","scalers":[{"id":"ks1","scaledObjectName":"orders-kafka-worker","triggerLagMetric":16200,"activeReplicas":40,"maxReplicaCount":40,"posture":"max-replica-ceiling-backlog-risk"}]})',
      'sc1 = StepcaAcmeRenewalDriftCard("sc1", {"title":"step-ca ACME Authorities","provisioners":[{"id":"sp1","provisionerName":"workload-mtls-ca","minCertRemainingHours":1.5,"failedAcmeOrders1h":7,"ocspStaplingHealthy":false,"posture":"acme-order-fail-or-expiry-imminent-risk"}]})',
      'Stack("h59_meili_modal_keda_stepca_ops", [ms1, md1, kd1, sc1], "Horizon 59 Meilisearch, Modal, KEDA & step-ca Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const svelteOut = compileSurfaceToSvelte(parsed.spec);
    expect(svelteOut.svelteCode).not.toContain('<style');
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="meilisearch-indexer-task-lag-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="modal-container-cold-start-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="keda-scaled-object-lag-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="stepca-acme-renewal-drift-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('invoices_hybrid_v5');
    expect(JSON.stringify(dc)).toContain('Serverless GPU Pools');
    expect(JSON.stringify(wa)).toContain('step-ca ACME Authorities');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('meilisearch-item-mi1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ msIdx: 'mi1' }),
    );
    await fireEvent.click(view.getByTestId('meilisearch-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ msAct: 'mi1' }),
    );

    expect(
      computeMeilisearchIndexerTaskSummary([
        {
          id: 'mi1',
          indexUid: 'idx',
          enqueuedTasks: 1600,
          oldestTaskAgeSec: 200,
          lmdbUsedPct: 90,
          posture: 'enqueued-backlog-stall-risk',
        },
      ]).stalledIndexCount,
    ).toBe(1);
    expect(
      computeModalContainerColdStartSummary([
        {
          id: 'mp1',
          functionPool: 'pool',
          p95ColdStartMs: 5800,
          warmBufferContainers: 0,
          snapshotRestoreHitPct: 40,
          posture: 'gpu-quota-cold-boot-spike-risk',
        },
      ]).coldSpikePoolCount,
    ).toBe(1);
    expect(
      computeKedaScaledObjectLagSummary([
        {
          id: 'ks1',
          scaledObjectName: 'sc',
          triggerLagMetric: 16000,
          activeReplicas: 40,
          maxReplicaCount: 40,
          posture: 'max-replica-ceiling-backlog-risk',
        },
      ]).saturatedScalerCount,
    ).toBe(1);
    expect(
      computeStepcaAcmeRenewalDriftSummary([
        {
          id: 'sp1',
          provisionerName: 'ca',
          minCertRemainingHours: 1.5,
          failedAcmeOrders1h: 7,
          ocspStaplingHealthy: false,
          posture: 'acme-order-fail-or-expiry-imminent-risk',
        },
      ]).riskProvisionerCount,
    ).toBe(1);
  });
});
