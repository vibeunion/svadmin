import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_TIKV_PULSAR_DRAGONFLY_SLURM_STDLIB_FUNCTIONS,
  computeDragonflyTieringSummary,
  computePulsarBacklogQuotaSummary,
  computeSlurmGpuPreemptionSummary,
  computeTikvRegionHotspotSummary,
  dragonflyTieringVerdictOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  k8sNetpolEgressVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  pgLogicalSlotSafetyVerdictOpenUI,
  pulsarBacklogQuotaVerdictOpenUI,
  slurmGpuPreemptionVerdictOpenUI,
  tikvRegionHotspotVerdictOpenUI,
  webauthnRpSecurityVerdictOpenUI,
  winsorizedMidrangeValueOpenUI,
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
const TLS_ID_ORIGIN = 'https' + '://id.enterprise.internal';

afterEach(() => {
  cleanup();
});

describe('Horizon-62 Lane 2: OpenUI TiKV/Pulsar/Dragonfly/Slurm Widgets (215 Rich / 206 Chat / 227 Total) & 373-Fn Zero-Eval Stdlib', () => {
  it('registers >= 215 Rich / >= 206 Chat widgets and >= 373 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(215);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(215);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(206);
    expect(
      BUILTIN_TIKV_PULSAR_DRAGONFLY_SLURM_STDLIB_FUNCTIONS,
    ).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(373);

    for (const spec of BUILTIN_TIKV_PULSAR_DRAGONFLY_SLURM_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('TikvRegionSplitHotspotCard');
    expect(guide.markdown).toContain('PulsarTopicBacklogQuotaCard');
    expect(guide.markdown).toContain('DragonflyMemoryTieringDriftCard');
    expect(guide.markdown).toContain('SlurmGpuPartitionPreemptionCard');
    expect(guide.markdown).toContain('@TikvRegionHotspotVerdict');
    expect(guide.markdown).toContain('@WinsorizedMidrangeValue');

    expect(tikvRegionHotspotVerdictOpenUI(1800, 6, 2)).toBe('REGIONS-BALANCED');
    expect(tikvRegionHotspotVerdictOpenUI(32000, 150, 48)).toBe(
      'RAFTSTORE-STALL-OR-HOTSPOT-RISK',
    );
    expect(pulsarBacklogQuotaVerdictOpenUI(18, 5, 0)).toBe('CURSOR-CAUGHT-UP');
    expect(pulsarBacklogQuotaVerdictOpenUI(92, 1200, 25)).toBe(
      'PRODUCER-HOLD-OR-EVICTION-RISK',
    );
    expect(dragonflyTieringVerdictOpenUI(60, 1.5, 0)).toBe(
      'DASH-SHARDS-BALANCED',
    );
    expect(dragonflyTieringVerdictOpenUI(94, 48, 12)).toBe(
      'OOM-EVICTION-OR-SKEW-RISK',
    );
    expect(slurmGpuPreemptionVerdictOpenUI(12, 1, 0)).toBe(
      'QOS-PARTITION-STEADY',
    );
    expect(slurmGpuPreemptionVerdictOpenUI(300, 20, 3)).toBe(
      'NVLINK-DRAIN-OR-PREEMPTION-RISK',
    );
    expect(
      webauthnRpSecurityVerdictOpenUI(
        `rpId=enterprise.internal; origin=${TLS_ID_ORIGIN}; userVerification=required; residentKey=required; attestation=direct`,
      ),
    ).toBe('PASSKEY-UV-HARDENED');
    expect(
      k8sNetpolEgressVerdictOpenUI(
        'namespace=prod; policyTypes=Ingress,Egress; egressCidrs=10.24.0.0/16; exceptCidrs=169.254.169.254/32; dnsPort53=kube-system-only',
      ),
    ).toBe('NETPOL-EGRESS-HARDENED');
    expect(
      pgLogicalSlotSafetyVerdictOpenUI(
        'slotName=cdc_orders; plugin=pgoutput; maxSlotWalKeepMb=16384; failover=true; twoPhase=true',
      ),
    ).toBe('PG17-SLOT-HARDENED');

    const series = [
      { ms: 2 },
      { ms: 20 },
      { ms: 30 },
      { ms: 40 },
      { ms: 500 },
    ];
    expect(winsorizedMidrangeValueOpenUI(series, 'ms', 0.25, 2)).toBe(30);
    expect(winsorizedMidrangeValueOpenUI(series, '__proto__')).toBe(0);

    expect(
      evaluateOpenUIComputed('@TikvRegionHotspotVerdict', [1500, 5, 1], {
        data: {},
        params: {},
      }),
    ).toBe('REGIONS-BALANCED');
  });

  it('parses OpenUI DSL, renders all 4 widgets interactively, emits zero-<style> Svelte codegen, and compiles multi-channel notifications', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTarget = ""',
      '$opsAction = ""',
      'tk1 = TikvRegionSplitHotspotCard("tk1", {"title":"TiKV Raft Region Hotspot","param":"$selectedTarget","actionLabel":"Scatter Hot Region","actionParam":"$opsAction","regions":[{"id":"tkp1","storeRegionRange":"tikv-04 :: region-8812","hotPeerQps":29400,"raftApplyLagMs":145,"pendingCompactionGb":44.5,"posture":"raftstore-write-stall-or-hotspot-risk"}]})',
      'pl1 = PulsarTopicBacklogQuotaCard("pl1", {"title":"Pulsar Persistent Backlog Quota","topics":[{"id":"plt1","topicSubscription":"orders/events :: billing-sub","backlogQuotaUsedPct":16.5,"oldestUnackedSec":3.2,"dlqRatePerMin":0,"posture":"cursor-caught-up"}]})',
      'df1 = DragonflyMemoryTieringDriftCard("df1", {"title":"In-Memory Dash & NVMe Tiering","shards":[{"id":"dfs1","shardThread":"cache-01 :: shard-02","ramUsedPct":61,"ssdTierReadP99Ms":1.7,"evictionsPerSec":0,"posture":"dash-shards-balanced"}]})',
      'sl1 = SlurmGpuPartitionPreemptionCard("sl1", {"title":"Slurm GPU Partition Preemption","partitions":[{"id":"slp1","partitionQos":"h200-sxm :: qos-spot","queuedGpuCount":128,"preemptionsPerHour":19,"drainedNodes":3,"posture":"nvlink-drain-or-preemption-storm-risk"}]})',
      'Stack("h62_tikv_pulsar_dragonfly_slurm_ops", [tk1, pl1, df1, sl1], "Horizon 62 TiKV, Pulsar, Dragonfly & Slurm Ops", "column")',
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
      'data-surface-widget="tikv-region-split-hotspot-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="pulsar-topic-backlog-quota-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="dragonfly-memory-tiering-drift-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="slurm-gpu-partition-preemption-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('tikv-04 :: region-8812');
    expect(JSON.stringify(dc)).toContain('Pulsar Persistent Backlog Quota');
    expect(JSON.stringify(wa)).toContain('Slurm GPU Partition Preemption');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('tikv-hotspot-item-tkp1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedTarget: 'tikv-04 :: region-8812' }),
    );
    await fireEvent.click(view.getByTestId('tikv-hotspot-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ opsAction: 'tkp1' }),
    );

    expect(
      computeTikvRegionHotspotSummary([
        {
          id: 'tkp1',
          storeRegionRange: 'tikv-04 :: region-8812',
          hotPeerQps: 29400,
          raftApplyLagMs: 145,
          pendingCompactionGb: 44.5,
          posture: 'raftstore-write-stall-or-hotspot-risk',
        },
      ]).hotspotRiskCount,
    ).toBe(1);
    expect(
      computePulsarBacklogQuotaSummary([
        {
          id: 'plt1',
          topicSubscription: 'orders/events :: billing-sub',
          backlogQuotaUsedPct: 16.5,
          oldestUnackedSec: 3.2,
          dlqRatePerMin: 0,
          posture: 'cursor-caught-up',
        },
      ]).producerHoldRiskCount,
    ).toBe(0);
    expect(
      computeDragonflyTieringSummary([
        {
          id: 'dfs1',
          shardThread: 'cache-01 :: shard-02',
          ramUsedPct: 61,
          ssdTierReadP99Ms: 1.7,
          evictionsPerSec: 0,
          posture: 'dash-shards-balanced',
        },
      ]).evictionRiskCount,
    ).toBe(0);
    expect(
      computeSlurmGpuPreemptionSummary([
        {
          id: 'slp1',
          partitionQos: 'h200-sxm :: qos-spot',
          queuedGpuCount: 128,
          preemptionsPerHour: 19,
          drainedNodes: 3,
          posture: 'nvlink-drain-or-preemption-storm-risk',
        },
      ]).stormOrDrainRiskCount,
    ).toBe(1);
  });
});
