/**
 * Horizon-87: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Apache Cassandra 5.0+ SAI SSTable fan-out, UCS compaction & tombstone verdicts,
 * CNCF KubeVirt v1.5+ live-migration memory dirty-rate & NUMA convergence verdicts,
 * Apache Druid 32+ MSQ shuffle, Dart off-heap merge-buffer & segment handoff verdicts,
 * QuestDB 8.2+ Cairo WAL sequencer, uncommitted rows & O3 partition split verdicts,
 * Cassandra / KubeVirt / Druid policy spec verdicts, and
 * Peter J. Rousseeuw & Christophe Croux (1993, JASA 88(424):1273-1283) /
 * Croux & Rousseeuw (1992, CompStat Vol. 1:411-428) 50%-breakdown-point,
 * 82.27%-Gaussian-efficiency Pairwise-Difference Order-Statistic Scale Estimator Q_n
 * with exact R robustbase::Qn finite-sample bias-correction factors d_n
 * (@RousseeuwCrouxFiniteSampleQnScaleValue — 573 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_QN_SERIES_LEN = 256;

export const ROUSSEEUW_CROUX_QN_GAUSSIAN_CONSISTENCY = 2.219144465985076;
export const ROUSSEEUW_CROUX_QN_BREAKDOWN_POINT = 0.5;
export const ROUSSEEUW_CROUX_QN_GAUSSIAN_EFFICIENCY = 0.8227;
export const ROUSSEEUW_CROUX_QN_GROSS_ERROR_SENSITIVITY = 2.069;

const EXACT_QN_FINITE_SAMPLE_FACTORS_N2_TO_12: readonly number[] = [
  0.399356, // n = 2
  0.99365,  // n = 3
  0.51321,  // n = 4
  0.84401,  // n = 5
  0.6122,   // n = 6
  0.85877,  // n = 7
  0.66993,  // n = 8
  0.87344,  // n = 9
  0.72014,  // n = 10
  0.88906,  // n = 11
  0.75743,  // n = 12
];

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
    if (!k || !v || FORBIDDEN_PROPS.has(k)) return null;
    map[k] = v;
  }
  return map;
}

function extractBoundedScalarSeries(
  rowsRaw: unknown,
  fieldRaw?: string,
): number[] {
  if (!Array.isArray(rowsRaw) || rowsRaw.length === 0) return [];
  const field = typeof fieldRaw === 'string' ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_PROPS.has(field)) return [];

  const values: number[] = [];
  const limit = Math.min(rowsRaw.length, MAX_QN_SERIES_LEN);
  for (let i = 0; i < limit; i += 1) {
    const item = rowsRaw[i];
    let candidate: unknown = item;
    if (field) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      if (!Object.prototype.hasOwnProperty.call(item, field)) continue;
      candidate = (item as Record<string, unknown>)[field];
    }
    const num = typeof candidate === 'number' ? candidate : Number(candidate);
    if (Number.isFinite(num)) {
      values.push(num);
    }
  }
  return values;
}

export function cassandraSaiUcsTombstoneVerdictOpenUI(
  saiIndexesRaw: unknown,
  tombstonesRaw: unknown,
  pendingUcsRaw: unknown,
): string {
  const saiIndexes = Math.max(0, toFiniteNumber(saiIndexesRaw, 0));
  const tombstones = Math.max(0, toFiniteNumber(tombstonesRaw, 0));
  const pendingUcs = Math.max(0, toFiniteNumber(pendingUcsRaw, 0));
  if (saiIndexes >= 64 || tombstones >= 50000 || pendingUcs >= 32) {
    return 'TOMBSTONE-OVERWHELMING-OR-RESURRECTION-RISK';
  }
  if (saiIndexes >= 24 || tombstones >= 1000 || pendingUcs >= 8) {
    return 'SAI-SSTABLE-FANOUT-OR-UCS-SHARD-WATCH';
  }
  return 'SAI-UCS-BTI-TOMBSTONE-BOUNDED-HEALTHY';
}

export function kubevirtLiveMigrationDirtyRateVerdictOpenUI(
  dirtyRateRaw: unknown,
  throughputRaw: unknown,
  migrations24hRaw: unknown,
): string {
  const dirtyRate = Math.max(0, toFiniteNumber(dirtyRateRaw, 0));
  const throughput = Math.max(0, toFiniteNumber(throughputRaw, 0));
  const migrations24h = Math.max(0, toFiniteNumber(migrations24hRaw, 0));
  if (
    (throughput > 0 && dirtyRate >= throughput) ||
    migrations24h > 12 ||
    (dirtyRate > 0 && throughput <= 0)
  ) {
    return 'DIRTY-RATE-DIVERGENCE-OR-EXCESSIVE-MIGRATIONS-RISK';
  }
  if ((throughput > 0 && dirtyRate >= 0.7 * throughput) || migrations24h >= 5) {
    return 'AUTOCONVERGE-THROTTLE-OR-BANDWIDTH-WATCH';
  }
  return 'PRECOPY-CONVERGING-NUMA-PINNED-HEALTHY';
}

export function druidMsqDartSegmentCacheVerdictOpenUI(
  mergeBufferPctRaw: unknown,
  handoffLagSecRaw: unknown,
  pendingBucketsRaw: unknown,
): string {
  const mergeBufferPct = Math.max(0, toFiniteNumber(mergeBufferPctRaw, 0));
  const handoffLagSec = Math.max(0, toFiniteNumber(handoffLagSecRaw, 0));
  const pendingBuckets = Math.max(0, toFiniteNumber(pendingBucketsRaw, 0));
  if (mergeBufferPct >= 90 || handoffLagSec >= 300 || pendingBuckets >= 4500) {
    return 'DART-MERGE-DEADLOCK-OR-PARSE-DROP-RISK';
  }
  if (mergeBufferPct >= 70 || handoffLagSec >= 90 || pendingBuckets >= 1500) {
    return 'SHUFFLE-SPILL-OR-SEGMENT-HANDOFF-WATCH';
  }
  return 'MSQ-DURABLE-DART-MERGE-BUFFERS-HEALTHY';
}

export function questdbWalSequencerO3CommitVerdictOpenUI(
  uncommittedRowsRaw: unknown,
  o3SplitsPerHourRaw: unknown,
  walLagMsRaw: unknown,
): string {
  const uncommittedRows = Math.max(0, toFiniteNumber(uncommittedRowsRaw, 0));
  const o3SplitsPerHour = Math.max(0, toFiniteNumber(o3SplitsPerHourRaw, 0));
  const walLagMs = Math.max(0, toFiniteNumber(walLagMsRaw, 0));
  if (uncommittedRows >= 450000 || o3SplitsPerHour >= 18 || walLagMs >= 5000) {
    return 'WAL-SUSPENDED-OOM-OR-SEQUENCER-LAG-RISK';
  }
  if (uncommittedRows >= 200000 || o3SplitsPerHour >= 6 || walLagMs >= 1000) {
    return 'UNCOMMITTED-ROWS-OR-O3-SPLIT-WATCH';
  }
  return 'WAL-SEQUENCER-O3-PARQUET-TIER-HEALTHY';
}

export function cassandraSaiUcsCompactionPolicyVerdictOpenUI(specRaw: unknown): string {
  const map = parseSafeDirectives(specRaw);
  if (!map || !map['keyspaceTableProfile']) return 'INVALID-CASSANDRA-POLICY-SPEC';
  const lambda = toFiniteNumber(map['sstableGrowthLambda'], 0.333);
  const saiWarn = toFiniteNumber(map['saiIndexesPerQueryWarnThreshold'], 32);
  const saiFail = toFiniteNumber(map['saiIndexesPerQueryFailThreshold'], 128);
  const tombWarn = toFiniteNumber(map['tombstoneWarnThreshold'], 1000);
  const tombFail = toFiniteNumber(map['tombstoneFailureThreshold'], 100000);
  const hintPersist = map['hintWindowPersistentEnabled'] !== 'false';
  const unsafeAgg = map['unsafeAggressiveSstableExpiration'] === 'true';
  const fmt = map['sstableFormat'] ?? 'bti';

  if (
    lambda < 0 ||
    lambda > 1 ||
    saiWarn <= 0 ||
    saiFail <= saiWarn ||
    tombWarn <= 0 ||
    tombFail <= tombWarn ||
    unsafeAgg ||
    !hintPersist
  ) {
    return 'CASSANDRA-TOMBSTONE-OR-RESURRECTION-RISK';
  }
  if (lambda < 0.1 || fmt !== 'bti' || saiFail > 256 || tombFail > 200000) {
    return 'CASSANDRA-UCS-OR-SAI-WATCH';
  }
  return 'CASSANDRA-5-SAI-UCS-HARDENED';
}

export function kubevirtLiveMigrationNumaPolicyVerdictOpenUI(specRaw: unknown): string {
  const map = parseSafeDirectives(specRaw);
  if (!map || !map['migrationPolicyProfile']) return 'INVALID-KUBEVIRT-POLICY-SPEC';
  const postCopy = map['allowPostCopy'] === 'true';
  const uffd = map['unprivilegedUserfaultfdEnabled'] === 'true';
  const numa = map['numaGuestMappingPassthrough'] === 'true';
  const dedCpu = map['dedicatedCpuPlacement'] === 'true';
  const huge = map['hugepagesPageSize'] ?? 'none';
  const net = map['podNetworkBinding'] ?? 'masquerade';
  const disableTls = map['disableMigrationTls'] === 'true';
  const bw = toFiniteNumber(map['bandwidthPerMigrationMiB'], 0);

  if (
    net === 'bridge' ||
    disableTls ||
    (postCopy && !uffd) ||
    (numa && (!dedCpu || (huge !== '2Mi' && huge !== '1Gi')))
  ) {
    return 'KUBEVIRT-MIGRATION-BLOCKER-OR-TLS-RISK';
  }
  if (bw <= 0 || postCopy) {
    return 'KUBEVIRT-BANDWIDTH-OR-POSTCOPY-WATCH';
  }
  return 'KUBEVIRT-MIGRATION-NUMA-HARDENED';
}

export function druidMsqDartHandoffPolicyVerdictOpenUI(specRaw: unknown): string {
  const map = parseSafeDirectives(specRaw);
  if (!map || !map['datasourceEngineProfile']) return 'INVALID-DRUID-POLICY-SPEC';
  const maxTasks = toFiniteNumber(map['msqMaxNumTasks'], 2);
  const durable = map['durableShuffleStorage'] === 'true';
  const ft = map['faultTolerance'] === 'true';
  const cleaner = map['intermediateStorageCleanerEnabled'] === 'true';
  const ctrlQ = toFiniteNumber(map['dartControllerConcurrentQueries'], 4);
  const workerQ = toFiniteNumber(map['dartWorkerConcurrentQueries'], 4);
  const mergeBuf = toFiniteNumber(map['historicalMergeBuffers'], 8);
  const maxParse = toFiniteNumber(map['maxParseExceptions'], 0);

  if (
    maxTasks < 2 ||
    maxParse < 0 ||
    (ft && !durable) ||
    workerQ < ctrlQ ||
    mergeBuf < workerQ
  ) {
    return 'DRUID-DART-DEADLOCK-OR-PARSE-DROP-RISK';
  }
  if ((durable && !cleaner) || maxParse > 0) {
    return 'DRUID-SHUFFLE-CLEANER-OR-BUFFER-WATCH';
  }
  return 'DRUID-MSQ-DART-HARDENED';
}

/**
 * Exact finite-sample bias-correction factor d_n for Rousseeuw & Croux's (1993) Q_n,
 * matching Croux & Rousseeuw (1992, CompStat Vol. 1:411-428) and R `robustbase::Qn`.
 */
