/**
 * Horizon-56: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Qdrant payload index scan & tombstone verdicts, SGLang RadixAttention prefix
 * cache verdicts, Linkerd L7 retry-budget & mTLS verdicts, Tetragon eBPF kprobe
 * enforcement verdicts, W3C traceparent verdicts, CORS origin security verdicts,
 * PromQL cardinality verdicts, and Gastwirth robust location estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const TRACEPARENT_RE =
  /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})(?:-[0-9a-f-]+)?$/u;
const ORIGIN_RE =
  /^(https?):\/\/([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*)(?::([0-9]{1,5}))?$/iu;
const UNBOUNDED_MATCHER_RE = /=~\s*["']\.\*["']|=~\s*["']\.\+["']/u;
const COMPARATOR_RE = /(?:>=|<=|!=|==|>|<)\s*-?[0-9]/u;
const RATE_AGG_RE =
  /\b(?:rate|irate|increase|sum|avg|max|min|quantile|histogram_quantile|avg_over_time|rate_over_time)\s*\(/u;

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function extractSortedSeries(rows: unknown, fieldRaw?: unknown): number[] {
  if (!Array.isArray(rows)) return [];
  const field =
    typeof fieldRaw === 'string' && fieldRaw.trim().length > 0
      ? fieldRaw.trim()
      : null;
  if (field && FORBIDDEN_PROPS.has(field)) return [];

  const out: number[] = [];
  for (const item of rows) {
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
  out.sort((a, b) => a - b);
  return out;
}

function quantileSorted(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0] ?? 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const lower = sorted[base] ?? 0;
  const upper = sorted[base + 1] ?? lower;
  return lower + rest * (upper - lower);
}

export function qdrantPayloadDriftVerdictOpenUI(
  unindexedScanMsRaw: unknown,
  tombstonePctRaw: unknown = 0,
  indexedFieldsRaw: unknown = 1,
):
  | 'FULL_SCAN_FILTER_LATENCY_RISK'
  | 'TOMBSTONE_VACUUM_WATCH'
  | 'PAYLOAD_INDEXED_OPTIMAL' {
  const scanMs = Math.max(0, toFiniteNumber(unindexedScanMsRaw, 0));
  const tombPct = Math.max(0, Math.min(100, toFiniteNumber(tombstonePctRaw, 0)));
  const indexed = Math.max(0, toFiniteNumber(indexedFieldsRaw, 1));
  if (scanMs >= 100 || tombPct >= 30 || indexed === 0) {
    return 'FULL_SCAN_FILTER_LATENCY_RISK';
  }
  if (scanMs >= 30 || tombPct >= 15) return 'TOMBSTONE_VACUUM_WATCH';
  return 'PAYLOAD_INDEXED_OPTIMAL';
}

export function radixCacheHitVerdictOpenUI(
  hitRatioPctRaw: unknown,
  evictedTokPerSecRaw: unknown = 0,
  prefillWaitMsRaw: unknown = 0,
):
  | 'CACHE_THRASH_PREFILL_STALL'
  | 'PREFIX_CHURN_EVICTION_WATCH'
  | 'RADIX_PREFIX_HIT_OPTIMAL' {
  const hitPct = Math.max(0, Math.min(100, toFiniteNumber(hitRatioPctRaw, 0)));
  const evicted = Math.max(0, toFiniteNumber(evictedTokPerSecRaw, 0));
  const waitMs = Math.max(0, toFiniteNumber(prefillWaitMsRaw, 0));
  if (hitPct < 35 || evicted >= 20000 || waitMs >= 800) {
    return 'CACHE_THRASH_PREFILL_STALL';
  }
  if (hitPct < 65 || evicted >= 5000 || waitMs >= 250) {
    return 'PREFIX_CHURN_EVICTION_WATCH';
  }
  return 'RADIX_PREFIX_HIT_OPTIMAL';
}

export function meshRetryBudgetVerdictOpenUI(
  successRatePctRaw: unknown,
  retryAmpPctRaw: unknown = 0,
  mtlsSkewCountRaw: unknown = 0,
):
  | 'SUCCESS_BUDGET_BREACHED'
  | 'RETRY_AMPLIFICATION_WATCH'
  | 'MTLS_RETRY_BUDGET_HEALTHY' {
  const srPct = Math.max(0, Math.min(100, toFiniteNumber(successRatePctRaw, 100)));
  const retryPct = Math.max(0, Math.min(100, toFiniteNumber(retryAmpPctRaw, 0)));
  const skew = Math.max(0, toFiniteNumber(mtlsSkewCountRaw, 0));
  if (srPct < 98 || retryPct >= 25 || skew > 0) {
    return 'SUCCESS_BUDGET_BREACHED';
  }
  if (srPct < 99.5 || retryPct >= 10) return 'RETRY_AMPLIFICATION_WATCH';
  return 'MTLS_RETRY_BUDGET_HEALTHY';
}

export function tetragonKprobeVerdictOpenUI(
  sigkillBlocksRaw: unknown,
  unpinnedExecCountRaw: unknown = 0,
  ringLossPctRaw: unknown = 0,
):
  | 'UNPINNED_BINARY_ESCAPE_RISK'
  | 'AUDIT_MODE_EXEC_WATCH'
  | 'KPROBE_SIGKILL_ENFORCED' {
  const _blocks = Math.max(0, toFiniteNumber(sigkillBlocksRaw, 0));
  const unpinned = Math.max(0, toFiniteNumber(unpinnedExecCountRaw, 0));
  const lossPct = Math.max(0, toFiniteNumber(ringLossPctRaw, 0));
  if (unpinned >= 3 || lossPct >= 1) return 'UNPINNED_BINARY_ESCAPE_RISK';
  if (unpinned > 0 || lossPct > 0 || _blocks >= 25) {
    return 'AUDIT_MODE_EXEC_WATCH';
  }
  return 'KPROBE_SIGKILL_ENFORCED';
}

export function traceparentSpecVerdictOpenUI(
  rawHeader: unknown,
):
  | 'SAMPLED_VALID_V00'
  | 'UNSAMPLED_OR_FUTURE_VERSION_WATCH'
  | 'ZERO_ID_OR_VERSION_FF_RISK'
  | 'INVALID_TRACEPARENT' {
  if (typeof rawHeader !== 'string') return 'INVALID_TRACEPARENT';
  const trimmed = rawHeader.trim().toLowerCase();
  if (!trimmed || trimmed.length > 256 || /[\r\n]/u.test(rawHeader)) {
    return 'INVALID_TRACEPARENT';
  }
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.includes(bad)) return 'INVALID_TRACEPARENT';
  }
  const m = TRACEPARENT_RE.exec(trimmed);
  if (!m || !m[1] || !m[2] || !m[3] || !m[4]) return 'INVALID_TRACEPARENT';
  if (m[1] === '00' && trimmed.length !== 55) return 'INVALID_TRACEPARENT';
  if (m[1] === 'ff' || m[2] === '0'.repeat(32) || m[3] === '0'.repeat(16)) {
    return 'ZERO_ID_OR_VERSION_FF_RISK';
  }
  const sampled = (Number.parseInt(m[4], 16) & 0x01) === 0x01;
  if (m[1] !== '00' || !sampled) return 'UNSAMPLED_OR_FUTURE_VERSION_WATCH';
  return 'SAMPLED_VALID_V00';
}

export function corsOriginSecurityVerdictOpenUI(
  rawPolicy: unknown,
):
  | 'EXPLICIT_HTTPS_ORIGIN_HARDENED'
  | 'LOOPBACK_OR_MULTI_ORIGIN_WATCH'
  | 'WILDCARD_OR_NULL_ORIGIN_RISK'
  | 'INVALID_CORS' {
  if (typeof rawPolicy !== 'string') return 'INVALID_CORS';
  const trimmed = rawPolicy.trim();
  if (!trimmed || trimmed.length > 2048 || /[\r\n]/u.test(rawPolicy)) {
    return 'INVALID_CORS';
  }
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_CORS';
  }
  const clauses = trimmed
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (clauses.length === 0 || !clauses[0]) return 'INVALID_CORS';
  for (const p of clauses.slice(1)) {
    if (!/^credentials\s*=\s*(?:true|false)$/iu.test(p)) return 'INVALID_CORS';
  }
  const origins = clauses[0]
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o.length > 0);
  if (origins.length === 0) return 'INVALID_CORS';
  let risk = false;
  let loopback = false;
  for (const tok of origins) {
    if (tok === '*' || tok.toLowerCase() === 'null' || tok.includes('*')) {
      risk = true;
      continue;
    }
    const m = ORIGIN_RE.exec(tok);
    if (!m || !m[1] || !m[2]) return 'INVALID_CORS';
    if (m[1].toLowerCase() === 'http') {
      const h = m[2].toLowerCase();
      if (h === 'localhost' || h === '127.0.0.1') loopback = true;
      else risk = true;
    }
  }
  if (risk) return 'WILDCARD_OR_NULL_ORIGIN_RISK';
  if (loopback || origins.length >= 4) return 'LOOPBACK_OR_MULTI_ORIGIN_WATCH';
  return 'EXPLICIT_HTTPS_ORIGIN_HARDENED';
}

export function promqlCardinalityVerdictOpenUI(
  rawExpr: unknown,
):
  | 'BOUNDED_RATE_THRESHOLD_HARDENED'
  | 'MISSING_THRESHOLD_OR_SHORT_WINDOW_WATCH'
  | 'UNBOUNDED_REGEX_CARDINALITY_RISK'
  | 'INVALID_PROMQL' {
  if (typeof rawExpr !== 'string') return 'INVALID_PROMQL';
  const trimmed = rawExpr.trim();
  if (!trimmed || trimmed.length > 2048) return 'INVALID_PROMQL';
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.includes(bad)) return 'INVALID_PROMQL';
  }
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  let quote: string | null = null;
  let esc = false;
  for (const ch of trimmed) {
    if (esc) {
      esc = false;
      continue;
    }
    if (ch === '\\') {
      esc = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') stack.push(ch);
    else if (ch === ')' || ch === ']' || ch === '}') {
      if (stack.pop() !== pairs[ch]) return 'INVALID_PROMQL';
    }
  }
  if (quote || stack.length > 0) return 'INVALID_PROMQL';
  if (UNBOUNDED_MATCHER_RE.test(trimmed)) {
    return 'UNBOUNDED_REGEX_CARDINALITY_RISK';
  }
  if (!COMPARATOR_RE.test(trimmed) || !RATE_AGG_RE.test(trimmed)) {
    return 'MISSING_THRESHOLD_OR_SHORT_WINDOW_WATCH';
  }
  return 'BOUNDED_RATE_THRESHOLD_HARDENED';
}

export function gastwirthLocationValueOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length === 0) return 0;
  const q33 = quantileSorted(sorted, 1 / 3);
  const q50 = quantileSorted(sorted, 0.5);
  const q67 = quantileSorted(sorted, 2 / 3);
  const est = 0.3 * q33 + 0.4 * q50 + 0.3 * q67;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(est.toFixed(decimals));
}

export const BUILTIN_QDRANT_SGLANG_LINKERD_TETRAGON_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@QdrantPayloadDriftVerdict',
      description:
        'Classifies Qdrant unindexed payload filter scan ms, deleted-point tombstone % & indexed payload field count into FULL_SCAN_FILTER_LATENCY_RISK | TOMBSTONE_VACUUM_WATCH | PAYLOAD_INDEXED_OPTIMAL: @QdrantPayloadDriftVerdict(unindexedScanMs, tombstonePct?, indexedFields?).',
      fn: (args) =>
        qdrantPayloadDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RadixCacheHitVerdict',
      description:
        'Classifies SGLang RadixAttention prefix-tree hit ratio %, evicted tokens/s & prefill queue wait ms into CACHE_THRASH_PREFILL_STALL | PREFIX_CHURN_EVICTION_WATCH | RADIX_PREFIX_HIT_OPTIMAL: @RadixCacheHitVerdict(hitRatioPct, evictedTokPerSec?, prefillWaitMs?).',
      fn: (args) => radixCacheHitVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@MeshRetryBudgetVerdict',
      description:
        'Classifies Linkerd L7 ServiceProfile success rate %, retry budget amplification % & mTLS identity skew count into SUCCESS_BUDGET_BREACHED | RETRY_AMPLIFICATION_WATCH | MTLS_RETRY_BUDGET_HEALTHY: @MeshRetryBudgetVerdict(successRatePct, retryAmpPct?, mtlsSkewCount?).',
      fn: (args) => meshRetryBudgetVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TetragonKprobeVerdict',
      description:
        'Classifies Tetragon eBPF TracingPolicy Sigkill blocks, unpinned binary exec count & ringbuffer loss % into UNPINNED_BINARY_ESCAPE_RISK | AUDIT_MODE_EXEC_WATCH | KPROBE_SIGKILL_ENFORCED: @TetragonKprobeVerdict(sigkillBlocks, unpinnedExecCount?, ringLossPct?).',
      fn: (args) => tetragonKprobeVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TraceparentSpecVerdict',
      description:
        'Validates a W3C Trace Context traceparent header for all-zero IDs, version ff & sampled flag posture: @TraceparentSpecVerdict(traceparentText).',
      fn: (args) => traceparentSpecVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@CorsOriginSecurityVerdict',
      description:
        'Audits an API Gateway CORS origin allowlist policy for wildcard *, null origin reflection & cleartext HTTP risk: @CorsOriginSecurityVerdict(corsPolicyText).',
      fn: (args) => corsOriginSecurityVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PromqlCardinalityVerdict',
      description:
        'Evaluates a PromQL alerting rule expression for unbounded =~".*" regex cardinality bombs & bounded rate thresholds: @PromqlCardinalityVerdict(promqlText).',
      fn: (args) => promqlCardinalityVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@GastwirthLocationValue',
      description:
        'Computes prototype-safe Gastwirth robust location estimator (0.3*Q(1/3) + 0.4*Q(1/2) + 0.3*Q(2/3)) across a numeric array or object row field: @GastwirthLocationValue(rows, valueField?, decimals?).',
      fn: (args) => gastwirthLocationValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
