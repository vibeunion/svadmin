/**
 * Horizon-80: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Kubernetes Gateway API InferencePool EPP & KV-cache routing verdicts,
 * Ray Serve & KubeRay GCS Fault-Tolerance health verdicts, Temporal sticky-cache
 * & Nexus lock-contention verdicts, Apache Iceberg v3 deletion-vector & manifest
 * compaction verdicts, Gateway InferencePool / KubeRay / Dragonfly P2P policy
 * verdicts, and Andrew F. Siegel (1982, Biometrika 69(1), 242-244) /
 * O. Hossjer, P. J. Rousseeuw & C. Croux (1994, Ann. Statist. 22(3), 1478-1501)
 * 50%-breakdown, (4 / pi^2 ~= 40.53%)-Gaussian-efficiency nested repeated-median
 * linear slope estimator (@SiegelRepeatedMedianSlopeValue — 517 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_SIEGEL_RM_SERIES_LEN = 256;

// Asymptotic bivariate Gaussian efficiency 4 / pi^2 ~= 0.4052847345693511 (Hossjer et al., 1994).
export const SIEGEL_REPEATED_MEDIAN_GAUSSIAN_EFFICIENCY = 4 / (Math.PI * Math.PI);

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

interface BoundedXyPair {
  readonly x: number;
  readonly y: number;
}

function computeSortedMedian(sorted: readonly number[]): number {
  const len = sorted.length;
  if (len === 0) return 0;
  const mid = Math.floor(len / 2);
  if (len % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  const left = sorted[mid - 1] ?? 0;
  const right = sorted[mid] ?? 0;
  return (left + right) / 2;
}

function extractBoundedXySeries(
  rows: unknown,
  yFieldRaw?: unknown,
  xFieldRaw?: unknown,
): BoundedXyPair[] {
  if (!Array.isArray(rows)) return [];
  const yField =
    typeof yFieldRaw === 'string' && yFieldRaw.trim().length > 0
      ? yFieldRaw.trim()
      : null;
  const xField =
    typeof xFieldRaw === 'string' && xFieldRaw.trim().length > 0
      ? xFieldRaw.trim()
      : null;
  if ((yField && FORBIDDEN_PROPS.has(yField)) || (xField && FORBIDDEN_PROPS.has(xField))) {
    return [];
  }

  const out: BoundedXyPair[] = [];
  for (let idx = 0; idx < rows.length; idx += 1) {
    if (out.length >= MAX_SIEGEL_RM_SERIES_LEN) break;
    const item = rows[idx];
    if (yField) {
      if (
        item &&
        typeof item === 'object' &&
        Object.prototype.hasOwnProperty.call(item, yField)
      ) {
        const rec = item as Record<string, unknown>;
        const yRaw = rec[yField];
        const yNum = typeof yRaw === 'number' ? yRaw : Number(yRaw);
        if (!Number.isFinite(yNum)) continue;
        let xNum = idx;
        if (xField) {
          if (!Object.prototype.hasOwnProperty.call(item, xField)) continue;
          const xRaw = rec[xField];
          const parsedX = typeof xRaw === 'number' ? xRaw : Number(xRaw);
          if (!Number.isFinite(parsedX)) continue;
          xNum = parsedX;
        }
        out.push({ x: xNum, y: yNum });
      }
    } else {
      const yNum = typeof item === 'number' ? item : Number(item);
      if (Number.isFinite(yNum)) {
        out.push({ x: out.length, y: yNum });
      }
    }
  }
  return out;
}

export function gatewayInferencepoolEppKvVerdictOpenUI(
  kvUtilizationPctRaw: unknown,
  prefixHitPctRaw: unknown,
  eppP99MsRaw: unknown,
): string {
  const kvPct = toFiniteNumber(kvUtilizationPctRaw, 0);
  const hitPct = toFiniteNumber(prefixHitPctRaw, 100);
  const eppMs = toFiniteNumber(eppP99MsRaw, 0);
  if (kvPct >= 92 || eppMs >= 60 || hitPct < 30) {
    return 'KV-SATURATED-HOL-STALL-OR-EPP-OVERLOAD-RISK';
  }
  if (kvPct >= 80 || eppMs >= 20 || hitPct < 60) {
    return 'KV-UTILIZATION-CLIMB-OR-POD-QUEUE-SKEW-WATCH';
  }
  return 'EPP-KV-PREFIX-BALANCED-OBJECTIVE-SLO-HEALTHY';
}

export function kuberayServeGcsHealthVerdictOpenUI(
  queuedQueriesRaw: unknown,
  replicaStartsPerMinRaw: unknown,
  gcsRedisMemPctRaw: unknown,
): string {
  const queued = toFiniteNumber(queuedQueriesRaw, 0);
  const churn = toFiniteNumber(replicaStartsPerMinRaw, 0);
  const memPct = toFiniteNumber(gcsRedisMemPctRaw, 0);
  if (churn >= 8 || memPct >= 90 || queued >= 250) {
    return 'GCS-SENTINEL-OR-REPLICA-CHURN-RISK';
  }
  if (churn >= 2 || memPct >= 75 || queued >= 40) {
    return 'QUEUED-QUERIES-CLIMB-OR-REDIS-BACKLOG-WATCH';
  }
  return 'GCS-SENTINEL-QUORUM-HEALTHY-DAMPED-REPLICAS';
}

export function temporalStickyNexusBacklogVerdictOpenUI(
  stickyCacheSizeRaw: unknown,
  forcedEvictionsPerMinRaw: unknown,
  lockUserLatencyP99MsRaw: unknown,
): string {
  const sticky = toFiniteNumber(stickyCacheSizeRaw, 0);
  const evict = toFiniteNumber(forcedEvictionsPerMinRaw, 0);
  const lockMs = toFiniteNumber(lockUserLatencyP99MsRaw, 0);
  if (sticky <= 0 || lockMs >= 1500 || evict >= 120) {
    return 'STICKY-CACHE-COLD-REPLAY-OR-LOCK-DEADLOCK-RISK';
  }
  if (lockMs >= 300 || evict >= 20 || sticky < 200) {
    return 'FORCED-STICKY-EVICTION-OR-LOCK-CONTENTION-WATCH';
  }
  return 'STICKY-CACHE-WARM-NEXUS-CODEC-ENCRYPTED-HEALTHY';
}

export function icebergV3DeletionVectorHealthVerdictOpenUI(
  deleteVectorCountRaw: unknown,
  activeManifestCountRaw: unknown,
  orphanRetentionDaysRaw: unknown,
): string {
  const deletes = toFiniteNumber(deleteVectorCountRaw, 0);
  const manifests = toFiniteNumber(activeManifestCountRaw, 0);
  const orphanDays = toFiniteNumber(orphanRetentionDaysRaw, 7);
  if (orphanDays < 7 || manifests > 500 || deletes >= 5000) {
    return 'MANIFEST-EXPLOSION-OR-UNSAFE-ORPHAN-GC-RISK';
  }
  if (manifests >= 150 || deletes >= 500) {
    return 'MOR-DELETE-ACCUMULATION-OR-MANIFEST-DRIFT-WATCH';
  }
  return 'V3-PUFFIN-DV-COMPACTED-MANIFESTS-BOUNDED-HEALTHY';
}

export function gatewayInferencepoolEppPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-INFERENCEPOOL-POLICY';
  const mode = kv['eppFailureMode'] ?? '';
  const kvPct = Number(kv['kvCacheSaturationThresholdPct'] ?? NaN);
  const prio = Number(kv['objectivePriorityTier'] ?? NaN);
  const weight = Number(kv['prefixCacheScorerWeight'] ?? NaN);
  const reqHeader = kv['requireObjectiveHeaderMatch'] ?? '';
  const rejectLegacy = kv['rejectLegacyInferenceModelCrdMix'] ?? '';
  if (
    !['FailClose', 'FailOpen'].includes(mode) ||
    !Number.isInteger(kvPct) ||
    kvPct < 30 ||
    kvPct > 99 ||
    !Number.isInteger(prio) ||
    prio < -100 ||
    prio > 1000 ||
    !Number.isInteger(weight) ||
    weight < 1 ||
    weight > 100
  ) {
    return 'INVALID-INFERENCEPOOL-POLICY';
  }
  if (mode === 'FailOpen' || rejectLegacy !== 'true' || kvPct >= 95 || prio < 0) {
    return 'FAILOPEN-EPP-OR-LEGACY-CRD-MIX-RISK';
  }
  if (reqHeader !== 'true' || prio === 0 || kvPct > 86 || weight < 35) {
    return 'INFERENCEPOOL-KV-OR-PRIORITY-ZERO-WATCH';
  }
  return 'GATEWAY-INFERENCEPOOL-EPP-HARDENED';
}

export function kuberayServeGcsFtPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-KUBERAY-POLICY';
  const target = Number(kv['targetOngoingRequests'] ?? NaN);
  const maxReq = Number(kv['maxOngoingRequests'] ?? NaN);
  const metrics = Number(kv['metricsIntervalSec'] ?? NaN);
  const lookback = Number(kv['lookBackPeriodSec'] ?? NaN);
  const upscale = Number(kv['upscaleDelaySec'] ?? NaN);
  const agg = kv['aggregationMode'] ?? '';
  const keepalive = Number(kv['redisTcpKeepaliveSec'] ?? NaN);
  const cleanup = kv['enableGcsFtRedisCleanup'] ?? '';
  if (
    !['mean', 'max', 'min'].includes(agg) ||
    !Number.isInteger(target) ||
    target < 1 ||
    !Number.isInteger(maxReq) ||
    maxReq < target ||
    !Number.isInteger(metrics) ||
    metrics < 2 ||
    !Number.isInteger(lookback) ||
    lookback < metrics ||
    !Number.isInteger(upscale) ||
    !Number.isInteger(keepalive)
  ) {
    return 'INVALID-KUBERAY-POLICY';
  }
  if (cleanup !== 'true' || keepalive >= 60 || lookback <= metrics || maxReq > target * 4) {
    return 'QUEUE-PILEUP-OR-GCS-REDIS-LEAK-RISK';
  }
  if (upscale < metrics || agg === 'min' || maxReq > Math.ceil(target * 1.8) || keepalive > 40) {
    return 'KUBERAY-AUTOSCALE-OR-MIN-AGG-WATCH';
  }
  return 'KUBERAY-SERVE-GCS-FT-HARDENED';
}

export function dragonflyP2pOciPreheatPolicyVerdictOpenUI(specRaw: unknown): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-DRAGONFLY-POLICY';
  const pieceMiB = Number(kv['pieceLengthMiB'] ?? NaN);
  const parentLoad = Number(kv['parentLoadLimit'] ?? NaN);
  const backSource = Number(kv['backToSourceLimitPerSec'] ?? NaN);
  const verify = kv['verifyPieceBlake3Digest'] ?? '';
  const noHttp = kv['disablePlaintextHttpRegistryFallback'] ?? '';
  if (
    !Number.isInteger(pieceMiB) ||
    pieceMiB < 4 ||
    pieceMiB > 64 ||
    !Number.isInteger(parentLoad) ||
    parentLoad < 10 ||
    parentLoad > 500 ||
    !Number.isInteger(backSource) ||
    backSource < 1 ||
    backSource > 200
  ) {
    return 'INVALID-DRAGONFLY-POLICY';
  }
  if (verify !== 'true' || noHttp !== 'true' || backSource > 80 || parentLoad > 350) {
    return 'ORIGIN-THUNDERING-HERD-OR-DIGEST-RISK';
  }
  if (backSource > 25 || pieceMiB < 8 || parentLoad > 180) {
    return 'DRAGONFLY-ORIGIN-PULL-OR-PIECE-WATCH';
  }
  return 'DRAGONFLY-P2P-OCI-PREHEAT-HARDENED';
}

/**
 * Andrew F. Siegel (1982, Biometrika 69(1), 242-244) Repeated Median Slope Estimator:
 * Computes beta_RM = med_{1 <= i <= n} med_{j != i, x_j != x_i} ((y_j - y_i) / (x_j - x_i)).
 * Attains the maximal 50% finite-sample breakdown point (floor(n / 2) / n -> 50%) for
 * regression-equivariant linear trend estimation (upgrading Theil-Sen's 29.29% breakdown).
 */
