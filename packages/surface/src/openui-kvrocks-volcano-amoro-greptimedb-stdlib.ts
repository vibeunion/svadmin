/**
 * Horizon-86: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Apache Kvrocks 2.11+ RocksDB L0 compaction & WAL PSYNC lag verdicts,
 * CNCF Volcano v1.11+ PodGroup gang-scheduling & HyperNode network-topology verdicts,
 * Apache Amoro 0.9+ layered self-optimizing & dangling delete-file verdicts,
 * GreptimeDB 0.12+ Mito2 write-buffer & Puffin index cache verdicts,
 * Kvrocks / Volcano / Amoro policy spec verdicts, and
 * Frank R. Hampel (1974, JASA 69(346):383-393) / Andrews et al. (1972, Princeton 17A) /
 * Huber (1981) & Hampel, Ronchetti, Rousseeuw & Stahel (1986, Robust Statistics)
 * 50%-breakdown-point, 97.73%-Gaussian-efficiency Three-Part Redescending M-Estimator
 * of Location with canonical 17A breakpoints (a=1.7, b=3.4, c=8.5) and finite rejection
 * point r* = 8.5 (@HampelRedescendingLocationValue — 565 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_HAMPEL_SERIES_LEN = 256;
const MAX_HAMPEL_IRLS_STEPS = 32;

export const HAMPEL_17A_BREAKPOINT_A = 1.7;
export const HAMPEL_17A_BREAKPOINT_B = 3.4;
export const HAMPEL_17A_REJECTION_POINT_C = 8.5;
export const HAMPEL_MAD_GAUSSIAN_CONSISTENCY = 1.48260222;
export const HAMPEL_17A_BREAKDOWN_POINT = 0.5;
export const HAMPEL_17A_GAUSSIAN_EFFICIENCY = 0.9773;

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
    if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(k) || !v) return null;
    map[k] = v;
  }
  return map;
}

function extractBoundedScalarSeries(
  rows: unknown,
  fieldRaw?: unknown,
): number[] {
  if (!Array.isArray(rows)) return [];
  const field =
    typeof fieldRaw === 'string' && fieldRaw.trim().length > 0
      ? fieldRaw.trim()
      : null;
  if (field && FORBIDDEN_PROPS.has(field)) {
    return [];
  }
  const series: number[] = [];
  for (const entry of rows) {
    if (series.length >= MAX_HAMPEL_SERIES_LEN) break;
    if (field) {
      if (
        entry &&
        typeof entry === 'object' &&
        Object.prototype.hasOwnProperty.call(entry, field)
      ) {
        const val = toFiniteNumber(
          (entry as Record<string, unknown>)[field],
          NaN,
        );
        if (Number.isFinite(val)) {
          series.push(val);
        }
      }
    } else {
      const val = toFiniteNumber(entry, NaN);
      if (Number.isFinite(val)) {
        series.push(val);
      }
    }
  }
  return series;
}

function sortedMedian(sorted: readonly number[]): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  if (n % 2 === 1) return sorted[mid] ?? 0;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export function kvrocksRocksdbCompactionWalVerdictOpenUI(
  l0CountRaw: unknown,
  pendingGiBRaw: unknown,
  walLagPctRaw: unknown,
): string {
  const l0Count = toFiniteNumber(l0CountRaw, 0);
  const pendingGiB = toFiniteNumber(pendingGiBRaw, 0);
  const walLagPct = toFiniteNumber(walLagPctRaw, 0);
  if (l0Count >= 40 || pendingGiB >= 64 || walLagPct >= 85) {
    return 'L0-WRITE-STOP-OR-WAL-FULL-RESYNC-STORM-RISK';
  }
  if (l0Count >= 20 || pendingGiB >= 16 || walLagPct >= 50) {
    return 'L0-SLOWDOWN-OR-SLOT-MIGRATE-THROTTLE-WATCH';
  }
  return 'ROCKSDB-L0-BOUNDED-WAL-PSYNC-HEALTHY';
}

export function volcanoGangHypernodeTopologyVerdictOpenUI(
  inqueueSecRaw: unknown,
  tierSpillPctRaw: unknown,
  preemptionsRaw: unknown,
): string {
  const inqueueSec = toFiniteNumber(inqueueSecRaw, 0);
  const tierSpillPct = toFiniteNumber(tierSpillPctRaw, 0);
  const preemptions = toFiniteNumber(preemptionsRaw, 0);
  if (inqueueSec >= 600 || tierSpillPct >= 40 || preemptions >= 6) {
    return 'GANG-DEADLOCK-OR-PREEMPTION-THRASH-RISK';
  }
  if (inqueueSec >= 120 || tierSpillPct > 0 || preemptions >= 1) {
    return 'INQUEUE-WAIT-OR-SOFT-CROSS-TIER-SPILL-WATCH';
  }
  return 'GANG-QUORUM-HARD-HYPERNODE-BINPACK-HEALTHY';
}

export function amoroSelfOptimizingDeleteLagVerdictOpenUI(
  smallFilesRaw: unknown,
  danglingDeletePctRaw: unknown,
  failuresRaw: unknown,
): string {
  const smallFiles = toFiniteNumber(smallFilesRaw, 0);
  const danglingDeletePct = toFiniteNumber(danglingDeletePctRaw, 0);
  const failures = toFiniteNumber(failuresRaw, 0);
  if (smallFiles >= 100 || danglingDeletePct >= 30 || failures >= 4) {
    return 'DANGLING-POSITION-DELETE-OR-OPTIMIZER-HALT-RISK';
  }
  if (smallFiles >= 16 || danglingDeletePct >= 10 || failures >= 1) {
    return 'PENDING-EQUALITY-DELETE-OR-QUOTA-QUEUE-WATCH';
  }
  return 'LAYERED-MINOR-MAJOR-FULL-OPTIMIZING-HEALTHY';
}

export function greptimedbMito2PuffinCacheVerdictOpenUI(
  writeBufPctRaw: unknown,
  puffinMissPctRaw: unknown,
  pendingWindowsRaw: unknown,
): string {
  const writeBufPct = toFiniteNumber(writeBufPctRaw, 0);
  const puffinMissPct = toFiniteNumber(puffinMissPctRaw, 0);
  const pendingWindows = toFiniteNumber(pendingWindowsRaw, 0);
  if (writeBufPct >= 85 || puffinMissPct >= 45 || pendingWindows >= 24) {
    return 'WRITE-BUFFER-REJECT-OR-PUFFIN-CACHE-THRASH-RISK';
  }
  if (writeBufPct >= 60 || puffinMissPct >= 18 || pendingWindows >= 8) {
    return 'ASYNC-INDEX-STAGING-OR-WRITE-BUFFER-WATCH';
  }
  return 'MITO2-TWCS-PUFFIN-CACHE-HEALTHY';
}

export function kvrocksRocksdbMigratePolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-KVROCKS-POLICY';
  const rate = Number(kv['migrateBatchRateLimitMb']);
  const l0Slow = Number(kv['level0SlowdownWritesTrigger']);
  const l0Stop = Number(kv['level0StopWritesTrigger']);
  const walTtl = Number(kv['walTtlSeconds']);
  const walMb = Number(kv['walSizeLimitMb']);
  const blob = kv['enableBlobFiles'];
  const dep = kv['deprecatedMigrateSpeedUsed'];
  if (
    !Number.isInteger(rate) ||
    rate < 1 ||
    rate > 512 ||
    !Number.isInteger(l0Slow) ||
    l0Slow < 4 ||
    !Number.isInteger(l0Stop) ||
    l0Stop <= l0Slow ||
    !Number.isInteger(walTtl) ||
    !Number.isInteger(walMb) ||
    (blob !== 'true' && blob !== 'false') ||
    (dep !== 'true' && dep !== 'false')
  ) {
    return 'INVALID-KVROCKS-POLICY';
  }
  if (dep === 'true' || rate > 128 || l0Stop <= 16 || walTtl < 3600 || walMb < 4096) {
    return 'KVROCKS-L0-STALL-OR-WAL-RESYNC-RISK';
  }
  if (rate > 32 || blob !== 'true' || walTtl < 10800 || walMb <= 16384) {
    return 'KVROCKS-MIGRATE-OR-WAL-WATCH';
  }
  return 'KVROCKS-ROCKSDB-HARDENED';
}

export function volcanoHypernodeQueuePolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-VOLCANO-POLICY';
  const plugin = kv['queuePluginMode'] ?? '';
  const topo = kv['networkTopologyMode'] ?? '';
  const tier = Number(kv['highestTierAllowed']);
  const ordered = kv['guaranteeDeservedCapabilityOrdered'];
  const reclaim = kv['nonInterruptibleReclaimProtected'];
  const binpack = kv['binpackWithTopologyEnabled'];
  if (
    !['capacity', 'proportion'].includes(plugin) ||
    !['hard', 'soft', 'disabled'].includes(topo) ||
    !Number.isInteger(tier) ||
    tier < 1 ||
    tier > 8 ||
    ![ordered, reclaim, binpack].every((b) => b === 'true' || b === 'false')
  ) {
    return 'INVALID-VOLCANO-POLICY';
  }
  if (ordered !== 'true' || topo === 'disabled' || tier >= 4 || binpack !== 'true') {
    return 'VOLCANO-DEADLOCK-OR-THRASH-RISK';
  }
  if (topo === 'soft' || tier >= 2 || reclaim !== 'true') {
    return 'VOLCANO-SOFT-TIER-OR-RECLAIM-WATCH';
  }
  return 'VOLCANO-HYPERNODE-HARDENED';
}

export function amoroSelfOptimizingQuotaPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-AMORO-POLICY';
  const full = kv['fullOptimizingScheduleMode'] ?? '';
  const minor = Number(kv['minorTriggerSmallFileCount']);
  const keepH = Number(kv['snapshotKeepHours']);
  const retries = Number(kv['optimizerFailoverMaxRetries']);
  const extDis = kv['externalConcurrentCompactorDisabled'];
  if (
    !['daily-offpeak', 'weekly', 'disabled-dangling-deletes'].includes(full) ||
    !Number.isInteger(minor) ||
    minor < 4 ||
    !Number.isInteger(keepH) ||
    keepH < 1 ||
    !Number.isInteger(retries) ||
    retries < 1 ||
    (extDis !== 'true' && extDis !== 'false')
  ) {
    return 'INVALID-AMORO-POLICY';
  }
  if (
    full === 'disabled-dangling-deletes' ||
    extDis !== 'true' ||
    keepH < 12 ||
    minor >= 80 ||
    retries < 2
  ) {
    return 'AMORO-DANGLING-DELETE-OR-OCC-RISK';
  }
  if (full === 'weekly' || minor > 24 || keepH < 48) {
    return 'AMORO-WEEKLY-FULL-OR-TRIGGER-WATCH';
  }
  return 'AMORO-SELF-OPTIMIZING-HARDENED';
}

/**
 * Evaluates Hampel's (1974, JASA 69:383) / Andrews et al. (1972) 17A three-part
 * redescending IRLS weight w(u) = psi_{a,b,c}(u) / u with canonical (1.7, 3.4, 8.5).
 */
