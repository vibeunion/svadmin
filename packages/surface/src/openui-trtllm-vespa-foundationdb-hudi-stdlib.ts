/**
 * Horizon-77: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * NVIDIA TensorRT-LLM in-flight batching & FP8 KV-cache verdicts, Vespa.ai hybrid
 * HNSW & Proton feed-block verdicts, FoundationDB Redwood storage queue & 5s MVCC
 * Ratekeeper verdicts, Apache Hudi Merge-On-Read (MOR) compaction & RLI verdicts,
 * TensorRT-LLM / Vespa / FoundationDB policy spec verdicts, and J. L. Hodges Jr. &
 * E. L. Lehmann (1963, Annals of Mathematical Statistics 34(2), 598-611) Walsh-average
 * nonparametric location estimator (@HodgesLehmannLocationValue).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_HL_SERIES_LEN = 512;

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
    if (out.length >= MAX_HL_SERIES_LEN) break;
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

export function tensorrtLlmInflightKvcacheVerdictOpenUI(
  kvCacheUsedPctRaw: unknown,
  inflightEvictedReqsPerMinRaw: unknown,
  ttftP99MsRaw: unknown,
): string {
  const kv = toFiniteNumber(kvCacheUsedPctRaw, 100);
  const evict = toFiniteNumber(inflightEvictedReqsPerMinRaw, 99);
  const ttft = toFiniteNumber(ttftP99MsRaw, 9999);
  if (kv >= 94 || evict >= 15 || ttft >= 1800) {
    return 'KVCACHE-OOM-REJECT-OR-LORA-ISOLATION-RISK';
  }
  if (kv >= 84 || evict > 0 || ttft >= 600) {
    return 'CHUNKED-CONTEXT-STALL-OR-KV-EVICTION-WATCH';
  }
  return 'TRTLLM-FP8-INFLIGHT-BATCH-ZERO-EVICT-FAST';
}

export function vespaProtonFeedBlockVerdictOpenUI(
  protonMemoryUsedPctRaw: unknown,
  protonDiskUsedPctRaw: unknown,
  feedBlockedOpsPerMinRaw: unknown,
): string {
  const mem = toFiniteNumber(protonMemoryUsedPctRaw, 100);
  const disk = toFiniteNumber(protonDiskUsedPctRaw, 100);
  const blocked = toFiniteNumber(feedBlockedOpsPerMinRaw, 99);
  if (blocked > 0 || mem >= 88 || disk >= 88) {
    return 'PROTON-FEED-BLOCKED-OR-UNFILTERED-ANN-RISK';
  }
  if (mem >= 78 || disk >= 78) {
    return 'PROTON-FLUSH-PRESSURE-OR-ANN-OVERSCAN-WATCH';
  }
  return 'VESPA-HYBRID-HNSW-PROTON-HEADROOM-HEALTHY';
}

export function foundationdbRatekeeperTlogVerdictOpenUI(
  storageQueueLagMbRaw: unknown,
  tlogSpillBytesMbRaw: unknown,
  worstMvccWindowAgeMsRaw: unknown,
): string {
  const queueMb = toFiniteNumber(storageQueueLagMbRaw, 9999);
  const spillMb = toFiniteNumber(tlogSpillBytesMbRaw, 9999);
  const mvccMs = toFiniteNumber(worstMvccWindowAgeMsRaw, 5000);
  if (mvccMs >= 4200 || queueMb >= 1536 || spillMb >= 1024) {
    return 'MVCC-5S-FREEZE-OR-COORDINATOR-QUORUM-RISK';
  }
  if (mvccMs >= 2500 || queueMb >= 640 || spillMb > 0) {
    return 'RATEKEEPER-THROTTLE-OR-TLOG-SPILL-WATCH';
  }
  return 'FDB-REDWOOD-QUORUM-MVCC-WINDOW-HEALTHY';
}

export function apacheHudiMorCompactionVerdictOpenUI(
  pendingCompactionCommitsRaw: unknown,
  deltaLogToBaseRatioPctRaw: unknown,
  rliMetadataLagCommitsRaw: unknown,
): string {
  const pending = toFiniteNumber(pendingCompactionCommitsRaw, 99);
  const ratio = toFiniteNumber(deltaLogToBaseRatioPctRaw, 100);
  const rliLag = toFiniteNumber(rliMetadataLagCommitsRaw, 99);
  if (pending >= 20 || ratio >= 65 || rliLag >= 5) {
    return 'UNCOMPACTED-LOG-EXPLOSION-OR-RLI-DESYNC-RISK';
  }
  if (pending >= 8 || ratio >= 30 || rliLag >= 2) {
    return 'DELTA-LOG-AMPLIFICATION-OR-CLEAN-LAG-WATCH';
  }
  return 'HUDI-MOR-COMPACTED-RLI-METADATA-SYNCED';
}

export function tensorrtLlmEnginePolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-TRTLLM-SPEC';
  const engine = kv['engineProfile'] ?? '';
  const quant = kv['kvCacheQuantMode'] ?? '';
  const tokens = Number(kv['maxNumTokens'] ?? NaN);
  const mem = Number(kv['kvCacheFreeGpuMemFraction'] ?? NaN);
  const sched = kv['schedulerPolicy'] ?? '';
  const chunked = kv['enableChunkedContext'];
  const loraIso = kv['enforceLoraCacheIsolation'];
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(engine) ||
    !['fp8_e4m3', 'int8_kv', 'fp16_unquantized'].includes(quant) ||
    !Number.isInteger(tokens) ||
    tokens < 512 ||
    tokens > 65536 ||
    !Number.isFinite(mem) ||
    mem < 0.5 ||
    mem > 0.95 ||
    !['guaranteed_no_evict', 'max_utilization'].includes(sched) ||
    (chunked !== 'true' && chunked !== 'false') ||
    (loraIso !== 'true' && loraIso !== 'false')
  ) {
    return 'INVALID-TRTLLM-SPEC';
  }
  if (loraIso !== 'true' || (chunked !== 'true' && (tokens > 16384 || mem > 0.9)) || mem > 0.92) {
    return 'UNCHUNKED-OOM-OR-SHARED-LORA-LEAK-RISK';
  }
  if (sched === 'max_utilization' || quant === 'fp16_unquantized' || chunked !== 'true' || mem > 0.88) {
    return 'MAX-UTILIZATION-EVICTION-OR-FP16-KV-WATCH';
  }
  return 'TRTLLM-ENGINE-POLICY-HARDENED';
}

export function vespaRankProtonPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-VESPA-SPEC';
  const profile = kv['schemaRankProfile'] ?? '';
  const cell = kv['tensorCellPrecision'] ?? '';
  const links = Number(kv['hnswMaxLinksPerNode'] ?? NaN);
  const disk = Number(kv['resourceDiskLimitFraction'] ?? NaN);
  const mem = Number(kv['resourceMemoryLimitFraction'] ?? NaN);
  const hits = Number(kv['matchingMaxHitsPerNode'] ?? NaN);
  const filterFirst = kv['enforceTenantAttributeFilterFirst'];
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['int8', 'bfloat16', 'float32'].includes(cell) ||
    !Number.isInteger(links) ||
    links < 8 ||
    links > 64 ||
    !Number.isFinite(disk) ||
    disk < 0.5 ||
    disk > 0.95 ||
    !Number.isFinite(mem) ||
    mem < 0.5 ||
    mem > 0.95 ||
    !Number.isInteger(hits) ||
    hits < 100 ||
    hits > 50000 ||
    (filterFirst !== 'true' && filterFirst !== 'false')
  ) {
    return 'INVALID-VESPA-SPEC';
  }
  if (filterFirst !== 'true' || disk > 0.9 || mem > 0.9 || hits > 20000) {
    return 'PROTON-FEED-EXHAUSTION-OR-UNFILTERED-ANN-RISK';
  }
  if (cell === 'float32' || disk > 0.82 || mem > 0.84 || links > 32 || hits > 3000) {
    return 'FLOAT32-TENSOR-OR-HIGH-FEED-LIMIT-WATCH';
  }
  return 'VESPA-PROTON-POLICY-HARDENED';
}

export function foundationdbQuorumTlogPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-FDB-SPEC';
  const profile = kv['clusterRedundancyProfile'] ?? '';
  const red = kv['redundancyMode'] ?? '';
  const eng = kv['storageEngine'] ?? '';
  const coords = Number(kv['coordinatorsCount'] ?? NaN);
  const spill = kv['tlogSpillPolicy'] ?? '';
  const lagMb = Number(kv['maxStorageQueueLagMb'] ?? NaN);
  const rk = kv['enforceFiveSecondMvccRatekeeper'];
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['three_datacenter', 'three_data_hall', 'triple', 'double', 'single'].includes(red) ||
    !['ssd_redwood_1', 'ssd_rocksdb_v1', 'ssd_2', 'memory'].includes(eng) ||
    ![3, 5, 7, 9].includes(coords) ||
    !['reference_spill_v2', 'legacy_value_spill'].includes(spill) ||
    !Number.isInteger(lagMb) ||
    lagMb < 64 ||
    lagMb > 4096 ||
    (rk !== 'true' && rk !== 'false')
  ) {
    return 'INVALID-FDB-SPEC';
  }
  if (red === 'single' || eng === 'memory' || rk !== 'true' || lagMb > 2048) {
    return 'SINGLE-REPLICA-OR-RATEKEEPER-BYPASS-RISK';
  }
  if (red === 'double' || coords < 5 || spill === 'legacy_value_spill' || lagMb > 1024) {
    return 'DOUBLE-REDUNDANCY-OR-HIGH-QUEUE-LAG-WATCH';
  }
  return 'FDB-QUORUM-POLICY-HARDENED';
}

/**
 * J. L. Hodges Jr. & E. L. Lehmann (1963), "Estimates of location based on rank tests",
 * Annals of Mathematical Statistics 34(2), 598-611:
 * Median of all n(n+1)/2 Walsh averages (x_i + x_j)/2 for 0 <= i <= j < n.
 * Achieves 3/pi (~95.5%) asymptotic Gaussian efficiency with ~29.3% breakdown point.
 */
