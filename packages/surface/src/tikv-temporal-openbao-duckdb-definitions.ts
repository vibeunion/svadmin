/**
 * Horizon-72: Pure-Tailwind Generative In-Canvas TikvRaftstoreCoprocessorSplitCard,
 * TemporalHistoryShardStickyCard, OpenbaoKmsAutounsealLeaseCard, and
 * DuckdbMotherduckSpillMemoryCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const tikvRaftstoreCoprocessorPostureSchema = Type.Union([
  Type.Literal('raftstore-hibernate-coprocessor-balanced'),
  Type.Literal('large-region-or-coprocessor-scan-watch'),
  Type.Literal('heartbeat-storm-or-compaction-stall-risk'),
]);

export const tikvRaftstoreCoprocessorItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterStoreKeyspace: Type.String({ minLength: 1, maxLength: 120 }),
    pendingCompactionGib: Type.Number({ minimum: 0 }),
    coprocessorReadP99Ms: Type.Number({ minimum: 0 }),
    unhibernatedHotRegionsCount: Type.Integer({ minimum: 0 }),
    posture: tikvRaftstoreCoprocessorPostureSchema,
  },
  { additionalProperties: false },
);

export const tikvRaftstoreCoprocessorSplitCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    stores: Type.Array(tikvRaftstoreCoprocessorItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TikvRaftstoreCoprocessorSplitCardWidgetProps = Static<
  typeof tikvRaftstoreCoprocessorSplitCardPropsSchema
>;

export interface TikvRaftstoreCoprocessorSplitSummary {
  readonly storeCount: number;
  readonly stallOrHotspotRiskCount: number;
  readonly maxPendingCompactionGib: number;
  readonly maxCoprocessorReadP99Ms: number;
}

export function computeTikvRaftstoreCoprocessorSplitSummary(
  stores: readonly Static<typeof tikvRaftstoreCoprocessorItemSchema>[],
): TikvRaftstoreCoprocessorSplitSummary {
  let stallOrHotspotRiskCount = 0;
  let maxPendingCompactionGib = 0;
  let maxCoprocessorReadP99Ms = 0;
  for (const s of stores) {
    if (
      s.posture === 'heartbeat-storm-or-compaction-stall-risk' ||
      s.pendingCompactionGib >= 192 ||
      s.coprocessorReadP99Ms >= 5000 ||
      s.unhibernatedHotRegionsCount >= 64
    ) {
      stallOrHotspotRiskCount += 1;
    }
    if (s.pendingCompactionGib > maxPendingCompactionGib) {
      maxPendingCompactionGib = s.pendingCompactionGib;
    }
    if (s.coprocessorReadP99Ms > maxCoprocessorReadP99Ms) {
      maxCoprocessorReadP99Ms = s.coprocessorReadP99Ms;
    }
  }
  return {
    storeCount: stores.length,
    stallOrHotspotRiskCount,
    maxPendingCompactionGib,
    maxCoprocessorReadP99Ms,
  };
}

export const temporalHistoryShardStickyPostureSchema = Type.Union([
  Type.Literal('sharded-history-bounded-sticky-warm'),
  Type.Literal('event-growth-or-sticky-eviction-watch'),
  Type.Literal('history-blob-limit-or-shard-lock-risk'),
]);

export const temporalHistoryShardStickyItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    namespaceTaskQueueShardPool: Type.String({ minLength: 1, maxLength: 120 }),
    maxEventHistoryLen: Type.Integer({ minimum: 0 }),
    shardLockContentionPct: Type.Number({ minimum: 0, maximum: 100 }),
    stickyCacheTimeoutRatePct: Type.Number({ minimum: 0, maximum: 100 }),
    posture: temporalHistoryShardStickyPostureSchema,
  },
  { additionalProperties: false },
);

export const temporalHistoryShardStickyCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    namespaces: Type.Array(temporalHistoryShardStickyItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TemporalHistoryShardStickyCardWidgetProps = Static<
  typeof temporalHistoryShardStickyCardPropsSchema
>;

export interface TemporalHistoryShardStickySummary {
  readonly namespaceCount: number;
  readonly historyOrShardRiskCount: number;
  readonly peakEventHistoryLen: number;
  readonly maxShardLockContentionPct: number;
}

export function computeTemporalHistoryShardStickySummary(
  namespaces: readonly Static<typeof temporalHistoryShardStickyItemSchema>[],
): TemporalHistoryShardStickySummary {
  let historyOrShardRiskCount = 0;
  let peakEventHistoryLen = 0;
  let maxShardLockContentionPct = 0;
  for (const ns of namespaces) {
    if (
      ns.posture === 'history-blob-limit-or-shard-lock-risk' ||
      ns.maxEventHistoryLen >= 35000 ||
      ns.shardLockContentionPct >= 25 ||
      ns.stickyCacheTimeoutRatePct >= 15
    ) {
      historyOrShardRiskCount += 1;
    }
    if (ns.maxEventHistoryLen > peakEventHistoryLen) {
      peakEventHistoryLen = ns.maxEventHistoryLen;
    }
    if (ns.shardLockContentionPct > maxShardLockContentionPct) {
      maxShardLockContentionPct = ns.shardLockContentionPct;
    }
  }
  return {
    namespaceCount: namespaces.length,
    historyOrShardRiskCount,
    peakEventHistoryLen,
    maxShardLockContentionPct,
  };
}

export const openbaoKmsAutounsealLeasePostureSchema = Type.Union([
  Type.Literal('kms-unsealed-kek-fresh-audit-clean'),
  Type.Literal('kek-rotation-window-or-lease-burst-watch'),
  Type.Literal('seal-degraded-or-audit-drop-block-risk'),
]);

export const openbaoKmsAutounsealLeaseItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterMountTransitRealm: Type.String({ minLength: 1, maxLength: 120 }),
    kekRotationAgeDays: Type.Integer({ minimum: 0 }),
    expiringLeasesBacklogCount: Type.Integer({ minimum: 0 }),
    auditSinkDropsCount: Type.Integer({ minimum: 0 }),
    posture: openbaoKmsAutounsealLeasePostureSchema,
  },
  { additionalProperties: false },
);

export const openbaoKmsAutounsealLeaseCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    realms: Type.Array(openbaoKmsAutounsealLeaseItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type OpenbaoKmsAutounsealLeaseCardWidgetProps = Static<
  typeof openbaoKmsAutounsealLeaseCardPropsSchema
>;

export interface OpenbaoKmsAutounsealLeaseSummary {
  readonly realmCount: number;
  readonly sealOrAuditRiskCount: number;
  readonly maxKekRotationAgeDays: number;
  readonly totalExpiringLeasesBacklog: number;
}

export function computeOpenbaoKmsAutounsealLeaseSummary(
  realms: readonly Static<typeof openbaoKmsAutounsealLeaseItemSchema>[],
): OpenbaoKmsAutounsealLeaseSummary {
  let sealOrAuditRiskCount = 0;
  let maxKekRotationAgeDays = 0;
  let totalExpiringLeasesBacklog = 0;
  for (const r of realms) {
    if (
      r.posture === 'seal-degraded-or-audit-drop-block-risk' ||
      r.auditSinkDropsCount > 0 ||
      r.kekRotationAgeDays >= 90 ||
      r.expiringLeasesBacklogCount >= 5000
    ) {
      sealOrAuditRiskCount += 1;
    }
    if (r.kekRotationAgeDays > maxKekRotationAgeDays) {
      maxKekRotationAgeDays = r.kekRotationAgeDays;
    }
    totalExpiringLeasesBacklog += r.expiringLeasesBacklogCount;
  }
  return {
    realmCount: realms.length,
    sealOrAuditRiskCount,
    maxKekRotationAgeDays,
    totalExpiringLeasesBacklog,
  };
}

export const duckdbMotherduckSpillMemoryPostureSchema = Type.Union([
  Type.Literal('vectorized-in-memory-zero-spill-fast'),
  Type.Literal('ssd-temp-spill-or-httpfs-retry-watch'),
  Type.Literal('oom-buffer-eviction-or-spill-thrash-risk'),
]);

export const duckdbMotherduckSpillMemoryItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    ducklingCatalogDatabaseAttach: Type.String({ minLength: 1, maxLength: 120 }),
    bufferPoolUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    tempSpillGib: Type.Number({ minimum: 0 }),
    parquetHttpfsRetriesPerMin: Type.Integer({ minimum: 0 }),
    posture: duckdbMotherduckSpillMemoryPostureSchema,
  },
  { additionalProperties: false },
);

export const duckdbMotherduckSpillMemoryCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    engines: Type.Array(duckdbMotherduckSpillMemoryItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type DuckdbMotherduckSpillMemoryCardWidgetProps = Static<
  typeof duckdbMotherduckSpillMemoryCardPropsSchema
>;

export interface DuckdbMotherduckSpillMemorySummary {
  readonly engineCount: number;
  readonly spillOrOomRiskCount: number;
  readonly maxBufferPoolUsedPct: number;
  readonly totalTempSpillGib: number;
}

export function computeDuckdbMotherduckSpillMemorySummary(
  engines: readonly Static<typeof duckdbMotherduckSpillMemoryItemSchema>[],
): DuckdbMotherduckSpillMemorySummary {
  let spillOrOomRiskCount = 0;
  let maxBufferPoolUsedPct = 0;
  let totalTempSpillGib = 0;
  for (const e of engines) {
    if (
      e.posture === 'oom-buffer-eviction-or-spill-thrash-risk' ||
      e.bufferPoolUsedPct >= 92 ||
      e.tempSpillGib >= 64 ||
      e.parquetHttpfsRetriesPerMin >= 20
    ) {
      spillOrOomRiskCount += 1;
    }
    if (e.bufferPoolUsedPct > maxBufferPoolUsedPct) {
      maxBufferPoolUsedPct = e.bufferPoolUsedPct;
    }
    totalTempSpillGib += e.tempSpillGib;
  }
  return {
    engineCount: engines.length,
    spillOrOomRiskCount,
    maxBufferPoolUsedPct,
    totalTempSpillGib,
  };
}

export const tikvTemporalOpenbaoDuckdbWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'tikv-raftstore-coprocessor-split-card',
    dataKind: 'none',
    description:
      'TiKV Raftstore region split & hibernate posture, coprocessor read p99 latency, and RocksDB pending compaction write-stall GiB card.',
    propsSchema: tikvRaftstoreCoprocessorSplitCardPropsSchema,
    examples: [
      {
        title: 'TiKV Raftstore Coprocessor & Compaction Posture',
        stores: [
          {
            id: 'tk1',
            clusterStoreKeyspace: 'tidb-ledger-prod :: tikv-01 (96MB split)',
            pendingCompactionGib: 18.4,
            coprocessorReadP99Ms: 42.5,
            unhibernatedHotRegionsCount: 3,
            posture: 'raftstore-hibernate-coprocessor-balanced',
          },
        ],
      },
    ],
  },
  {
    type: 'temporal-history-shard-sticky-card',
    dataKind: 'none',
    description:
      'Temporal Server history shard lock contention, workflow event-history ceiling, and sticky worker execution cache timeout card.',
    propsSchema: temporalHistoryShardStickyCardPropsSchema,
    examples: [
      {
        title: 'Temporal History Shards & Sticky Worker Cache',
        namespaces: [
          {
            id: 'tm1',
            namespaceTaskQueueShardPool: 'payments-saga-prod :: 4096 shards',
            maxEventHistoryLen: 2480,
            shardLockContentionPct: 1.8,
            stickyCacheTimeoutRatePct: 0.4,
            posture: 'sharded-history-bounded-sticky-warm',
          },
        ],
      },
    ],
  },
  {
    type: 'openbao-kms-autounseal-lease-card',
    dataKind: 'none',
    description:
      'OpenBao KMS/HSM auto-unseal health, Transit KEK version rotation age, dynamic lease revocation backlog, and fail-closed audit sink card.',
    propsSchema: openbaoKmsAutounsealLeaseCardPropsSchema,
    examples: [
      {
        title: 'OpenBao KMS Auto-Unseal & Transit KEK Rotation',
        realms: [
          {
            id: 'ob1',
            clusterMountTransitRealm: 'openbao-prod :: transit/ledger-kek',
            kekRotationAgeDays: 12,
            expiringLeasesBacklogCount: 45,
            auditSinkDropsCount: 0,
            posture: 'kms-unsealed-kek-fresh-audit-clean',
          },
        ],
      },
    ],
  },
  {
    type: 'duckdb-motherduck-spill-memory-card',
    dataKind: 'none',
    description:
      'DuckDB & MotherDuck vectorized buffer-pool memory utilization, out-of-core temporary SSD spill GiB, and Parquet HTTPFS object-store retry card.',
    propsSchema: duckdbMotherduckSpillMemoryCardPropsSchema,
    examples: [
      {
        title: 'DuckDB Vectorized Buffer Pool & Out-of-Core Spill',
        engines: [
          {
            id: 'dk1',
            ducklingCatalogDatabaseAttach: 'finops-lakehouse :: md:billing_2026',
            bufferPoolUsedPct: 54.2,
            tempSpillGib: 0.8,
            parquetHttpfsRetriesPerMin: 0,
            posture: 'vectorized-in-memory-zero-spill-fast',
          },
        ],
      },
    ],
  },
];
