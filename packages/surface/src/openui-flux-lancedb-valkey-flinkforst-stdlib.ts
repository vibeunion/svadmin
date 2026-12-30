/**
 * Horizon-84: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * CNCF Flux CD v2.8+ OCI Cosign/Notation verification & drift remediation verdicts,
 * Lance V2 / LanceDB fragment compaction & version retention verdicts,
 * Valkey v9.0 LFU eviction, active defrag, replica buffer & Lua ACL verdicts,
 * Apache Flink v2.1+ ForSt disaggregated state & watermark idleness verdicts,
 * Flux CD / LanceDB V2 / Valkey v9.0 policy spec verdicts, and
 * Peter J. Huber (1964, Annals of Mathematical Statistics 35(1):73-101) /
 * P. J. Bickel (1975, JASA 70(350):428-434) / Huber & Ronchetti (2009)
 * 50%-breakdown-point, 95%-asymptotic-Gaussian-efficiency MAD-standardized
 * One-Step Huber M-Estimator of Location (default tuning constant k = 1.345)
 * (@HuberOneStepLocationValue — 549 built-in extended stdlib functions!).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_HUBER_LOCATION_SERIES_LEN = 256;
const HUBER_SCALE_EPSILON = 1e-14;

export const HUBER_ONESTEP_LOCATION_DEFAULT_K = 1.345;
export const HUBER_ONESTEP_LOCATION_BREAKDOWN_POINT = 0.5;
export const HUBER_MAD_GAUSSIAN_CONSISTENCY = 1.4826;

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
    if (series.length >= MAX_HUBER_LOCATION_SERIES_LEN) break;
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

export function fluxOciCosignDriftRemediationVerdictOpenUI(
  reconcileLagSecondsRaw: unknown,
  driftedResourceCountRaw: unknown,
  controllerMemoryUsagePctRaw: unknown,
): string {
  const lag = toFiniteNumber(reconcileLagSecondsRaw, 0);
  const drift = toFiniteNumber(driftedResourceCountRaw, 0);
  const mem = toFiniteNumber(controllerMemoryUsagePctRaw, 0);
  if (lag >= 600 || drift >= 5 || mem >= 88) {
    return 'UNVERIFIED-OCI-FORCE-PRUNE-OR-OOM-STALL-RISK';
  }
  if (lag >= 120 || drift >= 1 || mem >= 72) {
    return 'KEYLESS-ROOT-WARN-DRIFT-OR-CONCURRENCY-WATCH';
  }
  return 'OCI-COSIGN-PINNED-DRIFT-REMEDIATION-HEALTHY';
}

export function lancedbV2FragmentCompactionRetentionVerdictOpenUI(
  uncompactedSmallFragmentCountRaw: unknown,
  deletionTombstoneRatioPctRaw: unknown,
  occCommitConflictRatePctRaw: unknown,
): string {
  const frags = toFiniteNumber(uncompactedSmallFragmentCountRaw, 0);
  const tomb = toFiniteNumber(deletionTombstoneRatioPctRaw, 0);
  const occ = toFiniteNumber(occCommitConflictRatePctRaw, 0);
  if (frags >= 500 || tomb >= 35 || occ >= 8) {
    return 'TINY-FRAGMENT-IOPS-STORM-OR-UNVERIFIED-GC-RISK';
  }
  if (frags >= 100 || tomb >= 15 || occ >= 2) {
    return 'SMALL-FRAGMENT-BACKLOG-OR-TOMBSTONE-WATCH';
  }
  return 'V2-COMPACTED-VERIFIED-GC-HNSW-HEALTHY';
}

export function valkeyEvictionDefragReplBufferAclVerdictOpenUI(
  usedMemoryRatioPctRaw: unknown,
  memFragmentationRatioRaw: unknown,
  replicaBufferUtilizationPctRaw: unknown,
): string {
  const mem = toFiniteNumber(usedMemoryRatioPctRaw, 0);
  const frag = toFiniteNumber(memFragmentationRatioRaw, 1.0);
  const repl = toFiniteNumber(replicaBufferUtilizationPctRaw, 0);
  if (mem >= 92 || frag >= 2.2 || repl >= 85) {
    return 'NOEVICTION-STALL-REPL-RESYNC-LOOP-OR-LUA-ACL-RISK';
  }
  if (mem >= 78 || frag >= 1.5 || repl >= 55) {
    return 'MEMORY-PRESSURE-FRAG-RATIO-OR-REPLBUFFER-WATCH';
  }
  return 'LFU-DEFRAG-BOUNDED-REPLBUFFER-ACL-HEALTHY';
}

export function flinkForstDisaggregatedWatermarkIdlenessVerdictOpenUI(
  forstBlockCacheHitRatePctRaw: unknown,
  idlePartitionFrozenWatermarkSecRaw: unknown,
  checkpointAlignmentDurationMsRaw: unknown,
): string {
  const hit = toFiniteNumber(forstBlockCacheHitRatePctRaw, 100);
  const idle = toFiniteNumber(idlePartitionFrozenWatermarkSecRaw, 0);
  const align = toFiniteNumber(checkpointAlignmentDurationMsRaw, 0);
  if (hit < 85 || idle >= 120 || align >= 30000) {
    return 'IDLE-PARTITION-FROZEN-WATERMARK-OR-STATE-OOM-RISK';
  }
  if (hit < 90 || idle >= 30 || align >= 5000) {
    return 'FORST-CACHE-DIP-OR-CHECKPOINT-ALIGNMENT-WATCH';
  }
  return 'FORST-SSD-CACHE-IDLE-WATERMARK-UNALIGNED-HEALTHY';
}

export function fluxOciVerifyDriftRemediationPolicyVerdictOpenUI(
  specRaw: unknown,
): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-FLUX-OCI-VERIFY-POLICY';
  const profile = kv['reconciliationProfile'] ?? '';
  const provider = kv['ociVerifyProvider'] ?? '';
  const rootPinned = kv['trustedRootPinned'];
  const prune = kv['pruneEnabled'];
  const statefulSafe = kv['statefulPruneDisabledAnnotation'];
  const force = kv['forceRecreateEnabled'];
  const drift = kv['helmDriftDetectionMode'] ?? '';
  const retries = Number(kv['upgradeRemediationRetries'] ?? NaN);
  const workers = Number(kv['kustomizeConcurrentWorkers'] ?? NaN);
  const cvePatched = kv['sourceControllerCve202647680Patched'];

  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['cosign', 'notation', 'none'].includes(provider) ||
    !['enabled', 'warn', 'disabled'].includes(drift) ||
    !Number.isInteger(retries) ||
    retries < -1 ||
    retries > 10 ||
    !Number.isInteger(workers) ||
    workers < 1 ||
    workers > 64 ||
    (rootPinned !== 'true' && rootPinned !== 'false') ||
    (prune !== 'true' && prune !== 'false') ||
    (statefulSafe !== 'true' && statefulSafe !== 'false') ||
    (force !== 'true' && force !== 'false') ||
    (cvePatched !== 'true' && cvePatched !== 'false')
  ) {
    return 'INVALID-FLUX-OCI-VERIFY-POLICY';
  }
  if (
    provider === 'none' ||
    force === 'true' ||
    (prune === 'true' && statefulSafe !== 'true') ||
    cvePatched !== 'true' ||
    workers >= 20 ||
    retries === 0
  ) {
    return 'UNVERIFIED-OCI-UNPROTECTED-PRUNE-FORCE-OR-CVE2026-47680-RISK';
  }
  if (
    rootPinned !== 'true' ||
    drift !== 'enabled' ||
    retries < 2 ||
    workers > 12
  ) {
    return 'KEYLESS-UNPINNED-ROOT-WARN-DRIFT-OR-HIGH-CONCURRENCY-WATCH';
  }
  return 'OCI-COSIGN-PINNED-DRIFT-REMEDIATION-CVE2026-47680-HARDENED';
}

export function lancedbFragmentCompactionVersionRetentionPolicyVerdictOpenUI(
  specRaw: unknown,
): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-LANCEDB-COMPACTION-POLICY';
  const profile = kv['datasetProfile'] ?? '';
  const ver = kv['dataStorageVersion'] ?? '';
  const rows = Number(kv['targetRowsPerFragment'] ?? NaN);
  const thresh = Number(kv['materializeDeletionsThreshold'] ?? NaN);
  const overlays = Number(kv['maxOverlaysPerFragment'] ?? NaN);
  const hours = Number(kv['cleanupOlderThanHours'] ?? NaN);
  const delUnv = kv['deleteUnverifiedEnabled'];
  const cloneTag = kv['shallowCloneSourceTagged'];
  const idx = kv['vectorIndexType'] ?? '';

  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['2.0', '2.1', '2.2', '2.3'].includes(ver) ||
    !Number.isInteger(rows) ||
    rows < 1024 ||
    rows > 16777216 ||
    !Number.isFinite(thresh) ||
    thresh < 0.01 ||
    thresh > 1.0 ||
    !Number.isInteger(overlays) ||
    overlays < 1 ||
    overlays > 100 ||
    !Number.isInteger(hours) ||
    hours < 1 ||
    hours > 2160 ||
    !['IVF_HNSW_SQ', 'IVF_PQ', 'IVF_RQ'].includes(idx) ||
    (delUnv !== 'true' && delUnv !== 'false') ||
    (cloneTag !== 'true' && cloneTag !== 'false')
  ) {
    return 'INVALID-LANCEDB-COMPACTION-POLICY';
  }
  if (
    delUnv === 'true' ||
    ver === '2.3' ||
    rows < 32768 ||
    hours < 2 ||
    cloneTag !== 'true' ||
    overlays > 20
  ) {
    return 'DELETE-UNVERIFIED-ACTIVE-WRITER-CORRUPTION-OR-UNSTABLE-V23-RISK';
  }
  if (
    rows < 524288 ||
    thresh > 0.2 ||
    overlays > 10 ||
    hours < 24 ||
    idx !== 'IVF_HNSW_SQ'
  ) {
    return 'HIGH-TOMBSTONE-OVERLAY-SHORT-RETENTION-OR-PQ-RECALL-WATCH';
  }
  return 'LANCE-V2-COMPACTED-VERIFIED-RETENTION-HNSW-SQ-HARDENED';
}

export function valkeyMemoryEvictionLuaAclPolicyVerdictOpenUI(
  specRaw: unknown,
): string {
  const kv = parseSafeDirectives(specRaw);
  if (!kv) return 'INVALID-VALKEY-MEMORY-ACL-POLICY';
  const profile = kv['clusterProfile'] ?? '';
  const policy = kv['maxmemoryPolicy'] ?? '';
  const defragMb = Number(kv['activeDefragIgnoreMb'] ?? NaN);
  const defragPct = Number(kv['activeDefragThresholdLowerPct'] ?? NaN);
  const replMb = Number(kv['replicaOutputBufferHardMb'] ?? NaN);
  const pubMb = Number(kv['pubsubOutputBufferHardMb'] ?? NaN);
  const noLua = kv['luaEvalScriptingDisabledForApps'];
  const patched = kv['valkeyVersionCve202549844Patched'];
  const tls = kv['tlsResp3Enforced'];

  if (
    !/^[a-z][a-z0-9_-]{2,62}$/u.test(profile) ||
    !['allkeys-lfu', 'volatile-lfu', 'allkeys-lru', 'volatile-ttl', 'noeviction'].includes(policy) ||
    !Number.isInteger(defragMb) ||
    defragMb < 1 ||
    defragMb > 4096 ||
    !Number.isInteger(defragPct) ||
    defragPct < 1 ||
    defragPct > 100 ||
    !Number.isInteger(replMb) ||
    replMb < 0 ||
    replMb > 16384 ||
    !Number.isInteger(pubMb) ||
    pubMb < 0 ||
    pubMb > 4096 ||
    (noLua !== 'true' && noLua !== 'false') ||
    (patched !== 'true' && patched !== 'false') ||
    (tls !== 'true' && tls !== 'false')
  ) {
    return 'INVALID-VALKEY-MEMORY-ACL-POLICY';
  }
  if (
    policy === 'noeviction' ||
    replMb === 0 ||
    pubMb === 0 ||
    defragPct < 5 ||
    (patched !== 'true' && noLua !== 'true') ||
    tls !== 'true'
  ) {
    return 'NOEVICTION-CACHE-UNLIMITED-BUFFER-OR-CVE2025-49844-LUA-RISK';
  }
  if (
    replMb < 512 ||
    defragMb < 100 ||
    defragPct < 10 ||
    policy === 'volatile-ttl' ||
    noLua !== 'true' ||
    patched !== 'true'
  ) {
    return 'SMALL-REPL-BUFFER-LOW-DEFRAG-THRESHOLD-OR-TTL-EVICTION-WATCH';
  }
  return 'LFU-BOUNDED-REPLBUFFER-LUA-ACL-CVE2025-49844-HARDENED';
}

/**
 * Peter J. Huber (1964, Ann. Math. Statist. 35(1):73-101) / P. J. Bickel (1975, JASA 70(350):428-434)
 * MAD-standardized One-Step Huber M-Estimator of Location:
 *   T_0 = median(x), S_0 = 1.4826 * median(|x_i - T_0|)
 *   psi_k(u) = max(-k, min(k, u)), default k = 1.345 (95% Gaussian efficiency, 50% breakdown)
 *   mu_H1 = T_0 + S_0 * sum(psi_k((x_i - T_0)/S_0)) / count(|x_i - T_0|/S_0 <= k)
 */
