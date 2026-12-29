/**
 * Horizon-77: Pure-Tailwind Generative In-Canvas TensorrtLlmInflightKvcacheBatchCard,
 * VespaProtonHnswFeedBlockCard, FoundationdbRatekeeperTlogLagCard, and
 * ApacheHudiMorCompactionRliCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const trtllmInflightKvcacheBatchPostureSchema = Type.Union([
  Type.Literal('fp8-inflight-batch-zero-evict-fast'),
  Type.Literal('chunked-context-stall-or-kv-eviction-watch'),
  Type.Literal('kvcache-oom-reject-or-lora-isolation-risk'),
]);

export const trtllmInflightKvcacheBatchItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterEngineTpGroup: Type.String({ minLength: 1, maxLength: 120 }),
    kvCacheUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    inflightEvictedReqsPerMin: Type.Integer({ minimum: 0 }),
    ttftP99Ms: Type.Number({ minimum: 0 }),
    posture: trtllmInflightKvcacheBatchPostureSchema,
  },
  { additionalProperties: false },
);

export const trtllmInflightKvcacheBatchCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    engines: Type.Array(trtllmInflightKvcacheBatchItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type TensorrtLlmInflightKvcacheBatchCardWidgetProps = Static<
  typeof trtllmInflightKvcacheBatchCardPropsSchema
>;

export interface TensorrtLlmInflightKvcacheBatchSummary {
  readonly engineCount: number;
  readonly oomOrEvictionRiskCount: number;
  readonly maxKvCacheUsedPct: number;
  readonly maxTtftP99Ms: number;
}

export function computeTensorrtLlmInflightKvcacheBatchSummary(
  engines: readonly Static<typeof trtllmInflightKvcacheBatchItemSchema>[],
): TensorrtLlmInflightKvcacheBatchSummary {
  let oomOrEvictionRiskCount = 0;
  let maxKvCacheUsedPct = 0;
  let maxTtftP99Ms = 0;
  for (const e of engines) {
    if (
      e.posture === 'kvcache-oom-reject-or-lora-isolation-risk' ||
      e.kvCacheUsedPct >= 94 ||
      e.inflightEvictedReqsPerMin >= 15
    ) {
      oomOrEvictionRiskCount += 1;
    }
    if (e.kvCacheUsedPct > maxKvCacheUsedPct) maxKvCacheUsedPct = e.kvCacheUsedPct;
    if (e.ttftP99Ms > maxTtftP99Ms) maxTtftP99Ms = e.ttftP99Ms;
  }
  return {
    engineCount: engines.length,
    oomOrEvictionRiskCount,
    maxKvCacheUsedPct,
    maxTtftP99Ms,
  };
}

export const vespaProtonHnswFeedBlockPostureSchema = Type.Union([
  Type.Literal('hybrid-hnsw-proton-headroom-healthy'),
  Type.Literal('proton-flush-pressure-or-ann-overscan-watch'),
  Type.Literal('proton-feed-blocked-or-unfiltered-ann-risk'),
]);

export const vespaProtonHnswFeedBlockItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterContentSchemaGroup: Type.String({ minLength: 1, maxLength: 120 }),
    protonMemoryUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    protonDiskUsedPct: Type.Number({ minimum: 0, maximum: 100 }),
    feedBlockedOpsPerMin: Type.Integer({ minimum: 0 }),
    posture: vespaProtonHnswFeedBlockPostureSchema,
  },
  { additionalProperties: false },
);

export const vespaProtonHnswFeedBlockCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    clusters: Type.Array(vespaProtonHnswFeedBlockItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type VespaProtonHnswFeedBlockCardWidgetProps = Static<
  typeof vespaProtonHnswFeedBlockCardPropsSchema
>;

export interface VespaProtonHnswFeedBlockSummary {
  readonly clusterCount: number;
  readonly feedBlockedOrAnnRiskCount: number;
  readonly maxProtonMemoryUsedPct: number;
  readonly totalFeedBlockedOpsPerMin: number;
}

export function computeVespaProtonHnswFeedBlockSummary(
  clusters: readonly Static<typeof vespaProtonHnswFeedBlockItemSchema>[],
): VespaProtonHnswFeedBlockSummary {
  let feedBlockedOrAnnRiskCount = 0;
  let maxProtonMemoryUsedPct = 0;
  let totalFeedBlockedOpsPerMin = 0;
  for (const c of clusters) {
    if (
      c.posture === 'proton-feed-blocked-or-unfiltered-ann-risk' ||
      c.feedBlockedOpsPerMin > 0 ||
      c.protonMemoryUsedPct >= 88 ||
      c.protonDiskUsedPct >= 88
    ) {
      feedBlockedOrAnnRiskCount += 1;
    }
    if (c.protonMemoryUsedPct > maxProtonMemoryUsedPct) {
      maxProtonMemoryUsedPct = c.protonMemoryUsedPct;
    }
    totalFeedBlockedOpsPerMin += c.feedBlockedOpsPerMin;
  }
  return {
    clusterCount: clusters.length,
    feedBlockedOrAnnRiskCount,
    maxProtonMemoryUsedPct,
    totalFeedBlockedOpsPerMin,
  };
}

export const foundationdbRatekeeperTlogLagPostureSchema = Type.Union([
  Type.Literal('redwood-quorum-mvcc-window-healthy'),
  Type.Literal('ratekeeper-throttle-or-tlog-spill-watch'),
  Type.Literal('mvcc-5s-freeze-or-coordinator-quorum-risk'),
]);

export const foundationdbRatekeeperTlogLagItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    clusterHallStorageGroup: Type.String({ minLength: 1, maxLength: 120 }),
    storageQueueLagMb: Type.Number({ minimum: 0 }),
    tlogSpillBytesMb: Type.Number({ minimum: 0 }),
    worstMvccWindowAgeMs: Type.Number({ minimum: 0 }),
    posture: foundationdbRatekeeperTlogLagPostureSchema,
  },
  { additionalProperties: false },
);

export const foundationdbRatekeeperTlogLagCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    clusters: Type.Array(foundationdbRatekeeperTlogLagItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type FoundationdbRatekeeperTlogLagCardWidgetProps = Static<
  typeof foundationdbRatekeeperTlogLagCardPropsSchema
>;

export interface FoundationdbRatekeeperTlogLagSummary {
  readonly clusterCount: number;
  readonly mvccFreezeOrQuorumRiskCount: number;
  readonly maxStorageQueueLagMb: number;
  readonly maxMvccWindowAgeMs: number;
}

export function computeFoundationdbRatekeeperTlogLagSummary(
  clusters: readonly Static<typeof foundationdbRatekeeperTlogLagItemSchema>[],
): FoundationdbRatekeeperTlogLagSummary {
  let mvccFreezeOrQuorumRiskCount = 0;
  let maxStorageQueueLagMb = 0;
  let maxMvccWindowAgeMs = 0;
  for (const c of clusters) {
    if (
      c.posture === 'mvcc-5s-freeze-or-coordinator-quorum-risk' ||
      c.worstMvccWindowAgeMs >= 4200 ||
      c.storageQueueLagMb >= 1536
    ) {
      mvccFreezeOrQuorumRiskCount += 1;
    }
    if (c.storageQueueLagMb > maxStorageQueueLagMb) {
      maxStorageQueueLagMb = c.storageQueueLagMb;
    }
    if (c.worstMvccWindowAgeMs > maxMvccWindowAgeMs) {
      maxMvccWindowAgeMs = c.worstMvccWindowAgeMs;
    }
  }
  return {
    clusterCount: clusters.length,
    mvccFreezeOrQuorumRiskCount,
    maxStorageQueueLagMb,
    maxMvccWindowAgeMs,
  };
}

export const apacheHudiMorCompactionRliPostureSchema = Type.Union([
  Type.Literal('mor-delta-compacted-rli-metadata-synced'),
  Type.Literal('delta-log-amplification-or-clean-lag-watch'),
  Type.Literal('uncompacted-log-explosion-or-rli-desync-risk'),
]);

export const apacheHudiMorCompactionRliItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    catalogDatabaseHudiTable: Type.String({ minLength: 1, maxLength: 120 }),
    pendingCompactionCommits: Type.Integer({ minimum: 0 }),
    deltaLogToBaseRatioPct: Type.Number({ minimum: 0 }),
    rliMetadataLagCommits: Type.Integer({ minimum: 0 }),
    posture: apacheHudiMorCompactionRliPostureSchema,
  },
  { additionalProperties: false },
);

export const apacheHudiMorCompactionRliCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(apacheHudiMorCompactionRliItemSchema, {
      minItems: 1,
      maxItems: 25,
    }),
  },
  { additionalProperties: false },
);

export type ApacheHudiMorCompactionRliCardWidgetProps = Static<
  typeof apacheHudiMorCompactionRliCardPropsSchema
>;

export interface ApacheHudiMorCompactionRliSummary {
  readonly tableCount: number;
  readonly compactionOrRliRiskCount: number;
  readonly maxPendingCompactionCommits: number;
  readonly maxRliMetadataLagCommits: number;
}

export function computeApacheHudiMorCompactionRliSummary(
  tables: readonly Static<typeof apacheHudiMorCompactionRliItemSchema>[],
): ApacheHudiMorCompactionRliSummary {
  let compactionOrRliRiskCount = 0;
  let maxPendingCompactionCommits = 0;
  let maxRliMetadataLagCommits = 0;
  for (const t of tables) {
    if (
      t.posture === 'uncompacted-log-explosion-or-rli-desync-risk' ||
      t.pendingCompactionCommits >= 20 ||
      t.rliMetadataLagCommits >= 5
    ) {
      compactionOrRliRiskCount += 1;
    }
    if (t.pendingCompactionCommits > maxPendingCompactionCommits) {
      maxPendingCompactionCommits = t.pendingCompactionCommits;
    }
    if (t.rliMetadataLagCommits > maxRliMetadataLagCommits) {
      maxRliMetadataLagCommits = t.rliMetadataLagCommits;
    }
  }
  return {
    tableCount: tables.length,
    compactionOrRliRiskCount,
    maxPendingCompactionCommits,
    maxRliMetadataLagCommits,
  };
}

export const trtllmInflightKvcacheBatchCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'tensorrt-llm-inflight-kvcache-batch-card',
  dataKind: 'none',
  description:
    'NVIDIA TensorRT-LLM in-flight batching FP8 KV-cache utilization, evicted requests/min, and TTFT P99 latency card.',
  propsSchema: trtllmInflightKvcacheBatchCardPropsSchema,
  examples: [
    {
      title: 'TensorRT-LLM In-Flight Batch & FP8 KV Cache',
      engines: [
        {
          id: 'trt-1',
          clusterEngineTpGroup: 'trtllm-prod-sg1 :: llama3-70b-tp4',
          kvCacheUsedPct: 76.4,
          inflightEvictedReqsPerMin: 0,
          ttftP99Ms: 148,
          posture: 'fp8-inflight-batch-zero-evict-fast',
        },
      ],
    },
  ],
};

export const vespaProtonHnswFeedBlockCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'vespa-proton-hnsw-feed-block-card',
  dataKind: 'none',
  description:
    'Vespa.ai hybrid HNSW + BM25 Proton engine memory/disk headroom and feed-block rejection card.',
  propsSchema: vespaProtonHnswFeedBlockCardPropsSchema,
  examples: [
    {
      title: 'Vespa Proton HNSW & Feed Block Guard',
      clusters: [
        {
          id: 'vsp-1',
          clusterContentSchemaGroup: 'vespa-prod :: hybrid_rag_docs',
          protonMemoryUsedPct: 68.5,
          protonDiskUsedPct: 61.2,
          feedBlockedOpsPerMin: 0,
          posture: 'hybrid-hnsw-proton-headroom-healthy',
        },
      ],
    },
  ],
};

export const foundationdbRatekeeperTlogLagCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'foundationdb-ratekeeper-tlog-lag-card',
  dataKind: 'none',
  description:
    'FoundationDB Redwood storage server queue lag MB, TLog reference spill MB, and 5s MVCC Ratekeeper window age ms card.',
  propsSchema: foundationdbRatekeeperTlogLagCardPropsSchema,
  examples: [
    {
      title: 'FoundationDB Redwood Quorum & Ratekeeper Lag',
      clusters: [
        {
          id: 'fdb-1',
          clusterHallStorageGroup: 'fdb-prod :: three_data_hall',
          storageQueueLagMb: 142,
          tlogSpillBytesMb: 0,
          worstMvccWindowAgeMs: 920,
          posture: 'redwood-quorum-mvcc-window-healthy',
        },
      ],
    },
  ],
};

export const apacheHudiMorCompactionRliCardWidgetDefinition: SurfaceWidgetDefinition = {
  type: 'apache-hudi-mor-compaction-rli-card',
  dataKind: 'none',
  description:
    'Apache Hudi Merge-on-Read (MOR) pending compaction commits, delta-log to base Parquet amplification %, and Record-Level Index (RLI) metadata lag card.',
  propsSchema: apacheHudiMorCompactionRliCardPropsSchema,
  examples: [
    {
      title: 'Apache Hudi MOR Compaction & RLI Metadata Guard',
      tables: [
        {
          id: 'hudi-1',
          catalogDatabaseHudiTable: 'lake_prod.payments.ledger_mor',
          pendingCompactionCommits: 3,
          deltaLogToBaseRatioPct: 14.5,
          rliMetadataLagCommits: 0,
          posture: 'mor-delta-compacted-rli-metadata-synced',
        },
      ],
    },
  ],
};

export const trtllmVespaFoundationdbHudiWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  trtllmInflightKvcacheBatchCardWidgetDefinition,
  vespaProtonHnswFeedBlockCardWidgetDefinition,
  foundationdbRatekeeperTlogLagCardWidgetDefinition,
  apacheHudiMorCompactionRliCardWidgetDefinition,
];