export function siegelRepeatedMedianSlopeValueOpenUI(
  rows: unknown,
  yFieldRaw?: unknown,
  precisionRaw?: unknown,
  xFieldRaw?: unknown,
): number {
  const pairs = extractBoundedXySeries(rows, yFieldRaw, xFieldRaw);
  const n = pairs.length;
  if (n < 2) return 0;

  const precInt = Math.min(8, Math.max(0, Math.trunc(toFiniteNumber(precisionRaw, 4))));
  const outerMedians: number[] = [];

  for (let i = 0; i < n; i += 1) {
    const anchor = pairs[i];
    if (!anchor) continue;
    const innerSlopes: number[] = [];
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue;
      const partner = pairs[j];
      if (!partner) continue;
      const dx = partner.x - anchor.x;
      if (dx === 0) continue;
      const slope = (partner.y - anchor.y) / dx;
      if (Number.isFinite(slope)) {
        innerSlopes.push(slope);
      }
    }
    if (innerSlopes.length > 0) {
      innerSlopes.sort((a, b) => a - b);
      outerMedians.push(computeSortedMedian(innerSlopes));
    }
  }

  if (outerMedians.length === 0) return 0;
  outerMedians.sort((a, b) => a - b);
  const rmSlope = computeSortedMedian(outerMedians);
  const factor = 10 ** precInt;
  const rounded = Math.round(rmSlope * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export const BUILTIN_INFERENCEPOOL_KUBERAY_TEMPORALNEXUS_ICEBERGV3_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@GatewayInferencepoolEppKvVerdict',
      description:
        'Classify Kubernetes Gateway API InferencePool average KV-cache utilization %, prefix-indexer hit ratio %, and EPP scheduler P99 ms.',
      fn: (args) => gatewayInferencepoolEppKvVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KuberayServeGcsHealthVerdict',
      description:
        'Classify Ray Serve & KubeRay queued queries, replica start churn/min, and GCS Fault-Tolerance Redis memory utilization %.',
      fn: (args) => kuberayServeGcsHealthVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TemporalStickyNexusBacklogVerdict',
      description:
        'Classify Temporal sticky workflow cache size, forced sticky evictions/min, and per-workflow lock contention userlatency P99 ms.',
      fn: (args) => temporalStickyNexusBacklogVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@IcebergV3DeletionVectorHealthVerdict',
      description:
        'Classify Apache Iceberg v2/v3 Puffin deletion-vector count, active manifest count, and remove_orphan_files retention window days.',
      fn: (args) => icebergV3DeletionVectorHealthVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@GatewayInferencepoolEppPolicyVerdict',
      description:
        'Evaluate a Kubernetes Gateway API InferencePool FailClose EPP, KV-cache saturation threshold, InferenceObjective priority tier, and legacy CRD guard spec.',
      fn: (args) => gatewayInferencepoolEppPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@KuberayServeGcsFtPolicyVerdict',
      description:
        'Evaluate a Ray Serve & KubeRay target/max ongoing requests headroom, metrics/lookback interval, TCP keepalive, and GCS FT Redis cleanup policy spec.',
      fn: (args) => kuberayServeGcsFtPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@DragonflyP2pOciPreheatPolicyVerdict',
      description:
        'Evaluate a Dragonfly v2 P2P OCI model-weight distribution piece size, back-to-source rate cap, BLAKE3 piece digest, and HTTPS-only registry policy spec.',
      fn: (args) => dragonflyP2pOciPreheatPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@SiegelRepeatedMedianSlopeValue',
      description:
        'Compute Siegel (1982) 50%-breakdown, (4/pi^2 ~= 40.53%)-Gaussian-efficiency nested repeated-median linear slope estimator over a bounded series.',
      fn: (args) =>
        siegelRepeatedMedianSlopeValueOpenUI(args[0], args[1], args[2], args[3]),
    }),
  ];
