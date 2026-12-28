/**
 * Horizon-73: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Karpenter NodePool disruption-budget verdicts, Thanos Compactor block downsampling
 * verdicts, OpenFGA Zanzibar tuple check latency verdicts, Delta Lake Liquid Clustering
 * & VACUUM verdicts, Karpenter consolidation policy verdicts, Thanos retention policy
 * verdicts, OpenFGA authorization model policy verdicts, and Harrell & Davis (1982,
 * Biometrika) Beta-weighted distribution-free order-statistic quantile median estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_HD_SERIES_LEN = 256;
const LANCZOS_COEFFS = [
  676.5203681218851,
  -1259.1392167224028,
  771.3234287776531,
  -176.6150291621406,
  12.507343278686905,
  -0.13857109526572012,
  9.984369578019572e-6,
  1.5056327351493116e-7,
] as const;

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
    if (out.length >= MAX_HD_SERIES_LEN) break;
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

function logGamma(z: number): number {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const x = z - 1;
  let acc = 0.9999999999998099;
  for (let i = 0; i < LANCZOS_COEFFS.length; i += 1) {
    acc += (LANCZOS_COEFFS[i] ?? 0) / (x + i + 1);
  }
  const t = x + LANCZOS_COEFFS.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(acc);
}

function betaContinuedFraction(x: number, a: number, b: number): number {
  const maxIter = 160;
  const eps = 3e-12;
  const fpMin = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= maxIter; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < eps) break;
  }
  return h;
}

function regularizedIncompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const lnBeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  const bt = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - lnBeta);
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betaContinuedFraction(x, a, b)) / a;
  }
  return 1 - (bt * betaContinuedFraction(1 - x, b, a)) / b;
}

export function karpenterDisruptionBudgetVerdictOpenUI(
  underutilizedNodesPctRaw: unknown,
  pdbBlockedEvictionsCountRaw: unknown = 0,
  spotInterruptionFallbackQueueRaw: unknown = 0,
):
  | 'PDB-DEADLOCK-OR-SPOT-STARVATION-RISK'
  | 'UNDERUTILIZED-BACKLOG-OR-REBALANCE-WATCH'
  | 'KARPENTER-CONSOLIDATION-BALANCED' {
  const underutil = Math.max(0, Math.min(100, toFiniteNumber(underutilizedNodesPctRaw, 0)));
  const pdbBlocked = Math.max(0, Math.trunc(toFiniteNumber(pdbBlockedEvictionsCountRaw, 0)));
  const spotQueue = Math.max(0, Math.trunc(toFiniteNumber(spotInterruptionFallbackQueueRaw, 0)));
  if (underutil >= 55 || pdbBlocked >= 10 || spotQueue >= 8) {
    return 'PDB-DEADLOCK-OR-SPOT-STARVATION-RISK';
  }
  if (underutil >= 25 || pdbBlocked >= 2 || spotQueue >= 3) {
    return 'UNDERUTILIZED-BACKLOG-OR-REBALANCE-WATCH';
  }
  return 'KARPENTER-CONSOLIDATION-BALANCED';
}

export function thanosCompactorDownsampleVerdictOpenUI(
  pendingRawBlocksCountRaw: unknown,
  downsampleLagHoursRaw: unknown = 0,
  overlappingHaltedBlocksCountRaw: unknown = 0,
):
  | 'COMPACTOR-HALTED-OR-BLOCK-BACKLOG-RISK'
  | 'RAW-BLOCK-BACKLOG-OR-LAG-WATCH'
  | 'THANOS-COMPACTOR-DOWNSAMPLING-HEALTHY' {
  const rawBlocks = Math.max(0, Math.trunc(toFiniteNumber(pendingRawBlocksCountRaw, 0)));
  const lagH = Math.max(0, toFiniteNumber(downsampleLagHoursRaw, 0));
  const halted = Math.max(0, Math.trunc(toFiniteNumber(overlappingHaltedBlocksCountRaw, 0)));
  if (halted > 0 || rawBlocks >= 400 || lagH >= 48) {
    return 'COMPACTOR-HALTED-OR-BLOCK-BACKLOG-RISK';
  }
  if (rawBlocks >= 120 || lagH >= 12) {
    return 'RAW-BLOCK-BACKLOG-OR-LAG-WATCH';
  }
  return 'THANOS-COMPACTOR-DOWNSAMPLING-HEALTHY';
}

export function openfgaZanzibarCheckLatencyVerdictOpenUI(
  checkLatencyP99MsRaw: unknown,
  maxGraphResolutionHopsRaw: unknown = 0,
  changelogDispatchLagSecRaw: unknown = 0,
):
  | 'GRAPH-FANOUT-TIMEOUT-OR-STALE-TUPLE-RISK'
  | 'DEEP-HIERARCHY-OR-CACHE-LAG-WATCH'
  | 'OPENFGA-ZANZIBAR-CHECK-FAST' {
  const p99Ms = Math.max(0, toFiniteNumber(checkLatencyP99MsRaw, 0));
  const hops = Math.max(0, Math.trunc(toFiniteNumber(maxGraphResolutionHopsRaw, 0)));
  const lagSec = Math.max(0, toFiniteNumber(changelogDispatchLagSecRaw, 0));
  if (p99Ms >= 250 || hops >= 25 || lagSec >= 60) {
    return 'GRAPH-FANOUT-TIMEOUT-OR-STALE-TUPLE-RISK';
  }
  if (p99Ms >= 40 || hops >= 12 || lagSec >= 15) {
    return 'DEEP-HIERARCHY-OR-CACHE-LAG-WATCH';
  }
  return 'OPENFGA-ZANZIBAR-CHECK-FAST';
}

export function deltalakeLiquidClusteringVerdictOpenUI(
  unclusteredDataPctRaw: unknown,
  deletionVectorBloatPctRaw: unknown = 0,
  tombstoneVacuumAgeHoursRaw: unknown = 168,
):
  | 'SMALL-FILE-EXPLOSION-OR-UNSAFE-VACUUM-RISK'
  | 'UNCLUSTERED-APPEND-OR-DV-BLOAT-WATCH'
  | 'DELTALAKE-LIQUID-CLUSTERED-CLEAN' {
  const unclustered = Math.max(0, Math.min(100, toFiniteNumber(unclusteredDataPctRaw, 0)));
  const dvBloat = Math.max(0, Math.min(100, toFiniteNumber(deletionVectorBloatPctRaw, 0)));
  const vacuumH = Math.max(0, Math.trunc(toFiniteNumber(tombstoneVacuumAgeHoursRaw, 168)));
  if (unclustered >= 45 || dvBloat >= 30 || vacuumH < 168) {
    return 'SMALL-FILE-EXPLOSION-OR-UNSAFE-VACUUM-RISK';
  }
  if (unclustered >= 18 || dvBloat >= 10) {
    return 'UNCLUSTERED-APPEND-OR-DV-BLOAT-WATCH';
  }
  return 'DELTALAKE-LIQUID-CLUSTERED-CLEAN';
}

export function karpenterConsolidationPolicyVerdictOpenUI(
  specRaw: unknown,
):
  | 'KARPENTER-POOL-HARDENED'
  | 'KARPENTER-CONSOLIDATION-WATCH'
  | 'KARPENTER-CHURN-OR-PDB-RISK'
  | 'INVALID-KARPENTER-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-KARPENTER-SPEC';
  const policy = kv['consolidationPolicy'] ?? '';
  const afterSec = Number(kv['consolidateAfterSec'] ?? NaN);
  const pct = Number(kv['maxDisruptedNodesPct'] ?? NaN);
  const spotFallback = kv['spotFallbackToOnDemand'];
  const pdb = kv['doNotDisruptPodBudgetEnforced'];
  if (
    !['WhenEmptyOrUnderutilized', 'WhenEmpty', 'Never'].includes(policy) ||
    !Number.isInteger(afterSec) ||
    afterSec < 0 ||
    afterSec > 86400 ||
    !Number.isInteger(pct) ||
    pct < 1 ||
    pct > 100 ||
    (spotFallback !== 'true' && spotFallback !== 'false') ||
    (pdb !== 'true' && pdb !== 'false')
  ) {
    return 'INVALID-KARPENTER-SPEC';
  }
  if (policy === 'Never' || spotFallback !== 'true' || pdb !== 'true' || afterSec < 15 || pct > 35) {
    return 'KARPENTER-CHURN-OR-PDB-RISK';
  }
  if (afterSec > 300 || pct > 15) {
    return 'KARPENTER-CONSOLIDATION-WATCH';
  }
  return 'KARPENTER-POOL-HARDENED';
}

export function thanosCompactorRetentionPolicyVerdictOpenUI(
  specRaw: unknown,
):
  | 'THANOS-COMPACTOR-HARDENED'
  | 'THANOS-EXTENDED-RAW-OR-IO-WATCH'
  | 'THANOS-BLOCK-BACKLOG-OR-DEDUP-RISK'
  | 'INVALID-THANOS-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-THANOS-SPEC';
  const rawD = Number(kv['retentionRawDays'] ?? NaN);
  const m5D = Number(kv['retention5mDays'] ?? NaN);
  const h1D = Number(kv['retention1hDays'] ?? NaN);
  const workers = Number(kv['compactionConcurrency'] ?? NaN);
  const dedup = kv['verticalCompactionDeduplication'];
  if (
    !Number.isInteger(rawD) ||
    rawD < 1 ||
    rawD > 3650 ||
    !Number.isInteger(m5D) ||
    m5D < 1 ||
    m5D > 3650 ||
    !Number.isInteger(h1D) ||
    h1D < 1 ||
    h1D > 3650 ||
    !Number.isInteger(workers) ||
    workers < 1 ||
    workers > 32 ||
    (dedup !== 'true' && dedup !== 'false')
  ) {
    return 'INVALID-THANOS-SPEC';
  }
  if (dedup !== 'true' || rawD > m5D || m5D > h1D || rawD > 60 || workers < 2 || workers > 12) {
    return 'THANOS-BLOCK-BACKLOG-OR-DEDUP-RISK';
  }
  if (rawD > 30 || workers > 8) {
    return 'THANOS-EXTENDED-RAW-OR-IO-WATCH';
  }
  return 'THANOS-COMPACTOR-HARDENED';
}

export function openfgaAuthorizationModelPolicyVerdictOpenUI(
  specRaw: unknown,
):
  | 'OPENFGA-REBAC-HARDENED'
  | 'OPENFGA-DEEP-GRAPH-OR-TTL-WATCH'
  | 'OPENFGA-FANOUT-OR-UNPINNED-RISK'
  | 'INVALID-OPENFGA-SPEC' {
  const kv = parseKvPolicy(specRaw);
  if (!kv) return 'INVALID-OPENFGA-SPEC';
  const modelId = kv['storeModelId'] ?? '';
  const depth = Number(kv['resolveNodeLimit'] ?? NaN);
  const breadth = Number(kv['resolveNodeBreadthLimit'] ?? NaN);
  const deadlineMs = Number(kv['listObjectsDeadlineMs'] ?? NaN);
  const ttlSec = Number(kv['changelogCacheTtlSec'] ?? NaN);
  const pinned = kv['schemaVersion11Pinned'];
  if (
    !modelId.includes('/') ||
    !Number.isInteger(depth) ||
    depth < 1 ||
    depth > 250 ||
    !Number.isInteger(breadth) ||
    breadth < 1 ||
    breadth > 1000 ||
    !Number.isInteger(deadlineMs) ||
    deadlineMs < 50 ||
    deadlineMs > 60000 ||
    !Number.isInteger(ttlSec) ||
    ttlSec < 0 ||
    ttlSec > 3600 ||
    (pinned !== 'true' && pinned !== 'false')
  ) {
    return 'INVALID-OPENFGA-SPEC';
  }
  if (
    pinned !== 'true' ||
    modelId.endsWith('/latest') ||
    depth > 40 ||
    breadth > 200 ||
    deadlineMs > 8000 ||
    ttlSec > 120
  ) {
    return 'OPENFGA-FANOUT-OR-UNPINNED-RISK';
  }
  if (depth > 25 || breadth > 100 || deadlineMs > 3000 || ttlSec > 30) {
    return 'OPENFGA-DEEP-GRAPH-OR-TTL-WATCH';
  }
  return 'OPENFGA-REBAC-HARDENED';
}

/**
 * Harrell & Davis (1982, Biometrika, 69(3), 635-640) distribution-free quantile median estimator:
 * Q_HD(0.5) = sum_{i=1}^n [I_{i/n}((n+1)/2, (n+1)/2) - I_{(i-1)/n}((n+1)/2, (n+1)/2)] * X_{(i)}.
 */
export function harrellDavisQuantileMedianValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const xs = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  const n = xs.length;
  if (n === 0) return 0;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const factor = 10 ** dec;
  if (n === 1) return Math.round((xs[0] ?? 0) * factor) / factor;

  xs.sort((a, b) => a - b);
  const shape = 0.5 * (n + 1);
  let prevCdf = 0;
  let weightedSum = 0;
  for (let i = 1; i <= n; i += 1) {
    const nextCdf = i === n ? 1 : regularizedIncompleteBeta(i / n, shape, shape);
    const weight = nextCdf - prevCdf;
    weightedSum += weight * (xs[i - 1] ?? 0);
    prevCdf = nextCdf;
  }
  return Math.round(weightedSum * factor) / factor;
}

export const BUILTIN_KARPENTER_THANOS_OPENFGA_DELTALAKE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@KarpenterDisruptionBudgetVerdict',
      description:
        'Classify Karpenter NodePool underutilized node %, PDB-blocked evictions, and Spot interruption fallback queue.',
      fn: (args) => karpenterDisruptionBudgetVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ThanosCompactorDownsampleVerdict',
      description:
        'Classify Thanos Compactor pending raw TSDB blocks, downsampling lag hours, and overlapping halted blocks.',
      fn: (args) => thanosCompactorDownsampleVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OpenfgaZanzibarCheckLatencyVerdict',
      description:
        'Classify OpenFGA Zanzibar ReBAC Check p99 latency ms, max graph resolution hops, and changelog cache lag sec.',
      fn: (args) => openfgaZanzibarCheckLatencyVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DeltalakeLiquidClusteringVerdict',
      description:
        'Classify Delta Lake Liquid Clustering unclustered data %, deletion-vector bloat %, and VACUUM tombstone retention hours.',
      fn: (args) => deltalakeLiquidClusteringVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KarpenterConsolidationPolicyVerdict',
      description:
        'Evaluate a Karpenter NodePool consolidation policy, disruption budget %, Spot fallback, and PDB guard spec.',
      fn: (args) => karpenterConsolidationPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@ThanosCompactorRetentionPolicyVerdict',
      description:
        'Evaluate a Thanos Compactor raw/5m/1h downsampling retention tier and vertical HA deduplication policy spec.',
      fn: (args) => thanosCompactorRetentionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@OpenfgaAuthorizationModelPolicyVerdict',
      description:
        'Evaluate an OpenFGA Zanzibar tuple authorization model pinning, graph depth/breadth limit, and cache TTL spec.',
      fn: (args) => openfgaAuthorizationModelPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@HarrellDavisQuantileMedianValue',
      description:
        'Compute Harrell & Davis (1982) Beta-weighted distribution-free order-statistic quantile median over a bounded numeric series or object field.',
      fn: (args) => harrellDavisQuantileMedianValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
