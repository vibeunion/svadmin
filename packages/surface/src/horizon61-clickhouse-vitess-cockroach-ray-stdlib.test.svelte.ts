import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_CLICKHOUSE_VITESS_COCKROACH_RAY_STDLIB_FUNCTIONS,
  clickhouseOrderKeyVerdictOpenUI,
  clickhousePartsBacklogVerdictOpenUI,
  cockroachRangeLeaseVerdictOpenUI,
  computeClickhouseMergePartsSummary,
  computeCockroachdbRangeLeaseSummary,
  computeRayClusterAutoscalerSummary,
  computeVitessVreplicationSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  k8sPdbDrainSafetyVerdictOpenUI,
  oauth2PkceGrantVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  rayPlacementPendingVerdictOpenUI,
  trimmedMidhingeValueOpenUI,
  vitessVreplicationLagVerdictOpenUI,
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
const TLS_CB = 'https' + '://auth.enterprise.internal/cb';

afterEach(() => {
  cleanup();
});

describe('Horizon-61 Lane 2: OpenUI ClickHouse/Vitess/CockroachDB/Ray Widgets (211 Rich / 202 Chat / 223 Total) & 365-Fn Zero-Eval Stdlib', () => {
  it('registers >= 211 Rich / >= 202 Chat widgets and >= 365 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(211);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(211);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(202);
    expect(
      BUILTIN_CLICKHOUSE_VITESS_COCKROACH_RAY_STDLIB_FUNCTIONS,
    ).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(365);

    for (const spec of BUILTIN_CLICKHOUSE_VITESS_COCKROACH_RAY_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('ClickhouseMergePartsBacklogCard');
    expect(guide.markdown).toContain('VitessVreplicationLagCard');
    expect(guide.markdown).toContain('CockroachdbRangeLeaseSkewCard');
    expect(guide.markdown).toContain('RayClusterAutoscalerPendingCard');
    expect(guide.markdown).toContain('@ClickhousePartsBacklogVerdict');
    expect(guide.markdown).toContain('@TrimmedMidhingeValue');

    expect(clickhousePartsBacklogVerdictOpenUI(280, 90, 4)).toBe(
      'TOO-MANY-PARTS-RISK',
    );
    expect(clickhousePartsBacklogVerdictOpenUI(28, 350, 0)).toBe(
      'MERGE-POOL-HEALTHY',
    );
    expect(vitessVreplicationLagVerdictOpenUI(1.2, 0, 100)).toBe(
      'VREPLICATION-CAUGHT-UP',
    );
    expect(vitessVreplicationLagVerdictOpenUI(15, 2, 100)).toBe(
      'VDIFF-OR-STALL-RISK',
    );
    expect(cockroachRangeLeaseVerdictOpenUI(4.2, 0, 12)).toBe(
      'LEASE-QUORUM-BALANCED',
    );
    expect(cockroachRangeLeaseVerdictOpenUI(18, 3, 210)).toBe(
      'UNDER-REPLICATED-OR-HLC-RISK',
    );
    expect(rayPlacementPendingVerdictOpenUI(24, 85, 140)).toBe(
      'UNSCHEDULABLE-OR-SPILL-RISK',
    );
    expect(
      oauth2PkceGrantVerdictOpenUI(
        `clientType=public; pkce=S256; redirectUri=${TLS_CB}; refreshRotation=reuse_detect; accessTtlSec=900`,
      ),
    ).toBe('OAUTH21-S256-HARDENED');
    expect(
      k8sPdbDrainSafetyVerdictOpenUI(
        'target=api; replicas=6; budget=maxUnavailable:2; unhealthyEviction=AlwaysAllow',
      ),
    ).toBe('PDB-DRAIN-SAFE');
    expect(
      clickhouseOrderKeyVerdictOpenUI(
        'engine=ReplacingMergeTree; partitionBy=toYYYYMM(ts); orderBy=tenant_id,ts; indexGranularity=8192; ttlDays=90',
      ),
    ).toBe('MERGETREE-HARDENED');

    const series = [
      { ms: 10 },
      { ms: 20 },
      { ms: 30 },
      { ms: 40 },
      { ms: 100 },
    ];
    expect(trimmedMidhingeValueOpenUI(series, 'ms', 2)).toBe(30);
    expect(trimmedMidhingeValueOpenUI(series, '__proto__')).toBe(0);

    expect(
      evaluateOpenUIComputed(
        '@ClickhousePartsBacklogVerdict',
        [24, 300, 0],
        { data: {}, params: {} },
      ),
    ).toBe('MERGE-POOL-HEALTHY');
  });

  it('parses OpenUI DSL, renders all 4 widgets interactively, emits zero-<style> Svelte codegen, and compiles multi-channel notifications', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTarget = ""',
      '$opsAction = ""',
      'ch1 = ClickhouseMergePartsBacklogCard("ch1", {"title":"ClickHouse MergeTree Parts Backlog","param":"$selectedTarget","actionLabel":"Tune Merge Pool","actionParam":"$opsAction","partitions":[{"id":"chp1","tablePartition":"otel_spans :: 202612","activeParts":274,"mergeThroughputMbs":180.5,"pendingMutations":8,"posture":"too-many-parts-insert-reject-risk"}]})',
      'vt1 = VitessVreplicationLagCard("vt1", {"title":"Vitess VReplication Reshard","workflows":[{"id":"vtw1","workflowShard":"orders_reshard :: -80","lagSec":0.9,"copyProgressPct":100,"vdiffMismatches":0,"posture":"vreplication-caught-up"}]})',
      'cr1 = CockroachdbRangeLeaseSkewCard("cr1", {"title":"Distributed SQL Range Lease Skew","stores":[{"id":"crs1","localityStore":"az=ap-se-1a :: store-1","leaseSkewPct":4.5,"underReplicatedRanges":0,"clockOffsetMs":11.4,"posture":"leaseholder-quorum-balanced"}]})',
      'ray1 = RayClusterAutoscalerPendingCard("ray1", {"title":"Ray Cluster Placement Pending","workerGroups":[{"id":"rayg1","workerGroup":"gpu-h200-tp8","pendingBundles":18,"objectStoreSpillPct":84,"gcsScheduleMs":210,"posture":"unschedulable-bundle-or-oom-risk"}]})',
      'Stack("h61_clickhouse_vitess_cockroach_ray_ops", [ch1, vt1, cr1, ray1], "Horizon 61 ClickHouse, Vitess, CockroachDB & Ray Ops", "column")',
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
      'data-surface-widget="clickhouse-merge-parts-backlog-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="vitess-vreplication-lag-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="cockroachdb-range-lease-skew-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="ray-cluster-autoscaler-pending-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('otel_spans :: 202612');
    expect(JSON.stringify(dc)).toContain('Vitess VReplication Reshard');
    expect(JSON.stringify(wa)).toContain('Ray Cluster Placement Pending');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('clickhouse-parts-item-chp1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedTarget: 'otel_spans :: 202612' }),
    );
    await fireEvent.click(view.getByTestId('clickhouse-parts-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ opsAction: 'chp1' }),
    );

    expect(
      computeClickhouseMergePartsSummary([
        {
          id: 'chp1',
          tablePartition: 'otel_spans :: 202612',
          activeParts: 274,
          mergeThroughputMbs: 180.5,
          pendingMutations: 8,
          posture: 'too-many-parts-insert-reject-risk',
        },
      ]).rejectRiskCount,
    ).toBe(1);
    expect(
      computeVitessVreplicationSummary([
        {
          id: 'vtw1',
          workflowShard: 'orders_reshard :: -80',
          lagSec: 0.9,
          copyProgressPct: 100,
          vdiffMismatches: 0,
          posture: 'vreplication-caught-up',
        },
      ]).stalledOrMismatchedCount,
    ).toBe(0);
    expect(
      computeCockroachdbRangeLeaseSummary([
        {
          id: 'crs1',
          localityStore: 'az=ap-se-1a :: store-1',
          leaseSkewPct: 4.5,
          underReplicatedRanges: 0,
          clockOffsetMs: 11.4,
          posture: 'leaseholder-quorum-balanced',
        },
      ]).endangeredStoreCount,
    ).toBe(0);
    expect(
      computeRayClusterAutoscalerSummary([
        {
          id: 'rayg1',
          workerGroup: 'gpu-h200-tp8',
          pendingBundles: 18,
          objectStoreSpillPct: 84,
          gcsScheduleMs: 210,
          posture: 'unschedulable-bundle-or-oom-risk',
        },
      ]).stalledGroupCount,
    ).toBe(1);
  });
});