export function hodgesLehmannLocationValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const series = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  if (series.length === 0) return 0;
  if (series.length === 1) {
    const dec0 = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
    return Number((series[0] ?? 0).toFixed(dec0));
  }

  const walsh: number[] = [];
  for (let i = 0; i < series.length; i += 1) {
    const xi = series[i] ?? 0;
    for (let j = i; j < series.length; j += 1) {
      walsh.push((xi + (series[j] ?? 0)) * 0.5);
    }
  }
  walsh.sort((a, b) => a - b);
  const mid = walsh.length >> 1;
  const rawEst =
    walsh.length % 2 === 1
      ? (walsh[mid] ?? 0)
      : ((walsh[mid - 1] ?? 0) + (walsh[mid] ?? 0)) * 0.5;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(rawEst.toFixed(decimals));
}

export const BUILTIN_TRTLLM_VESPA_FOUNDATIONDB_HUDI_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@TensorrtLlmInflightKvcacheVerdict',
      description:
        'Classify NVIDIA TensorRT-LLM in-flight batching KV-cache utilization %, evicted requests/min, and TTFT P99 latency ms.',
      fn: (args) => tensorrtLlmInflightKvcacheVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VespaProtonFeedBlockVerdict',
      description:
        'Classify Vespa.ai Proton memory used %, disk used %, and feed-blocked operations/min.',
      fn: (args) => vespaProtonFeedBlockVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FoundationdbRatekeeperTlogVerdict',
      description:
        'Classify FoundationDB storage server queue lag MB, TLog spill MB, and worst 5s MVCC Ratekeeper window age ms.',
      fn: (args) => foundationdbRatekeeperTlogVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ApacheHudiMorCompactionVerdict',
      description:
        'Classify Apache Hudi MOR pending compaction commits, delta-log amplification %, and RLI metadata lag commits.',
      fn: (args) => apacheHudiMorCompactionVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TensorrtLlmEnginePolicyVerdict',
      description:
        'Evaluate an NVIDIA TensorRT-LLM FP8/INT8 KV-cache, guaranteed_no_evict scheduler, chunked context, and LoRA cache isolation policy spec.',
      fn: (args) => tensorrtLlmEnginePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@VespaRankProtonPolicyVerdict',
      description:
        'Evaluate a Vespa.ai hybrid HNSW + BM25 tensor precision, Proton disk/memory feed-block limit, and tenant filter-first ANN policy spec.',
      fn: (args) => vespaRankProtonPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@FoundationdbQuorumTlogPolicyVerdict',
      description:
        'Evaluate a FoundationDB redundancy mode, Redwood engine, odd coordinator quorum, TLog reference-spill v2, and 5s MVCC Ratekeeper policy spec.',
      fn: (args) => foundationdbQuorumTlogPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@HodgesLehmannLocationValue',
      description:
        'Compute Hodges & Lehmann (1963) robust median-of-pairwise-Walsh-averages location estimator over a bounded numeric series or object field.',
      fn: (args) => hodgesLehmannLocationValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
