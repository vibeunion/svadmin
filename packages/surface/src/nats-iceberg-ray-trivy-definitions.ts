/**
 * Horizon-53: Pure-Tailwind Generative In-Canvas NatsJetstreamConsumerLagCard,
 * IcebergCompactionHealthCard, RayClusterActorQuotaCard, and TrivyImageVulnGateCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const natsConsumerPostureSchema = Type.Union([
  Type.Literal('draining-nominal'),
  Type.Literal('ack-floor-lag-watch'),
  Type.Literal('redelivery-storm-or-stalled'),
]);

export const natsConsumerItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    streamConsumer: Type.String({ minLength: 1, maxLength: 120 }),
    ackPending: Type.Integer({ minimum: 0 }),
    maxAckPending: Type.Integer({ minimum: 1 }),
    redeliveredCount: Type.Integer({ minimum: 0 }),
    posture: natsConsumerPostureSchema,
  },
  { additionalProperties: false },
);

export const natsJetstreamConsumerLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    consumers: Type.Array(natsConsumerItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const icebergTablePostureSchema = Type.Union([
  Type.Literal('compacted-optimal'),
  Type.Literal('delete-file-debt-watch'),
  Type.Literal('small-file-amplification-risk'),
]);

export const icebergTableItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tableName: Type.String({ minLength: 1, maxLength: 120 }),
    smallFileRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    deleteFileCount: Type.Integer({ minimum: 0 }),
    uncollectedSnapshots: Type.Integer({ minimum: 0 }),
    posture: icebergTablePostureSchema,
  },
  { additionalProperties: false },
);

export const icebergCompactionHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(icebergTableItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const rayPoolPostureSchema = Type.Union([
  Type.Literal('scheduled-healthy'),
  Type.Literal('placement-pending-watch'),
  Type.Literal('object-spill-or-oom-risk'),
]);

export const rayActorPoolItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    actorPool: Type.String({ minLength: 1, maxLength: 120 }),
    allocatedGpus: Type.Number({ minimum: 0 }),
    pendingGpuTasks: Type.Integer({ minimum: 0 }),
    plasmaFillPct: Type.Number({ minimum: 0, maximum: 100 }),
    spilledMbPerSec: Type.Number({ minimum: 0 }),
    posture: rayPoolPostureSchema,
  },
  { additionalProperties: false },
);

export const rayClusterActorQuotaCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pools: Type.Array(rayActorPoolItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const trivyImagePostureSchema = Type.Union([
  Type.Literal('gate-passed-clean'),
  Type.Literal('vex-triaged-watch'),
  Type.Literal('kev-or-critical-fixable-blocked'),
]);

export const trivyImageItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    imageRef: Type.String({ minLength: 1, maxLength: 140 }),
    criticalFixable: Type.Integer({ minimum: 0 }),
    maxEpssPct: Type.Number({ minimum: 0, maximum: 100 }),
    kevMatchedCount: Type.Integer({ minimum: 0 }),
    posture: trivyImagePostureSchema,
  },
  { additionalProperties: false },
);

export const trivyImageVulnGateCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    images: Type.Array(trivyImageItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export type NatsJetstreamConsumerLagCardWidgetProps = Static<
  typeof natsJetstreamConsumerLagCardPropsSchema
>;
export type IcebergCompactionHealthCardWidgetProps = Static<
  typeof icebergCompactionHealthCardPropsSchema
>;
export type RayClusterActorQuotaCardWidgetProps = Static<
  typeof rayClusterActorQuotaCardPropsSchema
>;
export type TrivyImageVulnGateCardWidgetProps = Static<
  typeof trivyImageVulnGateCardPropsSchema
>;

export interface NatsJetstreamConsumerLagSummary {
  readonly consumerCount: number;
  readonly stalledConsumerCount: number;
  readonly totalAckPending: number;
  readonly totalRedelivered: number;
}

export function computeNatsJetstreamConsumerLagSummary(
  consumers: NatsJetstreamConsumerLagCardWidgetProps['consumers'],
): NatsJetstreamConsumerLagSummary {
  let stalledConsumerCount = 0;
  let totalAckPending = 0;
  let totalRedelivered = 0;
  for (const c of consumers) {
    if (
      c.posture === 'redelivery-storm-or-stalled' ||
      c.ackPending >= c.maxAckPending
    ) {
      stalledConsumerCount += 1;
    }
    totalAckPending += c.ackPending;
    totalRedelivered += c.redeliveredCount;
  }
  return {
    consumerCount: consumers.length,
    stalledConsumerCount,
    totalAckPending,
    totalRedelivered,
  };
}

export interface IcebergCompactionHealthSummary {
  readonly tableCount: number;
  readonly amplifiedTableCount: number;
  readonly totalDeleteFiles: number;
  readonly maxSmallFileRatioPct: number;
}

export function computeIcebergCompactionHealthSummary(
  tables: IcebergCompactionHealthCardWidgetProps['tables'],
): IcebergCompactionHealthSummary {
  let amplifiedTableCount = 0;
  let totalDeleteFiles = 0;
  let maxSmallFileRatioPct = 0;
  for (const t of tables) {
    if (t.posture === 'small-file-amplification-risk' || t.smallFileRatioPct >= 45) {
      amplifiedTableCount += 1;
    }
    totalDeleteFiles += t.deleteFileCount;
    if (t.smallFileRatioPct > maxSmallFileRatioPct) {
      maxSmallFileRatioPct = t.smallFileRatioPct;
    }
  }
  return {
    tableCount: tables.length,
    amplifiedTableCount,
    totalDeleteFiles,
    maxSmallFileRatioPct: Number(maxSmallFileRatioPct.toFixed(1)),
  };
}

export interface RayClusterActorQuotaSummary {
  readonly poolCount: number;
  readonly spillingPoolCount: number;
  readonly totalPendingGpuTasks: number;
  readonly peakPlasmaFillPct: number;
}

export function computeRayClusterActorQuotaSummary(
  pools: RayClusterActorQuotaCardWidgetProps['pools'],
): RayClusterActorQuotaSummary {
  let spillingPoolCount = 0;
  let totalPendingGpuTasks = 0;
  let peakPlasmaFillPct = 0;
  for (const p of pools) {
    if (p.posture === 'object-spill-or-oom-risk' || p.spilledMbPerSec > 0) {
      spillingPoolCount += 1;
    }
    totalPendingGpuTasks += p.pendingGpuTasks;
    if (p.plasmaFillPct > peakPlasmaFillPct) peakPlasmaFillPct = p.plasmaFillPct;
  }
  return {
    poolCount: pools.length,
    spillingPoolCount,
    totalPendingGpuTasks,
    peakPlasmaFillPct: Number(peakPlasmaFillPct.toFixed(1)),
  };
}

export interface TrivyImageVulnGateSummary {
  readonly imageCount: number;
  readonly blockedImageCount: number;
  readonly totalCriticalFixable: number;
  readonly totalKevMatches: number;
}

export function computeTrivyImageVulnGateSummary(
  images: TrivyImageVulnGateCardWidgetProps['images'],
): TrivyImageVulnGateSummary {
  let blockedImageCount = 0;
  let totalCriticalFixable = 0;
  let totalKevMatches = 0;
  for (const img of images) {
    if (
      img.posture === 'kev-or-critical-fixable-blocked' ||
      img.kevMatchedCount > 0 ||
      img.criticalFixable > 0
    ) {
      blockedImageCount += 1;
    }
    totalCriticalFixable += img.criticalFixable;
    totalKevMatches += img.kevMatchedCount;
  }
  return {
    imageCount: images.length,
    blockedImageCount,
    totalCriticalFixable,
    totalKevMatches,
  };
}

export const natsIcebergRayTrivyWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'nats-jetstream-consumer-lag-card',
      dataKind: 'none',
      propsSchema: natsJetstreamConsumerLagCardPropsSchema,
      description:
        'NATS JetStream stream consumer ack-pending ceiling saturation, redelivery storm & slow-consumer stall card with $param consumer selection and actionParam ack-window scale trigger.',
      examples: [
        {
          title: 'NATS JetStream Consumer Ack-Pending & Redelivery Storm',
          param: '$selectedJetstreamConsumerId',
          actionLabel: 'Drain Stalled Consumer',
          actionParam: '$drainJetstreamAction',
          consumers: [
            {
              id: 'nj-1',
              streamConsumer: 'ORDERS_EVENTS / billing-projector',
              ackPending: 1980,
              maxAckPending: 2000,
              redeliveredCount: 412,
              posture: 'redelivery-storm-or-stalled',
            },
            {
              id: 'nj-2',
              streamConsumer: 'AUDIT_LOG / lakehouse-sink',
              ackPending: 24,
              maxAckPending: 2000,
              redeliveredCount: 0,
              posture: 'draining-nominal',
            },
          ],
        },
      ],
    },
    {
      type: 'iceberg-compaction-health-card',
      dataKind: 'none',
      propsSchema: icebergCompactionHealthCardPropsSchema,
      description:
        'Apache Iceberg lakehouse small-file amplification ratio, positional/equality delete-file debt & uncollected snapshot expiration card with $param table selection and actionParam binpack rewrite trigger.',
      examples: [
        {
          title: 'Apache Iceberg Compaction & Delete-File Debt',
          param: '$selectedIcebergTableId',
          actionLabel: 'Run Binpack Rewrite',
          actionParam: '$rewriteIcebergDataFilesAction',
          tables: [
            {
              id: 'ic-1',
              tableName: 'prod_catalog.finops.gpu_metering_events',
              smallFileRatioPct: 62.4,
              deleteFileCount: 1840,
              uncollectedSnapshots: 145,
              posture: 'small-file-amplification-risk',
            },
            {
              id: 'ic-2',
              tableName: 'prod_catalog.ledger.settlement_batches',
              smallFileRatioPct: 8.5,
              deleteFileCount: 12,
              uncollectedSnapshots: 14,
              posture: 'compacted-optimal',
            },
          ],
        },
      ],
    },
    {
      type: 'ray-cluster-actor-quota-card',
      dataKind: 'none',
      propsSchema: rayClusterActorQuotaCardPropsSchema,
      description:
        'Ray distributed compute & AI inference actor placement-group GPU backlog, Plasma object-store memory fill % & disk spill rate card with $param pool selection and actionParam autoscaler burst trigger.',
      examples: [
        {
          title: 'Ray Actor Placement Quota & Object-Store Spill Posture',
          param: '$selectedRayPoolId',
          actionLabel: 'Scale Worker Group',
          actionParam: '$scaleRayPoolAction',
          pools: [
            {
              id: 'ry-1',
              actorPool: 'vllm-batch-reranker-h100',
              allocatedGpus: 32,
              pendingGpuTasks: 19,
              plasmaFillPct: 94.2,
              spilledMbPerSec: 310.5,
              posture: 'object-spill-or-oom-risk',
            },
            {
              id: 'ry-2',
              actorPool: 'ocr-layout-extractor-l4',
              allocatedGpus: 16,
              pendingGpuTasks: 0,
              plasmaFillPct: 48.0,
              spilledMbPerSec: 0,
              posture: 'scheduled-healthy',
            },
          ],
        },
      ],
    },
    {
      type: 'trivy-image-vuln-gate-card',
      dataKind: 'none',
      propsSchema: trivyImageVulnGateCardPropsSchema,
      description:
        'Container image CVE/SBOM admission gate showing critical fixable CVEs, peak EPSS exploitability % & CISA KEV match count with $param image selection and actionParam quarantine gate trigger.',
      examples: [
        {
          title: 'Container Image CVE, EPSS & KEV Admission Gate',
          param: '$selectedTrivyImageId',
          actionLabel: 'Block Unpatched Images',
          actionParam: '$blockTrivyImageAction',
          images: [
            {
              id: 'tv-1',
              imageRef: 'registry.corp.internal/edge/envoy-gw:1.31.1',
              criticalFixable: 3,
              maxEpssPct: 89.4,
              kevMatchedCount: 1,
              posture: 'kev-or-critical-fixable-blocked',
            },
            {
              id: 'tv-2',
              imageRef: 'registry.corp.internal/ledger/worker@sha256:9f86d081',
              criticalFixable: 0,
              maxEpssPct: 1.2,
              kevMatchedCount: 0,
              posture: 'gate-passed-clean',
            },
          ],
        },
      ],
    },
  ];