export function huberOneStepLocationValueOpenUI(
  rowsRaw: unknown,
  fieldOrKRaw?: unknown,
  kOrDecimalsRaw?: unknown,
  decimalsMaybeRaw?: unknown,
): number {
  const hasFieldArg =
    typeof fieldOrKRaw === 'string' &&
    fieldOrKRaw.trim().length > 0 &&
    Number.isNaN(Number(fieldOrKRaw));

  const series = extractBoundedScalarSeries(
    rowsRaw,
    hasFieldArg ? fieldOrKRaw : undefined,
  );
  if (series.length === 0) return 0;

  const rawK = hasFieldArg ? kOrDecimalsRaw : fieldOrKRaw;
  const rawDecimals = hasFieldArg ? decimalsMaybeRaw : kOrDecimalsRaw;

  const parsedK =
    rawK === undefined || rawK === null || rawK === ''
      ? HUBER_ONESTEP_LOCATION_DEFAULT_K
      : toFiniteNumber(rawK, HUBER_ONESTEP_LOCATION_DEFAULT_K);
  const k = Math.min(5.0, Math.max(0.5, parsedK));

  const parsedDecimals =
    rawDecimals === undefined || rawDecimals === null || rawDecimals === ''
      ? 4
      : Math.trunc(toFiniteNumber(rawDecimals, 4));
  const decimals = Math.min(8, Math.max(0, parsedDecimals));
  const factor = 10 ** decimals;

  if (series.length === 1) {
    return Math.round((series[0] ?? 0) * factor) / factor;
  }

  const sorted = [...series].sort((a, b) => a - b);
  const t0 = computeSortedMedian(sorted);
  const absDevs = sorted.map((x) => Math.abs(x - t0)).sort((a, b) => a - b);
  const s0 = HUBER_MAD_GAUSSIAN_CONSISTENCY * computeSortedMedian(absDevs);

  if (s0 <= HUBER_SCALE_EPSILON) {
    return Math.round(t0 * factor) / factor;
  }

  let psiSum = 0;
  let inlierCount = 0;
  for (const x of sorted) {
    const u = (x - t0) / s0;
    if (Math.abs(u) <= k) {
      psiSum += u;
      inlierCount += 1;
    } else {
      psiSum += u > 0 ? k : -k;
    }
  }

  if (inlierCount === 0) {
    return Math.round(t0 * factor) / factor;
  }

  const estimate = t0 + (s0 * psiSum) / inlierCount;
  return Math.round(estimate * factor) / factor;
}

