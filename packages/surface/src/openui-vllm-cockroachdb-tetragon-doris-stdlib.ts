/**
 * Horizon-75: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * vLLM PagedAttention KV-cache preemption & prefix-hit verdicts, CockroachDB
 * multi-region survival closed-timestamp & domicile verdicts, Cilium Tetragon
 * eBPF ring-buffer drop & Sigkill rate verdicts, Apache Doris BE compaction score
 * & MemTable E-235 stall verdicts, vLLM / CockroachDB / Tetragon policy spec verdicts,
 * and Shamos (1976) / Bickel & Lehmann (1976) pairwise Walsh-difference Gaussian-consistent
 * robust scale dispersion estimator (@ShamosBickelPairwiseScaleValue).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_SB_SERIES_LEN = 256;
// 1 / (sqrt(2) * Phi^{-1}(3/4)) = 1 / (1.4142135623730951 * 0.6744897501960817)
const SHAMOS_BICKEL_GAUSSIAN_CONSISTENCY = 1.048357977211552;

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
    if (out.length >= MAX_SB_SERIES_LEN) break;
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

export function vllmKvcachePreemptionVerdictOpenUI(
  kvCacheUsagePctRaw: unknown,
  preemptionRecomputePerMinRaw: unknown,
  prefixCacheHitPctRaw: unknown,
): string {
  const kvPct = toFiniteNumber(kvCacheUsagePctRaw, 0);
  const preemptions = toFiniteNumber(preemptionRecomputePerMinRaw, 0);
  const prefixHit = toFiniteNumber(prefixCacheHitPctRaw, 100);
  if (kvPct >= 95 || preemptions >= 15 || prefixHit < 20) {
    return 'PREEMPTION-RECOMPUTE-THRASH-OR-OOM-RISK';
  }
  if (kvPct >= 85 || preemptions > 0 || prefixHit < 50) {
    return 'ELEVATED-KVCACHE-OR-PREFIX-MISS-WATCH';
  }
  return 'VLLM-PAGEDATTENTION-PREFIX-FAST';
}

export function cockroachSurvivalClosedtsVerdictOpenUI(
  closedTimestampLagMsRaw: unknown,
  crossRegionLeaseholderSkewPctRaw: unknown,
  nonDomiciledRangesCountRaw: unknown,
): string {
  const lagMs = toFiniteNumber(closedTimestampLagMsRaw, 0);
  const skewPct = toFiniteNumber(crossRegionLeaseholderSkewPctRaw, 0);
  const nonDomiciled = toFiniteNumber(nonDomiciledRangesCountRaw, 0);
  if (lagMs >= 15000 || nonDomiciled > 0 || skewPct >= 35) {
    return 'REGION-QUORUM-FRAGILE-OR-DOMICILE-DRIFT-RISK';
  }
  if (lagMs >= 5000 || skewPct >= 15) {
    return 'ELEVATED-CLOSEDTS-OR-LEASE-SKEW-WATCH';
  }
  return 'COCKROACH-REGION-SURVIVAL-DOMICILED-FAST';
}

export function tetragonRingbufSigkillVerdictOpenUI(
  ringbufLostEventsPerMinRaw: unknown,
  sigkillEnforcementsPerMinRaw: unknown,
  unratelimitedOverridesCountRaw: unknown,
): string {
  const lost = toFiniteNumber(ringbufLostEventsPerMinRaw, 0);
  const sigkills = toFiniteNumber(sigkillEnforcementsPerMinRaw, 0);
  const unratelimited = toFiniteNumber(unratelimitedOverridesCountRaw, 0);
  if (lost >= 20 || sigkills >= 120 || unratelimited > 0) {
    return 'RINGBUF-EVENT-DROP-OR-SIGKILL-STORM-RISK';
  }
  if (lost > 0 || sigkills >= 25) {
    return 'MINOR-RINGBUF-PRESSURE-OR-BURST-WATCH';
  }
  return 'TETRAGON-ZERO-DROP-SIGKILL-SCOPED';
}

export function dorisBeCompactionMemtableVerdictOpenUI(
  maxTabletCompactionScoreRaw: unknown,
  memtableFlushQueueDepthRaw: unknown,
  tooManyVersionErrorsPerMinRaw: unknown,
): string {
  const score = toFiniteNumber(maxTabletCompactionScoreRaw, 0);
  const flushQ = toFiniteNumber(memtableFlushQueueDepthRaw, 0);
  const e235 = toFiniteNumber(tooManyVersionErrorsPerMinRaw, 0);
  if (score >= 1000 || e235 > 0 || flushQ >= 64) {
    return 'STATUS-E-235-VERSION-STALL-OR-OOM-RISK';
  }
  if (score >= 400 || flushQ >= 20) {
    return 'COMPACTION-BACKLOG-OR-FLUSH-QUEUE-WATCH';
  }
  return 'DORIS-BE-COMPACTION-MEMTABLE-CLEAN';
}

export function vllmPagedattentionPolicyVerdictOpenUI(raw: unknown): string {
  const kv = parseKvPolicy(raw);
  if (!kv) return 'INVALID-VLLM-SPEC';
  const profile = kv['engineProfile'] ?? '';
  const dtype = kv['kvCacheDtype'] ?? '';
  const vram = Number(kv['gpuMemoryUtilizationPct'] ?? NaN);
  const blk = Number(kv['blockSizeTokens'] ?? NaN);
  const batch = Number(kv['maxNumBatchedTokens'] ?? NaN);
  const hash = kv['prefixCachingHashAlgo'] ?? '';
  const iso = kv['enforceTenantLoraIsolation'] ?? '';
  if (
    !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(profile) ||
    !['auto', 'fp8_e4m3', 'fp8_e5m2'].includes(dtype) ||
    !Number.isInteger(vram) ||
    vram < 50 ||
    vram > 98 ||
    ![8, 16, 32].includes(blk) ||
    !Number.isInteger(batch) ||
    batch < 256 ||
    batch > 131072 ||
    !['sha256', 'builtin'].includes(hash) ||
    (iso !== 'true' && iso !== 'false')
  ) {
    return 'INVALID-VLLM-SPEC';
  }
  if (iso !== 'true' || vram > 96 || batch > 65536) {
    return 'VLLM-PREEMPTION-OR-PREFIX-BLEED-RISK';
  }
  if (vram > 92 || hash === 'builtin' || batch > 32768) {
    return 'VLLM-VRAM-OR-HASH-WATCH';
  }
  return 'VLLM-PAGEDATTENTION-HARDENED';
}

export function cockroachSurvivalGoalPolicyVerdictOpenUI(raw: unknown): string {
  const kv = parseKvPolicy(raw);
  if (!kv) return 'INVALID-COCKROACH-SPEC';
  const db = kv['databaseName'] ?? '';
  const goal = kv['survivalGoal'] ?? '';
  const regions = Number(kv['numRegions'] ?? NaN);
  const rf = Number(kv['replicationFactor'] ?? NaN);
  const closedTs = Number(kv['closedTimestampTargetMs'] ?? NaN);
  const stale = Number(kv['followerReadStalenessSec'] ?? NaN);
  const dom = kv['requireSuperRegionDataDomicile'] ?? '';
  if (
    !/^[a-z][a-z0-9_]{1,62}$/u.test(db) ||
    !['region', 'zone'].includes(goal) ||
    !Number.isInteger(regions) ||
    regions < 1 ||
    regions > 15 ||
    ![3, 5, 7].includes(rf) ||
    !Number.isInteger(closedTs) ||
    closedTs < 500 ||
    closedTs > 60000 ||
    !Number.isInteger(stale) ||
    stale < 1 ||
    stale > 300 ||
    (dom !== 'true' && dom !== 'false')
  ) {
    return 'INVALID-COCKROACH-SPEC';
  }
  if (dom !== 'true' || (goal === 'region' && (regions < 3 || rf < 5)) || closedTs > 20000) {
    return 'COCKROACH-QUORUM-OR-DOMICILE-RISK';
  }
  if (goal === 'zone' || closedTs > 5000 || stale > 15) {
    return 'COCKROACH-ZONE-OR-CLOSEDTS-WATCH';
  }
  return 'COCKROACH-SURVIVAL-HARDENED';
}

export function tetragonEbpfEnforcementPolicyVerdictOpenUI(raw: unknown): string {
  const kv = parseKvPolicy(raw);
  if (!kv) return 'INVALID-TETRAGON-SPEC';
  const tp = kv['tracingPolicyName'] ?? '';
  const act = kv['enforcementAction'] ?? '';
  const rb = Number(kv['ringBufferSizeMb'] ?? NaN);
  const rate = Number(kv['sigkillRateLimitPerMin'] ?? NaN);
  const bins = Number(kv['kprobeBinaryAllowlistCount'] ?? NaN);
  const sel = kv['enforceNamespacePodSelector'] ?? '';
  if (
    !/^[a-z0-9](?:[a-z0-9.-]{0,125}[a-z0-9])?$/u.test(tp) ||
    !['Sigkill', 'Override', 'Post'].includes(act) ||
    !Number.isInteger(rb) ||
    rb < 4 ||
    rb > 512 ||
    !Number.isInteger(rate) ||
    rate < 1 ||
    rate > 10000 ||
    !Number.isInteger(bins) ||
    bins < 1 ||
    bins > 256 ||
    (sel !== 'true' && sel !== 'false')
  ) {
    return 'INVALID-TETRAGON-SPEC';
  }
  if (sel !== 'true' || rb < 8 || rate > 1500) {
    return 'TETRAGON-SIGKILL-STORM-OR-DROP-RISK';
  }
  if (act === 'Post' || rb < 16 || rate > 300) {
    return 'TETRAGON-AUDIT-OR-RINGBUF-WATCH';
  }
  return 'TETRAGON-EBPF-HARDENED';
}

/**
 * Shamos (1976) & Bickel-Lehmann (1976, Annals of Statistics, 4(6), 1139-1158)
 * Gaussian-consistent pairwise Walsh-difference robust dispersion estimator:
 * sigma_SB = 1.0483579772 * median_{1 <= i < j <= n} |X_i - X_j|.
 * Achieves 29.3% breakdown point and 86.4% Gaussian efficiency without location centering.
 */
export function shamosBickelPairwiseScaleValueOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const xs = extractBoundedNumericSeries(rowsRaw, fieldRaw);
  const n = xs.length;
  if (n <= 1) return 0;
  const dec = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  const factor = 10 ** dec;

  const diffs: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const xi = xs[i] ?? 0;
    for (let j = i + 1; j < n; j += 1) {
      diffs.push(Math.abs(xi - (xs[j] ?? 0)));
    }
  }
  if (diffs.length === 0) return 0;
  diffs.sort((a, b) => a - b);
  const m = diffs.length;
  const mid = Math.floor(m / 2);
  const rawMedian =
    m % 2 === 1
      ? (diffs[mid] ?? 0)
      : 0.5 * ((diffs[mid - 1] ?? 0) + (diffs[mid] ?? 0));
  const scaled = SHAMOS_BICKEL_GAUSSIAN_CONSISTENCY * rawMedian;
  return Math.round(scaled * factor) / factor;
}

export const BUILTIN_VLLM_COCKROACHDB_TETRAGON_DORIS_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@VllmKvcachePreemptionVerdict',
      description:
        'Classify vLLM PagedAttention KV-cache usage %, preemption recomputes per minute, and SHA-256 prefix-cache hit %.',
      fn: (args) => vllmKvcachePreemptionVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CockroachSurvivalClosedtsVerdict',
      description:
        'Classify CockroachDB multi-region closed-timestamp lag ms, cross-region leaseholder skew %, and non-domiciled range count.',
      fn: (args) => cockroachSurvivalClosedtsVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TetragonRingbufSigkillVerdict',
      description:
        'Classify Cilium Tetragon eBPF ring-buffer lost events/min, Sigkill enforcements/min, and unratelimited override policies.',
      fn: (args) => tetragonRingbufSigkillVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@DorisBeCompactionMemtableVerdict',
      description:
        'Classify Apache Doris BE tablet compaction score ceiling, MemTable flush queue depth, and E-235 TOO_MANY_VERSION rate.',
      fn: (args) => dorisBeCompactionMemtableVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@VllmPagedattentionPolicyVerdict',
      description:
        'Evaluate a vLLM PagedAttention KV-cache dtype, VRAM ceiling, prefix-cache hash, and cross-tenant LoRA isolation spec.',
      fn: (args) => vllmPagedattentionPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@CockroachSurvivalGoalPolicyVerdict',
      description:
        'Evaluate a CockroachDB multi-region REGION/ZONE survival goal, replication factor, closed-timestamp, and super-region domicile spec.',
      fn: (args) => cockroachSurvivalGoalPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TetragonEbpfEnforcementPolicyVerdict',
      description:
        'Evaluate a Cilium Tetragon eBPF kprobe action, ring-buffer MB, Sigkill rate cap, and namespace pod-selector scoping spec.',
      fn: (args) => tetragonEbpfEnforcementPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@ShamosBickelPairwiseScaleValue',
      description:
        'Compute Shamos (1976) & Bickel-Lehmann (1976) Gaussian-consistent pairwise Walsh-difference robust dispersion estimator over a bounded numeric series or object field.',
      fn: (args) => shamosBickelPairwiseScaleValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
