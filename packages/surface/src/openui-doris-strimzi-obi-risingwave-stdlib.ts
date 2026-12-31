/**
 * Horizon-90: Zero-eval OpenUI 1.x extended standard library functions for
 * Apache Doris 3.0+/4.x Compute-Storage Decoupled Storage Vault & File Cache,
 * CNCF Strimzi 0.45+/1.x Kafka KRaft KafkaNodePool Quorum,
 * OpenTelemetry eBPF Instrumentation (OBI / Grafana Beyla 2.0+),
 * RisingWave 2.2+/2.5+ Chandy-Lamport Barrier & Hummock S3 L0 Compaction,
 * and Rousseeuw & Leroy (1988, Statistica Neerlandica 42(2):103-116) 50%-breakdown
 * Shortest Half (`Shorth`) Location & Gaussian-Consistent Scale Estimator
 * (`@RousseeuwShortestHalfScaleValue`, Bioconductor `genefilter::shorth`)
 * — reaching 597 built-in extended stdlib functions.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_SERIES_LENGTH = 10_000;

export const ROUSSEEUW_SHORTH_BREAKDOWN_POINT = 0.5 as const;
/** Exact Gaussian quartile Phi^-1(0.75) = 0.6744897501960817 */
export const ROUSSEEUW_SHORTH_Z075 = 0.6744897501960817 as const;
/** Exact Gaussian asymptotic consistency constant 1 / (2 * Phi^-1(0.75)) */
export const ROUSSEEUW_SHORTH_GAUSSIAN_CONSISTENCY = 0.741301109252801 as const;
/** Bounded gross-error sensitivity 1 / (4 * phi(z_0.75) * z_0.75) */
export const ROUSSEEUW_SHORTH_GROSS_ERROR_SENSITIVITY = 1.166387133679 as const;

export interface RousseeuwShortestHalfLocationScaleEstimate {
  readonly count: number;
  readonly halfWindowLength: number;
  readonly tiedShortestWindowCount: number;
  readonly shortestHalfSpan: number;
  readonly shorthMeanLocation: number;
  readonly shorthMidpointLocation: number;
  readonly gaussianConsistentShorthScale: number;
}

function toFiniteNumber(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function parseSafeKvSpec(raw: unknown): Record<string, string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  for (const bad of FORBIDDEN_KEYS) {
    if (lower.includes(bad)) return null;
  }
  const kv: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const seg of trimmed.split(';')) {
    const part = seg.trim();
    if (!part) continue;
    const eq = part.indexOf('=');
    if (eq <= 0) return null;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!k || !v || FORBIDDEN_KEYS.has(k)) return null;
    kv[k] = v;
  }
  return kv;
}

export function dorisComputeVaultFileCacheVerdictOpenUI(
  cacheDiskUtilPctRaw: unknown,
  fdbMetaLatencyMsRaw: unknown,
  coldReadMissPctRaw: unknown,
): string {
  const cachePct = toFiniteNumber(cacheDiskUtilPctRaw, 100);
  const fdbMs = toFiniteNumber(fdbMetaLatencyMsRaw, 0);
  const missPct = toFiniteNumber(coldReadMissPctRaw, 0);
  if (cachePct >= 88 || fdbMs > 40 || missPct > 35) {
    return 'FILECACHE-THRASHING-OR-COLD-STORM-RISK';
  }
  if (cachePct >= 85 || fdbMs > 12 || missPct > 12) {
    return 'PRE-EVICT-HYSTERESIS-OR-FDB-LATENCY-WATCH';
  }
  return 'VAULT-FILECACHE-FDB-HEALTHY';
}

export function strimziKraftNodepoolQuorumVerdictOpenUI(
  quorumFetchLagMsRaw: unknown,
  underMinIsrPartitionsRaw: unknown,
  pendingRebalanceMovementsRaw: unknown,
): string {
  const lagMs = toFiniteNumber(quorumFetchLagMsRaw, 0);
  const underMinIsr = toFiniteNumber(underMinIsrPartitionsRaw, 0);
  const moves = toFiniteNumber(pendingRebalanceMovementsRaw, 0);
  if (lagMs >= 1500 || underMinIsr > 0 || moves > 500) {
    return 'COMBINED-QUORUM-STARVATION-OR-ISR-LOSS-RISK';
  }
  if (lagMs >= 400 || moves > 20) {
    return 'ROLLING-URP-OR-REBALANCE-WATCH';
  }
  return 'KRAFT-DEDICATED-QUORUM-ISR-HEALTHY';
}