export function evaluateHampel17ARedescendingWeight(
  uRaw: number,
  a = HAMPEL_17A_BREAKPOINT_A,
  b = HAMPEL_17A_BREAKPOINT_B,
  c = HAMPEL_17A_REJECTION_POINT_C,
): number {
  const absU = Math.abs(uRaw);
  if (absU <= a) return 1;
  if (absU <= b) return a / absU;
  if (absU < c) return (a * (c - absU)) / (absU * (c - b));
  return 0;
}

/**
 * Hampel (1974, JASA 69(346):383-393) / Andrews et al. (1972, 17A) / Huber (1981)
 * MAD-standardized Three-Part Redescending M-Estimator of Location.
 * - Initialized at sample median (50% breakdown point) with fixed scale s = 1.48260222 * MAD
 * - Finite rejection point r* = c = 8.5 completely zeroes extreme gross outlier clusters
 * - 97.73% Gaussian asymptotic efficiency
 */
export function hampelRedescendingLocationValueOpenUI(
  rowsRaw: unknown,
  fieldOrDecimalsRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const hasField = typeof fieldOrDecimalsRaw === 'string';
  const xs = extractBoundedScalarSeries(
    rowsRaw,
    hasField ? fieldOrDecimalsRaw : undefined,
  );
  const n = xs.length;
  if (n === 0) return 0;

  const decInput = hasField ? decimalsRaw : fieldOrDecimalsRaw;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decInput, 4))));

  if (n === 1) {
    return Number((xs[0] ?? 0).toFixed(dec));
  }

  const sorted = [...xs].sort((p, q) => p - q);
  const med = sortedMedian(sorted);
  const absDevs = xs.map((x) => Math.abs(x - med)).sort((p, q) => p - q);
  const mad = sortedMedian(absDevs);
  const scale = HAMPEL_MAD_GAUSSIAN_CONSISTENCY * mad;

  if (scale <= 1e-12) {
    return Number(med.toFixed(dec));
  }

  let mu = med;
  for (let step = 0; step < MAX_HAMPEL_IRLS_STEPS; step += 1) {
    let weightedSum = 0;
    let weightTotal = 0;
    for (const x of xs) {
      const u = (x - mu) / scale;
      const w = evaluateHampel17ARedescendingWeight(u);
      weightedSum += w * x;
      weightTotal += w;
    }
    if (weightTotal <= 1e-12) {
      mu = med;
      break;
    }
    const nextMu = weightedSum / weightTotal;
    if (Math.abs(nextMu - mu) / scale < 1e-9) {
      mu = nextMu;
      break;
    }
    mu = nextMu;
  }

  const rounded = Number(mu.toFixed(dec));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const BUILTIN_KVROCKS_VOLCANO_AMORO_GREPTIMEDB_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@KvrocksRocksdbCompactionWalVerdict',
      description:
        'Classifies Apache Kvrocks 2.11+ RocksDB Level-0 SST count, pending compaction GiB & WAL sequence lag % into L0-WRITE-STOP-OR-WAL-FULL-RESYNC-STORM-RISK | L0-SLOWDOWN-OR-SLOT-MIGRATE-THROTTLE-WATCH | ROCKSDB-L0-BOUNDED-WAL-PSYNC-HEALTHY.',
      fn: (args) => kvrocksRocksdbCompactionWalVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VolcanoGangHypernodeTopologyVerdict',
      description:
        'Classifies CNCF Volcano v1.11+ PodGroup Inqueue wait seconds, HyperNode cross-spine tier spill % & hourly preemption evictions into GANG-DEADLOCK-OR-PREEMPTION-THRASH-RISK | INQUEUE-WAIT-OR-SOFT-CROSS-TIER-SPILL-WATCH | GANG-QUORUM-HARD-HYPERNODE-BINPACK-HEALTHY.',
      fn: (args) => volcanoGangHypernodeTopologyVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@AmoroSelfOptimizingDeleteLagVerdict',
      description:
        'Classifies Apache Amoro 0.9+ small fragment file count, dangling position-delete ratio % & consecutive optimizer failures into DANGLING-POSITION-DELETE-OR-OPTIMIZER-HALT-RISK | PENDING-EQUALITY-DELETE-OR-QUOTA-QUEUE-WATCH | LAYERED-MINOR-MAJOR-FULL-OPTIMIZING-HEALTHY.',
      fn: (args) => amoroSelfOptimizingDeleteLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@GreptimedbMito2PuffinCacheVerdict',
      description:
        'Classifies GreptimeDB 0.12+ Mito2 write-buffer usage %, Puffin index cache miss % & TWCS pending compaction windows into WRITE-BUFFER-REJECT-OR-PUFFIN-CACHE-THRASH-RISK | ASYNC-INDEX-STAGING-OR-WRITE-BUFFER-WATCH | MITO2-TWCS-PUFFIN-CACHE-HEALTHY.',
      fn: (args) => greptimedbMito2PuffinCacheVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KvrocksRocksdbMigratePolicyVerdict',
      description:
        'Audits an Apache Kvrocks RocksDB policy spec for non-zero migrate-batch-rate-limit-mb, L0 slowdown/stop ordering, BlobDB & >=3h WAL PSYNC retention.',
      fn: (args) => kvrocksRocksdbMigratePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@VolcanoHypernodeQueuePolicyVerdict',
      description:
        'Audits a CNCF Volcano PodGroup & HyperNode queue policy spec for ordered guarantee<=deserved<=capability quotas, hard leaf-tier topology & binpack co-scheduling.',
      fn: (args) => volcanoHypernodeQueuePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@AmoroSelfOptimizingQuotaPolicyVerdict',
      description:
        'Audits an Apache Amoro self-optimizing lakehouse policy spec for active full position-delete rewrites, single-compactor OCC exclusivity & >=48h Flink snapshot retention.',
      fn: (args) => amoroSelfOptimizingQuotaPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@HampelRedescendingLocationValue',
      description:
        'Computes prototype-safe Hampel (1974, JASA 69:383) / Andrews et al. (1972, 17A) MAD-standardized Three-Part Redescending M-Estimator of Location (a=1.7, b=3.4, c=8.5; 50% breakdown, 97.73% Gaussian efficiency, exact zero weight beyond c=8.5) over bounded (n <= 256) numeric or record arrays.',
      fn: (args) => hampelRedescendingLocationValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
