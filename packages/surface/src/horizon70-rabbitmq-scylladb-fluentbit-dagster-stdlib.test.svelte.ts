import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  dagsterAssetSensorVerdictOpenUI,
  fluentbitBufferBackpressureVerdictOpenUI,
  fluentbitBufferPolicyVerdictOpenUI,
  hodgesLehmannPseudomedianValueOpenUI,
  rabbitmqQuorumPolicyVerdictOpenUI,
  rabbitmqQuorumQueueVerdictOpenUI,
  scylladbCompactionPolicyVerdictOpenUI,
  scylladbShardTombstoneVerdictOpenUI,
} from './openui-rabbitmq-scylladb-fluentbit-dagster-stdlib.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import {
  computeDagsterAssetMaterializationSensorSummary,
  computeFluentbitBufferBackpressureDropSummary,
  computeRabbitmqQuorumQueueRaftDlxSummary,
  computeScylladbShardCompactionTombstoneSummary,
} from './rabbitmq-scylladb-fluentbit-dagster-definitions.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-70 RabbitMQ Quorum, ScyllaDB Shard, Fluent Bit & Dagster OpenUI Surface widgets & 437-fn stdlib', () => {
  it('registers 247 Rich & 238 Chat Surface widgets and 437 zero-eval extended stdlib functions', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(247);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(238);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(437);

    for (const wt of [
      'rabbitmq-quorum-queue-raft-dlx-card',
      'scylladb-shard-compaction-tombstone-card',
      'fluentbit-buffer-backpressure-drop-card',
      'dagster-asset-materialization-sensor-card',
    ]) {
      expect(rich.widgets.some((w) => w.type === wt)).toBe(true);
      expect(chat.widgets.some((w) => w.type === wt)).toBe(true);
    }
  });

  it('evaluates all 8 zero-eval stdlib helpers including prototype-safe Hodges-Lehmann Walsh pseudomedian', () => {
    expect(rabbitmqQuorumQueueVerdictOpenUI(120, 4.2, 0)).toBe('RABBITMQ-QUORUM-DLX-CLEAN');
    expect(rabbitmqQuorumQueueVerdictOpenUI(14000, 42, 1)).toBe('FOLLOWER-LAG-OR-REDELIVERY-WATCH');
    expect(rabbitmqQuorumQueueVerdictOpenUI(60000, 180, 35)).toBe('QUORUM-MINORITY-OR-DLX-STORM-RISK');

    expect(scylladbShardTombstoneVerdictOpenUI(2, 180, 58)).toBe('SCYLLADB-SHARD-ICS-HEALTHY');
    expect(scylladbShardTombstoneVerdictOpenUI(14, 4200, 82)).toBe('SSTABLE-BACKLOG-OR-REACTOR-WATCH');
    expect(scylladbShardTombstoneVerdictOpenUI(48, 35000, 96)).toBe('TOMBSTONE-STALL-OR-SHARD-SKEW-RISK');

    expect(fluentbitBufferBackpressureVerdictOpenUI(14, 34, 0)).toBe('FLUENTBIT-FS-BUFFER-CLEAN');
    expect(fluentbitBufferBackpressureVerdictOpenUI(140, 78, 0)).toBe('CHUNK-BACKLOG-OR-RETRY-WATCH');
    expect(fluentbitBufferBackpressureVerdictOpenUI(640, 95, 12)).toBe('BACKPRESSURE-STALL-OR-RECORD-DROP-RISK');

    expect(dagsterAssetSensorVerdictOpenUI(8, 2.1, 0)).toBe('DAGSTER-ASSET-SENSOR-FRESH');
    expect(dagsterAssetSensorVerdictOpenUI(45, 18, 0)).toBe('UPSTREAM-STALE-OR-TICK-WATCH');
    expect(dagsterAssetSensorVerdictOpenUI(160, 52, 3)).toBe('FRESHNESS-SLA-BREACH-OR-SENSOR-STALL-RISK');

    expect(
      rabbitmqQuorumPolicyVerdictOpenUI(
        'queueName=orders.settlement.quorum; initialGroupSize=5; deliveryLimit=10; deadLetterStrategy=at_least_once; overflowBehavior=reject_publish; consumerTimeoutMs=900000',
      ),
    ).toBe('RABBITMQ-QUORUM-HARDENED');
    expect(
      scylladbCompactionPolicyVerdictOpenUI(
        'keyspaceTable=ledger_prod.outbox_events; compactionStrategy=ics; gcGraceSeconds=259200; tombstoneWarnThreshold=5000; bypassCacheForRepair=true; perShardMaxSstables=24',
      ),
    ).toBe('SCYLLADB-ICS-HARDENED');
    expect(
      fluentbitBufferPolicyVerdictOpenUI(
        'pipelineName=k8s-audit-otel-forwarder; storageType=filesystem; memBufLimitMb=128; storageMaxChunksUp=96; storageBacklogMemLimitMb=32; retryLimit=5',
      ),
    ).toBe('FLUENTBIT-FS-HARDENED');

    // Walsh averages for [10, 20, 30, 100]: [10, 15, 20, 20, 25, 30, 55, 60, 65, 100] -> median (25 + 30) / 2 = 27.5
    const records = [{ ms: 10 }, { ms: 20 }, { ms: 30 }, { ms: 100 }];
    expect(hodgesLehmannPseudomedianValueOpenUI(records, 'ms', 4)).toBe(27.5);
    expect(hodgesLehmannPseudomedianValueOpenUI(records, '__proto__', 4)).toBe(0);
  });

  it('parses OpenUI DSL, computes summaries, emits zero-<style> codegen & channel lines, and dispatches interactive $param events', async () => {
    const queues = [
      {
        id: 'q1',
        vhostQueueLeader: 'finops :: orders.settlement.quorum @ rabbit-2',
        unackedMessagesCount: 140,
        raftCommitLatencyMs: 4.2,
        deadLetteredPerMin: 0,
        posture: 'raft-quorum-synced-dlx-clean' as const,
      },
      {
        id: 'q2',
        vhostQueueLeader: 'legacy :: webhook.retry.quorum @ rabbit-0',
        unackedMessagesCount: 84000,
        raftCommitLatencyMs: 215,
        deadLetteredPerMin: 64,
        posture: 'quorum-minority-or-dlx-poison-storm-risk' as const,
      },
    ];
    expect(computeRabbitmqQuorumQueueRaftDlxSummary(queues).quorumOrDlxRiskCount).toBe(1);
    expect(
      computeScylladbShardCompactionTombstoneSummary([
        {
          id: 's1',
          nodeShardKeyspaceTable: 'scylla-1:shard-07 :: ledger.events',
          pendingCompactionsPerShard: 44,
          tombstonesPerReadP99: 48000,
          reactorUtilizationPct: 95,
          posture: 'tombstone-scan-stall-or-shard-skew-risk',
        },
      ]).tombstoneOrSkewRiskCount,
    ).toBe(1);
    expect(
      computeFluentbitBufferBackpressureDropSummary([
        {
          id: 'f1',
          daemonsetInputOutputRoute: 'tail-stdout -> loki-push',
          fsChunksBacklogCount: 720,
          memBufUsedPct: 96,
          droppedRecordsPerSec: 18,
          posture: 'backpressure-stall-or-record-drop-risk',
        },
      ]).backpressureOrDropRiskCount,
    ).toBe(1);
    expect(
      computeDagsterAssetMaterializationSensorSummary([
        {
          id: 'd1',
          codeLocationAssetSensor: 'risk_warehouse :: daily_var_sensor',
          freshnessLagMinutes: 180,
          sensorTickDurationSec: 54,
          failedPartitionsCount: 2,
          posture: 'freshness-sla-breach-or-daemon-stall-risk',
        },
      ]).freshnessOrStallRiskCount,
    ).toBe(1);

    const codegen = renderExtendedSurfaceWidgetMarkup(
      {
        id: 'rmq_card',
        type: 'rabbitmq-quorum-queue-raft-dlx-card',
        props: { title: 'RabbitMQ Quorum', queues },
      },
      '  ',
      'RabbitMQ Quorum',
    );
    expect(codegen?.join('\n')).toContain('data-surface-widget="rabbitmq-quorum-queue-raft-dlx-card"');

    const channel = summarizeH65EnterpriseWidget(
      {
        id: 'rmq_card',
        type: 'rabbitmq-quorum-queue-raft-dlx-card',
        props: { title: 'RabbitMQ Quorum', queues },
      },
      'RabbitMQ Quorum',
    );
    expect(channel?.markdown).toContain('orders.settlement.quorum');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedQueue = ""',
      '$rmqAction = ""',
      'rmqCard = RabbitmqQuorumQueueRaftDlxCard("rmqCard", {"title":"RabbitMQ Quorum DLX","param":"$selectedQueue","actionLabel":"Rebalance Quorum Leaders","actionParam":"$rmqAction","queues":[{"id":"q1","vhostQueueLeader":"finops :: orders.settlement.quorum @ rabbit-2","unackedMessagesCount":140,"raftCommitLatencyMs":4.2,"deadLetteredPerMin":0,"posture":"raft-quorum-synced-dlx-clean"}]})',
      'scyCard = ScylladbShardCompactionTombstoneCard("scyCard", {"title":"ScyllaDB Shard ICS","shards":[{"id":"s1","nodeShardKeyspaceTable":"scylla-eu-1:shard-03 :: ledger_prod.outbox_events","pendingCompactionsPerShard":2,"tombstonesPerReadP99":180,"reactorUtilizationPct":58.5,"posture":"per-shard-ics-compacted-low-tombstone"}]})',
      'fbCard = FluentbitBufferBackpressureDropCard("fbCard", {"title":"Fluent Bit FS Buffer","pipelines":[{"id":"f1","daemonsetInputOutputRoute":"k8s-audit-tail -> otel-gateway-grpc","fsChunksBacklogCount":14,"memBufUsedPct":34,"droppedRecordsPerSec":0,"posture":"filesystem-chunks-draining-zero-drop"}]})',
      'dgCard = DagsterAssetMaterializationSensorCard("dgCard", {"title":"Dagster Asset Sensor","assets":[{"id":"d1","codeLocationAssetSensor":"risk_warehouse :: mart_daily_var_sensor","freshnessLagMinutes":8,"sensorTickDurationSec":2.1,"failedPartitionsCount":0,"posture":"asset-fresh-sensor-tick-bounded"}]})',
      'Stack("h70_ops_stack", [rmqCard, scyCard, fbCard, dgCard], "Horizon 70 Ops", "column")',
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
    await fireEvent.click(screen.getByText('Rebalance Quorum Leaders'));
    expect(onParamChange).toHaveBeenCalled();
  });
});
