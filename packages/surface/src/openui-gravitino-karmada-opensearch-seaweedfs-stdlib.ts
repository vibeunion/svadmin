/**
 * Horizon-85: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Apache Gravitino 2.0 Metalake RBAC+DAC & Fileset credential vending verdicts,
 * CNCF Karmada v1.17 multi-cluster PropagationPolicy & graceful failover verdicts,
 * OpenSearch 3.0 Faiss on_disk vector search & remote-backed segment lag verdicts,
 * SeaweedFS Reed-Solomon 10+4 erasure-coded volume & Filer metadata latency verdicts,
 * Gravitino / Karmada / OpenSearch policy spec verdicts, and
 * Peter J. Rousseeuw & Christophe Croux (1993, JASA 88(424):1273-1283) /
 * Croux & Rousseeuw (1992, Computational Statistics 1:411-428)
 * 50%-breakdown-point, 58.23%-Gaussian-efficiency location-free Pairwise-Median
 * Scale Estimator S_n = c_n * 1.1926 * lomed_i(himed_j |x_i - x_j|)
 * (@CrouxRousseeuwFiniteSampleSnScaleValue — 557 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_SN_SCALE_SERIES_LEN = 256;

export const ROUSSEEUW_CROUX_SN_GAUSSIAN_CONSISTENCY = 1.1926;
export const ROUSSEEUW_CROUX_SN_BREAKDOWN_POINT = 0.5;
export const ROUSSEEUW_CROUX_SN_GAUSSIAN_EFFICIENCY = 0.5823;

const SN_FINITE_SAMPLE_CORRECTION: Readonly<Record<number, number>> = {
  2: 0.743,
  3: 1.851,
  4: 0.954,
  5: 1.351,
  6: 0.993,
  7: 1.198,
  8: 1.005,
  9: 1.131,
};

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
    if (series.length >= MAX_SN_SCALE_SERIES_LEN) break;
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

export function gravitinoMetalakeCredentialVendingVerdictOpenUI(
  ttlSecRaw: unknown,
  cacheMissPctRaw: unknown,
  deniedLeakCountRaw: unknown,
): string {
  const ttlSec = toFiniteNumber(ttlSecSecOrZero(ttlSecRaw), 0);
  const cacheMissPct = toFiniteNumber(cacheMissPctRaw, 0);
  const deniedLeaks = toFiniteNumber(deniedLeakCountRaw, 0);
  if (ttlSec > 14400 || ttlSec < 300 || cacheMissPct >= 45 || deniedLeaks >= 5) {
    return 'PASSTHROUGH-OWNERLESS-OR-STATIC-AKSK-LEAK-RISK';
  }
  if (ttlSec > 3600 || cacheMissPct >= 18 || deniedLeaks >= 1) {
    return 'EXTENDED-VENDED-TTL-OR-GVFS-CACHE-WATCH';
  }
  return 'METALAKE-RBAC-OWNER-VENDED-FILESET-HEALTHY';
}

function ttlSecSecOrZero(v: unknown): number {
  return toFiniteNumber(v, 0);
}

export function karmadaPropagationFailoverVerdictOpenUI(
  syncLagSecRaw: unknown,
  pendingEvictionsRaw: unknown,
  unschedulablePctRaw: unknown,
): string {
  const syncLagSec = toFiniteNumber(syncLagSecRaw, 0);
  const pendingEvictions = toFiniteNumber(pendingEvictionsRaw, 0);
  const unschedulablePct = toFiniteNumber(unschedulablePctRaw, 0);
  if (syncLagSec >= 180 || pendingEvictions >= 5 || unschedulablePct >= 35) {
    return 'IMMEDIATE-PURGE-SPLIT-BRAIN-OR-EVICTION-RISK';
  }
  if (syncLagSec >= 45 || pendingEvictions >= 1 || unschedulablePct >= 12) {
    return 'SHORT-GRACE-OR-ESTIMATOR-SKEW-WATCH';
  }
  return 'GRACEFUL-FAILOVER-ESTIMATOR-QUORUM-HEALTHY';
}

export function opensearchOndiskVectorRemoteLagVerdictOpenUI(
  knnMemPctRaw: unknown,
  remoteLagSecRaw: unknown,
  recallPctRaw: unknown,
): string {
  const knnMemPct = toFiniteNumber(knnMemPctRaw, 0);
  const remoteLagSec = toFiniteNumber(remoteLagSecRaw, 0);
  const recallPct = toFiniteNumber(recallPctRaw, 100);
  if (knnMemPct >= 82 || remoteLagSec >= 120 || recallPct < 88) {
    return 'KNN-CIRCUIT-BREAKER-TRIP-OR-REPLICATION-STALL-RISK';
  }
  if (knnMemPct >= 62 || remoteLagSec >= 30 || recallPct < 95) {
    return 'KNN-MEMORY-PRESSURE-OR-REMOTE-LAG-WATCH';
  }
  return 'ONDISK-FAISS-RESCORE-REMOTESTORE-HEALTHY';
}

export function seaweedfsErasureFilerMetaVerdictOpenUI(
  garbagePctRaw: unknown,
  filerP99MsRaw: unknown,
  extentBreaksRaw: unknown,
): string {
  const garbagePct = toFiniteNumber(garbagePctRaw, 0);
  const filerP99Ms = toFiniteNumber(filerP99MsRaw, 0);
  const extentBreaks = toFiniteNumber(extentBreaksRaw, 0);
  if (garbagePct >= 45 || filerP99Ms >= 120 || extentBreaks >= 24) {
    return 'NO-FREE-EC-SLOTS-OR-FILER-META-STALL-RISK';
  }
  if (garbagePct >= 22 || filerP99Ms >= 35 || extentBreaks >= 6) {
    return 'GARBAGE-RATIO-OR-NEEDLE-EXTENT-BREAK-WATCH';
  }
  return 'EC-10PLUS4-VACUUMED-FILER-LEVELDB-HEALTHY';
}

export function gravitinoMetalakeVendingPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-GRAVITINO-METALAKE-POLICY';
  const profile = kv['metalakeProfile'] ?? '';
  const auth = kv['authorizationEnabled'] ?? '';
  const mode = kv['authorizerMode'] ?? '';
  const owner = kv['metalakeOwnerAssigned'] ?? '';
  const provider = kv['credentialVendingProvider'] ?? '';
  const ttl = Number(kv['vendedCredentialTtlSec'] ?? NaN);
  const confined = kv['filesetLocationPrefixConfined'] ?? '';
  const excluded = kv['staticSecretsExcludedFromGetCredentials'] ?? '';
  const modelMode = kv['modelPrivilegeMode'] ?? '';
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['rbac-dac-enforced', 'passthrough-migration'].includes(mode) ||
    !['s3-sts', 'gcs-token', 'adls-sas', 'oss-sts', 'static-aksk'].includes(provider) ||
    !['register-link-v2', 'deprecated-create-model'].includes(modelMode) ||
    !Number.isInteger(ttl) ||
    ttl < 300 ||
    ttl > 86400
  ) {
    return 'INVALID-GRAVITINO-METALAKE-POLICY';
  }
  if (
    auth !== 'true' ||
    mode === 'passthrough-migration' ||
    owner !== 'true' ||
    provider === 'static-aksk' ||
    confined !== 'true' ||
    excluded !== 'true' ||
    ttl > 14400
  ) {
    return 'AUTHORIZATION-DISABLED-PASSTHROUGH-OWNERLESS-OR-STATIC-AKSK-RISK';
  }
  if (ttl > 3600 || modelMode === 'deprecated-create-model') {
    return 'EXTENDED-CREDENTIAL-TTL-OR-DEPRECATED-MODEL-PRIVILEGE-WATCH';
  }
  return 'METALAKE-RBAC-OWNER-PINNED-VENDED-FILESET-CREDENTIAL-HARDENED';
}

export function karmadaPropagationFailoverPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-KARMADA-PROPAGATION-POLICY';
  const profile = kv['propagationProfile'] ?? '';
  const purge = kv['purgeMode'] ?? '';
  const grace = Number(kv['gracePeriodSeconds'] ?? NaN);
  const preserve = kv['preserveResourcesOnDeletion'] ?? '';
  const estimator = kv['schedulerEstimatorEnabled'] ?? '';
  const minClusters = Number(kv['minAvailableClusters'] ?? NaN);
  const toleration = Number(kv['clusterTaintTolerationSec'] ?? NaN);
  const conflict = kv['conflictResolutionMode'] ?? '';
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['Gracefully', 'Never', 'Immediately'].includes(purge) ||
    !['Abort', 'Overwrite'].includes(conflict) ||
    !Number.isInteger(grace) ||
    grace < 0 ||
    grace > 7200 ||
    !Number.isInteger(minClusters) ||
    minClusters < 1 ||
    !Number.isInteger(toleration) ||
    toleration < 0
  ) {
    return 'INVALID-KARMADA-PROPAGATION-POLICY';
  }
  if (
    purge === 'Immediately' ||
    preserve !== 'true' ||
    (purge === 'Gracefully' && grace < 15) ||
    toleration < 10
  ) {
    return 'IMMEDIATE-PURGE-SPLIT-BRAIN-OR-UNPRESERVED-STATEFUL-RISK';
  }
  if (
    estimator !== 'true' ||
    (purge === 'Gracefully' && grace < 120) ||
    minClusters < 2 ||
    conflict === 'Overwrite'
  ) {
    return 'SHORT-GRACE-PERIOD-OR-ESTIMATOR-DISABLED-WATCH';
  }
  return 'GRACEFUL-FAILOVER-ESTIMATOR-STATEFUL-PRESERVED-HARDENED';
}

export function opensearchOndiskVectorPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-OPENSEARCH-VECTOR-POLICY';
  const profile = kv['indexClusterProfile'] ?? '';
  const mode = kv['vectorMemoryMode'] ?? '';
  const comp = kv['compressionLevel'] ?? '';
  const oversample = Number(kv['rescoreOversampleFactor'] ?? NaN);
  const remote = kv['remoteStoreEnabled'] ?? '';
  const segRep = kv['segmentReplicationEnabled'] ?? '';
  const maxLag = Number(kv['maxRemoteStoreLagSec'] ?? NaN);
  const breaker = Number(kv['knnCircuitBreakerLimitPct'] ?? NaN);
  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['on_disk', 'in_memory'].includes(mode) ||
    !['32x', '16x', '8x', '4x', '1x'].includes(comp) ||
    !Number.isFinite(oversample) ||
    oversample < 1.0 ||
    oversample > 16.0 ||
    !Number.isInteger(maxLag) ||
    !Number.isInteger(breaker)
  ) {
    return 'INVALID-OPENSEARCH-VECTOR-POLICY';
  }
  if (
    remote !== 'true' ||
    segRep !== 'true' ||
    breaker > 80 ||
    (mode === 'in_memory' && comp === '1x') ||
    maxLag > 120
  ) {
    return 'UNBOUNDED-INMEMORY-KNN-BREAKER-OR-DISABLED-REMOTE-STORE-RISK';
  }
  if (
    ((comp === '32x' || comp === '16x') && oversample < 2.0) ||
    maxLag > 30 ||
    breaker > 60
  ) {
    return 'LOW-OVERSAMPLE-RECALL-OR-ELEVATED-REMOTE-LAG-WATCH';
  }
  return 'ON-DISK-COMPRESSED-RESCORE-REMOTE-STORE-REPLICATION-HARDENED';
}

export function resolveRousseeuwCrouxSnFiniteCorrection(n: number): number {
  if (n <= 1) return 0;
  const exact = SN_FINITE_SAMPLE_CORRECTION[n];
  if (exact !== undefined) return exact;
  return n % 2 === 1 ? n / (n - 0.9) : 1.0;
}

/**
 * Rousseeuw & Croux (1993, JASA 88(424):1273-1283) / Croux & Rousseeuw (1992, Comp. Stat. 1:411-428)
 * Pairwise-Median Scale Estimator S_n:
 *   S_n = c_n * 1.1926 * lomed_{i=1..n}( himed_{j=1..n} |x_i - x_j| )
 *   where 1-indexed lomed(m) = floor((m + 1) / 2) and himed(m) = floor(m / 2) + 1.
 *   Achieves 50% breakdown point and 58.23% Gaussian efficiency without requiring symmetry.
 */
