/**
 * Horizon-76: Pure-Tailwind Generative In-Canvas QdrantHnswQuantizationRecallCard,
 * RedpandaTieredStorageRaftCacheCard, TailscaleSshRecorderPostureCard, and
 * StarrocksLakehouseCnSpillCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const qdrantHnswQuantizationRecallPostureSchema = Type.Union([
  Type.Literal('quantized-hnsw-high-recall-indexed-fast'),
  Type.Literal('rescore-oversampling-or-ram-drift-watch'),
  Type.Literal('recall-collapse-or-unindexed-payload-oom-risk'),
]);

export const qdrantHnswQuantizationRecallItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterCollectionShardGroup: Type.String({ minLength: 1, maxLength: 120 }),
    recallAt10Pct: Type.Number({ minimum: 0, maximum: 100 }),
    quantizedRamSavingsPct: Type.Number({ minimum: 0, maximum: 100 }),
    unindexedPayloadScanPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: qdrantHnswQuantizationRecallPostureSchema,
  },
  { additionalProperties: false },
);

export const qdrantHnswQuantizationRecallCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    collections: Type.Array(qdrantHnswQuantizationRecallItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type QdrantHnswQuantizationRecallCardWidgetProps = Static<
  typeof qdrantHnswQuantizationRecallCardPropsSchema
>;

export interface QdrantHnswQuantizationRecallSummary {
  readonly collectionCount: number;
  readonly recallOrOomRiskCount: number;
  readonly minRecallAt10Pct: number;
  readonly maxUnindexedPayloadScanPct: number;
}

export function computeQdrantHnswQuantizationRecallSummary(
  collections: readonly Static<typeof qdrantHnswQuantizationRecallItemSchema>[],
): QdrantHnswQuantizationRecallSummary {
  let recallOrOomRiskCount = 0;
  let minRecallAt10Pct = collections.length > 0 ? 100 : 0;
  let maxUnindexedPayloadScanPct = 0;
  for (const c of collections) {
    if (
      c.posture === 'recall-collapse-or-unindexed-payload-oom-risk' ||
      c.recallAt10Pct < 88 ||
      c.unindexedPayloadScanPct >= 25
    ) {
      recallOrOomRiskCount += 1;
    }
    if (c.recallAt10Pct < minRecallAt10Pct) minRecallAt10Pct = c.recallAt10Pct;
    if (c.unindexedPayloadScanPct > maxUnindexedPayloadScanPct) {
      maxUnindexedPayloadScanPct = c.unindexedPayloadScanPct;
    }
  }
  return {
    collectionCount: collections.length,
    recallOrOomRiskCount,
    minRecallAt10Pct,
    maxUnindexedPayloadScanPct,
  };
}

export const redpandaTieredStorageRaftCachePostureSchema = Type.Union([
  Type.Literal('tiered-s3-synced-nvme-cache-raft-fast'),
  Type.Literal('upload-lag-or-cache-eviction-watch'),
  Type.Literal('tiered-backlog-disk-full-or-raft-stall-risk'),
]);

export const redpandaTieredStorageRaftCacheItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterTopicPartitionRack: Type.String({ minLength: 1, maxLength: 120 }),
    cloudUploadLagSec: Type.Integer({ minimum: 0 }),
    localNvmeCacheHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    raftWriteBlockedPerMin: Type.Integer({ minimum: 0 }),
    posture: redpandaTieredStorageRaftCachePostureSchema,
  },
  { additionalProperties: false },
);

export const redpandaTieredStorageRaftCacheCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    clusters: Type.Array(redpandaTieredStorageRaftCacheItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type RedpandaTieredStorageRaftCacheCardWidgetProps = Static<
  typeof redpandaTieredStorageRaftCacheCardPropsSchema
>;

export interface RedpandaTieredStorageRaftCacheSummary {
  readonly clusterCount: number;
  readonly raftOrBacklogRiskCount: number;
  readonly maxCloudUploadLagSec: number;
  readonly totalRaftWriteBlockedPerMin: number;
}

export function computeRedpandaTieredStorageRaftCacheSummary(
  clusters: readonly Static<typeof redpandaTieredStorageRaftCacheItemSchema>[],
): RedpandaTieredStorageRaftCacheSummary {
  let raftOrBacklogRiskCount = 0;
  let maxCloudUploadLagSec = 0;
  let totalRaftWriteBlockedPerMin = 0;
  for (const r of clusters) {
    if (
      r.posture === 'tiered-backlog-disk-full-or-raft-stall-risk' ||
      r.cloudUploadLagSec >= 600 ||
      r.raftWriteBlockedPerMin >= 10 ||
      r.localNvmeCacheHitPct < 55
    ) {
      raftOrBacklogRiskCount += 1;
    }
    if (r.cloudUploadLagSec > maxCloudUploadLagSec) maxCloudUploadLagSec = r.cloudUploadLagSec;
    totalRaftWriteBlockedPerMin += r.raftWriteBlockedPerMin;
  }
  return {
    clusterCount: clusters.length,
    raftOrBacklogRiskCount,
    maxCloudUploadLagSec,
    totalRaftWriteBlockedPerMin,
  };
}

export const tailscaleSshRecorderPostureSchema = Type.Union([
  Type.Literal('failclosed-recorder-check-posture-verified'),
  Type.Literal('check-reauth-due-or-recorder-latency-watch'),
  Type.Literal('failopen-unrecorded-or-posture-bypass-risk'),
]);

export const tailscaleSshRecorderPostureItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tailnetBastionRuleTarget: Type.String({ minLength: 1, maxLength: 120 }),
    unrecordedFailOpenSessions: Type.Integer({ minimum: 0 }),
    devicePostureRejectsPerMin: Type.Integer({ minimum: 0 }),
    checkReauthOverdueSessions: Type.Integer({ minimum: 0 }),
    posture: tailscaleSshRecorderPostureSchema,
  },
  { additionalProperties: false },
);

export const tailscaleSshRecorderPostureCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tailnets: Type.Array(tailscaleSshRecorderPostureItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TailscaleSshRecorderPostureCardWidgetProps = Static<
  typeof tailscaleSshRecorderPostureCardPropsSchema
>;

export interface TailscaleSshRecorderPostureSummary {
  readonly tailnetRuleCount: number;
  readonly unrecordedOrBypassRiskCount: number;
  readonly totalUnrecordedFailOpenSessions: number;
  readonly totalDevicePostureRejectsPerMin: number;
}

export function computeTailscaleSshRecorderPostureSummary(
  tailnets: readonly Static<typeof tailscaleSshRecorderPostureItemSchema>[],
): TailscaleSshRecorderPostureSummary {
  let unrecordedOrBypassRiskCount = 0;
  let totalUnrecordedFailOpenSessions = 0;
  let totalDevicePostureRejectsPerMin = 0;
  for (const t of tailnets) {
    if (
      t.posture === 'failopen-unrecorded-or-posture-bypass-risk' ||
      t.unrecordedFailOpenSessions > 0 ||
      t.devicePostureRejectsPerMin >= 25
    ) {
      unrecordedOrBypassRiskCount += 1;
    }
    totalUnrecordedFailOpenSessions += t.unrecordedFailOpenSessions;
    totalDevicePostureRejectsPerMin += t.devicePostureRejectsPerMin;
  }
  return {
    tailnetRuleCount: tailnets.length,
    unrecordedOrBypassRiskCount,
    totalUnrecordedFailOpenSessions,
    totalDevicePostureRejectsPerMin,
  };
}

export const starrocksLakehouseCnSpillPostureSchema = Type.Union([
  Type.Literal('cn-datacache-hot-zero-spill-fast'),
  Type.Literal('moderate-spill-or-remote-scan-watch'),
  Type.Literal('cn-spill-thrash-or-object-io-saturation-risk'),
]);

export const starrocksLakehouseCnSpillItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    warehouseCatalogCnGroup: Type.String({ minLength: 1, maxLength: 120 }),
    datacacheHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    diskSpillGbPerMin: Type.Number({ minimum: 0 }),
    remoteIoQueueLatencyMs: Type.Integer({ minimum: 0 }),
    posture: starrocksLakehouseCnSpillPostureSchema,
  },
  { additionalProperties: false },
);

export const starrocksLakehouseCnSpillCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    warehouses: Type.Array(starrocksLakehouseCnSpillItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type StarrocksLakehouseCnSpillCardWidgetProps = Static<
  typeof starrocksLakehouseCnSpillCardPropsSchema
>;

export interface StarrocksLakehouseCnSpillSummary {
  readonly warehouseCount: number;
  readonly spillOrIoSaturationRiskCount: number;
  readonly minDatacacheHitPct: number;
  readonly totalDiskSpillGbPerMin: number;
}

export function computeStarrocksLakehouseCnSpillSummary(
  warehouses: readonly Static<typeof starrocksLakehouseCnSpillItemSchema>[],
): StarrocksLakehouseCnSpillSummary {
  let spillOrIoSaturationRiskCount = 0;
  let minDatacacheHitPct = warehouses.length > 0 ? 100 : 0;
  let totalDiskSpillGbPerMin = 0;
  for (const w of warehouses) {
    if (
      w.posture === 'cn-spill-thrash-or-object-io-saturation-risk' ||
      w.datacacheHitPct < 60 ||
      w.diskSpillGbPerMin >= 40 ||
      w.remoteIoQueueLatencyMs >= 250
    ) {
      spillOrIoSaturationRiskCount += 1;
    }
    if (w.datacacheHitPct < minDatacacheHitPct) minDatacacheHitPct = w.datacacheHitPct;
    totalDiskSpillGbPerMin = Math.round((totalDiskSpillGbPerMin + w.diskSpillGbPerMin) * 100) / 100;
  }
  return {
    warehouseCount: warehouses.length,
    spillOrIoSaturationRiskCount,
    minDatacacheHitPct,
    totalDiskSpillGbPerMin,
  };
}

export const qdrantRedpandaTailscaleStarrocksWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    {
      type: 'qdrant-hnsw-quantization-recall-card',
      dataKind: 'none',
      description:
        'Qdrant HNSW scalar/binary/product quantization Recall@10 %, quantized RAM savings %, and unindexed tenant payload filter scan % card.',
      propsSchema: qdrantHnswQuantizationRecallCardPropsSchema,
      examples: [
        {
          title: 'Qdrant HNSW Quantization & Recall Guard',
          collections: [
            {
              id: 'qd1',
              clusterCollectionShardGroup: 'qdrant-rag-prod :: rag_chunks_prod (12 shards)',
              recallAt10Pct: 98.4,
              quantizedRamSavingsPct: 74.5,
              unindexedPayloadScanPct: 0.4,
              posture: 'quantized-hnsw-high-recall-indexed-fast',
            },
          ],
        },
      ],
    },
    {
      type: 'redpanda-tiered-storage-raft-cache-card',
      dataKind: 'none',
      description:
        'Redpanda Tiered Storage S3/GCS segment upload lag seconds, local NVMe read-cache hit %, and Raft write-backpressure blocked events per minute card.',
      propsSchema: redpandaTieredStorageRaftCacheCardPropsSchema,
      examples: [
        {
          title: 'Redpanda Tiered Storage & NVMe Raft Cache',
          clusters: [
            {
              id: 'rp1',
              clusterTopicPartitionRack: 'rp-ledger-prod :: payments.events (3-AZ)',
              cloudUploadLagSec: 18,
              localNvmeCacheHitPct: 96.2,
              raftWriteBlockedPerMin: 0,
              posture: 'tiered-s3-synced-nvme-cache-raft-fast',
            },
          ],
        },
      ],
    },
    {
      type: 'tailscale-ssh-recorder-posture-card',
      dataKind: 'none',
      description:
        'Tailscale Zero-Trust SSH check-mode session recording posture, fail-open unrecorded sessions, device-posture rejections/min, and check re-auth overdue sessions card.',
      propsSchema: tailscaleSshRecorderPostureCardPropsSchema,
      examples: [
        {
          title: 'Tailscale SSH Fail-Closed Recorder & Posture',
          tailnets: [
            {
              id: 'ts1',
              tailnetBastionRuleTarget: 'corp-prod.ts.net :: tag:prod-sre-bastion',
              unrecordedFailOpenSessions: 0,
              devicePostureRejectsPerMin: 1,
              checkReauthOverdueSessions: 0,
              posture: 'failclosed-recorder-check-posture-verified',
            },
          ],
        },
      ],
    },
    {
      type: 'starrocks-lakehouse-cn-spill-card',
      dataKind: 'none',
      description:
        'StarRocks shared-data lakehouse Compute Node (CN) NVMe DataCache hit %, operator disk spill GB/min, and S3/Iceberg remote I/O queue latency ms card.',
      propsSchema: starrocksLakehouseCnSpillCardPropsSchema,
      examples: [
        {
          title: 'StarRocks Lakehouse CN DataCache & Spill',
          warehouses: [
            {
              id: 'sr1',
              warehouseCatalogCnGroup: 'sr-lakehouse-prod :: iceberg_prod.wh_bi_cn',
              datacacheHitPct: 94.6,
              diskSpillGbPerMin: 1.2,
              remoteIoQueueLatencyMs: 22,
              posture: 'cn-datacache-hot-zero-spill-fast',
            },
          ],
        },
      ],
    },
  ];