export function evaluateRousseeuwCrouxQnFiniteSampleFactor(nRaw: number): number {
  const n = Math.trunc(nRaw);
  if (n < 2) return 0;
  if (n <= 12) {
    return EXACT_QN_FINITE_SAMPLE_FACTORS_N2_TO_12[n - 2] ?? 1;
  }
  const invN = 1 / n;
  if (n % 2 === 1) {
    return 1 / (1 + invN * (1.60188 + invN * (-2.1284 - 5.172 * invN)));
  }
  return (
    1 /
    (1 +
      invN *
        (3.67561 + invN * (1.9654 + invN * (6.987 - 77 * invN))))
  );
}

/**
 * Rousseeuw & Croux (1993, JASA 88(424):1273-1283) / Croux & Rousseeuw (1992)
 * Pairwise-Difference Order-Statistic Scale Estimator Q_n:
 * - h = floor(n / 2) + 1, k = h * (h - 1) / 2 (1-based order statistic of |x_i - x_j|, i < j)
 * - c = 1 / (sqrt(2) * Phi^{-1}(5/8)) = 2.219144465985076
 * - Q_n = d_n * c * d_(k)
 * - 50% breakdown point, 82.27% Gaussian asymptotic efficiency (vs 36.74% MAD_n & 58.23% S_n),
 *   location-free (valid on asymmetric distributions without centering).
 */
