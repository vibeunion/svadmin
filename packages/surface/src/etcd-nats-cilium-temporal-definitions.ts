/**
 * Horizon-64: Pure-Tailwind Generative In-Canvas EtcdRaftMvccCompactionCard,
 * NatsJetstreamConsumerAckCard, CiliumBpfConntrackPressureCard, and
 * TemporalWorkflowTaskBacklogCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const etcdMvccCompactionPostureSchema = Type.Union([
  Type.Literal('raft-quorum-mvcc-compacted-healthy'),
  Type.Literal('db-quota-or-fsync-wal-watch'),
  Type.Literal('nospace-alarm-or-defrag-overdue-risk'),
]);

export const etcdMvccCompactionItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterMember: Type.String({ minLength: 1, maxLength: 120 }),
    dbQuotaUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    uncompactedRevisions: Type.Integer({ minimum: 0 }),
    walFsyncP99Ms: Type.Number({ minimum: 0 }),
    posture: etcdMvccCompactionPostureSchema,
  },
  { additionalProperties: false },
);

export const etcdRaftMvccCompactionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    members: Type.Array(etcdMvccCompactionItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type EtcdRaftMvccCompactionCardWidgetProps = Static<
  typeof etcdRaftMvccCompactionCardPropsSchema
>;

export interface EtcdRaftMvccSummary {
  readonly memberCount: number;
  readonly quotaOrWalRiskCount: number;
  readonly peakDbQuotaUsedPct: number;
  readonly totalUncompactedRevisions: number;
}

export function computeEtcdRaftMvccSummary(
  members: readonly Static<typeof etcdMvccCompactionItemSchema>[],
): EtcdRaftMvccSummary {
  let quotaOrWalRiskCount = 0;
  let peakDbQuotaUsedPct = 0;
  let totalUncompactedRevisions = 0;
  for (const m of members) {
    if (
      m.posture === 'nospace-alarm-or-defrag-overdue-risk' ||
      m.dbQuotaUsedPct >= 85 ||
      m.walFsyncP99Ms >= 25
    ) {
      quotaOrWalRiskCount += 1;
    }
    if (m.dbQuotaUsedPct > peakDbQuotaUsedPct) {
      peakDbQuotaUsedPct = m.dbQuotaUsedPct;
    }
    totalUncompactedRevisions += m.uncompactedRevisions;
  }
  return {
    memberCount: members.length,
    quotaOrWalRiskCount,
    peakDbQuotaUsedPct,
    totalUncompactedRevisions,
  };
}

export const natsJetstreamAckPostureSchema = Type.Union([
  Type.Literal('ack-floor-current-zero-redelivery'),
  Type.Literal('ack-pending-window-watch'),
  Type.Literal('max-ack-pending-saturated-or-redelivery-storm-risk'),
]);

export const natsJetstreamAckItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    streamConsumer: Type.String({ minLength: 1, maxLength: 120 }),
    ackPendingCount: Type.Integer({ minimum: 0 }),
    redeliveredCount: Type.Integer({ minimum: 0 }),
    raftMetaLagEntries: Type.Integer({ minimum: 0 }),
    posture: natsJetstreamAckPostureSchema,
  },
  { additionalProperties: false },
);

export const natsJetstreamConsumerAckCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    consumers: Type.Array(natsJetstreamAckItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type NatsJetstreamConsumerAckCardWidgetProps = Static<
  typeof natsJetstreamConsumerAckCardPropsSchema
>;

export interface NatsJetstreamAckSummary {
  readonly consumerCount: number;
  readonly saturationOrStormRiskCount: number;
  readonly totalAckPendingCount: number;
  readonly totalRedeliveredCount: number;
}

export function computeNatsJetstreamAckSummary(
  consumers: readonly Static<typeof natsJetstreamAckItemSchema>[],
): NatsJetstreamAckSummary {
  let saturationOrStormRiskCount = 0;
  let totalAckPendingCount = 0;
  let totalRedeliveredCount = 0;
  for (const c of consumers) {
    if (
      c.posture === 'max-ack-pending-saturated-or-redelivery-storm-risk' ||
      c.ackPendingCount >= 5_000 ||
      c.redeliveredCount >= 250
    ) {
      saturationOrStormRiskCount += 1;
    }
    totalAckPendingCount += c.ackPendingCount;
    totalRedeliveredCount += c.redeliveredCount;
  }
  return {
    consumerCount: consumers.length,
    saturationOrStormRiskCount,
    totalAckPendingCount,
    totalRedeliveredCount,
  };
}

export const ciliumBpfConntrackPostureSchema = Type.Union([
  Type.Literal('ebpf-maps-headroom-clean'),
  Type.Literal('ct-nat-map-pressure-watch'),
  Type.Literal('conntrack-eviction-or-policy-drop-spike-risk'),
]);

export const ciliumBpfConntrackItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    nodeDatapath: Type.String({ minLength: 1, maxLength: 120 }),
    ctMapPressurePct: Type.Number({ minimum: 0, maximum: 100 }),
    natCollisionDropsPerSec: Type.Number({ minimum: 0 }),
    policyDenyPerSec: Type.Number({ minimum: 0 }),
    posture: ciliumBpfConntrackPostureSchema,
  },
  { additionalProperties: false },
);

export const ciliumBpfConntrackPressureCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    nodes: Type.Array(ciliumBpfConntrackItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CiliumBpfConntrackPressureCardWidgetProps = Static<
  typeof ciliumBpfConntrackPressureCardPropsSchema
>;

export interface CiliumBpfConntrackSummary {
  readonly nodeCount: number;
  readonly evictionOrDropRiskCount: number;
  readonly peakCtMapPressurePct: number;
  readonly totalNatCollisionDropsPerSec: number;
}

export function computeCiliumBpfConntrackSummary(
  nodes: readonly Static<typeof ciliumBpfConntrackItemSchema>[],
): CiliumBpfConntrackSummary {
  let evictionOrDropRiskCount = 0;
  let peakCtMapPressurePct = 0;
  let totalNatCollisionDropsPerSec = 0;
  for (const n of nodes) {
    if (
      n.posture === 'conntrack-eviction-or-policy-drop-spike-risk' ||
      n.ctMapPressurePct >= 85 ||
      n.natCollisionDropsPerSec > 0
    ) {
      evictionOrDropRiskCount += 1;
    }
    if (n.ctMapPressurePct > peakCtMapPressurePct) {
      peakCtMapPressurePct = n.ctMapPressurePct;
    }
    totalNatCollisionDropsPerSec += n.natCollisionDropsPerSec;
  }
  return {
    nodeCount: nodes.length,
    evictionOrDropRiskCount,
    peakCtMapPressurePct,
    totalNatCollisionDropsPerSec,
  };
}

export const temporalTaskBacklogPostureSchema = Type.Union([
  Type.Literal('poller-saturated-low-schedule-to-start'),
  Type.Literal('sticky-cache-miss-or-queue-watch'),
  Type.Literal('schedule-to-start-starvation-or-deadlock-risk'),
]);

export const temporalTaskBacklogItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceTaskQueue: Type.String({ minLength: 1, maxLength: 120 }),
    scheduleToStartP95Ms: Type.Number({ minimum: 0 }),
    stickyCacheMissPct: Type.Number({ minimum: 0, maximum: 100 }),
    deadlockedWorkflowTasks: Type.Integer({ minimum: 0 }),
    posture: temporalTaskBacklogPostureSchema,
  },
  { additionalProperties: false },
);

export const temporalWorkflowTaskBacklogCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    queues: Type.Array(temporalTaskBacklogItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TemporalWorkflowTaskBacklogCardWidgetProps = Static<
  typeof temporalWorkflowTaskBacklogCardPropsSchema
>;

export interface TemporalTaskBacklogSummary {
  readonly queueCount: number;
  readonly starvationOrDeadlockRiskCount: number;
  readonly peakScheduleToStartP95Ms: number;
  readonly totalDeadlockedTasks: number;
}

export function computeTemporalTaskBacklogSummary(
  queues: readonly Static<typeof temporalTaskBacklogItemSchema>[],
): TemporalTaskBacklogSummary {
  let starvationOrDeadlockRiskCount = 0;
  let peakScheduleToStartP95Ms = 0;
  let totalDeadlockedTasks = 0;
  for (const q of queues) {
    if (
      q.posture === 'schedule-to-start-starvation-or-deadlock-risk' ||
      q.deadlockedWorkflowTasks > 0 ||
      q.scheduleToStartP95Ms >= 2_500
    ) {
      starvationOrDeadlockRiskCount += 1;
    }
    if (q.scheduleToStartP95Ms > peakScheduleToStartP95Ms) {
      peakScheduleToStartP95Ms = q.scheduleToStartP95Ms;
    }
    totalDeadlockedTasks += q.deadlockedWorkflowTasks;
  }
  return {
    queueCount: queues.length,
    starvationOrDeadlockRiskCount,
    peakScheduleToStartP95Ms,
    totalDeadlockedTasks,
  };
}

export const etcdNatsCiliumTemporalWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'etcd-raft-mvcc-compaction-card',
      dataKind: 'none',
      description:
        'CNCF etcd Raft DB quota utilization %, uncompacted MVCC revisions, and WAL fsync P99 latency ms monitor card.',
      propsSchema: etcdRaftMvccCompactionCardPropsSchema,
      examples: [
        {
          title: 'etcd Raft MVCC Compaction & WAL Fsync',
          members: [
            {
              id: 'et1',
              clusterMember: 'k8s-cp-etcd-01 :: leader',
              dbQuotaUsedPct: 34.8,
              uncompactedRevisions: 4200,
              walFsyncP99Ms: 3.4,
              posture: 'raft-quorum-mvcc-compacted-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'nats-jetstream-consumer-ack-card',
      dataKind: 'none',
      description:
        'CNCF NATS JetStream durable consumer pending ack floor, redelivery storm count, and RAFT meta-group entry lag monitor card.',
      propsSchema: natsJetstreamConsumerAckCardPropsSchema,
      examples: [
        {
          title: 'NATS JetStream Consumer Ack & Redelivery',
          consumers: [
            {
              id: 'nj1',
              streamConsumer: 'ORDERS_V2 :: settlement-worker',
              ackPendingCount: 18,
              redeliveredCount: 0,
              raftMetaLagEntries: 0,
              posture: 'ack-floor-current-zero-redelivery',
            },
          ],
        },
      ],
    },
    {
      type: 'cilium-bpf-conntrack-pressure-card',
      dataKind: 'none',
      description:
        'CNCF Cilium eBPF CT/NAT map pressure %, SNAT collision drops/sec, and L3-L7 network policy deny rate card.',
      propsSchema: ciliumBpfConntrackPressureCardPropsSchema,
      examples: [
        {
          title: 'Cilium eBPF Conntrack & NAT Map Pressure',
          nodes: [
            {
              id: 'cb1',
              nodeDatapath: 'worker-ebpf-07 :: tc-xdp',
              ctMapPressurePct: 41.5,
              natCollisionDropsPerSec: 0,
              policyDenyPerSec: 1.2,
              posture: 'ebpf-maps-headroom-clean',
            },
          ],
        },
      ],
    },
    {
      type: 'temporal-workflow-task-backlog-card',
      dataKind: 'none',
      description:
        'Temporal workflow task-queue schedule-to-start P95 latency ms, worker sticky-cache miss %, and deadlock detector card.',
      propsSchema: temporalWorkflowTaskBacklogCardPropsSchema,
      examples: [
        {
          title: 'Temporal Workflow Task Queue Backlog',
          queues: [
            {
              id: 'tm1',
              namespaceTaskQueue: 'payments-prod :: settlement-tq',
              scheduleToStartP95Ms: 42,
              stickyCacheMissPct: 3.1,
              deadlockedWorkflowTasks: 0,
              posture: 'poller-saturated-low-schedule-to-start',
            },
          ],
        },
      ],
    },
  ];
