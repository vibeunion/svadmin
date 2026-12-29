/**
 * Horizon-78: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * KServe InferenceGraph canary GPU KV saturation verdicts, RisingWave streaming
 * Chandy-Lamport barrier & Hummock L0 verdicts, Neon serverless Postgres Pageserver
 * Safekeeper WAL lag verdicts, JuiceFS TiKV metadata & NVMe block cache verdicts,
 * SGLang RadixAttention / Milvus Knowhere DiskANN / NATS JetStream Raft policy spec
 * verdicts, and P. J. Bickel & E. L. Lehmann (1975, Annals of Statistics 3(5),
 * 1045-1069) continuous symmetric alpha-trimmed location estimator
 * (@BickelLehmannTrimmedMeanValue — crossing the 500-function stdlib milestone!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_BL_SERIES_LEN = 2048;

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function parseSafeDirectives(raw: unknown): Record<string, string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\r\n]/u.test(trimmed)) return null;
  const lower = trimmed.toLowerCase();
  for (const bad of FORBIDDEN_PROPS) {
    if (lower.includes(bad)) return null;
  }
  const map: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(k) || !v) return null;
    map[k] = v;
  }
  return map;
}

function extractBoundedNumericSeries(rows: unknown, fieldRaw?: unknown): number[] {
  if (!Array.isArray(rows)) return [];
  const field =
    typeof fieldRaw === 'string' && fieldRaw.trim().length > 0
      ? fieldRaw.trim()
      : null;
  if (field && FORBIDDEN_PROPS.has(field)) return [];

  const out: number[] = [];
  for (const item of rows) {
    if (out.length >= MAX_BL_SERIES_LEN) break;
    if (field) {
      if (
        item &&
        typeof item === 'object' &&
        Object.prototype.hasOwnProperty.call(item, field)
      ) {
        const val = (item as Record<string, unknown>)[field];
        const num = typeof val === 'number' ? val : Number(val);
        if (Number.isFinite(num)) out.push(num);
      }
    } else {
      const num = typeof item === 'number' ? item : Number(item);
      if (Number.isFinite(num)) out.push(num);
    }
  }
  return out;
}

export function kserveCanaryGpuVerdictOpenUI(
  canaryTrafficWeightPctRaw: unknown,
  gpuKvQueueSaturationPctRaw: unknown,
  fallbackErrorRatePctRaw: unknown,
): string {
  const weight = toFiniteNumber(canaryTrafficWeightPctRaw, 100);
  const gpuQ = toFiniteNumber(gpuKvQueueSaturationPctRaw, 100);
  const errPct = toFiniteNumber(fallbackErrorRatePctRaw, 100);
  if (errPct >= 2.5 || gpuQ >= 92 || (weight >= 50 && errPct >= 1.0)) {
    return 'CANARY-ERROR-SPIKE-OR-COLD-START-STALL-RISK';
  }
  if (errPct >= 0.5 || gpuQ >= 78) {
    return 'CANARY-QUEUE-SATURATION-OR-LATENCY-WATCH';
  }
  return 'KSERVE-CANARY-SLO-WITHIN-BUDGET-HEALTHY';
}

export function risingwaveBarrierHummockVerdictOpenUI(
  barrierIntervalLagMsRaw: unknown,
  hummockL0SublevelCountRaw: unknown,
  stateCacheMissPctRaw: unknown,
): string {
  const lagMs = toFiniteNumber(barrierIntervalLagMsRaw, 99999);
  const l0 = toFiniteNumber(hummockL0SublevelCountRaw, 99);
  const missPct = toFiniteNumber(stateCacheMissPctRaw, 100);
  if (lagMs >= 10000 || l0 >= 24 || missPct >= 45) {
    return 'BARRIER-CHECKPOINT-STALL-OR-L0-WRITE-STOP-RISK';
  }
  if (lagMs >= 2500 || l0 >= 12 || missPct >= 20) {
    return 'BACKPRESSURE-BARRIER-STRETCH-OR-CACHE-MISS-WATCH';
  }
  return 'RISINGWAVE-BARRIER-ALIGNED-HUMMOCK-COMPACTED-HEALTHY';
}

export function neonPageserverWalLagVerdictOpenUI(
  safekeeperWalReplayLagMbRaw: unknown,
  l0ImageLayerPendingCountRaw: unknown,
  getpageP99LatencyMsRaw: unknown,
): string {
  const walMb = toFiniteNumber(safekeeperWalReplayLagMbRaw, 9999);
  const l0Pending = toFiniteNumber(l0ImageLayerPendingCountRaw, 99);
  const p99Ms = toFiniteNumber(getpageP99LatencyMsRaw, 9999);
  if (walMb >= 512 || l0Pending >= 32 || p99Ms >= 120) {
    return 'GETPAGE-TIMEOUT-OR-SAFEKEEPER-QUORUM-LAG-RISK';
  }
  if (walMb >= 128 || l0Pending >= 14 || p99Ms >= 35) {
    return 'WAL-INGEST-BACKLOG-OR-COLD-LAYER-FETCH-WATCH';
  }
  return 'NEON-QUORUM-WAL-REPLAYED-L0-COMPACTED-FAST';
}

export function juicefsMetaBlockCacheVerdictOpenUI(
  metaTxnP99LatencyMsRaw: unknown,
  stagingDirtyCachePctRaw: unknown,
  blockCacheHitPctRaw: unknown,
): string {
  const metaMs = toFiniteNumber(metaTxnP99LatencyMsRaw, 9999);
  const dirtyPct = toFiniteNumber(stagingDirtyCachePctRaw, 100);
  const hitPct = toFiniteNumber(blockCacheHitPctRaw, 0);
  if (metaMs >= 45 || dirtyPct >= 85 || hitPct < 55) {
    return 'META-TXN-STALL-OR-UNFLUSHED-WRITEBACK-RISK';
  }
  if (metaMs >= 15 || dirtyPct >= 60 || hitPct < 82) {
    return 'STAGING-FLUSH-BACKLOG-OR-CACHE-CHURN-WATCH';
  }
  return 'JUICEFS-TIKV-META-FAST-NVME-CACHE-WARM';
}

export function sglangRadixSchedulePolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-SGLANG-POLICY';
  const profile = kv['runtimeProfile'] ?? '';
  const sched = kv['schedulePolicy'] ?? '';
  const mem = Number(kv['memFractionStatic'] ?? NaN);
  const chunk = Number(kv['chunkedPrefillSize'] ?? NaN);
  const conserv = Number(kv['scheduleConservativeness'] ?? NaN);
  const disableRadix = kv['disableRadixCache'];
  const tenantNs = kv['enforceTenantCacheNamespace'];
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['lpm', 'fcfs', 'dfs_weight'].includes(sched) ||
    !Number.isFinite(mem) ||
    mem < 0.5 ||
    mem > 0.94 ||
    !Number.isInteger(chunk) ||
    chunk < 512 ||
    chunk > 32768 ||
    !Number.isFinite(conserv) ||
    conserv < 0.3 ||
    conserv > 1.5 ||
    (disableRadix !== 'true' && disableRadix !== 'false') ||
    (tenantNs !== 'true' && tenantNs !== 'false')
  ) {
    return 'INVALID-SGLANG-POLICY';
  }
  if (
    (tenantNs === 'false' && disableRadix === 'false') ||
    mem > 0.9 ||
    conserv < 0.6 ||
    chunk > 16384
  ) {
    return 'SGLANG-OOM-OR-PREFIX-LEAK-RISK';
  }
  if (disableRadix === 'true' || sched === 'fcfs' || mem > 0.87 || conserv < 0.9) {
    return 'SGLANG-FCFS-OR-RADIX-DISABLED-WATCH';
  }
  return 'SGLANG-RADIX-POLICY-HARDENED';
}

export function milvusKnowhereCompactionPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-MILVUS-POLICY';
  const profile = kv['collectionIndexProfile'] ?? '';
  const idx = kv['knowhereIndexType'] ?? '';
  const segMb = Number(kv['maxSegmentSizeMb'] ?? NaN);
  const searchList = Number(kv['searchListSize'] ?? NaN);
  const mmap = kv['mmapEnabled'];
  const l0 = Number(kv['compactionL0TriggerCount'] ?? NaN);
  const partIso = kv['enforcePartitionKeyIsolation'];
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['diskann', 'hnsw_sq8', 'hnsw_prq'].includes(idx) ||
    !Number.isInteger(segMb) ||
    segMb < 256 ||
    segMb > 4096 ||
    !Number.isInteger(searchList) ||
    searchList < 32 ||
    searchList > 512 ||
    (mmap !== 'true' && mmap !== 'false') ||
    !Number.isInteger(l0) ||
    l0 < 4 ||
    l0 > 64 ||
    (partIso !== 'true' && partIso !== 'false')
  ) {
    return 'INVALID-MILVUS-POLICY';
  }
  if (partIso === 'false' || l0 > 32 || (segMb > 2048 && mmap === 'false')) {
    return 'MILVUS-L0-OOM-OR-PARTITION-SCAN-RISK';
  }
  if (segMb > 1536 || searchList > 256 || l0 > 16 || (mmap === 'false' && idx === 'diskann')) {
    return 'MILVUS-SEGMENT-OR-SEARCHLIST-WATCH';
  }
  return 'MILVUS-KNOWHERE-POLICY-HARDENED';
}

export function natsJetstreamRaftPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-JETSTREAM-POLICY';
  const profile = kv['streamProfile'] ?? '';
  const storage = kv['storageBackend'] ?? '';
  const replicas = Number(kv['raftReplicas'] ?? NaN);
  const ack = kv['ackPolicy'] ?? '';
  const dedup = Number(kv['dedupWindowSec'] ?? NaN);
  const maxPending = Number(kv['maxAckPending'] ?? NaN);
  const domain = kv['enforcePlacementDomainAntiAffinity'];
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['file', 'memory'].includes(storage) ||
    ![1, 3, 5].includes(replicas) ||
    !['explicit', 'all', 'none'].includes(ack) ||
    !Number.isInteger(dedup) ||
    dedup < 30 ||
    dedup > 3600 ||
    !Number.isInteger(maxPending) ||
    maxPending < 64 ||
    maxPending > 65536 ||
    (domain !== 'true' && domain !== 'false')
  ) {
    return 'INVALID-JETSTREAM-POLICY';
  }
  if (replicas === 1 || ack === 'none' || domain === 'false') {
    return 'JETSTREAM-R1-NOACK-OR-COLOCATION-RISK';
  }
  if (storage === 'memory' || ack === 'all' || maxPending > 8192 || dedup < 60) {
    return 'JETSTREAM-MEMORY-OR-ACKPENDING-WATCH';
  }
  return 'JETSTREAM-RAFT-POLICY-HARDENED';
}

/**
 * P. J. Bickel & E. L. Lehmann (1975, Annals of Statistics 3(5), 1045-1069):
 * Continuous symmetric alpha-trimmed location estimator T_alpha with fractional
 * boundary interpolation so T_alpha is continuous in alpha in [0, 0.45].
 */
export function bickelLehmannTrimmedMeanValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  trimAlphaRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const series = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  if (series.length === 0) return 0;
  const sorted = [...series].sort((a, b) => a - b);
  const n = sorted.length;
  const decimals = Math.min(8, Math.max(0, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const scale = 10 ** decimals;
  if (n === 1) {
    return Math.round((sorted[0] ?? 0) * scale) / scale;
  }

  const alphaInput = trimAlphaRaw === undefined || trimAlphaRaw === null ? 0.2 : toFiniteNumber(trimAlphaRaw, 0.2);
  const alpha = Math.min(0.45, Math.max(0, alphaInput));
  if (alpha === 0) {
    const mean = sorted.reduce((acc, v) => acc + v, 0) / n;
    return Math.round(mean * scale) / scale;
  }

  const g = Math.floor(alpha * n);
  const r = alpha * n - g;
  const denom = n * (1 - 2 * alpha);
  if (denom <= 0 || g * 2 >= n) {
    const mid = Math.floor(n / 2);
    const median = n % 2 === 1 ? (sorted[mid] ?? 0) : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
    return Math.round(median * scale) / scale;
  }

  let weightedSum: number;
  if (g === n - 1 - g) {
    weightedSum = denom * (sorted[g] ?? 0);
  } else {
    weightedSum = (1 - r) * ((sorted[g] ?? 0) + (sorted[n - 1 - g] ?? 0));
    for (let i = g + 1; i <= n - 2 - g; i += 1) {
      weightedSum += sorted[i] ?? 0;
    }
  }
  return Math.round((weightedSum / denom) * scale) / scale;
}

export const BUILTIN_KSERVE_RISINGWAVE_NEON_JUICEFS_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@KserveCanaryGpuVerdict',
      description:
        'Classify KServe InferenceGraph canary traffic weight %, GPU KV queue saturation %, and fallback error rate %.',
      fn: (args) => kserveCanaryGpuVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RisingwaveBarrierHummockVerdict',
      description:
        'Classify RisingWave streaming Chandy-Lamport barrier interval lag ms, Hummock L0 sublevel count, and state cache miss %.',
      fn: (args) => risingwaveBarrierHummockVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@NeonPageserverWalLagVerdict',
      description:
        'Classify Neon Pageserver Safekeeper WAL replay lag MB, L0 image layer pending count, and GetPage@LSN P99 latency ms.',
      fn: (args) => neonPageserverWalLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@JuicefsMetaBlockCacheVerdict',
      description:
        'Classify JuiceFS TiKV metadata transaction P99 latency ms, staging dirty cache %, and NVMe block cache hit %.',
      fn: (args) => juicefsMetaBlockCacheVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SglangRadixSchedulePolicyVerdict',
      description:
        'Evaluate an SGLang RadixAttention LPM/FCFS/DFS-weight schedule, static GPU memory fraction, chunked prefill, conservativeness, and tenant cache namespace policy spec.',
      fn: (args) => sglangRadixSchedulePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@MilvusKnowhereCompactionPolicyVerdict',
      description:
        'Evaluate a Milvus 2.5+ Knowhere DiskANN / HNSW-SQ8 / HNSW-PRQ segment size, search list, mmap, L0 delete compaction trigger, and partition-key isolation policy spec.',
      fn: (args) => milvusKnowhereCompactionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@NatsJetstreamRaftPolicyVerdict',
      description:
        'Evaluate a NATS JetStream Raft R3/R5 file/memory quorum, explicit consumer ack, Msg-Id deduplication window, and placement domain anti-affinity policy spec.',
      fn: (args) => natsJetstreamRaftPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@BickelLehmannTrimmedMeanValue',
      description:
        'Compute Bickel & Lehmann (1975) continuous symmetric alpha-trimmed location estimator over a bounded numeric series or object field.',
      fn: (args) =>
        bickelLehmannTrimmedMeanValueOpenUI(args[0], args[1], args[2], args[3]),
    }),
  ];