export function otelEbpfObiCapabilityTraceVerdictOpenUI(
  ringbufDropPctRaw: unknown,
  activeRouteCardinalityRaw: unknown,
  traceparentCoveragePctRaw: unknown,
): string {
  const dropPct = toFiniteNumber(ringbufDropPctRaw, 0);
  const routes = toFiniteNumber(activeRouteCardinalityRaw, 0);
  const coveragePct = toFiniteNumber(traceparentCoveragePctRaw, 100);
  if (dropPct > 2 || routes > 10_000 || coveragePct < 60) {
    return 'RINGBUF-DROP-OR-ROUTE-CARDINALITY-EXPLOSION-RISK';
  }
  if (dropPct > 0.35 || routes > 1500 || coveragePct < 88) {
    return 'HEURISTIC-ROUTE-OR-SOCKET-FILTER-WATCH';
  }
  return 'LEAST-PRIV-BPF-LOW-CARDINALITY-HEALTHY';
}

export function risingwaveHummockL0CompactionStallVerdictOpenUI(
  l0OverlappingSubLevelsRaw: unknown,
  barrierLatencyMsRaw: unknown,
  pendingCompactionGbRaw: unknown,
): string {
  const l0 = toFiniteNumber(l0OverlappingSubLevelsRaw, 0);
  const barrierMs = toFiniteNumber(barrierLatencyMsRaw, 0);
  const pendingGb = toFiniteNumber(pendingCompactionGbRaw, 0);
  if (l0 >= 104 || barrierMs > 5000 || pendingGb > 250) {
    return 'L0-WRITE-STALL-128-OR-BARRIER-TIMEOUT-RISK';
  }
  if (l0 >= 56 || barrierMs > 1500 || pendingGb > 64) {
    return 'L0-SUBLEVEL-ACCUMULATION-OR-BARRIER-WATCH';
  }
  return 'CHANDY-LAMPORT-HUMMOCK-L0-HEALTHY';
}

export function dorisComputeVaultFileCachePolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeKvSpec(specRaw);
  if (!kv) return 'INVALID-DORIS-VAULT-CACHE-SPEC';
  const vaultType = kv['vaultStorageType'];
  const fdbVersion = kv['fdbVersion'] ?? '';
  const fdbNodes = Number(kv['fdbNodes']);
  const exitPct = Number(kv['cachePreEvictExitPct']);
  const enterPct = Number(kv['cachePreEvictEnterPct']);
  const utilPct = Number(kv['cacheDiskUtilPct']);
  if (
    (vaultType !== 'S3' && vaultType !== 'HDFS') ||
    !/^7\.[1-9]\./u.test(fdbVersion) ||
    !Number.isInteger(fdbNodes) ||
    fdbNodes < 3 ||
    fdbNodes % 2 === 0 ||
    !Number.isFinite(exitPct) ||
    !Number.isFinite(enterPct) ||
    exitPct <= 0 ||
    exitPct >= enterPct ||
    enterPct > 98 ||
    !Number.isFinite(utilPct) ||
    utilPct < 0 ||
    utilPct > 100
  ) {
    return 'INVALID-DORIS-VAULT-CACHE-SPEC';
  }
  if (
    kv['enableFileCache'] === 'false' ||
    utilPct >= enterPct ||
    (kv['warmupOnScaleOut'] === 'false' && utilPct >= exitPct)
  ) {
    return 'DORIS-FILECACHE-DISABLED-OR-THRASHING-RISK';
  }
  if (
    kv['authMechanism'] === 'static_ak_sk' ||
    kv['fdbStorageBackend'] === 'cloud_ssd' ||
    utilPct >= exitPct ||
    kv['warmupOnScaleOut'] === 'false'
  ) {
    return 'DORIS-STATIC-KEY-OR-PRE-EVICT-WATCH';
  }
  return 'DORIS-DECOUPLED-VAULT-FILECACHE-HARDENED';
}

export function strimziKraftNodepoolQuorumPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeKvSpec(specRaw);
  if (!kv || kv['kraftMode'] !== 'enabled') return 'INVALID-STRIMZI-KRAFT-QUORUM-SPEC';
  const roleSep = kv['poolRoleSeparation'];
  const voters = Number(kv['controllerVoterReplicas']);
  const brokers = Number(kv['brokerReplicas']);
  const rf = Number(kv['defaultReplicationFactor']);
  const minIsr = Number(kv['minInsyncReplicas']);
  const urp = Number(kv['underReplicatedPartitions'] ?? '0');
  if (
    (roleSep !== 'dedicated' && roleSep !== 'combined') ||
    !Number.isInteger(voters) ||
    voters < 1 ||
    voters % 2 === 0 ||
    !Number.isInteger(brokers) ||
    brokers < 1 ||
    !Number.isInteger(rf) ||
    rf < 1 ||
    rf > brokers ||
    !Number.isInteger(minIsr) ||
    minIsr < 1 ||
    minIsr > rf ||
    !Number.isInteger(urp) ||
    urp < 0
  ) {
    return 'INVALID-STRIMZI-KRAFT-QUORUM-SPEC';
  }
  if (roleSep === 'combined' || voters < 3 || minIsr < 2 || rf - minIsr < 1) {
    return 'STRIMZI-COMBINED-QUORUM-OR-ISR1-LOSS-RISK';
  }
  if (urp > 0 || kv['cruiseControlAutoRebalance'] === 'false' || kv['drainCleanerEnabled'] === 'false') {
    return 'STRIMZI-ROLLING-URP-OR-MANUAL-REBALANCE-WATCH';
  }
  return 'STRIMZI-KRAFT-DEDICATED-QUORUM-HARDENED';
}

export function otelEbpfObiCapabilityTracePolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeKvSpec(specRaw);
  if (!kv) return 'INVALID-OTEL-EBPF-OBI-SPEC';
  const kernelMatch = /^(\d+)\.(\d+)$/u.exec(kv['kernelVersion'] ?? '');
  if (!kernelMatch) return 'INVALID-OTEL-EBPF-OBI-SPEC';
  const major = Number(kernelMatch[1]);
  const minor = Number(kernelMatch[2]);
  const paranoid = Number(kv['perfEventParanoid']);
  const prop = kv['contextPropagation'] ?? '';
  const routes = kv['routesUnmatchMode'] ?? '';
  if (
    major < 5 ||
    (major === 5 && minor < 8) ||
    !Number.isInteger(paranoid) ||
    paranoid < -1 ||
    paranoid > 4 ||
    !['disabled', 'headers', 'tcp', 'all'].includes(prop) ||
    !['low-cardinality', 'heuristic', 'wildcard'].includes(routes) ||
    (major === 5 && minor < 17 && (prop === 'headers' || prop === 'all'))
  ) {
    return 'INVALID-OTEL-EBPF-OBI-SPEC';
  }
  if (
    kv['privilegedContainer'] === 'true' ||
    kv['enforceSysCaps'] === 'false' ||
    paranoid > 2 ||
    routes === 'wildcard' ||
    kv['tracingMountPresent'] === 'false'
  ) {
    return 'OBI-PRIVILEGED-DAEMONSET-OR-CARDINALITY-RISK';
  }
  if (routes === 'heuristic' || (major === 5 && minor < 17) || prop === 'disabled') {
    return 'OBI-HEURISTIC-ROUTES-OR-LEGACY-KERNEL-WATCH';
  }
  return 'OBI-LEAST-PRIV-CAP-BPF-HEADERS-HARDENED';
}

