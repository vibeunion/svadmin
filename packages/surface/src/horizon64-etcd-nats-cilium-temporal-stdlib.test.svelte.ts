import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_ETCD_NATS_CILIUM_TEMPORAL_STDLIB_FUNCTIONS,
  ciliumBpfMapVerdictOpenUI,
  computeCiliumBpfConntrackSummary,
  computeEtcdRaftMvccSummary,
  computeNatsJetstreamAckSummary,
  computeTemporalTaskBacklogSummary,
  etcdMvccQuotaVerdictOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  kafkaTopicRetentionAclVerdictOpenUI,
  midhingeIqrRatioValueOpenUI,
  natsJetstreamAckVerdictOpenUI,
  openuiChatSurfaceCatalog,
  otelCollectorTailSamplingVerdictOpenUI,
  parseOpenUIArbitraryProgram,
  spiffeSvidFederationVerdictOpenUI,
  temporalTaskQueueVerdictOpenUI,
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
const SPIRE_ENDPOINT = 'https' + '://spire-bundle-internal:8443/bundle';

afterEach(() => {
  cleanup();
});

describe('Horizon-64 Lane 2: OpenUI etcd/NATS/Cilium/Temporal Widgets (223 Rich / 214 Chat / 235 Total) & 389-Fn Zero-Eval Stdlib', () => {
  it('registers >= 223 Rich / >= 214 Chat widgets and >= 389 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(223);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(223);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(214);
    expect(BUILTIN_ETCD_NATS_CILIUM_TEMPORAL_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(389);

    for (const spec of BUILTIN_ETCD_NATS_CILIUM_TEMPORAL_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('EtcdRaftMvccCompactionCard');
    expect(guide.markdown).toContain('NatsJetstreamConsumerAckCard');
    expect(guide.markdown).toContain('CiliumBpfConntrackPressureCard');
    expect(guide.markdown).toContain('TemporalWorkflowTaskBacklogCard');
    expect(guide.markdown).toContain('@MidhingeIqrRatioValue');

    expect(etcdMvccQuotaVerdictOpenUI(34, 4200, 3.2)).toBe('RAFT-MVCC-HEALTHY');
    expect(etcdMvccQuotaVerdictOpenUI(91, 320000, 35)).toBe(
      'NOSPACE-OR-WAL-STALL-RISK',
    );
    expect(natsJetstreamAckVerdictOpenUI(20, 0, 0)).toBe(
      'JETSTREAM-ACK-CURRENT',
    );
    expect(natsJetstreamAckVerdictOpenUI(6200, 410, 5)).toBe(
      'ACK-SATURATED-OR-REDELIVERY-STORM',
    );
    expect(ciliumBpfMapVerdictOpenUI(41, 0, 1.5)).toBe('EBPF-HEADROOM-CLEAN');
    expect(ciliumBpfMapVerdictOpenUI(89, 12, 40)).toBe(
      'CONNTRACK-EVICTION-OR-NAT-DROP-RISK',
    );
    expect(temporalTaskQueueVerdictOpenUI(42, 3, 0)).toBe(
      'POLLER-SATURATED-HEALTHY',
    );
    expect(temporalTaskQueueVerdictOpenUI(3400, 45, 2)).toBe(
      'STARVATION-OR-DEADLOCK-RISK',
    );
    expect(
      spiffeSvidFederationVerdictOpenUI(
        `trustDomain=prod-mesh; bundleEndpoint=${SPIRE_ENDPOINT}; profile=https_spiffe; x509SvidMaxTtlMin=60; jwtSvidMaxTtlMin=15; allowedSpiffeIdPrefix=/ns/payments/sa/`,
      ),
    ).toBe('SPIFFE-SVID-HARDENED');
    expect(
      kafkaTopicRetentionAclVerdictOpenUI(
        'topic=orders.v1; replicationFactor=3; minInsyncReplicas=2; acks=all; uncleanLeaderElection=false; retentionHours=168; principal=User:svc-orders',
      ),
    ).toBe('KAFKA-QUORUM-HARDENED');
    expect(
      otelCollectorTailSamplingVerdictOpenUI(
        'pipeline=traces/prod; memoryLimiterMib=1536; decisionWaitSec=10; numTraces=50000; errorSamplePct=100; baselineSamplePct=5',
      ),
    ).toBe('OTEL-TAIL-SAMPLE-HARDENED');

    const series = [
      { ms: 10 },
      { ms: 20 },
      { ms: 30 },
      { ms: 40 },
      { ms: 50 },
    ];
    expect(midhingeIqrRatioValueOpenUI(series, 'ms', 4)).toBeCloseTo(
      0.3333,
      4,
    );
    expect(midhingeIqrRatioValueOpenUI(series, '__proto__')).toBe(0);

    expect(
      evaluateOpenUIComputed('@EtcdMvccQuotaVerdict', [32, 3500, 3.1], {
        data: {},
        params: {},
      }),
    ).toBe('RAFT-MVCC-HEALTHY');
  });

  it('parses OpenUI DSL, renders all 4 widgets interactively, emits zero-<style> Svelte codegen, and compiles multi-channel notifications', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTarget = ""',
      '$opsAction = ""',
      'etCard = EtcdRaftMvccCompactionCard("etCard", {"title":"etcd Raft MVCC Compaction","param":"$selectedTarget","actionLabel":"Compact & Defrag Member","actionParam":"$opsAction","members":[{"id":"et1","clusterMember":"k8s-etcd-02 :: follower","dbQuotaUsedPct":88.6,"uncompactedRevisions":280000,"walFsyncP99Ms":29.4,"posture":"nospace-alarm-or-defrag-overdue-risk"}]})',
      'njCard = NatsJetstreamConsumerAckCard("njCard", {"title":"NATS JetStream Consumer Ack","consumers":[{"id":"nj1","streamConsumer":"PAYMENTS :: ledger-consumer","ackPendingCount":14,"redeliveredCount":0,"raftMetaLagEntries":0,"posture":"ack-floor-current-zero-redelivery"}]})',
      'cbCard = CiliumBpfConntrackPressureCard("cbCard", {"title":"Cilium eBPF Conntrack Pressure","nodes":[{"id":"cb1","nodeDatapath":"worker-ebpf-03 :: xdp","ctMapPressurePct":39.2,"natCollisionDropsPerSec":0,"policyDenyPerSec":0.8,"posture":"ebpf-maps-headroom-clean"}]})',
      'tmCard = TemporalWorkflowTaskBacklogCard("tmCard", {"title":"Temporal Workflow Task Queue","queues":[{"id":"tm1","namespaceTaskQueue":"orders-prod :: checkout-tq","scheduleToStartP95Ms":3100,"stickyCacheMissPct":44.5,"deadlockedWorkflowTasks":1,"posture":"schedule-to-start-starvation-or-deadlock-risk"}]})',
      'Stack("h64_etcd_nats_cilium_temporal_ops", [etCard, njCard, cbCard, tmCard], "Horizon 64 etcd, NATS, Cilium & Temporal Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    expect(
      computeEtcdRaftMvccSummary([
        {
          id: 'et1',
          clusterMember: 'k8s-etcd-02 :: follower',
          dbQuotaUsedPct: 88.6,
          uncompactedRevisions: 280000,
          walFsyncP99Ms: 29.4,
          posture: 'nospace-alarm-or-defrag-overdue-risk',
        },
      ]).quotaOrWalRiskCount,
    ).toBe(1);
    expect(
      computeNatsJetstreamAckSummary([
        {
          id: 'nj1',
          streamConsumer: 'PAYMENTS :: ledger-consumer',
          ackPendingCount: 14,
          redeliveredCount: 0,
          raftMetaLagEntries: 0,
          posture: 'ack-floor-current-zero-redelivery',
        },
      ]).saturationOrStormRiskCount,
    ).toBe(0);
    expect(
      computeCiliumBpfConntrackSummary([
        {
          id: 'cb1',
          nodeDatapath: 'worker-ebpf-03 :: xdp',
          ctMapPressurePct: 39.2,
          natCollisionDropsPerSec: 0,
          policyDenyPerSec: 0.8,
          posture: 'ebpf-maps-headroom-clean',
        },
      ]).evictionOrDropRiskCount,
    ).toBe(0);
    expect(
      computeTemporalTaskBacklogSummary([
        {
          id: 'tm1',
          namespaceTaskQueue: 'orders-prod :: checkout-tq',
          scheduleToStartP95Ms: 3100,
          stickyCacheMissPct: 44.5,
          deadlockedWorkflowTasks: 1,
          posture: 'schedule-to-start-starvation-or-deadlock-risk',
        },
      ]).starvationOrDeadlockRiskCount,
    ).toBe(1);

    const onParamChange = vi.fn();
    const { container } = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    const etBtn = container.querySelector(
      '[data-testid="etcd-mvcc-item-et1"]',
    ) as HTMLButtonElement;
    expect(etBtn).toBeTruthy();
    await fireEvent.click(etBtn);
    await fireEvent.click(
      container.querySelector(
        '[data-testid="etcd-mvcc-action-btn"]',
      ) as HTMLButtonElement,
    );
    expect(onParamChange).toHaveBeenCalled();

    const compiled = compileSurfaceToSvelte(parsed.spec);
    expect(compiled.svelteCode).toContain('etcd-raft-mvcc-compaction-card');
    expect(compiled.svelteCode).toContain('nats-jetstream-consumer-ack-card');
    expect(compiled.svelteCode).toContain('cilium-bpf-conntrack-pressure-card');
    expect(compiled.svelteCode).toContain(
      'temporal-workflow-task-backlog-card',
    );
    expect(compiled.svelteCode).not.toContain('<style');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const telegram = compileSurfaceToTelegramMessage(parsed.spec, {});
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(JSON.stringify(discord)).toContain('k8s-etcd-02 :: follower');
    expect(telegram.text).toContain('PAYMENTS :: ledger-consumer');
    expect(JSON.stringify(whatsapp)).toContain('Temporal Workflow Task Queue');
  });
});
