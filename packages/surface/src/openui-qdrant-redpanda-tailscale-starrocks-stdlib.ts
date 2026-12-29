/**
 * Horizon-76: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Qdrant HNSW quantization & payload-index verdicts, Redpanda Tiered Storage &
 * NVMe Raft cache verdicts, Tailscale SSH fail-closed session recorder & device
 * posture verdicts, StarRocks shared-data lakehouse CN DataCache & disk-spill verdicts,
 * Qdrant / Redpanda / Tailscale policy spec verdicts, and Corrado Gini (1912) /
 * H. A. David (1968, Biometrika 55(3), 573-575) / Yitzhaki (2003) O(n log n) L-moment
 * Gaussian-consistent scale dispersion estimator (@GiniMeanDifferenceScaleValue).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_GMD_SERIES_LEN = 2048;
// sqrt(pi) / 2 = 1.7724538509055160273 / 2
const GINI_GAUSSIAN_CONSISTENCY = 0.886226925452758;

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
    if (out.length >= MAX_GMD_SERIES_LEN) break;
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
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(k) || !v) return null;
    kv[k] = v;
  }
  return kv;
}

export function qdrantHnswQuantizationVerdictOpenUI(
  recallAt10PctRaw: unknown,
  quantizedRamSavingsPctRaw: unknown,
  unindexedPayloadScanPctRaw: unknown,
): string {
  const recall = toFiniteNumber(recallAt10PctRaw, 100);
  const ramSave = toFiniteNumber(quantizedRamSavingsPctRaw, 75);
  const scanPct = toFiniteNumber(unindexedPayloadScanPctRaw, 0);
  if (recall < 88 || scanPct >= 25) {
    return 'RECALL-COLLAPSE-OR-UNINDEXED-PAYLOAD-OOM-RISK';
  }
  if (recall < 95 || ramSave < 35 || scanPct >= 5) {
    return 'RESCORE-OVERSAMPLING-OR-RAM-DRIFT-WATCH';
  }
  return 'QDRANT-HNSW-QUANTIZED-INDEXED-FAST';
}

export function redpandaTieredStorageVerdictOpenUI(
  cloudUploadLagSecRaw: unknown,
  localNvmeCacheHitPctRaw: unknown,
  raftWriteBlockedPerMinRaw: unknown,
): string {
  const lagSec = toFiniteNumber(cloudUploadLagSecRaw, 0);
  const cacheHit = toFiniteNumber(localNvmeCacheHitPctRaw, 100);
  const raftBlocked = toFiniteNumber(raftWriteBlockedPerMinRaw, 0);
  if (lagSec >= 600 || raftBlocked >= 10 || cacheHit < 55) {
    return 'TIERED-BACKLOG-DISK-FULL-OR-RAFT-STALL-RISK';
  }
  if (lagSec >= 120 || raftBlocked > 0 || cacheHit < 82) {
    return 'UPLOAD-LAG-OR-CACHE-EVICTION-WATCH';
  }
  return 'REDPANDA-TIERED-S3-NVME-RAFT-FAST';
}

export function tailscaleSshRecorderVerdictOpenUI(
  unrecordedFailOpenSessionsRaw: unknown,
  devicePostureRejectsPerMinRaw: unknown,
  checkReauthOverdueSessionsRaw: unknown,
): string {
  const unrecorded = toFiniteNumber(unrecordedFailOpenSessionsRaw, 0);
  const postureRej = toFiniteNumber(devicePostureRejectsPerMinRaw, 0);
  const reauthDue = toFiniteNumber(checkReauthOverdueSessionsRaw, 0);
  if (unrecorded > 0 || postureRej >= 25) {
    return 'FAILOPEN-UNRECORDED-OR-POSTURE-BYPASS-RISK';
  }
  if (reauthDue > 0 || postureRej >= 5) {
    return 'CHECK-REAUTH-DUE-OR-RECORDER-LATENCY-WATCH';
  }
  return 'TAILSCALE-SSH-FAILCLOSED-POSTURE-VERIFIED';
}

export function starrocksCnDatacacheSpillVerdictOpenUI(
  datacacheHitPctRaw: unknown,
  diskSpillGbPerMinRaw: unknown,
  remoteIoQueueLatencyMsRaw: unknown,
): string {
  const cacheHit = toFiniteNumber(datacacheHitPctRaw, 100);
  const spillGb = toFiniteNumber(diskSpillGbPerMinRaw, 0);
  const ioMs = toFiniteNumber(remoteIoQueueLatencyMsRaw, 0);
  if (cacheHit < 60 || spillGb >= 40 || ioMs >= 250) {
    return 'CN-SPILL-THRASH-OR-OBJECT-IO-SATURATION-RISK';
  }
  if (cacheHit < 85 || spillGb >= 8 || ioMs >= 80) {
    return 'MODERATE-SPILL-OR-REMOTE-SCAN-WATCH';
  }
  return 'STARROCKS-CN-DATACACHE-ZERO-SPILL-FAST';
}

export function qdrantCollectionPolicyVerdictOpenUI(raw: unknown): string {
  const kv = parseKvPolicy(raw);
  if (!kv) return 'INVALID-QDRANT-SPEC';
  const col = kv['collectionName'] ?? '';
  const quant = kv['quantizationMode'] ?? '';
  const m = Number(kv['hnswM'] ?? NaN);
  const ef = Number(kv['efConstruct'] ?? NaN);
  const onDisk = kv['onDiskVectors'] ?? '';
  const idx = kv['payloadTenantIndexField'] ?? '';
  const strict = kv['enforceStrictModeMaxSearchLimit'] ?? '';
  if (
    !/^[a-z][a-z0-9_-]{1,62}$/u.test(col) ||
    !['scalar_int8', 'binary_1bit', 'product_x16', 'none'].includes(quant) ||
    !Number.isInteger(m) ||
    m < 8 ||
    m > 64 ||
    !Number.isInteger(ef) ||
    ef < 64 ||
    ef > 512 ||
    (onDisk !== 'true' && onDisk !== 'false') ||
    !/^[a-z][a-z0-9_]{1,47}$/u.test(idx) ||
    (strict !== 'true' && strict !== 'false')
  ) {
    return 'INVALID-QDRANT-SPEC';
  }
  if (strict !== 'true' || (quant === 'none' && onDisk !== 'true') || m > 48) {
    return 'QDRANT-UNBOUNDED-RAM-OR-SEARCH-OOM-RISK';
  }
  if (quant === 'none' || ef > 256 || onDisk !== 'true') {
    return 'QDRANT-UNQUANTIZED-OR-EFCONSTRUCT-WATCH';
  }
  return 'QDRANT-HNSW-POLICY-HARDENED';
}

export function redpandaRackTieredPolicyVerdictOpenUI(raw: unknown): string {
  const kv = parseKvPolicy(raw);
  if (!kv) return 'INVALID-REDPANDA-SPEC';
  const prof = kv['topicClusterProfile'] ?? '';
  const mode = kv['cloudStorageMode'] ?? '';
  const rf = Number(kv['replicationFactor'] ?? NaN);
  const cachePct = Number(kv['localCacheMaxPercent'] ?? NaN);
  const lagSec = Number(kv['uploadLagAlertSec'] ?? NaN);
  const rack = kv['enforceRackAwareness'] ?? '';
  const wcache = kv['writeCachingMode'] ?? '';
  if (
    !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(prof) ||
    !['read_write', 'write_only', 'local_only'].includes(mode) ||
    ![3, 5].includes(rf) ||
    !Number.isInteger(cachePct) ||
    cachePct < 20 ||
    cachePct > 95 ||
    !Number.isInteger(lagSec) ||
    lagSec < 15 ||
    lagSec > 3600 ||
    (rack !== 'true' && rack !== 'false') ||
    !['false', 'relaxed'].includes(wcache)
  ) {
    return 'INVALID-REDPANDA-SPEC';
  }
  if (rack !== 'true' || wcache === 'relaxed' || mode === 'local_only' || cachePct > 90) {
    return 'REDPANDA-RACK-BLIND-OR-RELAXED-FSYNC-RISK';
  }
  if (mode === 'write_only' || cachePct > 80 || lagSec > 300) {
    return 'REDPANDA-CACHE-OR-TIERING-WATCH';
  }
  return 'REDPANDA-TIERED-RACK-HARDENED';
}

export function tailscaleAclSshPolicyVerdictOpenUI(raw: unknown): string {
  const kv = parseKvPolicy(raw);
  if (!kv) return 'INVALID-TAILSCALE-SPEC';
  const rule = kv['tailnetRuleName'] ?? '';
  const act = kv['sshAction'] ?? '';
  const period = Number(kv['checkPeriodMinutes'] ?? NaN);
  const rec = kv['recorderFailureMode'] ?? '';
  const tag = kv['requireDevicePostureTag'] ?? '';
  const root = kv['allowRootPrincipal'] ?? '';
  if (
    !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(rule) ||
    !['check', 'accept'].includes(act) ||
    !Number.isInteger(period) ||
    period < 15 ||
    period > 1440 ||
    !['fail_closed', 'fail_open'].includes(rec) ||
    (tag !== 'true' && tag !== 'false') ||
    (root !== 'true' && root !== 'false')
  ) {
    return 'INVALID-TAILSCALE-SPEC';
  }
  if (rec === 'fail_open' || tag !== 'true' || (root === 'true' && act === 'accept')) {
    return 'TAILSCALE-FAILOPEN-OR-UNVERIFIED-ROOT-RISK';
  }
  if (act === 'accept' || period > 240 || root === 'true') {
    return 'TAILSCALE-SSH-WINDOW-OR-ACCEPT-WATCH';
  }
  return 'TAILSCALE-SSH-RECORDER-HARDENED';
}

/**
 * Corrado Gini (1912, Variabilita e mutabilita) & H. A. David (1968, Biometrika 55(3), 573-575)
 * Gaussian-consistent L-moment scale dispersion estimator (97.79% Gaussian ARE):
 * GMD(X) = [2 / (n * (n - 1))] * sum_{i=1}^n (2i - n - 1) X_{(i)}
 * sigma_Gini = (sqrt(pi) / 2) * GMD(X) = 0.886226925452758 * GMD(X).
 */
export function giniMeanDifferenceScaleValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const xs = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  const n = xs.length;
  if (n <= 1) return 0;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const factor = 10 ** dec;

  const sorted = [...xs].sort((a, b) => a - b);
  let weightedSum = 0;
  for (let idx = 0; idx < n; idx += 1) {
    const i1 = idx + 1;
    weightedSum += (2 * i1 - n - 1) * (sorted[idx] ?? 0);
  }
  const gmd = (2 * weightedSum) / (n * (n - 1));
  const scaled = GINI_GAUSSIAN_CONSISTENCY * Math.max(0, gmd);
  return Math.round(scaled * factor) / factor;
}

export const BUILTIN_QDRANT_REDPANDA_TAILSCALE_STARROCKS_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@QdrantHnswQuantizationVerdict',
      description:
        'Classify Qdrant HNSW quantization Recall@10 %, quantized RAM savings %, and unindexed tenant payload scan %.',
      fn: (args) => qdrantHnswQuantizationVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RedpandaTieredStorageVerdict',
      description:
        'Classify Redpanda Tiered Storage S3 upload lag seconds, local NVMe read-cache hit %, and Raft write-blocked rate.',
      fn: (args) => redpandaTieredStorageVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TailscaleSshRecorderVerdict',
      description:
        'Classify Tailscale SSH fail-open unrecorded sessions, device-posture rejections/min, and check re-auth overdue sessions.',
      fn: (args) => tailscaleSshRecorderVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@StarrocksCnDatacacheSpillVerdict',
      description:
        'Classify StarRocks lakehouse Compute Node NVMe DataCache hit %, disk spill GB/min, and S3 remote I/O queue latency ms.',
      fn: (args) => starrocksCnDatacacheSpillVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@QdrantCollectionPolicyVerdict',
      description:
        'Evaluate a Qdrant HNSW quantization mode, m/efConstruct, on-disk vectors, tenant payload index, and strict search limit spec.',
      fn: (args) => qdrantCollectionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@RedpandaRackTieredPolicyVerdict',
      description:
        'Evaluate a Redpanda Tiered Storage mode, replication factor, NVMe cache cap, rack awareness, and Raft fsync spec.',
      fn: (args) => redpandaRackTieredPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TailscaleAclSshPolicyVerdict',
      description:
        'Evaluate a Tailscale ACL SSH check/accept action, check period, fail-closed session recorder, and device posture spec.',
      fn: (args) => tailscaleAclSshPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@GiniMeanDifferenceScaleValue',
      description:
        'Compute Corrado Gini (1912) & David (1968) O(n log n) L-moment Gaussian-consistent scale dispersion estimator (sqrt(pi)/2 * GMD) over a bounded numeric series or object field.',
      fn: (args) => giniMeanDifferenceScaleValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