function extractFiniteObservations(rowsRaw: unknown, fieldRaw?: unknown): number[] {
  if (!Array.isArray(rowsRaw) || rowsRaw.length === 0) return [];
  let fieldKey: string | null = null;
  if (typeof fieldRaw === 'string' && fieldRaw.trim().length > 0) {
    const candidate = fieldRaw.trim();
    if (FORBIDDEN_KEYS.has(candidate)) return [];
    fieldKey = candidate;
  }
  const values: number[] = [];
  const cap = Math.min(rowsRaw.length, MAX_SERIES_LENGTH);
  for (let i = 0; i < cap; i += 1) {
    const entry = rowsRaw[i];
    if (fieldKey !== null) {
      if (!entry || typeof entry !== 'object') continue;
      if (!Object.prototype.hasOwnProperty.call(entry, fieldKey)) continue;
      const v = (entry as Record<string, unknown>)[fieldKey];
      const n = typeof v === 'number' ? v : Number(v);
      if (Number.isFinite(n)) values.push(n);
    } else {
      const n = typeof entry === 'number' ? entry : Number(entry);
      if (Number.isFinite(n)) values.push(n);
    }
  }
  return values;
}

/**
 * Rousseeuw & Leroy (1988, Statistica Neerlandica 42(2):103-116) Shortest Half (`Shorth`)
 * location and Gaussian-consistent scale estimator:
 * - Sorted sample x_(1) <= ... <= x_(n), half-sample window h = floor(n / 2) + 1
 * - LSH(X_n) = min_{0 <= i <= n - h} (x_(i + h - 1) - x_(i))
 * - Gaussian-consistent scale = LSH(X_n) / (2 * Phi^-1(0.75)) = 0.741301109252801 * LSH(X_n)
 * - Tied shortest windows averaged (matching Bioconductor `genefilter::shorth(x, tie.action="mean")`)
 */