export function rousseeuwCrouxFiniteSampleQnScaleValueOpenUI(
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
  if (n <= 1) return 0;

  const decInput = hasField ? decimalsRaw : fieldOrDecimalsRaw;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decInput, 4))));

  const h = Math.floor(n / 2) + 1;
  const kOneBased = (h * (h - 1)) / 2;
  const diffs: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const xi = xs[i] ?? 0;
    for (let j = i + 1; j < n; j += 1) {
      diffs.push(Math.abs(xi - (xs[j] ?? 0)));
    }
  }
  diffs.sort((a, b) => a - b);

  const kthDiff = diffs[kOneBased - 1] ?? 0;
  if (kthDiff <= 0) return 0;

  const dn = evaluateRousseeuwCrouxQnFiniteSampleFactor(n);
  const qn = dn * ROUSSEEUW_CROUX_QN_GAUSSIAN_CONSISTENCY * kthDiff;
  const rounded = Number(qn.toFixed(dec));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const BUILTIN_CASSANDRA_KUBEVIRT_DRUID_QUESTDB_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@CassandraSaiUcsTombstoneVerdict',
      description:
        'Classifies Apache Cassandra 5.0+ SAI queried SSTable index count, max tombstones scanned per query & pending UCS tasks into TOMBSTONE-OVERWHELMING-OR-RESURRECTION-RISK | SAI-SSTABLE-FANOUT-OR-UCS-SHARD-WATCH | SAI-UCS-BTI-TOMBSTONE-BOUNDED-HEALTHY.',
      fn: (args) => cassandraSaiUcsTombstoneVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KubevirtLiveMigrationDirtyRateVerdict',
      description:
        'Classifies CNCF KubeVirt v1.5+ memory dirty-rate MiB/s, migration throughput MiB/s & 24h migration count into DIRTY-RATE-DIVERGENCE-OR-EXCESSIVE-MIGRATIONS-RISK | AUTOCONVERGE-THROTTLE-OR-BANDWIDTH-WATCH | PRECOPY-CONVERGING-NUMA-PINNED-HEALTHY.',
      fn: (args) => kubevirtLiveMigrationDirtyRateVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DruidMsqDartSegmentCacheVerdict',
      description:
        'Classifies Apache Druid 32+ Dart off-heap merge-buffer utilization %, segment handoff lag seconds & MSQ pending partition buckets into DART-MERGE-DEADLOCK-OR-PARSE-DROP-RISK | SHUFFLE-SPILL-OR-SEGMENT-HANDOFF-WATCH | MSQ-DURABLE-DART-MERGE-BUFFERS-HEALTHY.',
      fn: (args) => druidMsqDartSegmentCacheVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@QuestdbWalSequencerO3CommitVerdict',
      description:
        'Classifies QuestDB 8.2+ Cairo uncommitted WAL rows, O3 partition splits/hour & WAL apply lag ms into WAL-SUSPENDED-OOM-OR-SEQUENCER-LAG-RISK | UNCOMMITTED-ROWS-OR-O3-SPLIT-WATCH | WAL-SEQUENCER-O3-PARQUET-TIER-HEALTHY.',
      fn: (args) => questdbWalSequencerO3CommitVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CassandraSaiUcsCompactionPolicyVerdict',
      description:
        'Audits an Apache Cassandra 5.0+ SAI & UCS compaction policy spec for bounded sstable_growth lambda, ordered SAI/tombstone warn<fail thresholds, BTI format & disabled unsafe_aggressive_sstable_expiration.',
      fn: (args) => cassandraSaiUcsCompactionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@KubevirtLiveMigrationNumaPolicyVerdict',
      description:
        'Audits a CNCF KubeVirt v1.5+ MigrationPolicy & NUMA spec for userfaultfd-gated post-copy, dedicatedCpuPlacement+HugePages NUMA passthrough, non-bridge pod binding & migration TLS.',
      fn: (args) => kubevirtLiveMigrationNumaPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@DruidMsqDartHandoffPolicyVerdict',
      description:
        'Audits an Apache Druid 32+ MSQ & Dart policy spec for worker>=controller<=mergeBuffers non-deadlock concurrency, durable shuffle cleaner & non-negative maxParseExceptions.',
      fn: (args) => druidMsqDartHandoffPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@RousseeuwCrouxFiniteSampleQnScaleValue',
      description:
        'Computes prototype-safe Rousseeuw & Croux (1993, JASA 88:1273) / Croux & Rousseeuw (1992) 50%-breakdown, 82.27%-Gaussian-efficiency Pairwise-Difference Order-Statistic Scale Estimator Q_n with exact R robustbase::Qn finite-sample factors d_n over bounded (n <= 256) numeric or record arrays.',
      fn: (args) => rousseeuwCrouxFiniteSampleQnScaleValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