export function crouxRousseeuwFiniteSampleSnScaleValueOpenUI(
  rowsRaw: unknown,
  fieldOrDecimalsRaw?: unknown,
  decimalsMaybeRaw?: unknown,
): number {
  const hasFieldArg =
    typeof fieldOrDecimalsRaw === 'string' &&
    fieldOrDecimalsRaw.trim().length > 0 &&
    Number.isNaN(Number(fieldOrDecimalsRaw));

  const series = extractBoundedScalarSeries(
    rowsRaw,
    hasFieldArg ? fieldOrDecimalsRaw : undefined,
  );
  const n = series.length;
  if (n <= 1) return 0;

  const rawDecimals = hasFieldArg ? decimalsMaybeRaw : fieldOrDecimalsRaw;
  const parsedDecimals =
    rawDecimals === undefined || rawDecimals === null || rawDecimals === ''
      ? 4
      : Math.trunc(toFiniteNumber(rawDecimals, 4));
  const decimals = Math.min(8, Math.max(0, parsedDecimals));
  const factor = 10 ** decimals;

  const sorted = [...series].sort((a, b) => a - b);
  const innerHimedIdx = Math.floor(n / 2);
  const outerMedians = new Array<number>(n);

  for (let i = 0; i < n; i += 1) {
    const xi = sorted[i] ?? 0;
    const dists = new Array<number>(n);
    for (let j = 0; j < n; j += 1) {
      dists[j] = Math.abs(xi - (sorted[j] ?? 0));
    }
    dists.sort((a, b) => a - b);
    outerMedians[i] = dists[innerHimedIdx] ?? 0;
  }

  outerMedians.sort((a, b) => a - b);
  const outerLomedIdx = Math.floor((n + 1) / 2) - 1;
  const rawMedianDist = outerMedians[outerLomedIdx] ?? 0;
  const cn = resolveRousseeuwCrouxSnFiniteCorrection(n);
  const sn = cn * ROUSSEEUW_CROUX_SN_GAUSSIAN_CONSISTENCY * rawMedianDist;
  return Math.round(sn * factor) / factor;
}

