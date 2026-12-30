/**
 * Horizon-83: Pure-Tailwind Generative In-Canvas KueueMultikueueTasDispatcherLagCard,
 * PaimonDeletionVectorLookupCacheCard, CiliumWireguardStrictmodeDnsProxyCard,
 * and OtelTailSamplingTraceidRoutingCard Surface Widgets
 * (299 Rich / 290 Chat / 311 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const kueueMultikueueTasPostureSchema = Type.Union([
  Type.Literal('multikueue-incremental-tas-hotswap-healthy'),
  Type.Literal('dispatch-step-delay-or-quota-skew-watch'),
  Type.Literal('worker-disconnect-or-tas-recovery-deadlock-risk'),
]);

export const kueueMultikueueTasItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    managerQueueWorkerCluster: Type.String({ minLength: 1, maxLength: 120 }),
    dispatchSyncLagMs: Type.Number({ minimum: 0, maximum: 600000 }),
    quotaOversubscriptionRatioPct: Type.Number({ minimum: 50, maximum: 300 }),
    tasPendingReplacementPods: Type.Number({ minimum: 0, maximum: 10000 }),
    posture: kueueMultikueueTasPostureSchema,
  },
  { additionalProperties: false },
);

export const kueueMultikueueTasDispatcherLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    clusters: Type.Array(kueueMultikueueTasItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type KueueMultikueueTasDispatcherLagCardWidgetProps = Static<
  typeof kueueMultikueueTasDispatcherLagCardPropsSchema
>;

export interface KueueMultikueueTasDispatcherLagSummary {
  readonly clusterCount: number;
  readonly workerDisconnectOrTasDeadlockRiskCount: number;
  readonly maxDispatchSyncLagMs: number;
  readonly maxTasPendingReplacementPods: number;
}

export function computeKueueMultikueueTasDispatcherLagSummary(
  clusters: readonly Static<typeof kueueMultikueueTasItemSchema>[],
): KueueMultikueueTasDispatcherLagSummary {
  let workerDisconnectOrTasDeadlockRiskCount = 0;
  let maxDispatchSyncLagMs = 0;
  let maxTasPendingReplacementPods = 0;
  for (const c of clusters) {
    if (
      c.posture === 'worker-disconnect-or-tas-recovery-deadlock-risk' ||
      c.dispatchSyncLagMs >= 15000 ||
      c.quotaOversubscriptionRatioPct >= 150 ||
      c.tasPendingReplacementPods >= 8
    ) {
      workerDisconnectOrTasDeadlockRiskCount += 1;
    }
    if (c.dispatchSyncLagMs > maxDispatchSyncLagMs) {
      maxDispatchSyncLagMs = c.dispatchSyncLagMs;
    }
    if (c.tasPendingReplacementPods > maxTasPendingReplacementPods) {
      maxTasPendingReplacementPods = c.tasPendingReplacementPods;
    }
  }
  return {
    clusterCount: clusters.length,
    workerDisconnectOrTasDeadlockRiskCount,
    maxDispatchSyncLagMs,
    maxTasPendingReplacementPods,
  };
}

export const paimonDvLookupPostureSchema = Type.Union([
  Type.Literal('dv-mow-bounded-lsm-lookup-cache-healthy'),
  Type.Literal('sorted-run-climb-or-lookup-disk-spill-watch'),
  Type.Literal('stop-trigger-stall-or-lookup-disk-exhaustion-risk'),
]);

export const paimonDvLookupItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    catalogDatabaseBucketTable: Type.String({ minLength: 1, maxLength: 120 }),
    activeSortedRunCount: Type.Number({ minimum: 1, maximum: 1024 }),
    dvBitmapCardinalityRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    lookupLocalDiskUsagePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: paimonDvLookupPostureSchema,
  },
  { additionalProperties: false },
);

export const paimonDeletionVectorLookupCacheCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    buckets: Type.Array(paimonDvLookupItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type PaimonDeletionVectorLookupCacheCardWidgetProps = Static<
  typeof paimonDeletionVectorLookupCacheCardPropsSchema
>;

export interface PaimonDeletionVectorLookupCacheSummary {
  readonly bucketCount: number;
  readonly stopTriggerOrDiskExhaustionRiskCount: number;
  readonly maxActiveSortedRunCount: number;
  readonly maxLookupLocalDiskUsagePct: number;
}

export function computePaimonDeletionVectorLookupCacheSummary(
  buckets: readonly Static<typeof paimonDvLookupItemSchema>[],
): PaimonDeletionVectorLookupCacheSummary {
  let stopTriggerOrDiskExhaustionRiskCount = 0;
  let maxActiveSortedRunCount = 0;
  let maxLookupLocalDiskUsagePct = 0;
  for (const b of buckets) {
    if (
      b.posture === 'stop-trigger-stall-or-lookup-disk-exhaustion-risk' ||
      b.activeSortedRunCount >= 10 ||
      b.dvBitmapCardinalityRatioPct >= 35 ||
      b.lookupLocalDiskUsagePct >= 85
    ) {
      stopTriggerOrDiskExhaustionRiskCount += 1;
    }
    if (b.activeSortedRunCount > maxActiveSortedRunCount) {
      maxActiveSortedRunCount = b.activeSortedRunCount;
    }
    if (b.lookupLocalDiskUsagePct > maxLookupLocalDiskUsagePct) {
      maxLookupLocalDiskUsagePct = b.lookupLocalDiskUsagePct;
    }
  }
  return {
    bucketCount: buckets.length,
    stopTriggerOrDiskExhaustionRiskCount,
    maxActiveSortedRunCount,
    maxLookupLocalDiskUsagePct,
  };
}

export const ciliumWireguardDnsPostureSchema = Type.Union([
  Type.Literal('wireguard-strict-bidirectional-dns-fast-healthy'),
  Type.Literal('egress-only-strict-or-dns-proxy-delay-watch'),
  Type.Literal('unencrypted-fallback-or-dns-proxy-timeout-risk'),
]);

export const ciliumWireguardDnsItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    nodeTunnelPeerSegment: Type.String({ minLength: 1, maxLength: 120 }),
    unencryptedStrictDropCount: Type.Number({ minimum: 0, maximum: 1000000 }),
    dnsProxyP99LatencyMs: Type.Number({ minimum: 0, maximum: 15000 }),
    fqdnZombieCacheUtilizationPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: ciliumWireguardDnsPostureSchema,
  },
  { additionalProperties: false },
);

export const ciliumWireguardStrictmodeDnsProxyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    segments: Type.Array(ciliumWireguardDnsItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type CiliumWireguardStrictmodeDnsProxyCardWidgetProps = Static<
  typeof ciliumWireguardStrictmodeDnsProxyCardPropsSchema
>;

export interface CiliumWireguardStrictmodeDnsProxySummary {
  readonly segmentCount: number;
  readonly unencryptedOrDnsTimeoutRiskCount: number;
  readonly maxDnsProxyP99LatencyMs: number;
  readonly totalUnencryptedStrictDropCount: number;
}

export function computeCiliumWireguardStrictmodeDnsProxySummary(
  segments: readonly Static<typeof ciliumWireguardDnsItemSchema>[],
): CiliumWireguardStrictmodeDnsProxySummary {
  let unencryptedOrDnsTimeoutRiskCount = 0;
  let maxDnsProxyP99LatencyMs = 0;
  let totalUnencryptedStrictDropCount = 0;
  for (const s of segments) {
    totalUnencryptedStrictDropCount += s.unencryptedStrictDropCount;
    if (
      s.posture === 'unencrypted-fallback-or-dns-proxy-timeout-risk' ||
      s.unencryptedStrictDropCount >= 25 ||
      s.dnsProxyP99LatencyMs >= 250 ||
      s.fqdnZombieCacheUtilizationPct >= 85
    ) {
      unencryptedOrDnsTimeoutRiskCount += 1;
    }
    if (s.dnsProxyP99LatencyMs > maxDnsProxyP99LatencyMs) {
      maxDnsProxyP99LatencyMs = s.dnsProxyP99LatencyMs;
    }
  }
  return {
    segmentCount: segments.length,
    unencryptedOrDnsTimeoutRiskCount,
    maxDnsProxyP99LatencyMs,
    totalUnencryptedStrictDropCount,
  };
}

export const otelTailSamplingRoutingPostureSchema = Type.Union([
  Type.Literal('traceid-routed-bounded-buffer-memory-healthy'),
  Type.Literal('trace-cache-occupancy-or-soft-limit-watch'),
  Type.Literal('split-brain-span-eviction-or-oom-refusal-risk'),
]);

export const otelTailSamplingRoutingItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    collectorTierPipelineGroup: Type.String({ minLength: 1, maxLength: 120 }),
    activeTraceBufferOccupancyPct: Type.Number({ minimum: 0, maximum: 100 }),
    droppedOrOrphanSpanRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    memoryLimiterHeapUsagePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: otelTailSamplingRoutingPostureSchema,
  },
  { additionalProperties: false },
);

export const otelTailSamplingTraceidRoutingCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    pipelines: Type.Array(otelTailSamplingRoutingItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type OtelTailSamplingTraceidRoutingCardWidgetProps = Static<
  typeof otelTailSamplingTraceidRoutingCardPropsSchema
>;

export interface OtelTailSamplingTraceidRoutingSummary {
  readonly pipelineCount: number;
  readonly splitBrainOrOomRefusalRiskCount: number;
  readonly maxActiveTraceBufferOccupancyPct: number;
  readonly maxMemoryLimiterHeapUsagePct: number;
}

export function computeOtelTailSamplingTraceidRoutingSummary(
  pipelines: readonly Static<typeof otelTailSamplingRoutingItemSchema>[],
): OtelTailSamplingTraceidRoutingSummary {
  let splitBrainOrOomRefusalRiskCount = 0;
  let maxActiveTraceBufferOccupancyPct = 0;
  let maxMemoryLimiterHeapUsagePct = 0;
  for (const p of pipelines) {
    if (
      p.posture === 'split-brain-span-eviction-or-oom-refusal-risk' ||
      p.activeTraceBufferOccupancyPct >= 90 ||
      p.droppedOrOrphanSpanRatePct >= 2.0 ||
      p.memoryLimiterHeapUsagePct >= 85
    ) {
      splitBrainOrOomRefusalRiskCount += 1;
    }
    if (p.activeTraceBufferOccupancyPct > maxActiveTraceBufferOccupancyPct) {
      maxActiveTraceBufferOccupancyPct = p.activeTraceBufferOccupancyPct;
    }
    if (p.memoryLimiterHeapUsagePct > maxMemoryLimiterHeapUsagePct) {
      maxMemoryLimiterHeapUsagePct = p.memoryLimiterHeapUsagePct;
    }
  }
  return {
    pipelineCount: pipelines.length,
    splitBrainOrOomRefusalRiskCount,
    maxActiveTraceBufferOccupancyPct,
    maxMemoryLimiterHeapUsagePct,
  };
}

export const kueueMultikueueTasDispatcherLagCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'kueue-multikueue-tas-dispatcher-lag-card',
    dataKind: 'none',
    description:
      'CNCF Kueue MultiKueue Incremental dispatcher sync lag ms, manager/worker quota parity %, and Topology-Aware Scheduling failed-node hot-swap pod count card.',
    propsSchema: kueueMultikueueTasDispatcherLagCardPropsSchema,
    examples: [
      {
        title: 'CNCF Kueue MultiKueue & TAS Hot-Swap Monitor',
        clusters: [
          {
            id: 'mk-1',
            managerQueueWorkerCluster: 'mk-gpu-train :: worker-eu-west-2',
            dispatchSyncLagMs: 420,
            quotaOversubscriptionRatioPct: 100,
            tasPendingReplacementPods: 0,
            posture: 'multikueue-incremental-tas-hotswap-healthy',
          },
        ],
      },
    ],
  };

export const paimonDeletionVectorLookupCacheCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'paimon-deletion-vector-lookup-cache-card',
    dataKind: 'none',
    description:
      'Apache Paimon Merge-on-Write Deletion Vector active LSM sorted runs, DV bitmap cardinality ratio %, and RocksDB lookup local disk cache usage % card.',
    propsSchema: paimonDeletionVectorLookupCacheCardPropsSchema,
    examples: [
      {
        title: 'Apache Paimon Deletion Vectors & Lookup Cache Guard',
        buckets: [
          {
            id: 'paimon-1',
            catalogDatabaseBucketTable: 'lakehouse.orders_rt :: bucket-07',
            activeSortedRunCount: 4,
            dvBitmapCardinalityRatioPct: 6.4,
            lookupLocalDiskUsagePct: 41.2,
            posture: 'dv-mow-bounded-lsm-lookup-cache-healthy',
          },
        ],
      },
    ],
  };

export const ciliumWireguardStrictmodeDnsProxyCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'cilium-wireguard-strictmode-dns-proxy-card',
    dataKind: 'none',
    description:
      'Cilium WireGuard bidirectional strictMode unencrypted drop counter, L7 DNS proxy P99 response latency ms, and FQDN zombie cache utilization % card.',
    propsSchema: ciliumWireguardStrictmodeDnsProxyCardPropsSchema,
    examples: [
      {
        title: 'Cilium WireGuard strictMode & L7 DNS Proxy Monitor',
        segments: [
          {
            id: 'cilium-1',
            nodeTunnelPeerSegment: 'wg0-mesh :: az-a-to-az-b',
            unencryptedStrictDropCount: 0,
            dnsProxyP99LatencyMs: 18.5,
            fqdnZombieCacheUtilizationPct: 24.0,
            posture: 'wireguard-strict-bidirectional-dns-fast-healthy',
          },
        ],
      },
    ],
  };

export const otelTailSamplingTraceidRoutingCardWidgetDefinition: SurfaceWidgetDefinition =
  {
    type: 'otel-tail-sampling-traceid-routing-card',
    dataKind: 'none',
    description:
      'OpenTelemetry Collector tail_sampling trace buffer occupancy %, split-brain orphan span drop %, and memory_limiter soft/hard heap usage % card.',
    propsSchema: otelTailSamplingTraceidRoutingCardPropsSchema,
    examples: [
      {
        title: 'OpenTelemetry Tail-Sampling & TraceID Routing Guard',
        pipelines: [
          {
            id: 'otel-1',
            collectorTierPipelineGroup: 'otel-tail-tier :: traces/prod',
            activeTraceBufferOccupancyPct: 54.0,
            droppedOrOrphanSpanRatePct: 0.05,
            memoryLimiterHeapUsagePct: 61.5,
            posture: 'traceid-routed-bounded-buffer-memory-healthy',
          },
        ],
      },
    ],
  };

export const kueuePaimonCiliumOteltailWidgetDefinitions: readonly SurfaceWidgetDefinition[] =
  [
    kueueMultikueueTasDispatcherLagCardWidgetDefinition,
    paimonDeletionVectorLookupCacheCardWidgetDefinition,
    ciliumWireguardStrictmodeDnsProxyCardWidgetDefinition,
    otelTailSamplingTraceidRoutingCardWidgetDefinition,
  ];