export const BUILTIN_FLUX_LANCEDB_VALKEY_FLINKFORST_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@FluxOciCosignDriftRemediationVerdict',
      description:
        'Classify CNCF Flux CD OCI verification reconcile lag seconds, drifted resource count, and kustomize-controller memory utilization %.',
      fn: (args) =>
        fluxOciCosignDriftRemediationVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@LancedbV2FragmentCompactionVerdict',
      description:
        'Classify Lance V2 / LanceDB uncompacted small-fragment backlog, deletion tombstone overlay %, and OCC manifest commit conflict rate %.',
      fn: (args) =>
        lancedbV2FragmentCompactionRetentionVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ValkeyEvictionDefragReplBufferVerdict',
      description:
        'Classify Valkey v9.0 LFU used memory ratio %, allocator fragmentation ratio, and replica output-buffer utilization %.',
      fn: (args) =>
        valkeyEvictionDefragReplBufferAclVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FlinkForstWatermarkIdlenessVerdict',
      description:
        'Classify Apache Flink v2.1+ ForSt disaggregated SSD block-cache hit %, idle-partition frozen watermark seconds, and checkpoint alignment duration ms.',
      fn: (args) =>
        flinkForstDisaggregatedWatermarkIdlenessVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FluxOciVerifyDriftPolicyVerdict',
      description:
        'Evaluate a CNCF Flux CD OCI Cosign/Notation signature verification, stateful prune protection, force-recreate guard, Helm drift remediation, and CVE-2026-47680 policy spec.',
      fn: (args) => fluxOciVerifyDriftRemediationPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@LancedbFragmentRetentionPolicyVerdict',
      description:
        'Evaluate a Lance V2 / LanceDB target_rows_per_fragment, deletion tombstone threshold, 7-day unverified GC guard, shallow-clone tagging, and vector index policy spec.',
      fn: (args) => lancedbFragmentCompactionVersionRetentionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@ValkeyMemoryEvictionLuaAclPolicyVerdict',
      description:
        'Evaluate a Valkey v9.0 LFU eviction, active defrag threshold, bounded replica/pubsub output buffer, -@scripting Lua ACL, and CVE-2025-49844 policy spec.',
      fn: (args) => valkeyMemoryEvictionLuaAclPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@HuberOneStepLocationValue',
      description:
        'Compute Huber (1964) / Bickel (1975) 50%-breakdown, 95%-Gaussian-efficiency MAD-standardized One-Step Huber M-Estimator of Location (default k = 1.345) over scalar or record series.',
      fn: (args) =>
        huberOneStepLocationValueOpenUI(args[0], args[1], args[2], args[3]),
    }),
  ];
