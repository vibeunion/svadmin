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
  MARONNA_ZAMAR_TAU_BREAKDOWN_POINT,
  MARONNA_ZAMAR_TAU_DEFAULT_C1,
  MARONNA_ZAMAR_TAU_DEFAULT_C2,
  MARONNA_ZAMAR_TAU_GAUSSIAN_CONSISTENCY_C2_3,
  computeMaronnaZamarTauLocationAndScale,
  crossplaneCompositionDriftPolicyVerdictOpenUI,
  crossplaneCompositionFunctionPipelineDriftVerdictOpenUI,
  daprActorPlacementOutboxPolicyVerdictOpenUI,
  daprActorPlacementWorkflowOutboxVerdictOpenUI,
  maronnaZamarTauScaleValueOpenUI,
  quickwitTantivySplitIndexerMergeVerdictOpenUI,
  seatunnelZetaCheckpointCdcPolicyVerdictOpenUI,
  seatunnelZetaCheckpointSplitBackpressureVerdictOpenUI,
} from './openui-seatunnel-crossplane-dapr-quickwit-stdlib.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import {
  computeCrossplaneCompositionFunctionPipelineDriftSummary,
  computeDaprActorPlacementWorkflowOutboxSummary,
  computeQuickwitTantivySplitIndexerMergeSummary,
  computeSeatunnelZetaCheckpointSplitBackpressureSummary,
} from './seatunnel-crossplane-dapr-quickwit-definitions.js';
import type { SurfacePolicy } from './types.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-89 OpenUI 1.x Apache SeaTunnel Zeta, CNCF Crossplane, CNCF Dapr & Quickwit widgets (323 Rich / 314 Chat / 335 Total) + Maronna-Zamar Tau Scale stdlib (589 functions)', () => {
  it('registers 323 Rich / 314 Chat widgets and 589 unique zero-eval stdlib functions with CRAN robustbase::scaleTau2 properties', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(323);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(314);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(589);
    const priorNames = new Set(ALL_EXTENDED_STDLIB_FUNCTIONS.slice(0, -8).map((f) => f.name));
    const h89Names = ALL_EXTENDED_STDLIB_FUNCTIONS.slice(-8).map((f) => f.name);
    expect(new Set(h89Names).size).toBe(8);
    expect(h89Names.every((n) => !priorNames.has(n))).toBe(true);

    expect(MARONNA_ZAMAR_TAU_BREAKDOWN_POINT).toBe(0.5);
    expect(MARONNA_ZAMAR_TAU_DEFAULT_C1).toBe(4.5);
    expect(MARONNA_ZAMAR_TAU_DEFAULT_C2).toBe(3.0);
    expect(MARONNA_ZAMAR_TAU_GAUSSIAN_CONSISTENCY_C2_3).toBeCloseTo(0.9247182570290992, 12);

    // CRAN robustbase::scaleTau2 exact n=2 property: rawTauScale == mad(x, constant=1) = |x2-x1|/2
    const twoPt = computeMaronnaZamarTauLocationAndScale([10, 16], undefined, 6);
    expect(twoPt.rawMad).toBe(3);
    expect(twoPt.rawTauScale).toBe(3);

    // CRAN robustbase::scaleTau2 bounded gross-outlier invariance: c(1:7, 999) == c(1:7, 1e9) identically!
    const tau999 = computeMaronnaZamarTauLocationAndScale([1, 2, 3, 4, 5, 6, 7, 999], undefined, 6);
    const tau1e9 = computeMaronnaZamarTauLocationAndScale(
      [1, 2, 3, 4, 5, 6, 7, 1_000_000_000],
      undefined,
      6,
    );
    expect(tau999.biweightLocation).toBe(tau1e9.biweightLocation);
    expect(tau999.gaussianConsistentTauScale).toBe(tau1e9.gaussianConsistentTauScale);
    expect(tau999.gaussianConsistentTauScale).toBeGreaterThan(2);
    expect(tau999.gaussianConsistentTauScale).toBeLessThan(4);

    // Location-scale equivariance: tau(3 * X + 100) == 3 * tau(X)
    const baseSeries = [2, 4, 5, 7, 8, 11, 13, 15, 19];
    const scaledSeries = baseSeries.map((v) => 3 * v + 100);
    const tBase = maronnaZamarTauScaleValueOpenUI(baseSeries, undefined, 6);
    const tScaled = maronnaZamarTauScaleValueOpenUI(scaledSeries, undefined, 6);
    expect(tScaled).toBeCloseTo(3 * tBase, 5);

    // Object row extraction & prototype-pollution safety
    expect(
      maronnaZamarTauScaleValueOpenUI(
        baseSeries.map((latencyMs) => ({ latencyMs })),
        'latencyMs',
        6,
      ),
    ).toBe(tBase);
    expect(
      maronnaZamarTauScaleValueOpenUI(
        [{ a: 1 }, { a: 2 }, { a: 3 }, { a: 100 }],
        '__proto__',
      ),
    ).toBe(0);

    const widgetSvelte = readFileSync(
      resolve(HERE, 'components/SeatunnelCrossplaneDaprQuickwitSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSvelte).not.toContain('<style');
    expect(widgetSvelte.split('\n').length).toBeLessThan(800);

    expect(seatunnelZetaCheckpointSplitBackpressureVerdictOpenUI(18, 2, 4)).toBe(
      'ZETA-CHECKPOINT-CDC-SPLIT-HEALTHY',
    );
    expect(seatunnelZetaCheckpointSplitBackpressureVerdictOpenUI(76, 12, 20)).toBe(
      'CHECKPOINT-TIMEOUT-RATIO-OR-SPLIT-QUEUE-WATCH',
    );
    expect(seatunnelZetaCheckpointSplitBackpressureVerdictOpenUI(94, 420, 600)).toBe(
      'CHECKPOINT-BARRIER-STALL-OR-LOCALFILE-SPLITBRAIN-RISK',
    );

    expect(crossplaneCompositionFunctionPipelineDriftVerdictOpenUI(140, 0, 1.2)).toBe(
      'PIPELINE-RECONCILE-ORPHAN-SAFE-HEALTHY',
    );
    expect(crossplaneCompositionFunctionPipelineDriftVerdictOpenUI(6200, 32, 40)).toBe(
      'ORPHAN-DELETE-OVERRIDE-OR-FINALIZER-STALL-RISK',
    );

    expect(daprActorPlacementWorkflowOutboxVerdictOpenUI(2.1, 12, 0)).toBe(
      'PLACEMENT-DRAIN-OUTBOX-CIRCUIT-HEALTHY',
    );
    expect(daprActorPlacementWorkflowOutboxVerdictOpenUI(9.5, 8000, 14)).toBe(
      'PLACEMENT-STREAM-RESET-OR-OUTBOX-BACKLOG-RISK',
    );

    expect(quickwitTantivySplitIndexerMergeVerdictOpenUI(18, 24, 3.1)).toBe(
      'TANTIVY-SPLIT-MERGE-WAL-GRACE-HEALTHY',
    );
    expect(quickwitTantivySplitIndexerMergeVerdictOpenUI(640, 91, 55)).toBe(
      'WAL-SIGKILL-TRUNCATION-OR-MERGE-BACKLOG-RISK',
    );

    expect(
      seatunnelZetaCheckpointCdcPolicyVerdictOpenUI(
        'engineJobProfile=cdc_paimon; checkpointIntervalMs=300000; checkpointTimeoutMs=30000; checkpointStoragePlugin=s3; storageNamespace=/seatunnel/ckpt/; maxRetainedCheckpoints=20; dynamicSlotEnabled=true; jobScheduleStrategy=REJECT; cdcParallelism=8; serverIdSpanWidth=16',
      ),
    ).toBe('SEATUNNEL-ZETA-CDC-HARDENED');
    expect(seatunnelZetaCheckpointCdcPolicyVerdictOpenUI('engineJobProfile=__proto__')).toBe(
      'INVALID-SEATUNNEL-POLICY-SPEC',
    );
    expect(
      crossplaneCompositionDriftPolicyVerdictOpenUI(
        'compositionPipelineProfile=rds_pipe; compositionMode=Pipeline; legacyPatchResourcesCount=0; revisionActivationPolicy=Automatic; managementPolicies=Observe,Create,Update; deletionPolicy=Orphan; maxReconcileRate=10; kubeClientQps=50',
      ),
    ).toBe('CROSSPLANE-PIPELINE-ORPHAN-HARDENED');
    expect(
      daprActorPlacementOutboxPolicyVerdictOpenUI(
        'actorTypeProfile=OrderSagaActor; drainOngoingCallTimeoutSec=4; placementDisseminateTimeoutSec=8; actorsDisseminateTimeoutSec=30; outboxEnabled=true; stateStoreTransactional=true; outboxProjectionKeyAligned=true',
      ),
    ).toBe('DAPR-PLACEMENT-OUTBOX-HARDENED');

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(
      registry.invoke('@MaronnaZamarTauScaleValue', [[1, 2, 3, 4, 5, 6, 7, 999], 6]),
    ).toEqual({ ok: true, value: tau999.gaussianConsistentTauScale });

    expect(
      computeSeatunnelZetaCheckpointSplitBackpressureSummary([
        {
          id: 'st1',
          jobClusterPipeline: 'cdc :: zeta',
          checkpointDurationRatioPct: 92,
          pendingCdcSplits: 300,
          cdcBinlogLagSec: 400,
          posture: 'checkpoint-barrier-stall-or-localfile-splitbrain-risk',
        },
      ]).barrierStallOrSplitBrainRiskCount,
    ).toBe(1);
    expect(
      computeCrossplaneCompositionFunctionPipelineDriftSummary([
        {
          id: 'xp1',
          xrCompositionRevision: 'xr :: rev-1',
          functionPipelineP99Ms: 6500,
          pendingDriftManagedResources: 12,
          kubeApiThrottlePct: 35,
          posture: 'orphan-delete-override-or-finalizer-stall-risk',
        },
      ]).orphanOverrideOrFinalizerRiskCount,
    ).toBe(1);
    expect(
      computeDaprActorPlacementWorkflowOutboxSummary([
        {
          id: 'dp1',
          appActorRuntimeNamespace: 'svc/Actor',
          rebalanceDrainDurationSec: 11,
          pendingOutboxEvents: 9000,
          halfOpenCircuitBreakers: 4,
          posture: 'placement-stream-reset-or-outbox-backlog-risk',
        },
      ]).placementResetOrOutboxRiskCount,
    ).toBe(1);
    expect(
      computeQuickwitTantivySplitIndexerMergeSummary([
        {
          id: 'qw1',
          indexSourceQueuePartition: 'logs :: s3',
          immatureSplitsCount: 700,
          ingestDiskQueueUsagePct: 92,
          footerFastFieldCacheMissPct: 50,
          posture: 'wal-sigkill-truncation-or-merge-backlog-risk',
        },
      ]).walTruncationOrMergeBacklogRiskCount,
    ).toBe(1);
  });

  it('parses OpenUI DSL, renders interactive Horizon-89 cards, emits Svelte 5 codegen, and summarizes across 8 IM notification channels', async () => {
    const rich = createRichSurfaceCatalog();
    const dsl = [
      '$selectedSt = ""',
      '$stAct = ""',
      '$selectedXp = ""',
      '$selectedDp = ""',
      '$selectedQw = ""',
      'stCard = SeatunnelZetaCheckpointSplitBackpressureCard("stCard", {"title":"SeaTunnel Zeta Checkpoint Monitor","param":"$selectedSt","actionParam":"$stAct","actionLabel":"Trigger Savepoint","pipelines":[{"id":"st-1","jobClusterPipeline":"orders-mysql-cdc-to-paimon :: zeta-s3","checkpointDurationRatioPct":18.5,"pendingCdcSplits":2,"cdcBinlogLagSec":4,"posture":"zeta-checkpoint-cdc-split-healthy"}]})',
      'xpCard = CrossplaneCompositionFunctionPipelineDriftCard("xpCard", {"title":"Crossplane Pipeline Drift Monitor","param":"$selectedXp","compositions":[{"id":"xp-1","xrCompositionRevision":"xpostgresql.db.internal :: rev-14","functionPipelineP99Ms":145,"pendingDriftManagedResources":0,"kubeApiThrottlePct":1.2,"posture":"pipeline-reconcile-orphan-safe-healthy"}]})',
      'dpCard = DaprActorPlacementWorkflowOutboxCard("dpCard", {"title":"Dapr Placement & Outbox Monitor","param":"$selectedDp","runtimes":[{"id":"dp-1","appActorRuntimeNamespace":"order-saga/OrderActor :: prod","rebalanceDrainDurationSec":2.1,"pendingOutboxEvents":14,"halfOpenCircuitBreakers":0,"posture":"placement-drain-outbox-circuit-healthy"}]})',
      'qwCard = QuickwitTantivySplitIndexerMergeCard("qwCard", {"title":"Quickwit Tantivy Split & WAL Monitor","param":"$selectedQw","indexes":[{"id":"qw-1","indexSourceQueuePartition":"otel-traces-v0_9 :: s3-stable-log","immatureSplitsCount":18,"ingestDiskQueueUsagePct":24.6,"footerFastFieldCacheMissPct":3.1,"posture":"tantivy-split-merge-wal-grace-healthy"}]})',
      'Stack("h89_ops_stack", [stCard, xpCard, dpCard, qwCard], "Horizon 89 Ops", "column")',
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

    await fireEvent.click(screen.getByText('orders-mysql-cdc-to-paimon :: zeta-s3'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Trigger Savepoint'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'seatunnel-zeta-checkpoint-split-backpressure-card',
      'crossplane-composition-function-pipeline-drift-card',
      'dapr-actor-placement-workflow-outbox-card',
      'quickwit-tantivy-split-indexer-merge-card',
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
