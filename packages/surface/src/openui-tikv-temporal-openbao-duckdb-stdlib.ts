/**
 * Horizon-72: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * TiKV Raftstore coprocessor & compaction verdicts, Temporal history shard & sticky
 * execution verdicts, OpenBao KMS auto-unseal & Transit KEK verdicts, DuckDB/MotherDuck
 * buffer spill verdicts, TiKV Raftstore policy verdicts, Temporal shard history policy
 * verdicts, OpenBao Transit seal policy verdicts, and Rousseeuw & Croux (1993, JASA)
 * Qn 50%-breakdown 82%-efficiency pairwise order-statistic scale estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_QN_SERIES_LEN = 256;
const ROUSSEEUW_CROUX_QN_CONSISTENCY = 2.21914;
const VALID_TEMPORAL_SHARDS = new Set([256, 512, 1024, 2048, 4096, 8192, 16384]);

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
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
    if (out.length >= MAX_QN_SERIES_LEN) break;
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

function parseKvPolicy(raw: unknown): Record<string, string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\r\n]/u.test(trimmed) || trimmed.length > 2048) return null;
  const lower = trimmed.toLowerCase();
  for (const bad of FORBIDDEN_PROPS) {
    if (lower.includes(bad)) return null;
  }
  const kv: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (!key || !val || FORBIDDEN_PROPS.has(key)) return null;
    kv[key] = val;
  }
  return kv;
}

export function tikvRaftstoreCoprocessorVerdictOpenUI(
  pendingCompactionGibRaw: unknown,
  coprocessorReadP99MsRaw: unknown = 0,
  unhibernatedHotRegionsCountRaw: unknown = 0,
): 'HEARTBEAT-STORM-OR-COMPACTION-STALL-RISK' | 'LARGE-REGION-OR-COPROCESSOR-SCAN-WATCH' | 'TIKV-RAFTSTORE-COPROCESSOR-BALANCED' {
  const compactGib = Math.max(0, toFiniteNumber(pendingCompactionGibRaw, 0));
  const copMs = Math.max(0, toFiniteNumber(coprocessorReadP99MsRaw, 0));
  const hotReg = Math.max(0, Math.trunc(toFiniteNumber(unhibernatedHotRegionsCountRaw, 0)));
  if (compactGib >= 192 || copMs >= 5000 || hotReg >= 64) {
    return 'HEARTBEAT-STORM-OR-COMPACTION-STALL-RISK';
  }
  if (compactGib >= 64 || copMs >= 800 || hotReg >= 16) {
    return 'LARGE-REGION-OR-COPROCESSOR-SCAN-WATCH';
  }
  return 'TIKV-RAFTSTORE-COPROCESSOR-BALANCED';
}

export function temporalHistoryShardStickyVerdictOpenUI(
  maxEventHistoryLenRaw: unknown,
  shardLockContentionPctRaw: unknown = 0,
  stickyCacheTimeoutRatePctRaw: unknown = 0,
): 'HISTORY-BLOB-LIMIT-OR-SHARD-LOCK-RISK' | 'EVENT-GROWTH-OR-STICKY-EVICTION-WATCH' | 'TEMPORAL-HISTORY-SHARDS-HEALTHY' {
  const events = Math.max(0, Math.trunc(toFiniteNumber(maxEventHistoryLenRaw, 0)));
  const lockPct = Math.max(0, Math.min(100, toFiniteNumber(shardLockContentionPctRaw, 0)));
  const stickyPct = Math.max(0, Math.min(100, toFiniteNumber(stickyCacheTimeoutRatePctRaw, 0)));
  if (events >= 35000 || lockPct >= 25 || stickyPct >= 15) {
    return 'HISTORY-BLOB-LIMIT-OR-SHARD-LOCK-RISK';
  }
  if (events >= 12000 || lockPct >= 8 || stickyPct >= 4) {
    return 'EVENT-GROWTH-OR-STICKY-EVICTION-WATCH';
  }
  return 'TEMPORAL-HISTORY-SHARDS-HEALTHY';
}

export function openbaoKmsAutounsealLeaseVerdictOpenUI(
  kekRotationAgeDaysRaw: unknown,
  expiringLeasesBacklogCountRaw: unknown = 0,
  auditSinkDropsCountRaw: unknown = 0,
): 'SEAL-DEGRADED-OR-AUDIT-DROP-RISK' | 'KEK-ROTATION-OR-LEASE-BURST-WATCH' | 'OPENBAO-KMS-TRANSIT-CLEAN' {
  const ageDays = Math.max(0, Math.trunc(toFiniteNumber(kekRotationAgeDaysRaw, 0)));
  const leases = Math.max(0, Math.trunc(toFiniteNumber(expiringLeasesBacklogCountRaw, 0)));
  const drops = Math.max(0, Math.trunc(toFiniteNumber(auditSinkDropsCountRaw, 0)));
  if (drops > 0 || ageDays >= 90 || leases >= 5000) {
    return 'SEAL-DEGRADED-OR-AUDIT-DROP-RISK';
  }
  if (ageDays >= 35 || leases >= 1000) {
    return 'KEK-ROTATION-OR-LEASE-BURST-WATCH';
  }
  return 'OPENBAO-KMS-TRANSIT-CLEAN';
}

export function duckdbSpillBufferVerdictOpenUI(
  bufferPoolUsedPctRaw: unknown,
  tempSpillGibRaw: unknown = 0,
  parquetHttpfsRetriesPerMinRaw: unknown = 0,
): 'OOM-EVICTION-OR-SPILL-THRASH-RISK' | 'SSD-TEMP-SPILL-OR-HTTPFS-WATCH' | 'DUCKDB-VECTORIZED-IN-MEMORY-FAST' {
  const bufPct = Math.max(0, Math.min(100, toFiniteNumber(bufferPoolUsedPctRaw, 0)));
  const spillGib = Math.max(0, toFiniteNumber(tempSpillGibRaw, 0));
  const retries = Math.max(0, Math.trunc(toFiniteNumber(parquetHttpfsRetriesPerMinRaw, 0)));
  if (bufPct >= 92 || spillGib >= 64 || retries >= 20) {
    return 'OOM-EVICTION-OR-SPILL-THRASH-RISK';
  }
  if (bufPct >= 75 || spillGib >= 8 || retries > 0) {
    return 'SSD-TEMP-SPILL-OR-HTTPFS-WATCH';
  }
  return 'DUCKDB-VECTORIZED-IN-MEMORY-FAST';
}

export function tikvRaftstoreSplitPolicyVerdictOpenUI(
  specRaw: unknown,
): 'TIKV-RAFTSTORE-HARDENED' | 'TIKV-LARGE-REGION-OR-COP-WATCH' | 'TIKV-HEARTBEAT-OR-STALL-RISK' | 'INVALID-TIKV-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-TIKV-SPEC';
  const splitMb = Number(kv['regionSplitSizeMb'] ?? NaN);
  const threads = Number(kv['raftStoreThreads'] ?? NaN);
  const hib = kv['hibernateRegions'];
  const copMs = Number(kv['coprocessorReadTimeoutMs'] ?? NaN);
  const stallGb = Number(kv['flowControlHardPendingCompactionGb'] ?? NaN);
  if (
    !Number.isInteger(splitMb) ||
    splitMb < 32 ||
    splitMb > 512 ||
    !Number.isInteger(threads) ||
    threads < 1 ||
    threads > 16 ||
    (hib !== 'true' && hib !== 'false') ||
    !Number.isInteger(copMs) ||
    copMs < 500 ||
    copMs > 60000 ||
    !Number.isInteger(stallGb) ||
    stallGb < 64 ||
    stallGb > 1024
  ) {
    return 'INVALID-TIKV-SPEC';
  }
  if (hib !== 'true' || threads < 2 || splitMb > 384 || copMs > 30000 || stallGb > 768) {
    return 'TIKV-HEARTBEAT-OR-STALL-RISK';
  }
  if (splitMb > 128 || copMs > 10000 || stallGb > 384) {
    return 'TIKV-LARGE-REGION-OR-COP-WATCH';
  }
  return 'TIKV-RAFTSTORE-HARDENED';
}

export function temporalShardHistoryPolicyVerdictOpenUI(
  specRaw: unknown,
): 'TEMPORAL-SHARD-HARDENED' | 'TEMPORAL-EVENT-CEILING-OR-STICKY-WATCH' | 'TEMPORAL-HISTORY-BLOB-OR-SHARD-RISK' | 'INVALID-TEMPORAL-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-TEMPORAL-SPEC';
  const shards = Number(kv['numHistoryShards'] ?? NaN);
  const maxEvents = Number(kv['maxHistoryEvents'] ?? NaN);
  const retDays = Number(kv['retentionDays'] ?? NaN);
  const stickySec = Number(kv['stickyScheduleToStartTimeoutSec'] ?? NaN);
  const cont = kv['continueAsNewEnforced'];
  if (
    !VALID_TEMPORAL_SHARDS.has(shards) ||
    !Number.isInteger(maxEvents) ||
    maxEvents < 1000 ||
    maxEvents > 50000 ||
    !Number.isInteger(retDays) ||
    retDays < 1 ||
    retDays > 365 ||
    !Number.isInteger(stickySec) ||
    stickySec < 1 ||
    stickySec > 120 ||
    (cont !== 'true' && cont !== 'false')
  ) {
    return 'INVALID-TEMPORAL-SPEC';
  }
  if (cont !== 'true' || shards < 1024 || maxEvents > 35000 || stickySec > 45) {
    return 'TEMPORAL-HISTORY-BLOB-OR-SHARD-RISK';
  }
  if (shards < 4096 || maxEvents > 15000 || retDays > 60 || stickySec > 10) {
    return 'TEMPORAL-EVENT-CEILING-OR-STICKY-WATCH';
  }
  return 'TEMPORAL-SHARD-HARDENED';
}

export function openbaoTransitSealPolicyVerdictOpenUI(
  specRaw: unknown,
): 'OPENBAO-KMS-HARDENED' | 'OPENBAO-TRANSIT-SEAL-OR-LEASE-WATCH' | 'OPENBAO-SHAMIR-OR-FAILOPEN-RISK' | 'INVALID-OPENBAO-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-OPENBAO-SPEC';
  const seal = kv['sealMode'] ?? '';
  const rotDays = Number(kv['keyRotationDays'] ?? NaN);
  const ttlH = Number(kv['maxLeaseTtlHours'] ?? NaN);
  const pinned = kv['minDecryptionVersionPinned'];
  const audit = kv['auditDeviceFailClosed'];
  if (
    !['kms-hsm', 'transit', 'shamir'].includes(seal) ||
    !Number.isInteger(rotDays) ||
    rotDays < 7 ||
    rotDays > 365 ||
    !Number.isInteger(ttlH) ||
    ttlH < 1 ||
    ttlH > 720 ||
    (pinned !== 'true' && pinned !== 'false') ||
    (audit !== 'true' && audit !== 'false')
  ) {
    return 'INVALID-OPENBAO-SPEC';
  }
  if (seal === 'shamir' || pinned !== 'true' || audit !== 'true' || rotDays > 180 || ttlH > 168) {
    return 'OPENBAO-SHAMIR-OR-FAILOPEN-RISK';
  }
  if (seal === 'transit' || rotDays > 45 || ttlH > 24) {
    return 'OPENBAO-TRANSIT-SEAL-OR-LEASE-WATCH';
  }
  return 'OPENBAO-KMS-HARDENED';
}

/**
 * Rousseeuw & Croux (1993, JASA, 88(424), 1273-1283) Qn = 2.21914 * {|x_i - x_j| : i < j}_{(k)},
 * where h = floor(n / 2) + 1 and k = h * (h - 1) / 2 (1-indexed), achieving 50% breakdown point
 * and 82.3% asymptotic Gaussian efficiency without requiring symmetry.
 */
export function rousseeuwCrouxQnScaleValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const xs = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  const n = xs.length;
  if (n <= 1) return 0;
  const pairDiffs: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const xi = xs[i] ?? 0;
    for (let j = i + 1; j < n; j += 1) {
      pairDiffs.push(Math.abs(xi - (xs[j] ?? 0)));
    }
  }
  if (pairDiffs.length === 0) return 0;
  pairDiffs.sort((a, b) => a - b);
  const h = Math.floor(n / 2) + 1;
  const kOneBased = Math.max(1, Math.min(pairDiffs.length, (h * (h - 1)) / 2));
  const kthDiff = pairDiffs[kOneBased - 1] ?? 0;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const factor = 10 ** dec;
  return Math.round(ROUSSEEUW_CROUX_QN_CONSISTENCY * kthDiff * factor) / factor;
}

export const BUILTIN_TIKV_TEMPORAL_OPENBAO_DUCKDB_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@TikvRaftstoreCoprocessorVerdict',
      description:
        'Classify TiKV Raftstore pending compaction GiB, coprocessor p99 read latency, and unhibernated hot regions.',
      fn: (args) =>
        tikvRaftstoreCoprocessorVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TemporalHistoryShardStickyVerdict',
      description:
        'Classify Temporal workflow max event history length, shard lock contention %, and sticky cache timeout %.',
      fn: (args) =>
        temporalHistoryShardStickyVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OpenbaoKmsAutounsealLeaseVerdict',
      description:
        'Classify OpenBao Transit KEK rotation age days, expiring lease backlog count, and audit sink drop count.',
      fn: (args) =>
        openbaoKmsAutounsealLeaseVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DuckdbSpillBufferVerdict',
      description:
        'Classify DuckDB / MotherDuck buffer-pool utilization %, out-of-core temporary spill GiB, and Parquet HTTPFS retries/min.',
      fn: (args) => duckdbSpillBufferVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TikvRaftstoreSplitPolicyVerdict',
      description:
        'Evaluate a TiKV Raftstore region-split, hibernate-regions, and coprocessor policy spec.',
      fn: (args) => tikvRaftstoreSplitPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TemporalShardHistoryPolicyVerdict',
      description:
        'Evaluate a Temporal Server history shard count, continue-as-new ceiling, and sticky execution policy spec.',
      fn: (args) => temporalShardHistoryPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@OpenbaoTransitSealPolicyVerdict',
      description:
        'Evaluate an OpenBao KMS/HSM auto-unseal, Transit KEK rotation, and fail-closed audit policy spec.',
      fn: (args) => openbaoTransitSealPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@RousseeuwCrouxQnScaleValue',
      description:
        'Compute Rousseeuw & Croux (1993) Qn 50%-breakdown pairwise order-statistic scale estimator over a bounded numeric series or object field.',
      fn: (args) => rousseeuwCrouxQnScaleValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
