/**
 * Horizon-54: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * vLLM speculative decoding acceptance/speedup verdicts, Envoy outlier-ejection
 * & circuit-breaker overflow verdicts, Sigstore Cosign/Rekor attestation gate
 * verdicts, OpenFGA/Zanzibar ReBAC check-depth & changelog lag verdicts, CEL
 * expression safety verdicts, Kafka topic-partition URI verdicts, RFC 7468 PEM
 * bundle private-key leak detection, and symmetric trimmed quantile range.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const PRIVATE_KEY_RE =
  /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/u;
const CERT_BLOCK_RE =
  /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/gu;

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

export function speculativeAcceptVerdictOpenUI(
  acceptancePctRaw: unknown,
  speedupRatioRaw: unknown = 1,
  draftTokensRaw: unknown = 5,
):
  | 'VERIFIER_OVERHEAD_DEGRADED'
  | 'DRAFT_DIVERGENCE_WATCH'
  | 'SPEEDUP_OPTIMAL' {
  const acceptPct = Math.max(0, Math.min(100, toFiniteNumber(acceptancePctRaw, 0)));
  const speedup = Math.max(0, toFiniteNumber(speedupRatioRaw, 1));
  const draftK = Math.max(1, toFiniteNumber(draftTokensRaw, 5));
  if (speedup < 1.05 || acceptPct < 30) return 'VERIFIER_OVERHEAD_DEGRADED';
  if (speedup < 1.4 || acceptPct < 55 || draftK > 12) {
    return 'DRAFT_DIVERGENCE_WATCH';
  }
  return 'SPEEDUP_OPTIMAL';
}

export function envoyOutlierVerdictOpenUI(
  ejectedPctRaw: unknown,
  overflowCountRaw: unknown = 0,
  panicThresholdPctRaw: unknown = 50,
):
  | 'PANIC_THRESHOLD_OR_OVERFLOW'
  | 'OUTLIER_EJECTION_WATCH'
  | 'CIRCUIT_CLOSED_HEALTHY' {
  const ejectedPct = Math.max(0, toFiniteNumber(ejectedPctRaw, 0));
  const overflows = Math.max(0, toFiniteNumber(overflowCountRaw, 0));
  const panicPct = Math.max(1, toFiniteNumber(panicThresholdPctRaw, 50));
  if (ejectedPct >= panicPct || overflows >= 10) {
    return 'PANIC_THRESHOLD_OR_OVERFLOW';
  }
  if (ejectedPct > 0 || overflows > 0) return 'OUTLIER_EJECTION_WATCH';
  return 'CIRCUIT_CLOSED_HEALTHY';
}

export function cosignRekorVerdictOpenUI(
  verifiedCountRaw: unknown,
  rekorAnchoredRaw: unknown = true,
  unsignedCountRaw: unknown = 0,
):
  | 'UNSIGNED_OR_ATTESTATION_MISSING'
  | 'KEYLESS_TLOG_DELAYED_WATCH'
  | 'REKOR_ANCHORED_VERIFIED' {
  const verified = Math.max(0, toFiniteNumber(verifiedCountRaw, 0));
  const rekorOk = Boolean(rekorAnchoredRaw);
  const unsigned = Math.max(0, toFiniteNumber(unsignedCountRaw, 0));
  if (unsigned > 0 || verified === 0) return 'UNSIGNED_OR_ATTESTATION_MISSING';
  if (!rekorOk) return 'KEYLESS_TLOG_DELAYED_WATCH';
  return 'REKOR_ANCHORED_VERIFIED';
}

export function rebacCheckDepthVerdictOpenUI(
  maxGraphDepthRaw: unknown,
  changelogLagMsRaw: unknown = 0,
  cycleCountRaw: unknown = 0,
):
  | 'DEPTH_CUTOFF_OR_CYCLE_RISK'
  | 'CHANGELOG_LAG_WATCH'
  | 'REBAC_GRAPH_CONSISTENT' {
  const depth = Math.max(1, toFiniteNumber(maxGraphDepthRaw, 1));
  const lagMs = Math.max(0, toFiniteNumber(changelogLagMsRaw, 0));
  const cycles = Math.max(0, toFiniteNumber(cycleCountRaw, 0));
  if (cycles > 0 || depth >= 20 || lagMs >= 1500) {
    return 'DEPTH_CUTOFF_OR_CYCLE_RISK';
  }
  if (depth >= 12 || lagMs >= 250) return 'CHANGELOG_LAG_WATCH';
  return 'REBAC_GRAPH_CONSISTENT';
}

export function celExpressionSafetyVerdictOpenUI(
  rawExpr: unknown,
):
  | 'DETERMINISTIC_BOUNDED_CEL'
  | 'NESTED_COMPREHENSION_WATCH'
  | 'TAUTOLOGY_OR_UNSAFE_RISK'
  | 'INVALID_CEL' {
  if (typeof rawExpr !== 'string') return 'INVALID_CEL';
  const trimmed = rawExpr.trim();
  if (!trimmed || trimmed.length > 2048) return 'INVALID_CEL';
  for (const bad of ['__proto__', 'constructor', 'prototype', 'eval(', 'Function(']) {
    if (trimmed.includes(bad)) return 'INVALID_CEL';
  }
  const stack: string[] = [];
  let quote: '"' | "'" | null = null;
  let esc = false;
  let maxDepth = 0;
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
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
      if (stack.length > maxDepth) maxDepth = stack.length;
    } else if (ch === ')' || ch === ']' || ch === '}') {
      const op = stack.pop();
      if (
        !(
          (op === '(' && ch === ')') ||
          (op === '[' && ch === ']') ||
          (op === '{' && ch === '}')
        )
      ) {
        return 'INVALID_CEL';
      }
    }
  }
  if (quote || stack.length > 0) return 'INVALID_CEL';
  const compact = trimmed.replace(/\s+/gu, '');
  if (
    compact === 'true' ||
    compact === '!false' ||
    compact === '1==1' ||
    compact.endsWith('||true')
  ) {
    return 'TAUTOLOGY_OR_UNSAFE_RISK';
  }
  const macros = (trimmed.match(/\.(?:all|exists|exists_one|filter|map)\s*\(/gu) ?? []).length;
  if (macros >= 3 || maxDepth > 6) return 'NESTED_COMPREHENSION_WATCH';
  return 'DETERMINISTIC_BOUNDED_CEL';
}

export function kafkaTopicUriVerdictOpenUI(
  rawUri: unknown,
):
  | 'PINNED_PARTITION_OFFSET'
  | 'LATEST_TAIL_WATCH'
  | 'EARLIEST_OR_INTERNAL_RISK'
  | 'INVALID_KAFKA_URI' {
  if (typeof rawUri !== 'string') return 'INVALID_KAFKA_URI';
  const trimmed = rawUri.trim();
  const match =
    /^(kafka|redpanda):\/\/([a-z0-9][a-z0-9.-]{1,61}[a-z0-9])\/([A-Za-z0-9._-]{1,249})(?:\/([0-9]+))?(?:@([A-Za-z0-9_-]+))?$/u.exec(
      trimmed,
    );
  if (!match || !match[2] || !match[3]) return 'INVALID_KAFKA_URI';
  const cluster = match[2];
  const topic = match[3];
  const partRaw = match[4];
  const off = match[5] ?? 'latest';
  if (
    cluster.includes('..') ||
    topic === '.' ||
    topic === '..' ||
    FORBIDDEN_PROPS.has(topic)
  ) {
    return 'INVALID_KAFKA_URI';
  }
  if (partRaw !== undefined) {
    const p = Number(partRaw);
    if (!Number.isInteger(p) || p < 0 || p > 16383) return 'INVALID_KAFKA_URI';
  }
  const isNum = /^[0-9]+$/u.test(off);
  if (!isNum && off !== 'latest' && off !== 'earliest') return 'INVALID_KAFKA_URI';
  if (topic.startsWith('__') || off === 'earliest') {
    return 'EARLIEST_OR_INTERNAL_RISK';
  }
  if (!isNum || partRaw === undefined) return 'LATEST_TAIL_WATCH';
  return 'PINNED_PARTITION_OFFSET';
}

export function pemBundleSafetyVerdictOpenUI(
  rawPem: unknown,
):
  | 'FULL_CHAIN_PUBLIC_PEM'
  | 'SINGLE_LEAF_UNCHAINED_WATCH'
  | 'PRIVATE_KEY_LEAK_RISK'
  | 'INVALID_PEM' {
  if (typeof rawPem !== 'string') return 'INVALID_PEM';
  const trimmed = rawPem.trim();
  if (!trimmed) return 'INVALID_PEM';
  if (PRIVATE_KEY_RE.test(trimmed)) return 'PRIVATE_KEY_LEAK_RISK';
  const blocks = Array.from(trimmed.matchAll(CERT_BLOCK_RE));
  if (blocks.length === 0) return 'INVALID_PEM';
  for (const blk of blocks) {
    const body = (blk[1] ?? '').replace(/\s+/gu, '');
    if (body.length < 32 || body.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/u.test(body)) {
      return 'INVALID_PEM';
    }
  }
  return blocks.length >= 2
    ? 'FULL_CHAIN_PUBLIC_PEM'
    : 'SINGLE_LEAF_UNCHAINED_WATCH';
}

export function trimmedRangeValueOpenUI(
  rows: unknown,
  trimFractionRaw: unknown = 0.1,
  valueField?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length < 2) return 0;
  const trim = Math.max(0, Math.min(0.45, toFiniteNumber(trimFractionRaw, 0.1)));
  const lo = quantileSorted(sorted, trim);
  const hi = quantileSorted(sorted, 1 - trim);
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(Math.max(0, hi - lo).toFixed(decimals));
}

export const BUILTIN_VLLM_ENVOY_COSIGN_OPENFGA_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@SpeculativeAcceptVerdict',
      description:
        'Classifies vLLM speculative decoding draft-token acceptance %, speedup ratio & lookahead length into VERIFIER_OVERHEAD_DEGRADED | DRAFT_DIVERGENCE_WATCH | SPEEDUP_OPTIMAL: @SpeculativeAcceptVerdict(acceptancePct, speedupRatio?, draftTokensPerStep?).',
      fn: (args) => speculativeAcceptVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@EnvoyOutlierVerdict',
      description:
        'Classifies Envoy upstream cluster outlier-ejection %, circuit-breaker overflow count & panic threshold % into PANIC_THRESHOLD_OR_OVERFLOW | OUTLIER_EJECTION_WATCH | CIRCUIT_CLOSED_HEALTHY: @EnvoyOutlierVerdict(ejectedPct, overflowCount?, panicThresholdPct?).',
      fn: (args) => envoyOutlierVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CosignRekorVerdict',
      description:
        'Classifies Sigstore Cosign verified signature count, Rekor tlog inclusion & unsigned artifact count into UNSIGNED_OR_ATTESTATION_MISSING | KEYLESS_TLOG_DELAYED_WATCH | REKOR_ANCHORED_VERIFIED: @CosignRekorVerdict(verifiedCount, rekorAnchored?, unsignedCount?).',
      fn: (args) => cosignRekorVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RebacCheckDepthVerdict',
      description:
        'Classifies OpenFGA/Zanzibar ReBAC check-resolution depth, tuple changelog lag ms & graph cycle count into DEPTH_CUTOFF_OR_CYCLE_RISK | CHANGELOG_LAG_WATCH | REBAC_GRAPH_CONSISTENT: @RebacCheckDepthVerdict(maxGraphDepth, changelogLagMs?, cycleCount?).',
      fn: (args) => rebacCheckDepthVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CelExpressionSafetyVerdict',
      description:
        'Evaluates static safety of a CEL admission policy expression into DETERMINISTIC_BOUNDED_CEL | NESTED_COMPREHENSION_WATCH | TAUTOLOGY_OR_UNSAFE_RISK | INVALID_CEL: @CelExpressionSafetyVerdict(celText).',
      fn: (args) => celExpressionSafetyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@KafkaTopicUriVerdict',
      description:
        'Classifies a kafka:// or redpanda:// topic-partition-offset URI into PINNED_PARTITION_OFFSET | LATEST_TAIL_WATCH | EARLIEST_OR_INTERNAL_RISK | INVALID_KAFKA_URI: @KafkaTopicUriVerdict(uriText).',
      fn: (args) => kafkaTopicUriVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@PemBundleSafetyVerdict',
      description:
        'Inspects an RFC 7468 PEM certificate bundle for embedded private-key leaks and chain completeness: @PemBundleSafetyVerdict(pemText).',
      fn: (args) => pemBundleSafetyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TrimmedRangeValue',
      description:
        'Computes prototype-safe symmetric trimmed quantile spread (Q_{1-p} - Q_p) across a numeric array or object row field: @TrimmedRangeValue(rows, trimFraction?, valueField?, decimals?).',
      fn: (args) => trimmedRangeValueOpenUI(args[0], args[1], args[2], args[3]),
    }),
  ];
