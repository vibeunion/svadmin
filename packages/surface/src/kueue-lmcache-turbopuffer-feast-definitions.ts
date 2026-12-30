/**
 * Horizon-79: Pure-Tailwind Generative In-Canvas KueueClusterqueueGpuCohortPreemptionCard,
 * LmcacheDisaggregatedKvOffloadTransferCard, TurbopufferObjectStorageAnnCacheTemperatureCard,
 * and FeastOnlineFeatureStoreFreshnessDriftCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const kueueGpuCohortPostureSchema = Type.Union([
  Type.Literal('tas-gang-scheduled-fairshare-balanced'),
  Type.Literal('cohort-borrowing-stretch-or-gang-wait-watch'),
  Type.Literal('cohort-starvation-or-tas-gang-timeout-risk'),
]);

export const kueueGpuCohortItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    cohortClusterQueueFlavor: Type.String({ minLength: 1, maxLength: 120 }),
    borrowedQuotaUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    pendingGangWaitSec: Type.Number({ minimum: 0, maximum: 86400 }),
    preemptionEvictionsPerMin: Type.Number({ minimum: 0, maximum: 5000 }),
    posture: kueueGpuCohortPostureSchema,
  },
  { additionalProperties: false },
);

export const kueueClusterqueueGpuCohortPreemptionCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    queues: Type.Array(kueueGpuCohortItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type KueueClusterqueueGpuCohortPreemptionCardWidgetProps = Static<
  typeof kueueClusterqueueGpuCohortPreemptionCardPropsSchema
>;

export interface KueueClusterqueueGpuCohortPreemptionSummary {
  readonly queueCount: number;
  readonly starvationOrGangTimeoutRiskCount: number;
  readonly maxBorrowedQuotaUtilizationPct: number;
  readonly maxPendingGangWaitSec: number;
}

export function computeKueueClusterqueueGpuCohortPreemptionSummary(
  queues: readonly Static<typeof kueueGpuCohortItemSchema>[],
): KueueClusterqueueGpuCohortPreemptionSummary {
  let starvationOrGangTimeoutRiskCount = 0;
  let maxBorrowedQuotaUtilizationPct = 0;
  let maxPendingGangWaitSec = 0;
  for (const q of queues) {
    if (
      q.posture === 'cohort-starvation-or-tas-gang-timeout-risk' ||
      q.borrowedQuotaUtilizationPct >= 88 ||
      q.pendingGangWaitSec >= 600
    ) {
      starvationOrGangTimeoutRiskCount += 1;
    }
    if (q.borrowedQuotaUtilizationPct > maxBorrowedQuotaUtilizationPct) {
      maxBorrowedQuotaUtilizationPct = q.borrowedQuotaUtilizationPct;
    }
    if (q.pendingGangWaitSec > maxPendingGangWaitSec) {
      maxPendingGangWaitSec = q.pendingGangWaitSec;
    }
  }
  return {
    queueCount: queues.length,
    starvationOrGangTimeoutRiskCount,
    maxBorrowedQuotaUtilizationPct,
    maxPendingGangWaitSec,
  };
}

export const lmcacheKvOffloadPostureSchema = Type.Union([
  Type.Literal('rdma-kv-offload-saturated-prefix-hit-warm'),
  Type.Literal('pcie-offload-backpressure-or-prefix-miss-watch'),
  Type.Literal('decode-kv-stall-or-rdma-transfer-drop-risk'),
]);

export const lmcacheKvOffloadItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    prefillDecodePoolChannel: Type.String({ minLength: 1, maxLength: 120 }),
    rdmaTransferBandwidthGbps: Type.Number({ minimum: 0, maximum: 1600 }),
    remoteKvPrefixHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    decodeTransferStallP99Ms: Type.Number({ minimum: 0, maximum: 10000 }),
    posture: lmcacheKvOffloadPostureSchema,
  },
  { additionalProperties: false },
);

export const lmcacheDisaggregatedKvOffloadTransferCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    channels: Type.Array(lmcacheKvOffloadItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type LmcacheDisaggregatedKvOffloadTransferCardWidgetProps = Static<
  typeof lmcacheDisaggregatedKvOffloadTransferCardPropsSchema
>;

export interface LmcacheDisaggregatedKvOffloadTransferSummary {
  readonly channelCount: number;
  readonly decodeStallRiskCount: number;
  readonly minRemoteKvPrefixHitPct: number;
  readonly maxDecodeTransferStallP99Ms: number;
}

export function computeLmcacheDisaggregatedKvOffloadTransferSummary(
  channels: readonly Static<typeof lmcacheKvOffloadItemSchema>[],
): LmcacheDisaggregatedKvOffloadTransferSummary {
  let decodeStallRiskCount = 0;
  let minRemoteKvPrefixHitPct = channels.length > 0 ? 100 : 0;
  let maxDecodeTransferStallP99Ms = 0;
  for (const c of channels) {
    if (
      c.posture === 'decode-kv-stall-or-rdma-transfer-drop-risk' ||
      c.decodeTransferStallP99Ms >= 80 ||
      c.remoteKvPrefixHitPct < 35
    ) {
      decodeStallRiskCount += 1;
    }
    if (c.remoteKvPrefixHitPct < minRemoteKvPrefixHitPct) {
      minRemoteKvPrefixHitPct = c.remoteKvPrefixHitPct;
    }
    if (c.decodeTransferStallP99Ms > maxDecodeTransferStallP99Ms) {
      maxDecodeTransferStallP99Ms = c.decodeTransferStallP99Ms;
    }
  }
  return {
    channelCount: channels.length,
    decodeStallRiskCount,
    minRemoteKvPrefixHitPct,
    maxDecodeTransferStallP99Ms,
  };
}

export const turbopufferAnnCachePostureSchema = Type.Union([
  Type.Literal('nvme-centroid-cache-hot-low-tail-latency'),
  Type.Literal('warm-tier-eviction-or-wal-tail-scan-watch'),
  Type.Literal('cold-object-fetch-spike-or-unindexed-wal-risk'),
]);

export const turbopufferAnnCacheItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceRegionStorageBucket: Type.String({ minLength: 1, maxLength: 120 }),
    nvmeCentroidCacheHitPct: Type.Number({ minimum: 0, maximum: 100 }),
    coldObjectQueryP99Ms: Type.Number({ minimum: 0, maximum: 30000 }),
    unindexedWalTailRows: Type.Number({ minimum: 0, maximum: 10000000 }),
    posture: turbopufferAnnCachePostureSchema,
  },
  { additionalProperties: false },
);

export const turbopufferObjectStorageAnnCacheTemperatureCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    namespaces: Type.Array(turbopufferAnnCacheItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type TurbopufferObjectStorageAnnCacheTemperatureCardWidgetProps = Static<
  typeof turbopufferObjectStorageAnnCacheTemperatureCardPropsSchema
>;

export interface TurbopufferObjectStorageAnnCacheTemperatureSummary {
  readonly namespaceCount: number;
  readonly coldFetchOrWalRiskCount: number;
  readonly minNvmeCentroidCacheHitPct: number;
  readonly maxColdObjectQueryP99Ms: number;
}

export function computeTurbopufferObjectStorageAnnCacheTemperatureSummary(
  namespaces: readonly Static<typeof turbopufferAnnCacheItemSchema>[],
): TurbopufferObjectStorageAnnCacheTemperatureSummary {
  let coldFetchOrWalRiskCount = 0;
  let minNvmeCentroidCacheHitPct = namespaces.length > 0 ? 100 : 0;
  let maxColdObjectQueryP99Ms = 0;
  for (const ns of namespaces) {
    if (
      ns.posture === 'cold-object-fetch-spike-or-unindexed-wal-risk' ||
      ns.coldObjectQueryP99Ms >= 350 ||
      ns.unindexedWalTailRows >= 100000
    ) {
      coldFetchOrWalRiskCount += 1;
    }
    if (ns.nvmeCentroidCacheHitPct < minNvmeCentroidCacheHitPct) {
      minNvmeCentroidCacheHitPct = ns.nvmeCentroidCacheHitPct;
    }
    if (ns.coldObjectQueryP99Ms > maxColdObjectQueryP99Ms) {
      maxColdObjectQueryP99Ms = ns.coldObjectQueryP99Ms;
    }
  }
  return {
    namespaceCount: namespaces.length,
    coldFetchOrWalRiskCount,
    minNvmeCentroidCacheHitPct,
    maxColdObjectQueryP99Ms,
  };
}

export const feastFeatureFreshnessPostureSchema = Type.Union([
  Type.Literal('online-store-fresh-psi-stable-low-p99'),
  Type.Literal('materialization-lag-or-moderate-psi-drift-watch'),
  Type.Literal('stale-online-features-or-severe-psi-skew-risk'),
]);

export const feastFeatureFreshnessItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    projectFeatureViewOnlineStore: Type.String({ minLength: 1, maxLength: 120 }),
    materializationFreshnessLagSec: Type.Number({ minimum: 0, maximum: 604800 }),
    populationStabilityPsiScore: Type.Number({ minimum: 0, maximum: 10 }),
    entityReadP99Ms: Type.Number({ minimum: 0, maximum: 5000 }),
    posture: feastFeatureFreshnessPostureSchema,
  },
  { additionalProperties: false },
);

export const feastOnlineFeatureStoreFreshnessDriftCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    featureViews: Type.Array(feastFeatureFreshnessItemSchema, { minItems: 1, maxItems: 25 }),
  },
  { additionalProperties: false },
);

export type FeastOnlineFeatureStoreFreshnessDriftCardWidgetProps = Static<
  typeof feastOnlineFeatureStoreFreshnessDriftCardPropsSchema
>;

export interface FeastOnlineFeatureStoreFreshnessDriftSummary {
  readonly featureViewCount: number;
  readonly staleOrPsiSkewRiskCount: number;
  readonly maxMaterializationFreshnessLagSec: number;
  readonly maxPopulationStabilityPsiScore: number;
}

export function computeFeastOnlineFeatureStoreFreshnessDriftSummary(
  featureViews: readonly Static<typeof feastFeatureFreshnessItemSchema>[],
): FeastOnlineFeatureStoreFreshnessDriftSummary {
  let staleOrPsiSkewRiskCount = 0;
  let maxMaterializationFreshnessLagSec = 0;
  let maxPopulationStabilityPsiScore = 0;
  for (const fv of featureViews) {
    if (
      fv.posture === 'stale-online-features-or-severe-psi-skew-risk' ||
      fv.populationStabilityPsiScore >= 0.25 ||
      fv.materializationFreshnessLagSec >= 900
    ) {
      staleOrPsiSkewRiskCount += 1;
    }
    if (fv.materializationFreshnessLagSec > maxMaterializationFreshnessLagSec) {
      maxMaterializationFreshnessLagSec = fv.materializationFreshnessLagSec;
    }
    if (fv.populationStabilityPsiScore > maxPopulationStabilityPsiScore) {
      maxPopulationStabilityPsiScore = fv.populationStabilityPsiScore;
    }
  }
  return {
    featureViewCount: featureViews.length,
    staleOrPsiSkewRiskCount,
    maxMaterializationFreshnessLagSec,
    maxPopulationStabilityPsiScore,
  };
}

export const kueueClusterqueueGpuCohortPreemptionCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'kueue-clusterqueue-gpu-cohort-preemption-card',
  dataKind: 'none',
  description:
    'Kubernetes SIG-Scheduling Kueue multi-tenant GPU ClusterQueue cohort quota borrowing, gang-scheduling wait seconds, and TAS preemption eviction rate card.',
  propsSchema: kueueClusterqueueGpuCohortPreemptionCardPropsSchema,
  examples: [
    {
      title: 'Kueue GPU ClusterQueue Cohort & TAS Gang Monitor',
      queues: [
        {
          id: 'kq-1',
          cohortClusterQueueFlavor: 'ai-train :: cq-llm-pretrain/h200-sxm',
          borrowedQuotaUtilizationPct: 34,
          pendingGangWaitSec: 45,
          preemptionEvictionsPerMin: 0.5,
          posture: 'tas-gang-scheduled-fairshare-balanced',
        },
      ],
    },
  ],
};

export const lmcacheDisaggregatedKvOffloadTransferCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'lmcache-disaggregated-kv-offload-transfer-card',
  dataKind: 'none',
  description:
    'LMCache / Mooncake RDMA RoCEv2 disaggregated prefill-decode KV-cache transfer bandwidth Gbps, remote prefix hit %, and decode stall P99 latency card.',
  propsSchema: lmcacheDisaggregatedKvOffloadTransferCardPropsSchema,
  examples: [
    {
      title: 'LMCache Disaggregated Prefill-Decode KV Offload Guard',
      channels: [
        {
          id: 'lmc-1',
          prefillDecodePoolChannel: 'pd-deepseek-r1 :: rocev2-mlx5-0',
          rdmaTransferBandwidthGbps: 312.4,
          remoteKvPrefixHitPct: 84.5,
          decodeTransferStallP99Ms: 9.2,
          posture: 'rdma-kv-offload-saturated-prefix-hit-warm',
        },
      ],
    },
  ],
};

export const turbopufferObjectStorageAnnCacheTemperatureCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'turbopuffer-object-storage-ann-cache-temperature-card',
    dataKind: 'none',
    description:
      'Turbopuffer object-storage vector + BM25 NVMe centroid cache hit %, cold object fetch query P99 latency ms, and unindexed WAL tail rows card.',
    propsSchema: turbopufferObjectStorageAnnCacheTemperatureCardPropsSchema,
    examples: [
      {
        title: 'Turbopuffer Object-Storage ANN Centroid Cache Guard',
        namespaces: [
          {
            id: 'tpuf-1',
            namespaceRegionStorageBucket: 'rag-docs-prod :: ap-southeast-1/s3-express',
            nvmeCentroidCacheHitPct: 97.2,
            coldObjectQueryP99Ms: 28.4,
            unindexedWalTailRows: 2400,
            posture: 'nvme-centroid-cache-hot-low-tail-latency',
          },
        ],
      },
    ],
  };

export const feastOnlineFeatureStoreFreshnessDriftCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'feast-online-feature-store-freshness-drift-card',
  dataKind: 'none',
  description:
    'Feast online/offline feature store materialization freshness lag seconds, Population Stability Index (PSI) drift score, and entity lookup P99 latency card.',
  propsSchema: feastOnlineFeatureStoreFreshnessDriftCardPropsSchema,
  examples: [
    {
      title: 'Feast Online Feature Store Freshness & PSI Drift Guard',
      featureViews: [
        {
          id: 'feast-1',
          projectFeatureViewOnlineStore: 'fraud-rt :: fv_merchant_velocity_5m/valkey',
          materializationFreshnessLagSec: 18,
          populationStabilityPsiScore: 0.04,
          entityReadP99Ms: 3.1,
          posture: 'online-store-fresh-psi-stable-low-p99',
        },
      ],
    },
  ],
};

export const kueueLmcacheTurbopufferFeastWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  kueueClusterqueueGpuCohortPreemptionCardWidgetDefinition,
  lmcacheDisaggregatedKvOffloadTransferCardWidgetDefinition,
  turbopufferObjectStorageAnnCacheTemperatureCardWidgetDefinition,
  feastOnlineFeatureStoreFreshnessDriftCardWidgetDefinition,
];