export function computeRousseeuwShortestHalfLocationAndScale(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): RousseeuwShortestHalfLocationScaleEstimate {
  const dec = Math.max(0, Math.min(12, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const round = (x: number): number => Number(x.toFixed(dec));
  const values = extractFiniteObservations(rowsRaw, fieldRaw);
  const n = values.length;

  if (n === 0) {
    return {
      count: 0,
      halfWindowLength: 0,
      tiedShortestWindowCount: 0,
      shortestHalfSpan: 0,
      shorthMeanLocation: 0,
      shorthMidpointLocation: 0,
      gaussianConsistentShorthScale: 0,
    };
  }
  if (n === 1) {
    const v0 = values[0] ?? 0;
    return {
      count: 1,
      halfWindowLength: 1,
      tiedShortestWindowCount: 1,
      shortestHalfSpan: 0,
      shorthMeanLocation: round(v0),
      shorthMidpointLocation: round(v0),
      gaussianConsistentShorthScale: 0,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const h = Math.floor(n / 2) + 1;
  const maxStart = n - h;

  let minSpan = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= maxStart; i += 1) {
    const span = (sorted[i + h - 1] ?? 0) - (sorted[i] ?? 0);
    if (span < minSpan) {
      minSpan = span;
    }
  }

  const tieTol = minSpan === 0 ? 0 : 1e-12 * Math.max(1, minSpan);
  const tiedStarts: number[] = [];
  for (let i = 0; i <= maxStart; i += 1) {
    const span = (sorted[i + h - 1] ?? 0) - (sorted[i] ?? 0);
    if (span - minSpan <= tieTol) {
      tiedStarts.push(i);
    }
  }

  // Rolling prefix sums for O(n) exact mean across all tied shortest-half windows
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i += 1) {
    prefix[i + 1] = (prefix[i] ?? 0) + (sorted[i] ?? 0);
  }

  let windowMeanSum = 0;
  let windowMidpointSum = 0;
  for (const startIdx of tiedStarts) {
    const windowSum = (prefix[startIdx + h] ?? 0) - (prefix[startIdx] ?? 0);
    windowMeanSum += windowSum / h;
    windowMidpointSum += 0.5 * ((sorted[startIdx] ?? 0) + (sorted[startIdx + h - 1] ?? 0));
  }

  const tieCount = tiedStarts.length > 0 ? tiedStarts.length : 1;
  const meanLoc = windowMeanSum / tieCount;
  const midLoc = windowMidpointSum / tieCount;
  const consistentScale = minSpan * ROUSSEEUW_SHORTH_GAUSSIAN_CONSISTENCY;

  return {
    count: n,
    halfWindowLength: h,
    tiedShortestWindowCount: tiedStarts.length,
    shortestHalfSpan: round(minSpan),
    shorthMeanLocation: round(meanLoc),
    shorthMidpointLocation: round(midLoc),
    gaussianConsistentShorthScale: round(consistentScale),
  };
}

export function rousseeuwShortestHalfScaleValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  let field: unknown = fieldRaw;
  let decimals: unknown = decimalsRaw;
  if (typeof fieldRaw === 'number') {
    field = undefined;
    decimals = fieldRaw;
  }
  return computeRousseeuwShortestHalfLocationAndScale(rowsRaw, field, decimals)
    .gaussianConsistentShorthScale;
}

export const BUILTIN_DORIS_STRIMZI_OBI_RISINGWAVE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@DorisComputeVaultFileCacheVerdict',
      description:
        'Evaluates Apache Doris 3.0+/4.x Compute-Storage Decoupled BE File Cache disk util % vs 85%/88% pre-eviction hysteresis, FoundationDB Meta Service latency ms, and cold-read cache miss % posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) => dorisComputeVaultFileCacheVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@StrimziKraftNodepoolQuorumVerdict',
      description:
        'Evaluates CNCF Strimzi 0.45+/1.x KafkaNodePool KRaft controller quorum fetch lag ms, under-min.insync.replicas partitions, and Cruise Control pending rebalance movements posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) => strimziKraftNodepoolQuorumVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OtelEbpfObiCapabilityTraceVerdict',
      description:
        'Evaluates OpenTelemetry eBPF Instrumentation (OBI / Grafana Beyla 2.0+) ringbuffer drop %, active HTTP route cardinality, and bpf_loop W3C traceparent coverage % posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) => otelEbpfObiCapabilityTraceVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RisingwaveHummockL0CompactionStallVerdict',
      description:
        'Evaluates RisingWave 2.2+/2.5+ Hummock S3 L0 overlapping sub-levels vs 128 write-stall threshold, Chandy-Lamport barrier latency ms, and pending compaction GB posture.',
      validateArgs: (args) => args.length === 3,
      fn: (args) => risingwaveHummockL0CompactionStallVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DorisComputeVaultFileCachePolicyVerdict',
      description:
        'Audits Apache Doris 3.0+/4.x CREATE STORAGE VAULT IAM vs static credentials, >=3 odd-node FoundationDB 7.1.x POSIX SSD Meta Service, and 85%/88% File Cache pre-eviction hysteresis directives.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => dorisComputeVaultFileCachePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@StrimziKraftNodepoolQuorumPolicyVerdict',
      description:
        'Audits CNCF Strimzi 0.45+/1.x KRaft dedicated controller/broker KafkaNodePool separation, odd voter quorum, RF=3/min.insync.replicas=2 durability, and Cruise Control/Drain Cleaner directives.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => strimziKraftNodepoolQuorumPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@OtelEbpfObiCapabilityTracePolicyVerdict',
      description:
        'Audits OpenTelemetry eBPF OBI / Grafana Beyla 2.0+ kernel >=5.17 bpf_loop header injection, least-privilege CAP_BPF/CAP_PERFMON non-privileged DaemonSet, and low-cardinality route directives.',
      validateArgs: (args) => args.length === 1,
      fn: (args) => otelEbpfObiCapabilityTracePolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@RousseeuwShortestHalfScaleValue',
      description:
        'Computes Rousseeuw & Leroy (1988, Statistica Neerlandica 42(2):103-116) 50%-breakdown Shortest Half (Shorth) Gaussian-consistent scale estimator (0.741301109252801 * min_{i}(x_(i+h-1) - x_(i)), h = floor(n/2)+1).',
      validateArgs: (args) => args.length >= 1 && args.length <= 3,
      fn: (args) => rousseeuwShortestHalfScaleValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
