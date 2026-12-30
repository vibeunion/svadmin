/**
 * Horizon-85: Pure-Tailwind Generative In-Canvas GravitinoMetalakeFilesetCredentialVendingCard,
 * KarmadaMulticlusterPropagationFailoverCard, OpensearchOndiskVectorRemoteStoreCard,
 * and SeaweedfsErasureVolumeFilerMetaCard Surface Widgets
 * (307 Rich / 298 Chat / 319 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const gravitinoMetalakePostureSchema = Type.Union([
  Type.Literal('metalake-rbac-owner-vended-fileset-healthy'),
  Type.Literal('extended-vended-ttl-or-gvfs-cache-watch'),
  Type.Literal('passthrough-ownerless-or-static-aksk-leak-risk'),
]);

export const gravitinoMetalakeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    metalakeCatalogFileset: Type.String({ minLength: 1, maxLength: 120 }),
    vendedCredentialTtlSec: Type.Number({ minimum: 60, maximum: 86400 }),
    gvfsFuseMetaCacheMissPct: Type.Number({ minimum: 0, maximum: 100 }),
    deniedStaticSecretLeakCount: Type.Number({ minimum: 0, maximum: 10000 }),
    posture: gravitinoMetalakePostureSchema,
  },
  { additionalProperties: false },
);

export const gravitinoMetalakeFilesetCredentialVendingCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    metalakes: Type.Array(gravitinoMetalakeItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type GravitinoMetalakeFilesetCredentialVendingCardWidgetProps = Static<
  typeof gravitinoMetalakeFilesetCredentialVendingCardPropsSchema
>;

export interface GravitinoMetalakeFilesetCredentialVendingSummary {
  readonly metalakeCount: number;
  readonly staticAkskOrOwnerlessRiskCount: number;
  readonly maxVendedCredentialTtlSec: number;
  readonly totalDeniedStaticSecretLeakCount: number;
}

export function computeGravitinoMetalakeFilesetCredentialVendingSummary(
  metalakes: readonly Static<typeof gravitinoMetalakeItemSchema>[],
): GravitinoMetalakeFilesetCredentialVendingSummary {
  let staticAkskOrOwnerlessRiskCount = 0;
  let maxVendedCredentialTtlSec = 0;
  let totalDeniedStaticSecretLeakCount = 0;
  for (const m of metalakes) {
    if (
      m.posture === 'passthrough-ownerless-or-static-aksk-leak-risk' ||
      m.vendedCredentialTtlSec > 14400 ||
      m.gvfsFuseMetaCacheMissPct >= 45 ||
      m.deniedStaticSecretLeakCount >= 5
    ) {
      staticAkskOrOwnerlessRiskCount += 1;
    }
    if (m.vendedCredentialTtlSec > maxVendedCredentialTtlSec) {
      maxVendedCredentialTtlSec = m.vendedCredentialTtlSec;
    }
    totalDeniedStaticSecretLeakCount += m.deniedStaticSecretLeakCount;
  }
  return {
    metalakeCount: metalakes.length,
    staticAkskOrOwnerlessRiskCount,
    maxVendedCredentialTtlSec,
    totalDeniedStaticSecretLeakCount,
  };
}

export const karmadaFailoverPostureSchema = Type.Union([
  Type.Literal('graceful-failover-estimator-quorum-healthy'),
  Type.Literal('short-grace-or-estimator-skew-watch'),
  Type.Literal('immediate-purge-split-brain-or-eviction-risk'),
]);

export const karmadaFailoverItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    propagationMemberClusterWorkload: Type.String({ minLength: 1, maxLength: 120 }),
    workSyncLagSeconds: Type.Number({ minimum: 0, maximum: 86400 }),
    pendingFailoverEvictionCount: Type.Number({ minimum: 0, maximum: 10000 }),
    estimatorUnschedulableRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: karmadaFailoverPostureSchema,
  },
  { additionalProperties: false },
);

export const karmadaMulticlusterPropagationFailoverCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    propagations: Type.Array(karmadaFailoverItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KarmadaMulticlusterPropagationFailoverCardWidgetProps = Static<
  typeof karmadaMulticlusterPropagationFailoverCardPropsSchema
>;

export interface KarmadaMulticlusterPropagationFailoverSummary {
  readonly propagationCount: number;
  readonly splitBrainOrEvictionRiskCount: number;
  readonly maxWorkSyncLagSeconds: number;
  readonly totalPendingFailoverEvictionCount: number;
}

export function computeKarmadaMulticlusterPropagationFailoverSummary(
  propagations: readonly Static<typeof karmadaFailoverItemSchema>[],
): KarmadaMulticlusterPropagationFailoverSummary {
  let splitBrainOrEvictionRiskCount = 0;
  let maxWorkSyncLagSeconds = 0;
  let totalPendingFailoverEvictionCount = 0;
  for (const p of propagations) {
    if (
      p.posture === 'immediate-purge-split-brain-or-eviction-risk' ||
      p.workSyncLagSeconds >= 180 ||
      p.pendingFailoverEvictionCount >= 5 ||
      p.estimatorUnschedulableRatioPct >= 35
    ) {
      splitBrainOrEvictionRiskCount += 1;
    }
    if (p.workSyncLagSeconds > maxWorkSyncLagSeconds) {
      maxWorkSyncLagSeconds = p.workSyncLagSeconds;
    }
    totalPendingFailoverEvictionCount += p.pendingFailoverEvictionCount;
  }
  return {
    propagationCount: propagations.length,
    splitBrainOrEvictionRiskCount,
    maxWorkSyncLagSeconds,
    totalPendingFailoverEvictionCount,
  };
}

export const opensearchOndiskPostureSchema = Type.Union([
  Type.Literal('ondisk-faiss-rescore-remotestore-healthy'),
  Type.Literal('knn-memory-pressure-or-remote-lag-watch'),
  Type.Literal('knn-circuit-breaker-trip-or-replication-stall-risk'),
]);

export const opensearchOndiskItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    indexShardCompressionGroup: Type.String({ minLength: 1, maxLength: 120 }),
    knnOffHeapMemoryPct: Type.Number({ minimum: 0, maximum: 100 }),
    remoteStoreSegmentLagSec: Type.Number({ minimum: 0, maximum: 86400 }),
    rescoreRecallAt10Pct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: opensearchOndiskPostureSchema,
  },
  { additionalProperties: false },
);

export const opensearchOndiskVectorRemoteStoreCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    indices: Type.Array(opensearchOndiskItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type OpensearchOndiskVectorRemoteStoreCardWidgetProps = Static<
  typeof opensearchOndiskVectorRemoteStoreCardPropsSchema
>;

export interface OpensearchOndiskVectorRemoteStoreSummary {
  readonly indexCount: number;
  readonly breakerOrReplicationRiskCount: number;
  readonly maxRemoteStoreSegmentLagSec: number;
  readonly minRescoreRecallAt10Pct: number;
}

export function computeOpensearchOndiskVectorRemoteStoreSummary(
  indices: readonly Static<typeof opensearchOndiskItemSchema>[],
): OpensearchOndiskVectorRemoteStoreSummary {
  let breakerOrReplicationRiskCount = 0;
  let maxRemoteStoreSegmentLagSec = 0;
  let minRescoreRecallAt10Pct = indices.length > 0 ? 100 : 0;
  for (const idx of indices) {
    if (
      idx.posture === 'knn-circuit-breaker-trip-or-replication-stall-risk' ||
      idx.knnOffHeapMemoryPct >= 82 ||
      idx.remoteStoreSegmentLagSec >= 120 ||
      idx.rescoreRecallAt10Pct < 88
    ) {
      breakerOrReplicationRiskCount += 1;
    }
    if (idx.remoteStoreSegmentLagSec > maxRemoteStoreSegmentLagSec) {
      maxRemoteStoreSegmentLagSec = idx.remoteStoreSegmentLagSec;
    }
    if (idx.rescoreRecallAt10Pct < minRescoreRecallAt10Pct) {
      minRescoreRecallAt10Pct = idx.rescoreRecallAt10Pct;
    }
  }
  return {
    indexCount: indices.length,
    breakerOrReplicationRiskCount,
    maxRemoteStoreSegmentLagSec,
    minRescoreRecallAt10Pct,
  };
}

export const seaweedfsErasurePostureSchema = Type.Union([
  Type.Literal('ec-10plus4-vacuumed-filer-leveldb-healthy'),
  Type.Literal('garbage-ratio-or-needle-extent-break-watch'),
  Type.Literal('no-free-ec-slots-or-filer-meta-stall-risk'),
]);

export const seaweedfsErasureItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    rackCollectionVolumeGroup: Type.String({ minLength: 1, maxLength: 120 }),
    volumeGarbageRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    filerMetaP99LatencyMs: Type.Number({ minimum: 0, maximum: 60000 }),
    needleFiemapExtentBreaks: Type.Number({ minimum: 0, maximum: 1000 }),
    posture: seaweedfsErasurePostureSchema,
  },
  { additionalProperties: false },
);

export const seaweedfsErasureVolumeFilerMetaCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    volumes: Type.Array(seaweedfsErasureItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type SeaweedfsErasureVolumeFilerMetaCardWidgetProps = Static<
  typeof seaweedfsErasureVolumeFilerMetaCardPropsSchema
>;

export interface SeaweedfsErasureVolumeFilerMetaSummary {
  readonly volumeGroupCount: number;
  readonly ecSlotOrFilerStallRiskCount: number;
  readonly maxFilerMetaP99LatencyMs: number;
  readonly maxNeedleFiemapExtentBreaks: number;
}

export function computeSeaweedfsErasureVolumeFilerMetaSummary(
  volumes: readonly Static<typeof seaweedfsErasureItemSchema>[],
): SeaweedfsErasureVolumeFilerMetaSummary {
  let ecSlotOrFilerStallRiskCount = 0;
  let maxFilerMetaP99LatencyMs = 0;
  let maxNeedleFiemapExtentBreaks = 0;
  for (const v of volumes) {
    if (
      v.posture === 'no-free-ec-slots-or-filer-meta-stall-risk' ||
      v.volumeGarbageRatioPct >= 45 ||
      v.filerMetaP99LatencyMs >= 120 ||
      v.needleFiemapExtentBreaks >= 24
    ) {
      ecSlotOrFilerStallRiskCount += 1;
    }
    if (v.filerMetaP99LatencyMs > maxFilerMetaP99LatencyMs) {
      maxFilerMetaP99LatencyMs = v.filerMetaP99LatencyMs;
    }
    if (v.needleFiemapExtentBreaks > maxNeedleFiemapExtentBreaks) {
      maxNeedleFiemapExtentBreaks = v.needleFiemapExtentBreaks;
    }
  }
  return {
    volumeGroupCount: volumes.length,
    ecSlotOrFilerStallRiskCount,
    maxFilerMetaP99LatencyMs,
    maxNeedleFiemapExtentBreaks,
  };
}

export const gravitinoMetalakeFilesetCredentialVendingCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'gravitino-metalake-fileset-credential-vending-card',
    dataKind: 'none',
    description:
      'Apache Gravitino 2.0 Metalake RBAC+DAC vended Fileset STS token TTL seconds, GVFS Rust FUSE metadata cache miss %, and blocked static-AKSK leak attempts card.',
    propsSchema: gravitinoMetalakeFilesetCredentialVendingCardPropsSchema,
    examples: [
      {
        title: 'Apache Gravitino Metalake RBAC & Fileset Credential Vending Guard',
        metalakes: [
          {
            id: 'grav-1',
            metalakeCatalogFileset: 'ai_prod :: s3_fileset_embeddings',
            vendedCredentialTtlSec: 1800,
            gvfsFuseMetaCacheMissPct: 4.5,
            deniedStaticSecretLeakCount: 0,
            posture: 'metalake-rbac-owner-vended-fileset-healthy',
          },
        ],
      },
    ],
  };

export const karmadaMulticlusterPropagationFailoverCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'karmada-multicluster-propagation-failover-card',
    dataKind: 'none',
    description:
      'CNCF Karmada v1.17 PropagationPolicy member-cluster Work sync lag seconds, pending graceful failover evictions, and scheduler-estimator unschedulable replica ratio % card.',
    propsSchema: karmadaMulticlusterPropagationFailoverCardPropsSchema,
    examples: [
      {
        title: 'CNCF Karmada Multi-Cluster Propagation & Graceful Failover Monitor',
        propagations: [
          {
            id: 'kmd-1',
            propagationMemberClusterWorkload: 'member-ap-northeast-1 :: order-ledger',
            workSyncLagSeconds: 6,
            pendingFailoverEvictionCount: 0,
            estimatorUnschedulableRatioPct: 0,
            posture: 'graceful-failover-estimator-quorum-healthy',
          },
        ],
      },
    ],
  };

export const opensearchOndiskVectorRemoteStoreCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'opensearch-ondisk-vector-remote-store-card',
    dataKind: 'none',
    description:
      'OpenSearch 3.0 Faiss on_disk k-NN off-heap memory %, Remote-Backed Storage segment replication lag seconds, and rescore oversample Recall@10 % card.',
    propsSchema: opensearchOndiskVectorRemoteStoreCardPropsSchema,
    examples: [
      {
        title: 'OpenSearch Faiss on_disk Vector & Remote Store Replication Monitor',
        indices: [
          {
            id: 'os-1',
            indexShardCompressionGroup: 'rag-docs-v3 :: 16x-on_disk-s0',
            knnOffHeapMemoryPct: 42.0,
            remoteStoreSegmentLagSec: 8,
            rescoreRecallAt10Pct: 98.4,
            posture: 'ondisk-faiss-rescore-remotestore-healthy',
          },
        ],
      },
    ],
  };

export const seaweedfsErasureVolumeFilerMetaCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'seaweedfs-erasure-volume-filer-meta-card',
    dataKind: 'none',
    description:
      'SeaweedFS 3.80+ Reed-Solomon 10+4 erasure-coded volume garbage ratio %, Filer LevelDB/TiKV metadata P99 latency ms, and FIEMAP needle extent break count card.',
    propsSchema: seaweedfsErasureVolumeFilerMetaCardPropsSchema,
    examples: [
      {
        title: 'SeaweedFS 10+4 Erasure Volume, Vacuum & Filer Metadata Monitor',
        volumes: [
          {
            id: 'sw-1',
            rackCollectionVolumeGroup: 'rack-eu-02 :: kvcache-tier-ec',
            volumeGarbageRatioPct: 8.2,
            filerMetaP99LatencyMs: 6.4,
            needleFiemapExtentBreaks: 1,
            posture: 'ec-10plus4-vacuumed-filer-leveldb-healthy',
          },
        ],
      },
    ],
  };

export const gravitinoKarmadaOpensearchSeaweedfsWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    gravitinoMetalakeFilesetCredentialVendingCardWidgetDefinition,
    karmadaMulticlusterPropagationFailoverCardWidgetDefinition,
    opensearchOndiskVectorRemoteStoreCardWidgetDefinition,
    seaweedfsErasureVolumeFilerMetaCardWidgetDefinition,
  ];
