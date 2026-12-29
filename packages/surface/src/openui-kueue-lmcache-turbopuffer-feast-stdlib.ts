/**
 * Horizon-79: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Kueue GPU ClusterQueue cohort preemption verdicts, LMCache / Mooncake RDMA
 * disaggregated KV-cache offload verdicts, Turbopuffer object-storage ANN centroid
 * cache temperature verdicts, Feast online feature store freshness & PSI drift
 * verdicts, ClickHouse MergeTree tiered TTL / Cilium Gateway mTLS ExtAuthz /
 * Kueue ClusterQueue GPU cohort policy spec verdicts, and H. Theil (1950, Proc.
 * Kon. Ned. Akad. v. Wetensch. A 53, 386-392) & P. K. Sen (1968, JASA 63(324),
 * 1379-1389) nonparametric median pairwise slope estimator
 * (@TheilSenSlopeEstimatorValue — 509 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_TS_SERIES_LEN = 256;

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
    if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(k) || !v) return null;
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
    if (out.length >= MAX_TS_SERIES_LEN) break;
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

export function kueueGpuCohortPreemptionVerdictOpenUI(
  borrowedPctRaw: unknown,
  pendingGangWaitSecRaw: unknown,
  evictionsPerMinRaw: unknown,
): string {
  const borrow = toFiniteNumber(borrowedPctRaw, 0);
  const waitSec = toFiniteNumber(pendingGangWaitSecRaw, 0);
  const evict = toFiniteNumber(evictionsPerMinRaw, 0);
  if (borrow >= 88 || waitSec >= 600 || evict >= 15) {
    return 'COHORT-STARVATION-OR-TAS-GANG-TIMEOUT-RISK';
  }
  if (borrow >= 60 || waitSec >= 180 || evict >= 4) {
    return 'COHORT-BORROWING-STRETCH-OR-GANG-WAIT-WATCH';
  }
  return 'KUEUE-TAS-GANG-SCHEDULED-FAIRSHARE-BALANCED';
}

export function lmcacheKvOffloadTransferVerdictOpenUI(
  rdmaBandwidthGbpsRaw: unknown,
  remotePrefixHitPctRaw: unknown,
  decodeStallP99MsRaw: unknown,
): string {
  const bw = toFiniteNumber(rdmaBandwidthGbpsRaw, 0);
  const hit = toFiniteNumber(remotePrefixHitPctRaw, 100);
  const stall = toFiniteNumber(decodeStallP99MsRaw, 0);
  if (stall >= 80 || hit < 35 || bw < 40) {
    return 'DECODE-KV-STALL-OR-RDMA-TRANSFER-DROP-RISK';
  }
  if (stall >= 25 || hit < 65 || bw < 120) {
    return 'PCIE-OFFLOAD-BACKPRESSURE-OR-PREFIX-MISS-WATCH';
  }
  return 'LMCACHE-RDMA-KV-OFFLOAD-SATURATED-PREFIX-WARM';
}

export function turbopufferAnnCacheTempVerdictOpenUI(
  nvmeCacheHitPctRaw: unknown,
  coldObjectP99MsRaw: unknown,
  unindexedWalRowsRaw: unknown,
): string {
  const hit = toFiniteNumber(nvmeCacheHitPctRaw, 100);
  const coldP99 = toFiniteNumber(coldObjectP99MsRaw, 0);
  const walRows = toFiniteNumber(unindexedWalRowsRaw, 0);
  if (coldP99 >= 350 || walRows >= 100000 || hit < 60) {
    return 'COLD-OBJECT-FETCH-SPIKE-OR-UNINDEXED-WAL-RISK';
  }
  if (coldP99 >= 110 || walRows >= 25000 || hit < 88) {
    return 'WARM-TIER-EVICTION-OR-WAL-TAIL-SCAN-WATCH';
  }
  return 'TURBOPUFFER-NVME-CENTROID-CACHE-HOT-LOW-TAIL';
}

export function feastFeatureFreshnessDriftVerdictOpenUI(
  freshnessLagSecRaw: unknown,
  psiScoreRaw: unknown,
  lookupP99MsRaw: unknown,
): string {
  const lag = toFiniteNumber(freshnessLagSecRaw, 0);
  const psi = toFiniteNumber(psiScoreRaw, 0);
  const p99 = toFiniteNumber(lookupP99MsRaw, 0);
  if (psi >= 0.25 || lag >= 900 || p99 >= 80) {
    return 'STALE-ONLINE-FEATURES-OR-SEVERE-PSI-SKEW-RISK';
  }
  if (psi >= 0.1 || lag >= 180 || p99 >= 20) {
    return 'MATERIALIZATION-LAG-OR-MODERATE-PSI-DRIFT-WATCH';
  }
  return 'FEAST-ONLINE-STORE-FRESH-PSI-STABLE-LOW-P99';
}

export function clickhouseTieredTtlZeroCopyPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-CLICKHOUSE-POLICY';
  const engine = kv['engineFamily'] ?? '';
  const move = Number(kv['hotNvmeMoveFactor'] ?? NaN);
  const keeper = Number(kv['keeperSessionTimeoutMs'] ?? NaN);
  const merges = Number(kv['maxBackgroundMerges'] ?? NaN);
  const zeroCopy = kv['allowRemoteFsZeroCopyReplication'] ?? '';
  const rowPol = kv['enforceTenantRowPolicy'] ?? '';
  if (
    !['replicated_mergetree', 'shared_mergetree', 'replacing_mergetree'].includes(engine) ||
    !Number.isFinite(move) ||
    move < 0.01 ||
    move > 0.8 ||
    !Number.isInteger(keeper) ||
    keeper < 5000 ||
    keeper > 120000 ||
    !Number.isInteger(merges) ||
    merges < 2 ||
    merges > 128
  ) {
    return 'INVALID-CLICKHOUSE-POLICY';
  }
  if (zeroCopy === 'true' || rowPol !== 'true' || keeper < 10000 || move < 0.04) {
    return 'ZERO-COPY-CORRUPTION-OR-ROW-POLICY-RISK';
  }
  if (move < 0.1 || merges > 24 || keeper > 40000) {
    return 'CLICKHOUSE-NVME-OR-MERGE-PRESSURE-WATCH';
  }
  return 'CLICKHOUSE-TIERED-TTL-POLICY-HARDENED';
}

export function ciliumGatewayMtlsExtAuthzPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-CILIUM-GATEWAY-POLICY';
  const tls = kv['clientTlsMode'] ?? '';
  const timeout = Number(kv['extAuthzTimeoutMs'] ?? NaN);
  const h2Reset = Number(kv['maxHttp2RapidResetPerMin'] ?? NaN);
  const failAllow = kv['failureModeAllow'] ?? '';
  const sanitizeXfcc = kv['sanitizeXfccHeader'] ?? '';
  if (
    !['strict_spiffe_mtls', 'san_verified_mtls', 'optional_tls'].includes(tls) ||
    !Number.isInteger(timeout) ||
    timeout < 25 ||
    timeout > 5000 ||
    !Number.isInteger(h2Reset) ||
    h2Reset < 10 ||
    h2Reset > 5000
  ) {
    return 'INVALID-CILIUM-GATEWAY-POLICY';
  }
  if (failAllow === 'true' || sanitizeXfcc !== 'true' || tls === 'optional_tls' || h2Reset > 600) {
    return 'FAIL-OPEN-EXTAUTHZ-OR-XFCC-SPOOF-RISK';
  }
  if (tls !== 'strict_spiffe_mtls' || timeout > 500 || h2Reset > 250) {
    return 'CILIUM-EXTAUTHZ-TIMEOUT-OR-H2-RESET-WATCH';
  }
  return 'CILIUM-GATEWAY-MTLS-EXTAUTHZ-HARDENED';
}

export function kueueClusterQueueGpuPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-KUEUE-GPU-POLICY';
  const reclaim = kv['reclaimWithinCohort'] ?? '';
  const borrow = Number(kv['maxBorrowingLimitPct'] ?? NaN);
  const gangWait = Number(kv['waitForPodsReadyTimeoutSec'] ?? NaN);
  const tas = kv['requireTopologyAwareTasDomain'] ?? '';
  if (
    !['Any', 'LowerPriority', 'Never'].includes(reclaim) ||
    !Number.isInteger(borrow) ||
    borrow < 0 ||
    borrow > 100 ||
    !Number.isInteger(gangWait) ||
    gangWait < 30 ||
    gangWait > 3600
  ) {
    return 'INVALID-KUEUE-GPU-POLICY';
  }
  if (reclaim === 'Never' || tas !== 'true' || borrow > 85 || gangWait > 1200) {
    return 'UNBOUNDED-BORROWING-OR-TAS-GANG-DEADLOCK-RISK';
  }
  if (borrow > 55 || gangWait > 600) {
    return 'KUEUE-BORROWING-OR-GANG-WAIT-WATCH';
  }
  return 'KUEUE-GPU-COHORT-POLICY-HARDENED';
}

/**
 * H. Theil (1950) & P. K. Sen (1968) Nonparametric Median Pairwise Slope Estimator:
 * Computes median_{0 <= i < j < n} ((y_j - y_i) / ((j - i) * stepSize)), providing a
 * 29.3% breakdown-point robust drift/trend rate estimator immune to extreme tail spikes.
 */
export function theilSenSlopeEstimatorValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
  stepSizeRaw?: unknown,
  precisionRaw?: unknown,
): number {
  const series = extractBoundedNumericSeries(rows, fieldRaw);
  const n = series.length;
  if (n < 2) return 0;

  const rawStep = toFiniteNumber(stepSizeRaw, 1);
  const step = rawStep > 0 ? rawStep : 1;
  const precInt = Math.min(8, Math.max(0, Math.trunc(toFiniteNumber(precisionRaw, 4))));

  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const yi = series[i] ?? 0;
    for (let j = i + 1; j < n; j += 1) {
      const yj = series[j] ?? 0;
      slopes.push((yj - yi) / ((j - i) * step));
    }
  }
  if (slopes.length === 0) return 0;

  slopes.sort((a, b) => a - b);
  const m = slopes.length;
  const mid = Math.floor(m / 2);
  const med = m % 2 === 1 ? (slopes[mid] ?? 0) : ((slopes[mid - 1] ?? 0) + (slopes[mid] ?? 0)) / 2;
  const factor = 10 ** precInt;
  const rounded = Math.round(med * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const BUILTIN_KUEUE_LMCACHE_TURBOPUFFER_FEAST_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@KueueGpuCohortPreemptionVerdict',
      description:
        'Classify Kubernetes Kueue ClusterQueue GPU cohort borrowed quota %, pending gang-scheduling wait seconds, and TAS preemption eviction rate.',
      fn: (args) => kueueGpuCohortPreemptionVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@LmcacheKvOffloadTransferVerdict',
      description:
        'Classify LMCache / Mooncake RDMA disaggregated prefill-decode KV-cache bandwidth Gbps, remote prefix hit %, and decode stall P99 ms.',
      fn: (args) => lmcacheKvOffloadTransferVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TurbopufferAnnCacheTempVerdict',
      description:
        'Classify Turbopuffer object-storage NVMe centroid cache hit %, cold object fetch P99 ms, and unindexed WAL tail rows.',
      fn: (args) => turbopufferAnnCacheTempVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FeastFeatureFreshnessDriftVerdict',
      description:
        'Classify Feast online feature store materialization lag seconds, Population Stability Index (PSI) drift score, and lookup P99 ms.',
      fn: (args) => feastFeatureFreshnessDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ClickhouseTieredTtlZeroCopyPolicyVerdict',
      description:
        'Evaluate a ClickHouse MergeTree hot-NVMe-to-S3 tiered TTL move factor, Keeper quorum timeout, S3 zero-copy disablement, and tenant row-policy spec.',
      fn: (args) => clickhouseTieredTtlZeroCopyPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@CiliumGatewayMtlsExtAuthzPolicyVerdict',
      description:
        'Evaluate a Cilium Gateway SPIFFE mTLS, fail-closed Envoy ext_authz timeout, HTTP/2 Rapid Reset budget, and XFCC header sanitization policy spec.',
      fn: (args) => ciliumGatewayMtlsExtAuthzPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@KueueClusterQueueGpuPolicyVerdict',
      description:
        'Evaluate a Kubernetes Kueue ClusterQueue GPU cohort reclamation, max borrowing %, gang-ready wait timeout, and TAS topology policy spec.',
      fn: (args) => kueueClusterQueueGpuPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TheilSenSlopeEstimatorValue',
      description:
        'Compute Theil (1950) & Sen (1968) nonparametric median pairwise slope estimator over a bounded numeric series or object field.',
      fn: (args) =>
        theilSenSlopeEstimatorValueOpenUI(args[0], args[1], args[2], args[3]),
    }),
  ];
