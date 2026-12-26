/**
 * Horizon-55: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Milvus/Qdrant ANN HNSW segment backlog & recall verdicts, Apache Flink
 * checkpoint barrier alignment & backpressure verdicts, LiteLLM router TPM
 * quota & HTTP 429 storm verdicts, Falco/Tetragon eBPF runtime syscall drift
 * verdicts, GraphQL selection-set risk verdicts, Redis/Valkey RESP URI security
 * verdicts, W3C CSP3 directive policy verdicts, and interdecile range (P90 - P10).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const INTROSPECTION_RE = /\b__(?:schema|type)\b/u;
const ALIAS_RE = /\b[A-Za-z_][A-Za-z0-9_]*\s*:\s*[A-Za-z_][A-Za-z0-9_]*\s*(?:\(|\{)/gu;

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

export function vectorSegmentBacklogVerdictOpenUI(
  unindexedSegmentsRaw: unknown,
  recallAt10PctRaw: unknown = 98,
  mmapRatioPctRaw: unknown = 60,
):
  | 'RECALL_DRIFT_OR_OOM_RISK'
  | 'GROWING_FLUSH_BACKLOG_WATCH'
  | 'SEALED_INDEXED_OPTIMAL' {
  const unindexed = Math.max(0, toFiniteNumber(unindexedSegmentsRaw, 0));
  const recallPct = Math.max(0, Math.min(100, toFiniteNumber(recallAt10PctRaw, 98)));
  const mmapPct = Math.max(0, Math.min(100, toFiniteNumber(mmapRatioPctRaw, 60)));
  if (recallPct < 90 || unindexed >= 32 || mmapPct >= 92) {
    return 'RECALL_DRIFT_OR_OOM_RISK';
  }
  if (recallPct < 95 || unindexed >= 10 || mmapPct >= 80) {
    return 'GROWING_FLUSH_BACKLOG_WATCH';
  }
  return 'SEALED_INDEXED_OPTIMAL';
}

export function flinkCheckpointVerdictOpenUI(
  backpressurePctRaw: unknown,
  alignMsRaw: unknown = 0,
  failedCheckpointsRaw: unknown = 0,
):
  | 'CHECKPOINT_TIMEOUT_STALLED'
  | 'UNALIGNED_BACKPRESSURE_WATCH'
  | 'ALIGNED_BARRIER_HEALTHY' {
  const bpPct = Math.max(0, Math.min(100, toFiniteNumber(backpressurePctRaw, 0)));
  const alignMs = Math.max(0, toFiniteNumber(alignMsRaw, 0));
  const failed = Math.max(0, toFiniteNumber(failedCheckpointsRaw, 0));
  if (failed > 0 || bpPct >= 80 || alignMs >= 30000) {
    return 'CHECKPOINT_TIMEOUT_STALLED';
  }
  if (bpPct >= 40 || alignMs >= 5000) return 'UNALIGNED_BACKPRESSURE_WATCH';
  return 'ALIGNED_BARRIER_HEALTHY';
}

export function llmRouterTpmVerdictOpenUI(
  tpmUtilPctRaw: unknown,
  rateLimit429CountRaw: unknown = 0,
  cooldownDeploymentsRaw: unknown = 0,
):
  | 'QUOTA_EXHAUSTED_429_TRIPPED'
  | 'TPM_SATURATION_FAILOVER_WATCH'
  | 'PRIMARY_HEADROOM_HEALTHY' {
  const tpmPct = Math.max(0, Math.min(100, toFiniteNumber(tpmUtilPctRaw, 0)));
  const count429 = Math.max(0, toFiniteNumber(rateLimit429CountRaw, 0));
  const cooldown = Math.max(0, toFiniteNumber(cooldownDeploymentsRaw, 0));
  if (tpmPct >= 95 || count429 >= 20 || cooldown >= 2) {
    return 'QUOTA_EXHAUSTED_429_TRIPPED';
  }
  if (tpmPct >= 75 || count429 > 0 || cooldown > 0) {
    return 'TPM_SATURATION_FAILOVER_WATCH';
  }
  return 'PRIMARY_HEADROOM_HEALTHY';
}

export function runtimeSyscallDriftVerdictOpenUI(
  criticalAlertsRaw: unknown,
  warningAlertsRaw: unknown = 0,
  ringdropPctRaw: unknown = 0,
):
  | 'PRIVILEGE_ESCALATION_CRITICAL'
  | 'UNEXPECTED_EXECVE_WATCH'
  | 'BASELINE_SECCOMP_CLEAN' {
  const crit = Math.max(0, toFiniteNumber(criticalAlertsRaw, 0));
  const warn = Math.max(0, toFiniteNumber(warningAlertsRaw, 0));
  const dropPct = Math.max(0, toFiniteNumber(ringdropPctRaw, 0));
  if (crit > 0 || dropPct >= 1) return 'PRIVILEGE_ESCALATION_CRITICAL';
  if (warn > 0 || dropPct > 0) return 'UNEXPECTED_EXECVE_WATCH';
  return 'BASELINE_SECCOMP_CLEAN';
}

export function graphqlSelectionRiskVerdictOpenUI(
  rawQuery: unknown,
):
  | 'BOUNDED_PERSISTED_QUERY'
  | 'ALIAS_BATCH_AMPLIFICATION_WATCH'
  | 'INTROSPECTION_OR_DEPTH_BOMB_RISK'
  | 'INVALID_GRAPHQL' {
  if (typeof rawQuery !== 'string') return 'INVALID_GRAPHQL';
  const trimmed = rawQuery.trim();
  if (!trimmed || trimmed.length > 4096) return 'INVALID_GRAPHQL';
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.includes(bad)) return 'INVALID_GRAPHQL';
  }
  if (!/^\s*(?:(?:query|mutation|subscription)\b|\{)/u.test(trimmed)) {
    return 'INVALID_GRAPHQL';
  }
  let braces = 0;
  let maxDepth = 0;
  let sawBrace = false;
  let inStr = false;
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
    if (ch === '"') {
      inStr = !inStr;
      continue;
    }
    if (inStr) continue;
    if (ch === '{') {
      sawBrace = true;
      braces += 1;
      if (braces > maxDepth) maxDepth = braces;
    } else if (ch === '}') {
      braces -= 1;
      if (braces < 0) return 'INVALID_GRAPHQL';
    }
  }
  if (inStr || !sawBrace || braces !== 0) return 'INVALID_GRAPHQL';
  const body = trimmed.slice(Math.max(0, trimmed.indexOf('{')));
  const aliases = (body.match(ALIAS_RE) ?? []).length;
  if (INTROSPECTION_RE.test(body) || maxDepth >= 6 || aliases >= 8) {
    return 'INTROSPECTION_OR_DEPTH_BOMB_RISK';
  }
  if (aliases >= 4 || maxDepth >= 4) return 'ALIAS_BATCH_AMPLIFICATION_WATCH';
  return 'BOUNDED_PERSISTED_QUERY';
}

export function redisUriSecurityVerdictOpenUI(
  rawUri: unknown,
):
  | 'TLS_ACL_AUTHENTICATED'
  | 'TLS_DEFAULT_USER_OR_HIGH_DB_WATCH'
  | 'CLEARTEXT_OR_INLINE_SECRET_RISK'
  | 'INVALID_REDIS_URI' {
  if (typeof rawUri !== 'string') return 'INVALID_REDIS_URI';
  const trimmed = rawUri.trim();
  const match =
    /^(redis|rediss|valkey|valkeys):\/\/(?:([^/@:?#]*)(?::([^/@?#]*))?@)?([^/:?#]+)(?::([0-9]+))?(?:\/([0-9]+))?(?:\?([^#]+))?$/u.exec(
      trimmed,
    );
  if (!match || !match[1] || !match[4]) return 'INVALID_REDIS_URI';
  const scheme = match[1];
  const user = match[2] ?? '';
  const pass = match[3];
  const host = match[4];
  const port = match[5] !== undefined ? Number(match[5]) : 6379;
  const db = match[6] !== undefined ? Number(match[6]) : 0;
  if (
    host.includes('..') ||
    FORBIDDEN_PROPS.has(user) ||
    port < 1 ||
    port > 65535 ||
    db < 0 ||
    db > 15
  ) {
    return 'INVALID_REDIS_URI';
  }
  const tls = scheme === 'rediss' || scheme === 'valkeys';
  if (!tls || (pass !== undefined && pass.length > 0)) {
    return 'CLEARTEXT_OR_INLINE_SECRET_RISK';
  }
  if (!user || user === 'default' || db > 0) {
    return 'TLS_DEFAULT_USER_OR_HIGH_DB_WATCH';
  }
  return 'TLS_ACL_AUTHENTICATED';
}

export function cspPolicySecurityVerdictOpenUI(
  rawPolicy: unknown,
):
  | 'NONCE_STRICT_DYNAMIC_HARDENED'
  | 'HOST_ALLOWLIST_MISSING_FRAME_WATCH'
  | 'UNSAFE_EVAL_OR_WILDCARD_RISK'
  | 'INVALID_CSP' {
  if (typeof rawPolicy !== 'string') return 'INVALID_CSP';
  const trimmed = rawPolicy.trim();
  if (!trimmed || /[\r\n]/u.test(trimmed)) return 'INVALID_CSP';
  const segs = trimmed
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (segs.length === 0) return 'INVALID_CSP';
  const seen = new Set<string>();
  let hasCore = false;
  let unsafe = false;
  let wildcard = false;
  let frameLock = false;
  let nonce = false;
  for (const seg of segs) {
    const toks = seg.split(/\s+/u);
    const name = (toks[0] ?? '').toLowerCase();
    const srcs = toks.slice(1);
    if (!/^[a-z][a-z0-9-]{1,48}$/u.test(name) || FORBIDDEN_PROPS.has(name) || seen.has(name)) {
      return 'INVALID_CSP';
    }
    if (
      name !== 'upgrade-insecure-requests' &&
      name !== 'block-all-mixed-content' &&
      srcs.length === 0
    ) {
      return 'INVALID_CSP';
    }
    seen.add(name);
    if (name === 'default-src' || name === 'script-src') hasCore = true;
    if (name === 'frame-ancestors' && !srcs.includes('*')) frameLock = true;
    for (const s of srcs) {
      const low = s.toLowerCase();
      if (low === "'unsafe-eval'" || low === "'unsafe-inline'") unsafe = true;
      if (low === '*' || low === 'data:' || low === 'http:') wildcard = true;
      if (
        low.startsWith("'nonce-") ||
        low.startsWith("'sha256-") ||
        low.startsWith("'sha384-") ||
        low.startsWith("'sha512-") ||
        low === "'strict-dynamic'"
      ) {
        nonce = true;
      }
    }
  }
  if (!hasCore) return 'INVALID_CSP';
  if (unsafe || wildcard) return 'UNSAFE_EVAL_OR_WILDCARD_RISK';
  if (!frameLock || !nonce) return 'HOST_ALLOWLIST_MISSING_FRAME_WATCH';
  return 'NONCE_STRICT_DYNAMIC_HARDENED';
}

export function interdecileRangeValueOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length < 2) return 0;
  const p10 = quantileSorted(sorted, 0.1);
  const p90 = quantileSorted(sorted, 0.9);
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(Math.max(0, p90 - p10).toFixed(decimals));
}

export const BUILTIN_MILVUS_FLINK_LITELLM_FALCO_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@VectorSegmentBacklogVerdict',
      description:
        'Classifies Milvus/Qdrant ANN unindexed growing-segment count, recall@10 % & mmap resident ratio % into RECALL_DRIFT_OR_OOM_RISK | GROWING_FLUSH_BACKLOG_WATCH | SEALED_INDEXED_OPTIMAL: @VectorSegmentBacklogVerdict(unindexedSegments, recallAt10Pct?, mmapRatioPct?).',
      fn: (args) =>
        vectorSegmentBacklogVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@FlinkCheckpointVerdict',
      description:
        'Classifies Apache Flink operator backpressure %, Chandy-Lamport barrier alignment skew ms & failed checkpoint count into CHECKPOINT_TIMEOUT_STALLED | UNALIGNED_BACKPRESSURE_WATCH | ALIGNED_BARRIER_HEALTHY: @FlinkCheckpointVerdict(backpressurePct, alignMs?, failedCheckpoints?).',
      fn: (args) => flinkCheckpointVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@LlmRouterTpmVerdict',
      description:
        'Classifies LiteLLM / AI Gateway TPM quota utilization %, HTTP 429 rate-limit count & cooldown deployment count into QUOTA_EXHAUSTED_429_TRIPPED | TPM_SATURATION_FAILOVER_WATCH | PRIMARY_HEADROOM_HEALTHY: @LlmRouterTpmVerdict(tpmUtilPct, rateLimit429Count?, cooldownDeployments?).',
      fn: (args) => llmRouterTpmVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RuntimeSyscallDriftVerdict',
      description:
        'Classifies Falco/Tetragon eBPF runtime critical privilege-escalation alert count, warning alert count & ringbuffer drop % into PRIVILEGE_ESCALATION_CRITICAL | UNEXPECTED_EXECVE_WATCH | BASELINE_SECCOMP_CLEAN: @RuntimeSyscallDriftVerdict(criticalAlerts, warningAlerts?, ringdropPct?).',
      fn: (args) => runtimeSyscallDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@GraphqlSelectionRiskVerdict',
      description:
        'Evaluates a GraphQL operation for nesting depth bombs, alias batch amplification & __schema/__type introspection risk: @GraphqlSelectionRiskVerdict(queryText).',
      fn: (args) => graphqlSelectionRiskVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@RedisUriSecurityVerdict',
      description:
        'Classifies a redis://, rediss://, valkey://, or valkeys:// URI into TLS_ACL_AUTHENTICATED | TLS_DEFAULT_USER_OR_HIGH_DB_WATCH | CLEARTEXT_OR_INLINE_SECRET_RISK | INVALID_REDIS_URI: @RedisUriSecurityVerdict(uriText).',
      fn: (args) => redisUriSecurityVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@CspPolicySecurityVerdict',
      description:
        'Evaluates a W3C CSP Level 3 directive policy for strict-dynamic/nonce hardening, frame-ancestors lock & unsafe-eval/wildcard injection risks: @CspPolicySecurityVerdict(policyText).',
      fn: (args) => cspPolicySecurityVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@InterdecileRangeValue',
      description:
        'Computes prototype-safe interdecile tail spread (P90 - P10) across a numeric array or object row field: @InterdecileRangeValue(rows, valueField?, decimals?).',
      fn: (args) => interdecileRangeValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
