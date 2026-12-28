import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeAirflowDagSchedulerSlaZombieSummary,
  computeDebeziumCdcWalBacklogDriftSummary,
  computeLokiIngesterStreamCardinalitySummary,
  computeVeleroCsiBackupRestoreRpoSummary,
} from './debezium-velero-loki-airflow-definitions.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  airflowSchedulerZombieVerdictOpenUI,
  debeziumCdcBacklogVerdictOpenUI,
  debeziumCdcOutboxPolicyVerdictOpenUI,
  lokiCardinalityPolicyVerdictOpenUI,
  lokiStreamCardinalityVerdictOpenUI,
  quartileCoefficientDispersionValueOpenUI,
  veleroBackupRpoVerdictOpenUI,
  veleroBackupSchedulePolicyVerdictOpenUI,
} from './openui-debezium-velero-loki-airflow-stdlib.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-69 Debezium CDC, Velero DR, Loki 3.x & Airflow OpenUI Surface widgets & 429-fn stdlib', () => {
  it('registers 243 Rich & 234 Chat Surface widgets and 429 zero-eval extended stdlib functions', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(243);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(234);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(429);

    for (const wt of [
      'debezium-cdc-wal-backlog-drift-card',
      'velero-csi-backup-restore-rpo-card',
      'loki-ingester-stream-cardinality-card',
      'airflow-dag-scheduler-sla-zombie-card',
    ]) {
      expect(rich.widgets.some((w) => w.type === wt)).toBe(true);
      expect(chat.widgets.some((w) => w.type === wt)).toBe(true);
    }
  });

  it('evaluates all 8 zero-eval stdlib helpers including prototype-safe Quartile Coefficient of Dispersion', () => {
    expect(debeziumCdcBacklogVerdictOpenUI(1.2, 0.8, 0)).toBe('DEBEZIUM-CDC-LSN-HEALTHY');
    expect(debeziumCdcBacklogVerdictOpenUI(12, 20, 0)).toBe('SNAPSHOT-OR-WAL-LAG-WATCH');
    expect(debeziumCdcBacklogVerdictOpenUI(40, 150, 12)).toBe('ORPHANED-SLOT-WAL-OR-DLQ-RISK');

    expect(veleroBackupRpoVerdictOpenUI(25, 1.5, 0)).toBe('VELERO-CSI-DR-FRESH');
    expect(veleroBackupRpoVerdictOpenUI(90, 60, 0)).toBe('DATAMOVER-UPLOAD-OR-RPO-WATCH');
    expect(veleroBackupRpoVerdictOpenUI(240, 300, 2)).toBe('RPO-BREACHED-OR-VOLUME-FAILURE-RISK');

    expect(lokiStreamCardinalityVerdictOpenUI(9000, 0, 52)).toBe('LOKI-STREAMS-BOUNDED');
    expect(lokiStreamCardinalityVerdictOpenUI(32000, 2, 78)).toBe('STREAM-CHURN-OR-MEMORY-WATCH');
    expect(lokiStreamCardinalityVerdictOpenUI(95000, 80, 93)).toBe('CARDINALITY-EXPLOSION-OR-DROP-RISK');

    expect(airflowSchedulerZombieVerdictOpenUI(0, 1.4, 58)).toBe('AIRFLOW-SCHEDULER-HEALTHY');
    expect(airflowSchedulerZombieVerdictOpenUI(0, 12, 85)).toBe('DAG-PARSE-LAG-OR-POOL-WATCH');
    expect(airflowSchedulerZombieVerdictOpenUI(3, 45, 98)).toBe('ZOMBIE-TASKS-OR-SLA-BREACH-RISK');

    expect(
      debeziumCdcOutboxPolicyVerdictOpenUI(
        'connectorName=ledger-cdc; snapshotMode=no_data; heartbeatIntervalMs=10000; decimalHandlingMode=precise; tombstonesOnDelete=true; maxQueueSize=8192',
      ),
    ).toBe('DEBEZIUM-OUTBOX-HARDENED');
    expect(
      veleroBackupSchedulePolicyVerdictOpenUI(
        'scheduleName=prod-dr; csiSnapshotDataMover=velero-kopia; ttlHours=720; rpoTargetMinutes=60; defaultVolumesToFsBackup=false; immutableObjectLockRequired=true',
      ),
    ).toBe('VELERO-DR-HARDENED');
    expect(
      lokiCardinalityPolicyVerdictOpenUI(
        'tenantId=prod-obs; maxActiveStreamsPerUser=20000; ingestionRateMbPerSec=32; maxLabelNamesPerSeries=12; structuredMetadataEnabled=true; retentionPeriodDays=30',
      ),
    ).toBe('LOKI-STREAMS-HARDENED');

    // Q1 = 20, Q3 = 40 -> (40 - 20) / (40 + 20) = 20 / 60 = 0.3333
    const records = [{ lagMs: 10 }, { lagMs: 20 }, { lagMs: 30 }, { lagMs: 40 }, { lagMs: 500 }];
    expect(quartileCoefficientDispersionValueOpenUI(records, 'lagMs', 4)).toBe(0.3333);
    expect(quartileCoefficientDispersionValueOpenUI(records, '__proto__', 4)).toBe(0);
  });

  it('parses OpenUI DSL, computes summaries, emits zero-<style> codegen & channel lines, and dispatches interactive $param events', async () => {
    const connectors = [
      {
        id: 'c1',
        connectorSlotTopic: 'ledger-outbox-pg-cdc :: slot:debezium_ledger',
        retainedWalGib: 1.4,
        replicationLagSec: 0.8,
        dlqEventsPerMin: 0,
        posture: 'outbox-lsn-flushed-heartbeat-healthy' as const,
      },
      {
        id: 'c2',
        connectorSlotTopic: 'legacy-billing-cdc :: slot:debezium_billing',
        retainedWalGib: 44.5,
        replicationLagSec: 185,
        dlqEventsPerMin: 18,
        posture: 'orphaned-slot-wal-exhaustion-or-dlq-risk' as const,
      },
    ];
    expect(computeDebeziumCdcWalBacklogDriftSummary(connectors).walOrDlqRiskCount).toBe(1);
    expect(
      computeVeleroCsiBackupRestoreRpoSummary([
        {
          id: 'v1',
          clusterScheduleBsl: 'prod/hourly-dr',
          lastSuccessAgeMinutes: 210,
          pendingDataUploadGib: 42,
          failedVolumesCount: 1,
          posture: 'rpo-breached-or-partial-failure-risk',
        },
      ]).rpoBreachOrFailRiskCount,
    ).toBe(1);
    expect(
      computeLokiIngesterStreamCardinalitySummary([
        {
          id: 'l1',
          tenantNamespaceStream: 'debug/api',
          activeStreamsCount: 110000,
          droppedLinesPerSec: 120,
          ingesterMemoryUsedPct: 92,
          posture: 'cardinality-explosion-or-rate-drop-risk',
        },
      ]).explosionOrDropRiskCount,
    ).toBe(1);
    expect(
      computeAirflowDagSchedulerSlaZombieSummary([
        {
          id: 'a1',
          dagBundlePoolQueue: 'settlement_dag',
          zombieTasksCount: 2,
          schedulerLoopLagSec: 36,
          poolUtilizationPct: 94,
          posture: 'zombie-tasks-or-sla-breach-risk',
        },
      ]).zombieOrSlaRiskCount,
    ).toBe(1);

    const codegen = renderExtendedSurfaceWidgetMarkup(
      {
        id: 'dbz_card',
        type: 'debezium-cdc-wal-backlog-drift-card',
        props: { title: 'Debezium CDC', connectors },
      },
      '  ',
      'Debezium CDC',
    );
    expect(codegen?.join('\n')).toContain('data-surface-widget="debezium-cdc-wal-backlog-drift-card"');

    const channel = summarizeH65EnterpriseWidget(
      {
        id: 'dbz_card',
        type: 'debezium-cdc-wal-backlog-drift-card',
        props: { title: 'Debezium CDC', connectors },
      },
      'Debezium CDC',
    );
    expect(channel?.markdown).toContain('ledger-outbox-pg-cdc');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedConnector = ""',
      '$cdcAction = ""',
      'dbzCard = DebeziumCdcWalBacklogDriftCard("dbzCard", {"title":"Debezium Outbox WAL","param":"$selectedConnector","actionLabel":"Emit WAL Heartbeat","actionParam":"$cdcAction","connectors":[{"id":"c1","connectorSlotTopic":"ledger-outbox-pg-cdc :: slot:debezium_ledger","retainedWalGib":1.4,"replicationLagSec":0.8,"dlqEventsPerMin":0,"posture":"outbox-lsn-flushed-heartbeat-healthy"}]})',
      'velCard = VeleroCsiBackupRestoreRpoCard("velCard", {"title":"Velero CSI Backup RPO","schedules":[{"id":"v1","clusterScheduleBsl":"prod/hourly-dr :: s3-lock","lastSuccessAgeMinutes":22,"pendingDataUploadGib":1.2,"failedVolumesCount":0,"posture":"kopia-csi-uploaded-object-lock-fresh"}]})',
      'lokCard = LokiIngesterStreamCardinalityCard("lokCard", {"title":"Loki 3.x Stream Cardinality","tenants":[{"id":"l1","tenantNamespaceStream":"prod-obs :: payments","activeStreamsCount":8400,"droppedLinesPerSec":0,"ingesterMemoryUsedPct":54,"posture":"structured-metadata-streams-bounded"}]})',
      'afCard = AirflowDagSchedulerSlaZombieCard("afCard", {"title":"Airflow Scheduler & Zombies","dags":[{"id":"a1","dagBundlePoolQueue":"finops_daily :: k8s-pool","zombieTasksCount":0,"schedulerLoopLagSec":1.5,"poolUtilizationPct":62,"posture":"scheduler-heartbeat-fresh-sla-on-time"}]})',
      'Stack("h69_ops_stack", [dbzCard, velCard, lokCard, afCard], "Horizon 69 Ops", "column")',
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
    await fireEvent.click(screen.getByText('Emit WAL Heartbeat'));
    expect(onParamChange).toHaveBeenCalled();
  });
});
