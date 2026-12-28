/**
 * Horizon-69: Pure-Tailwind Generative In-Canvas DebeziumCdcWalBacklogDriftCard,
 * VeleroCsiBackupRestoreRpoCard, LokiIngesterStreamCardinalityCard, and
 * AirflowDagSchedulerSlaZombieCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const debeziumCdcWalBacklogPostureSchema = Type.Union([
  Type.Literal('outbox-lsn-flushed-heartbeat-healthy'),
  Type.Literal('snapshot-backfill-or-wal-lag-watch'),
  Type.Literal('orphaned-slot-wal-exhaustion-or-dlq-risk'),
]);

export const debeziumCdcWalBacklogItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    connectorSlotTopic: Type.String({ minLength: 1, maxLength: 120 }),
    retainedWalGib: Type.Number({ minimum: 0 }),
    replicationLagSec: Type.Number({ minimum: 0 }),
    dlqEventsPerMin: Type.Number({ minimum: 0 }),
    posture: debeziumCdcWalBacklogPostureSchema,
  },
  { additionalProperties: false },
);

export const debeziumCdcWalBacklogDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    connectors: Type.Array(debeziumCdcWalBacklogItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type DebeziumCdcWalBacklogDriftCardWidgetProps = Static<
  typeof debeziumCdcWalBacklogDriftCardPropsSchema
>;

export interface DebeziumCdcWalBacklogDriftSummary {
  readonly connectorCount: number;
  readonly walOrDlqRiskCount: number;
  readonly totalRetainedWalGib: number;
  readonly maxReplicationLagSec: number;
}

export function computeDebeziumCdcWalBacklogDriftSummary(
  connectors: readonly Static<typeof debeziumCdcWalBacklogItemSchema>[],
): DebeziumCdcWalBacklogDriftSummary {
  let walOrDlqRiskCount = 0;
  let totalRetainedWalGib = 0;
  let maxReplicationLagSec = 0;
  for (const c of connectors) {
    if (
      c.posture === 'orphaned-slot-wal-exhaustion-or-dlq-risk' ||
      c.retainedWalGib >= 32 ||
      c.dlqEventsPerMin >= 10
    ) {
      walOrDlqRiskCount += 1;
    }
    totalRetainedWalGib += c.retainedWalGib;
    if (c.replicationLagSec > maxReplicationLagSec) {
      maxReplicationLagSec = c.replicationLagSec;
    }
  }
  return {
    connectorCount: connectors.length,
    walOrDlqRiskCount,
    totalRetainedWalGib: Number(totalRetainedWalGib.toFixed(2)),
    maxReplicationLagSec,
  };
}

export const veleroBackupRestoreRpoPostureSchema = Type.Union([
  Type.Literal('kopia-csi-uploaded-object-lock-fresh'),
  Type.Literal('datamover-upload-queue-or-rpo-watch'),
  Type.Literal('rpo-breached-or-partial-failure-risk'),
]);

export const veleroBackupRestoreRpoItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterScheduleBsl: Type.String({ minLength: 1, maxLength: 120 }),
    lastSuccessAgeMinutes: Type.Number({ minimum: 0 }),
    pendingDataUploadGib: Type.Number({ minimum: 0 }),
    failedVolumesCount: Type.Integer({ minimum: 0 }),
    posture: veleroBackupRestoreRpoPostureSchema,
  },
  { additionalProperties: false },
);

export const veleroCsiBackupRestoreRpoCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    schedules: Type.Array(veleroBackupRestoreRpoItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VeleroCsiBackupRestoreRpoCardWidgetProps = Static<
  typeof veleroCsiBackupRestoreRpoCardPropsSchema
>;

export interface VeleroCsiBackupRestoreRpoSummary {
  readonly scheduleCount: number;
  readonly rpoBreachOrFailRiskCount: number;
  readonly maxLastSuccessAgeMinutes: number;
  readonly totalPendingDataUploadGib: number;
}

export function computeVeleroCsiBackupRestoreRpoSummary(
  schedules: readonly Static<typeof veleroBackupRestoreRpoItemSchema>[],
): VeleroCsiBackupRestoreRpoSummary {
  let rpoBreachOrFailRiskCount = 0;
  let maxLastSuccessAgeMinutes = 0;
  let totalPendingDataUploadGib = 0;
  for (const s of schedules) {
    if (
      s.posture === 'rpo-breached-or-partial-failure-risk' ||
      s.failedVolumesCount > 0 ||
      s.lastSuccessAgeMinutes >= 180
    ) {
      rpoBreachOrFailRiskCount += 1;
    }
    if (s.lastSuccessAgeMinutes > maxLastSuccessAgeMinutes) {
      maxLastSuccessAgeMinutes = s.lastSuccessAgeMinutes;
    }
    totalPendingDataUploadGib += s.pendingDataUploadGib;
  }
  return {
    scheduleCount: schedules.length,
    rpoBreachOrFailRiskCount,
    maxLastSuccessAgeMinutes,
    totalPendingDataUploadGib: Number(totalPendingDataUploadGib.toFixed(2)),
  };
}

export const lokiIngesterCardinalityPostureSchema = Type.Union([
  Type.Literal('structured-metadata-streams-bounded'),
  Type.Literal('high-stream-churn-or-chunk-flush-watch'),
  Type.Literal('cardinality-explosion-or-rate-drop-risk'),
]);

export const lokiIngesterCardinalityItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tenantNamespaceStream: Type.String({ minLength: 1, maxLength: 120 }),
    activeStreamsCount: Type.Integer({ minimum: 0 }),
    droppedLinesPerSec: Type.Number({ minimum: 0 }),
    ingesterMemoryUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: lokiIngesterCardinalityPostureSchema,
  },
  { additionalProperties: false },
);

export const lokiIngesterStreamCardinalityCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tenants: Type.Array(lokiIngesterCardinalityItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type LokiIngesterStreamCardinalityCardWidgetProps = Static<
  typeof lokiIngesterStreamCardinalityCardPropsSchema
>;

export interface LokiIngesterStreamCardinalitySummary {
  readonly tenantCount: number;
  readonly explosionOrDropRiskCount: number;
  readonly totalActiveStreams: number;
  readonly maxIngesterMemoryPct: number;
}

export function computeLokiIngesterStreamCardinalitySummary(
  tenants: readonly Static<typeof lokiIngesterCardinalityItemSchema>[],
): LokiIngesterStreamCardinalitySummary {
  let explosionOrDropRiskCount = 0;
  let totalActiveStreams = 0;
  let maxIngesterMemoryPct = 0;
  for (const t of tenants) {
    if (
      t.posture === 'cardinality-explosion-or-rate-drop-risk' ||
      t.activeStreamsCount >= 80_000 ||
      t.droppedLinesPerSec >= 50 ||
      t.ingesterMemoryUsedPct >= 90
    ) {
      explosionOrDropRiskCount += 1;
    }
    totalActiveStreams += t.activeStreamsCount;
    if (t.ingesterMemoryUsedPct > maxIngesterMemoryPct) {
      maxIngesterMemoryPct = t.ingesterMemoryUsedPct;
    }
  }
  return {
    tenantCount: tenants.length,
    explosionOrDropRiskCount,
    totalActiveStreams,
    maxIngesterMemoryPct,
  };
}

export const airflowSchedulerZombiePostureSchema = Type.Union([
  Type.Literal('scheduler-heartbeat-fresh-sla-on-time'),
  Type.Literal('dag-parse-lag-or-pool-queue-watch'),
  Type.Literal('zombie-tasks-or-sla-breach-risk'),
]);

export const airflowSchedulerZombieItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    dagBundlePoolQueue: Type.String({ minLength: 1, maxLength: 120 }),
    zombieTasksCount: Type.Integer({ minimum: 0 }),
    schedulerLoopLagSec: Type.Number({ minimum: 0 }),
    poolUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: airflowSchedulerZombiePostureSchema,
  },
  { additionalProperties: false },
);

export const airflowDagSchedulerSlaZombieCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    dags: Type.Array(airflowSchedulerZombieItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type AirflowDagSchedulerSlaZombieCardWidgetProps = Static<
  typeof airflowDagSchedulerSlaZombieCardPropsSchema
>;

export interface AirflowDagSchedulerSlaZombieSummary {
  readonly dagCount: number;
  readonly zombieOrSlaRiskCount: number;
  readonly totalZombieTasks: number;
  readonly maxSchedulerLoopLagSec: number;
}

export function computeAirflowDagSchedulerSlaZombieSummary(
  dags: readonly Static<typeof airflowSchedulerZombieItemSchema>[],
): AirflowDagSchedulerSlaZombieSummary {
  let zombieOrSlaRiskCount = 0;
  let totalZombieTasks = 0;
  let maxSchedulerLoopLagSec = 0;
  for (const d of dags) {
    if (
      d.posture === 'zombie-tasks-or-sla-breach-risk' ||
      d.zombieTasksCount > 0 ||
      d.schedulerLoopLagSec >= 30
    ) {
      zombieOrSlaRiskCount += 1;
    }
    totalZombieTasks += d.zombieTasksCount;
    if (d.schedulerLoopLagSec > maxSchedulerLoopLagSec) {
      maxSchedulerLoopLagSec = d.schedulerLoopLagSec;
    }
  }
  return {
    dagCount: dags.length,
    zombieOrSlaRiskCount,
    totalZombieTasks,
    maxSchedulerLoopLagSec,
  };
}

export const debeziumVeleroLokiAirflowWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'debezium-cdc-wal-backlog-drift-card',
      dataKind: 'none',
      description:
        'Debezium transactional outbox CDC connector retained WAL volume, LSN replication lag, and dead-letter queue drift card.',
      propsSchema: debeziumCdcWalBacklogDriftCardPropsSchema,
      examples: [
        {
          title: 'Debezium CDC Outbox & WAL Backlog Posture',
          connectors: [
            {
              id: 'dbz1',
              connectorSlotTopic: 'ledger-outbox-pg-cdc :: slot:debezium_ledger',
              retainedWalGib: 1.4,
              replicationLagSec: 0.8,
              dlqEventsPerMin: 0,
              posture: 'outbox-lsn-flushed-heartbeat-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'velero-csi-backup-restore-rpo-card',
      dataKind: 'none',
      description:
        'CNCF Velero Kubernetes CSI VolumeSnapshot Kopia data-mover queue, RPO freshness window, and failed volume backup card.',
      propsSchema: veleroCsiBackupRestoreRpoCardPropsSchema,
      examples: [
        {
          title: 'Velero CSI Data-Mover & Immutable DR RPO',
          schedules: [
            {
              id: 'vel1',
              clusterScheduleBsl: 'prod-eu-1/hourly-dr :: s3-object-lock',
              lastSuccessAgeMinutes: 24,
              pendingDataUploadGib: 1.2,
              failedVolumesCount: 0,
              posture: 'kopia-csi-uploaded-object-lock-fresh',
            },
          ],
        },
      ],
    },
    {
      type: 'loki-ingester-stream-cardinality-card',
      dataKind: 'none',
      description:
        'Grafana Loki 3.x multi-tenant ingester active stream cardinality, rate-limited dropped lines/sec, and ingester memory saturation card.',
      propsSchema: lokiIngesterStreamCardinalityCardPropsSchema,
      examples: [
        {
          title: 'Loki 3.x Ingester Stream Cardinality & Drops',
          tenants: [
            {
              id: 'lok1',
              tenantNamespaceStream: 'prod-observability :: payments-api',
              activeStreamsCount: 8400,
              droppedLinesPerSec: 0,
              ingesterMemoryUsedPct: 54.0,
              posture: 'structured-metadata-streams-bounded',
            },
          ],
        },
      ],
    },
    {
      type: 'airflow-dag-scheduler-sla-zombie-card',
      dataKind: 'none',
      description:
        'Apache Airflow 3.x DAG scheduler heartbeat loop lag, zombie task count, and worker pool slot saturation / SLA breach card.',
      propsSchema: airflowDagSchedulerSlaZombieCardPropsSchema,
      examples: [
        {
          title: 'Airflow DAG Scheduler Loop & Zombie Task Health',
          dags: [
            {
              id: 'af1',
              dagBundlePoolQueue: 'finops_daily_settlement :: k8s-executor-pool',
              zombieTasksCount: 0,
              schedulerLoopLagSec: 1.5,
              poolUtilizationPct: 62.0,
              posture: 'scheduler-heartbeat-fresh-sla-on-time',
            },
          ],
        },
      ],
    },
  ];