export const BUILTIN_GRAVITINO_KARMADA_OPENSEARCH_SEAWEEDFS_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@GravitinoMetalakeCredentialVendingVerdict',
      description:
        'Classify Apache Gravitino 2.0 Metalake vended Fileset token TTL seconds, GVFS Rust FUSE metadata cache miss %, and denied static-AKSK leak count.',
      fn: (args) =>
        gravitinoMetalakeCredentialVendingVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KarmadaPropagationFailoverVerdict',
      description:
        'Classify CNCF Karmada v1.17 multi-cluster Work sync lag seconds, pending failover evictions, and scheduler-estimator unschedulable ratio %.',
      fn: (args) =>
        karmadaPropagationFailoverVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OpensearchOndiskVectorRemoteLagVerdict',
      description:
        'Classify OpenSearch 3.0 Faiss on_disk k-NN off-heap memory %, remote-store segment replication lag seconds, and rescore Recall@10 %.',
      fn: (args) =>
        opensearchOndiskVectorRemoteLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SeaweedfsErasureFilerMetaVerdict',
      description:
        'Classify SeaweedFS Reed-Solomon 10+4 erasure-coded volume garbage ratio %, Filer LevelDB/TiKV P99 latency ms, and FIEMAP needle extent breaks.',
      fn: (args) =>
        seaweedfsErasureFilerMetaVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@GravitinoMetalakeVendingPolicyVerdict',
      description:
        'Evaluate an Apache Gravitino 2.0 Metalake RBAC+DAC owner-pinned authorization, Fileset location confinement, STS credential vending TTL, and static-AKSK exclusion policy spec.',
      fn: (args) => gravitinoMetalakeVendingPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@KarmadaPropagationFailoverPolicyVerdict',
      description:
        'Evaluate a CNCF Karmada v1.17 PropagationPolicy graceful purgeMode, gracePeriodSeconds, preserveResourcesOnDeletion stateful guard, and scheduler-estimator policy spec.',
      fn: (args) => karmadaPropagationFailoverPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@OpensearchOndiskVectorPolicyVerdict',
      description:
        'Evaluate an OpenSearch 3.0 Faiss on_disk compression_level, rescore_context.oversample_factor, remote-backed segment replication, and k-NN circuit-breaker policy spec.',
      fn: (args) => opensearchOndiskVectorPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@CrouxRousseeuwFiniteSampleSnScaleValue',
      description:
        'Compute Rousseeuw & Croux (1993, JASA 88:1273) / Croux & Rousseeuw (1992) 50%-breakdown, 58.23%-Gaussian-efficiency location-free Pairwise-Median Scale Estimator S_n = c_n * 1.1926 * lomed_i(himed_j |x_i - x_j|) with exact finite-sample c_n table over scalar or record series.',
      fn: (args) =>
        crouxRousseeuwFiniteSampleSnScaleValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
