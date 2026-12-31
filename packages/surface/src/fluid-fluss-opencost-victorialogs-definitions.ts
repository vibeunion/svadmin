/**
 * Horizon-88: Pure-Tailwind Generative In-Canvas FluidTieredCacheFuseHealthCard,
 * FlussArrowTabletIsrTieringLagCard, OpencostFocusIdleReconciliationCard,
 * and VictorialogsStreamCardinalityBloomCacheCard Surface Widgets
 * (319 Rich / 310 Chat / 331 Total Surface Widgets).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const fluidTieredCachePostureSchema = Type.Union([
  Type.Literal('tieredstore-shm-safe-fuse-healthy'),
  Type.Literal('watermark-eviction-or-cache-miss-watch'),
  Type.Literal('shm-oom-or-fuse-enotconn-mount-risk'),
]);

export const fluidTieredCacheItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    datasetRuntimeNamespace: Type.String({ minLength: 1, maxLength: 120 }),
    memQuotaRatioPct: Type.Number({ minimum: 0, maximum: 200 }),
    cacheHitRatioPct: Type.Number({ minimum: 0, maximum: 100 }),
    fuseMountErrorCount: Type.Number({ minimum: 0, maximum: 100000 }),
    posture: fluidTieredCachePostureSchema,
  },
  { additionalProperties: false },
);

export const fluidTieredCacheFuseHealthCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    datasets: Type.Array(fluidTieredCacheItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type FluidTieredCacheFuseHealthCardWidgetProps = Static<
  typeof fluidTieredCacheFuseHealthCardPropsSchema
>;

export interface FluidTieredCacheFuseHealthSummary {
  readonly datasetCount: number;
  readonly shmOomOrFuseErrorRiskCount: number;
  readonly maxMemQuotaRatioPct: number;
  readonly totalFuseMountErrors: number;
}

export function computeFluidTieredCacheFuseHealthSummary(
  datasets: readonly Static<typeof fluidTieredCacheItemSchema>[],
): FluidTieredCacheFuseHealthSummary {
  let shmOomOrFuseErrorRiskCount = 0;
  let maxMemQuotaRatioPct = 0;
  let totalFuseMountErrors = 0;
  for (const d of datasets) {
    if (
      d.posture === 'shm-oom-or-fuse-enotconn-mount-risk' ||
      d.memQuotaRatioPct > 85 ||
      d.fuseMountErrorCount > 0
    ) {
      shmOomOrFuseErrorRiskCount += 1;
    }
    if (d.memQuotaRatioPct > maxMemQuotaRatioPct) {
      maxMemQuotaRatioPct = d.memQuotaRatioPct;
    }
    totalFuseMountErrors += d.fuseMountErrorCount;
  }
  return {
    datasetCount: datasets.length,
    shmOomOrFuseErrorRiskCount,
    maxMemQuotaRatioPct,
    totalFuseMountErrors,
  };
}

export const flussArrowTabletIsrPostureSchema = Type.Union([
  Type.Literal('arrow-isr-quorum-lakehouse-tiering-healthy'),
  Type.Literal('remote-log-tiering-or-freshness-watch'),
  Type.Literal('under-min-isr-write-halt-or-tier-stall-risk'),
]);

export const flussArrowTabletItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tableBucketTabletServer: Type.String({ minLength: 1, maxLength: 120 }),
    underMinIsrTablets: Type.Number({ minimum: 0, maximum: 100000 }),
    remoteTieringLagSec: Type.Number({ minimum: 0, maximum: 86400 }),
    lakehouseFreshnessLagSec: Type.Number({ minimum: 0, maximum: 86400 }),
    posture: flussArrowTabletIsrPostureSchema,
  },
  { additionalProperties: false },
);

export const flussArrowTabletIsrTieringLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tablets: Type.Array(flussArrowTabletItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type FlussArrowTabletIsrTieringLagCardWidgetProps = Static<
  typeof flussArrowTabletIsrTieringLagCardPropsSchema
>;

export interface FlussArrowTabletIsrTieringLagSummary {
  readonly tabletGroupCount: number;
  readonly underMinIsrOrTierStallRiskCount: number;
  readonly totalUnderMinIsrTablets: number;
  readonly maxLakehouseFreshnessLagSec: number;
}

export function computeFlussArrowTabletIsrTieringLagSummary(
  tablets: readonly Static<typeof flussArrowTabletItemSchema>[],
): FlussArrowTabletIsrTieringLagSummary {
  let underMinIsrOrTierStallRiskCount = 0;
  let totalUnderMinIsrTablets = 0;
  let maxLakehouseFreshnessLagSec = 0;
  for (const t of tablets) {
    if (
      t.posture === 'under-min-isr-write-halt-or-tier-stall-risk' ||
      t.underMinIsrTablets > 0 ||
      t.remoteTieringLagSec >= 300 ||
      t.lakehouseFreshnessLagSec >= 900
    ) {
      underMinIsrOrTierStallRiskCount += 1;
    }
    totalUnderMinIsrTablets += t.underMinIsrTablets;
    if (t.lakehouseFreshnessLagSec > maxLakehouseFreshnessLagSec) {
      maxLakehouseFreshnessLagSec = t.lakehouseFreshnessLagSec;
    }
  }
  return {
    tabletGroupCount: tablets.length,
    underMinIsrOrTierStallRiskCount,
    totalUnderMinIsrTablets,
    maxLakehouseFreshnessLagSec,
  };
}

export const opencostFocusIdlePostureSchema = Type.Union([
  Type.Literal('1m-node-idle-focus-reconciled-healthy'),
  Type.Literal('5m-scrape-variance-or-cur-lag-watch'),
  Type.Literal('short-pod-skew-or-gpu-idle-bleed-risk'),
]);

export const opencostFocusIdleItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterNamespaceNodePool: Type.String({ minLength: 1, maxLength: 120 }),
    shortPodSkewPct: Type.Number({ minimum: -100, maximum: 10000 }),
    unisolatedGpuIdleBleedPct: Type.Number({ minimum: 0, maximum: 100 }),
    focusInvoiceDriftPct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: opencostFocusIdlePostureSchema,
  },
  { additionalProperties: false },
);

export const opencostFocusIdleReconciliationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    allocations: Type.Array(opencostFocusIdleItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type OpencostFocusIdleReconciliationCardWidgetProps = Static<
  typeof opencostFocusIdleReconciliationCardPropsSchema
>;

export interface OpencostFocusIdleReconciliationSummary {
  readonly allocationCount: number;
  readonly skewOrGpuIdleBleedRiskCount: number;
  readonly maxAbsShortPodSkewPct: number;
  readonly maxFocusInvoiceDriftPct: number;
}

export function computeOpencostFocusIdleReconciliationSummary(
  allocations: readonly Static<typeof opencostFocusIdleItemSchema>[],
): OpencostFocusIdleReconciliationSummary {
  let skewOrGpuIdleBleedRiskCount = 0;
  let maxAbsShortPodSkewPct = 0;
  let maxFocusInvoiceDriftPct = 0;
  for (const a of allocations) {
    const absSkew = Math.abs(a.shortPodSkewPct);
    if (
      a.posture === 'short-pod-skew-or-gpu-idle-bleed-risk' ||
      absSkew >= 25 ||
      a.unisolatedGpuIdleBleedPct >= 10 ||
      a.focusInvoiceDriftPct >= 12
    ) {
      skewOrGpuIdleBleedRiskCount += 1;
    }
    if (absSkew > maxAbsShortPodSkewPct) {
      maxAbsShortPodSkewPct = absSkew;
    }
    if (a.focusInvoiceDriftPct > maxFocusInvoiceDriftPct) {
      maxFocusInvoiceDriftPct = a.focusInvoiceDriftPct;
    }
  }
  return {
    allocationCount: allocations.length,
    skewOrGpuIdleBleedRiskCount,
    maxAbsShortPodSkewPct,
    maxFocusInvoiceDriftPct,
  };
}

export const victorialogsStreamCardinalityPostureSchema = Type.Union([
  Type.Literal('low-cardinality-stream-bloom-cache-healthy'),
  Type.Literal('bloom-miss-or-stream-growth-watch'),
  Type.Literal('high-cardinality-stream-explosion-or-disk-cap-risk'),
]);

export const victorialogsStreamItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tenantProjectPartition: Type.String({ minLength: 1, maxLength: 120 }),
    activeStreamsPerTenant: Type.Number({ minimum: 0, maximum: 50000000 }),
    bloomFilterMissPct: Type.Number({ minimum: 0, maximum: 100 }),
    retentionDiskUsagePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: victorialogsStreamCardinalityPostureSchema,
  },
  { additionalProperties: false },
);

export const victorialogsStreamCardinalityBloomCacheCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    streams: Type.Array(victorialogsStreamItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VictorialogsStreamCardinalityBloomCacheCardWidgetProps = Static<
  typeof victorialogsStreamCardinalityBloomCacheCardPropsSchema
>;

export interface VictorialogsStreamCardinalityBloomCacheSummary {
  readonly tenantStreamCount: number;
  readonly cardinalityExplosionOrDiskRiskCount: number;
  readonly maxActiveStreamsPerTenant: number;
  readonly maxRetentionDiskUsagePct: number;
}

export function computeVictorialogsStreamCardinalityBloomCacheSummary(
  streams: readonly Static<typeof victorialogsStreamItemSchema>[],
): VictorialogsStreamCardinalityBloomCacheSummary {
  let cardinalityExplosionOrDiskRiskCount = 0;
  let maxActiveStreamsPerTenant = 0;
  let maxRetentionDiskUsagePct = 0;
  for (const s of streams) {
    if (
      s.posture === 'high-cardinality-stream-explosion-or-disk-cap-risk' ||
      s.activeStreamsPerTenant >= 100000 ||
      s.bloomFilterMissPct >= 45 ||
      s.retentionDiskUsagePct >= 90
    ) {
      cardinalityExplosionOrDiskRiskCount += 1;
    }
    if (s.activeStreamsPerTenant > maxActiveStreamsPerTenant) {
      maxActiveStreamsPerTenant = s.activeStreamsPerTenant;
    }
    if (s.retentionDiskUsagePct > maxRetentionDiskUsagePct) {
      maxRetentionDiskUsagePct = s.retentionDiskUsagePct;
    }
  }
  return {
    tenantStreamCount: streams.length,
    cardinalityExplosionOrDiskRiskCount,
    maxActiveStreamsPerTenant,
    maxRetentionDiskUsagePct,
  };
}

export const fluidTieredCacheFuseHealthCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'fluid-tiered-cache-fuse-health-card',
  dataKind: 'none',
  description:
    'CNCF Fluid v1.0+ Alluxio/Jindo/JuiceFS dataset tieredstore /dev/shm MEM quota ratio %, cache hit ratio %, and CSI FUSE mount self-healing transport status card.',
  propsSchema: fluidTieredCacheFuseHealthCardPropsSchema,
  examples: [
    {
      title: 'CNCF Fluid v1.0.8 Tiered Cache & CSI FUSE Self-Healing Monitor',
      datasets: [
        {
          id: 'fld-1',
          datasetRuntimeNamespace: 'ai-train/qwen-weights-alluxio :: MEM>SSD',
          memQuotaRatioPct: 66.7,
          cacheHitRatioPct: 96.4,
          fuseMountErrorCount: 0,
          posture: 'tieredstore-shm-safe-fuse-healthy',
        },
      ],
    },
  ],
};

export const flussArrowTabletIsrTieringLagCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'fluss-arrow-tablet-isr-tiering-lag-card',
  dataKind: 'none',
  description:
    'Apache Fluss 1.0 Arrow Log & RocksDB KV Tablet under-min-ISR quorum status, remote log tiering lag seconds, and Paimon/Iceberg/Lance lakehouse freshness lag card.',
  propsSchema: flussArrowTabletIsrTieringLagCardPropsSchema,
  examples: [
    {
      title: 'Apache Fluss 1.0 Arrow Log/KV Tablet ISR & Lakehouse Tiering Monitor',
      tablets: [
        {
          id: 'fls-1',
          tableBucketTabletServer: 'orders_rt_cdc_kv :: ts-03 (RF=3/ISR=2)',
          underMinIsrTablets: 0,
          remoteTieringLagSec: 18,
          lakehouseFreshnessLagSec: 125,
          posture: 'arrow-isr-quorum-lakehouse-tiering-healthy',
        },
      ],
    },
  ],
};

export const opencostFocusIdleReconciliationCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'opencost-focus-idle-reconciliation-card',
  dataKind: 'none',
  description:
    'CNCF OpenCost v1.114+ / FOCUS 1.x short-lived pod scrape-resolution skew %, unisolated GPU node idle cost bleed %, and cloud invoice reconciliation drift % card.',
  propsSchema: opencostFocusIdleReconciliationCardPropsSchema,
  examples: [
    {
      title: 'CNCF OpenCost v1.114+ FOCUS 1.x & Node-Level GPU Idle Cost Monitor',
      allocations: [
        {
          id: 'oc-1',
          clusterNamespaceNodePool: 'prod-eks/ai-infer :: p5-h100-pool (1m/idleByNode)',
          shortPodSkewPct: 1.4,
          unisolatedGpuIdleBleedPct: 0,
          focusInvoiceDriftPct: 1.8,
          posture: '1m-node-idle-focus-reconciled-healthy',
        },
      ],
    },
  ],
};

export const victorialogsStreamCardinalityBloomCacheCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'victorialogs-stream-cardinality-bloom-cache-card',
  dataKind: 'none',
  description:
    'VictoriaLogs v1.x LogsQL per-tenant _stream_fields active cardinality, bloom filter miss %, and disk retention cap utilization % card.',
  propsSchema: victorialogsStreamCardinalityBloomCacheCardPropsSchema,
  examples: [
    {
      title: 'VictoriaLogs v1.55+ LogsQL _stream Cardinality & Bloom Cache Guard',
      streams: [
        {
          id: 'vl-1',
          tenantProjectPartition: 'tenant-104/prod-api :: 2026-12-31',
          activeStreamsPerTenant: 2400,
          bloomFilterMissPct: 4.2,
          retentionDiskUsagePct: 61.5,
          posture: 'low-cardinality-stream-bloom-cache-healthy',
        },
      ],
    },
  ],
};

export const fluidFlussOpencostVictorialogsWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  fluidTieredCacheFuseHealthCardWidgetDefinition,
  flussArrowTabletIsrTieringLagCardWidgetDefinition,
  opencostFocusIdleReconciliationCardWidgetDefinition,
  victorialogsStreamCardinalityBloomCacheCardWidgetDefinition,
];
