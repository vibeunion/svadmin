/**
 * Horizon-57: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Weaviate Raft/async shard quorum verdicts, Triton dynamic batcher queue verdicts,
 * Karpenter NodePool drift & PDB block verdicts, OPA Rego/Wasm bundle latency &
 * signature verdicts, CNCF CloudEvents v1.0 envelope verdicts, RFC 6902 JSON Patch
 * safety verdicts, Linux systemd service sandboxing verdicts, and Moors robust
 * octile kurtosis estimator.
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const REVERSE_DNS_VERSIONED_RE =
  /^[a-z][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*){2,}\.v[0-9]+$/u;
const REVERSE_DNS_MIN_RE = /^[a-z][a-z0-9-]*(\.[a-z0-9_*][a-z0-9_-]*)+$/iu;
const VALID_PATCH_OPS = new Set([
  'add',
  'remove',
  'replace',
  'move',
  'copy',
  'test',
]);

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

export function weaviateShardQuorumVerdictOpenUI(
  lagMsRaw: unknown,
  pendingAsyncRaw: unknown = 0,
  readyReplicasRaw: unknown = 2,
):
  | 'QUORUM_DEGRADED_READ_REPAIR_RISK'
  | 'ASYNC_REPAIR_LAG_WATCH'
  | 'RAFT_QUORUM_SYNCED' {
  const lagMs = Math.max(0, toFiniteNumber(lagMsRaw, 0));
  const pending = Math.max(0, toFiniteNumber(pendingAsyncRaw, 0));
  const ready = Math.max(0, toFiniteNumber(readyReplicasRaw, 2));
  if (ready < 2 || lagMs >= 300 || pending >= 1000) {
    return 'QUORUM_DEGRADED_READ_REPAIR_RISK';
  }
  if (lagMs >= 80 || pending >= 150) return 'ASYNC_REPAIR_LAG_WATCH';
  return 'RAFT_QUORUM_SYNCED';
}

export function tritonBatchQueueVerdictOpenUI(
  p99QueueMsRaw: unknown,
  fillPctRaw: unknown = 80,
  rejectedPerMinRaw: unknown = 0,
):
  | 'QUEUE_TIMEOUT_REJECTION_RISK'
  | 'QUEUE_DELAY_PADDING_WATCH'
  | 'DYNAMIC_BATCH_SATURATED_OPTIMAL' {
  const qMs = Math.max(0, toFiniteNumber(p99QueueMsRaw, 0));
  const fillPct = Math.max(0, Math.min(100, toFiniteNumber(fillPctRaw, 80)));
  const rejected = Math.max(0, toFiniteNumber(rejectedPerMinRaw, 0));
  if (rejected > 0 || qMs >= 120) return 'QUEUE_TIMEOUT_REJECTION_RISK';
  if (qMs >= 35 || fillPct < 30) return 'QUEUE_DELAY_PADDING_WATCH';
  return 'DYNAMIC_BATCH_SATURATED_OPTIMAL';
}

export function karpenterDriftVerdictOpenUI(
  driftedNodesRaw: unknown,
  pdbBlockedRaw: unknown = 0,
  cpuAllocPctRaw: unknown = 75,
):
  | 'PDB_BLOCKED_SPOT_INTERRUPTION_RISK'
  | 'AMI_DRIFT_CONSOLIDATION_WATCH'
  | 'NODEPOOL_BINPACKED_ALIGNED' {
  const drifted = Math.max(0, toFiniteNumber(driftedNodesRaw, 0));
  const pdbBlocked = Math.max(0, toFiniteNumber(pdbBlockedRaw, 0));
  const cpuPct = Math.max(0, Math.min(100, toFiniteNumber(cpuAllocPctRaw, 75)));
  if (pdbBlocked > 0 || drifted >= 5) {
    return 'PDB_BLOCKED_SPOT_INTERRUPTION_RISK';
  }
  if (drifted > 0 || cpuPct < 45) return 'AMI_DRIFT_CONSOLIDATION_WATCH';
  return 'NODEPOOL_BINPACKED_ALIGNED';
}

export function opaBundleLatencyVerdictOpenUI(
  p99EvalMsRaw: unknown,
  bundleAgeSecRaw: unknown = 0,
  signatureVerifiedRaw: unknown = true,
):
  | 'UNSIGNED_BUNDLE_OR_EVAL_TIMEOUT_RISK'
  | 'BUNDLE_ETAG_STALENESS_WATCH'
  | 'WASM_BUNDLE_SIGNED_SUBMS' {
  const evalMs = Math.max(0, toFiniteNumber(p99EvalMsRaw, 0));
  const ageSec = Math.max(0, toFiniteNumber(bundleAgeSecRaw, 0));
  const signed =
    signatureVerifiedRaw === true || signatureVerifiedRaw === 'true';
  if (!signed || evalMs >= 15 || ageSec >= 900) {
    return 'UNSIGNED_BUNDLE_OR_EVAL_TIMEOUT_RISK';
  }
  if (evalMs >= 3 || ageSec >= 300) return 'BUNDLE_ETAG_STALENESS_WATCH';
  return 'WASM_BUNDLE_SIGNED_SUBMS';
}

export function cloudEventsEnvelopeVerdictOpenUI(
  rawEnvelope: unknown,
):
  | 'CLOUDEVENTS_V1_REVERSE_DNS_HARDENED'
  | 'UNVERSIONED_TYPE_OR_RELATIVE_SOURCE_WATCH'
  | 'WILDCARD_TYPE_OR_LEGACY_V03_RISK'
  | 'INVALID_CLOUDEVENTS' {
  if (typeof rawEnvelope !== 'string') return 'INVALID_CLOUDEVENTS';
  const trimmed = rawEnvelope.trim();
  if (!trimmed || trimmed.length > 2048 || /[\r\n]/u.test(rawEnvelope)) {
    return 'INVALID_CLOUDEVENTS';
  }
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_CLOUDEVENTS';
  }
  const attrs = new Map<string, string>();
  for (const part of trimmed
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID_CLOUDEVENTS';
    const k = part.slice(0, eq).trim().toLowerCase();
    const v = part.slice(eq + 1).trim();
    if (!/^[a-z0-9]{1,32}$/u.test(k) || !v) return 'INVALID_CLOUDEVENTS';
    attrs.set(k, v);
  }
  const ver = attrs.get('specversion') ?? '';
  const id = attrs.get('id') ?? '';
  const src = attrs.get('source') ?? '';
  const typ = attrs.get('type') ?? '';
  if ((ver !== '1.0' && ver !== '0.3') || !id || !src || !typ) {
    return 'INVALID_CLOUDEVENTS';
  }
  if (
    !/^(?:https?:\/\/[^\s]+|urn:[a-z0-9][a-z0-9:-]*[^\s]*|\/[^\s]*)$/iu.test(
      src,
    ) ||
    !REVERSE_DNS_MIN_RE.test(typ)
  ) {
    return 'INVALID_CLOUDEVENTS';
  }
  if (
    ver !== '1.0' ||
    typ.includes('*') ||
    src.toLowerCase().startsWith('http://')
  ) {
    return 'WILDCARD_TYPE_OR_LEGACY_V03_RISK';
  }
  if (!REVERSE_DNS_VERSIONED_RE.test(typ) || src.startsWith('/')) {
    return 'UNVERSIONED_TYPE_OR_RELATIVE_SOURCE_WATCH';
  }
  return 'CLOUDEVENTS_V1_REVERSE_DNS_HARDENED';
}

export function jsonPatchSafetyVerdictOpenUI(
  rawPatch: unknown,
):
  | 'TESTED_ATOMIC_POINTER_HARDENED'
  | 'UNGUARDED_MUTATION_WITHOUT_TEST_WATCH'
  | 'ROOT_WIPE_OR_WILDCARD_POINTER_RISK'
  | 'INVALID_JSON_PATCH' {
  if (typeof rawPatch !== 'string') return 'INVALID_JSON_PATCH';
  const trimmed = rawPatch.trim();
  if (!trimmed || trimmed.length > 4096) return 'INVALID_JSON_PATCH';
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return 'INVALID_JSON_PATCH';
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    return 'INVALID_JSON_PATCH';
  }
  let hasTest = false;
  let rootOrWild = false;
  for (const item of parsed) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return 'INVALID_JSON_PATCH';
    }
    const rec = item as Record<string, unknown>;
    for (const bad of FORBIDDEN_PROPS) {
      if (Object.prototype.hasOwnProperty.call(rec, bad)) {
        return 'INVALID_JSON_PATCH';
      }
    }
    const op = typeof rec['op'] === 'string' ? rec['op'] : '';
    const path = typeof rec['path'] === 'string' ? rec['path'] : null;
    if (!VALID_PATCH_OPS.has(op) || path === null) return 'INVALID_JSON_PATCH';
    if (path !== '' && (!path.startsWith('/') || /~(?![01])/u.test(path))) {
      return 'INVALID_JSON_PATCH';
    }
    for (const seg of path === '' ? [] : path.slice(1).split('/')) {
      const unesc = seg.replaceAll('~1', '/').replaceAll('~0', '~');
      if (FORBIDDEN_PROPS.has(unesc)) return 'INVALID_JSON_PATCH';
      if (unesc === '*') rootOrWild = true;
    }
    if (op === 'test') hasTest = true;
    else if (path === '') rootOrWild = true;
  }
  if (rootOrWild) return 'ROOT_WIPE_OR_WILDCARD_POINTER_RISK';
  if (!hasTest) return 'UNGUARDED_MUTATION_WITHOUT_TEST_WATCH';
  return 'TESTED_ATOMIC_POINTER_HARDENED';
}

export function systemdSandboxingVerdictOpenUI(
  rawDirectives: unknown,
):
  | 'STRICT_SANDBOX_NO_NEW_PRIVS_HARDENED'
  | 'PARTIAL_SANDBOX_MISSING_PROTECT_WATCH'
  | 'ROOT_OR_CAP_SYS_ADMIN_ESCAPE_RISK'
  | 'INVALID_SYSTEMD_UNIT' {
  if (typeof rawDirectives !== 'string') return 'INVALID_SYSTEMD_UNIT';
  const trimmed = rawDirectives.trim();
  if (!trimmed || trimmed.length > 2048) return 'INVALID_SYSTEMD_UNIT';
  for (const bad of FORBIDDEN_PROPS) {
    if (trimmed.toLowerCase().includes(bad)) return 'INVALID_SYSTEMD_UNIT';
  }
  const kv = new Map<string, string>();
  for (const part of trimmed
    .split(/[;\n]+/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('#'))) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID_SYSTEMD_UNIT';
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (!/^[A-Za-z][A-Za-z0-9]{1,63}$/u.test(k)) return 'INVALID_SYSTEMD_UNIT';
    kv.set(k, v);
  }
  if (kv.size === 0) return 'INVALID_SYSTEMD_UNIT';
  const truthy = (v: string | undefined): boolean =>
    v !== undefined && /^(?:yes|true|1|on)$/iu.test(v);
  const falsy = (v: string | undefined): boolean =>
    v !== undefined && /^(?:no|false|0|off)$/iu.test(v);
  const userVal = (kv.get('User') ?? '').toLowerCase();
  const nnpVal = kv.get('NoNewPrivileges');
  const caps = (kv.get('CapabilityBoundingSet') ?? '').toUpperCase();
  if (
    userVal === 'root' ||
    userVal === '0' ||
    falsy(nnpVal) ||
    caps.includes('CAP_SYS_ADMIN') ||
    caps.includes('CAP_SYS_PTRACE')
  ) {
    return 'ROOT_OR_CAP_SYS_ADMIN_ESCAPE_RISK';
  }
  const ps = (kv.get('ProtectSystem') ?? '').toLowerCase();
  if (
    !truthy(nnpVal) ||
    (ps !== 'strict' && ps !== 'full') ||
    !truthy(kv.get('PrivateTmp')) ||
    !truthy(kv.get('ProtectHome'))
  ) {
    return 'PARTIAL_SANDBOX_MISSING_PROTECT_WATCH';
  }
  return 'STRICT_SANDBOX_NO_NEW_PRIVS_HARDENED';
}

export function moorsOctileKurtosisOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length < 4) return 0;
  const e1 = quantileSorted(sorted, 1 / 8);
  const e2 = quantileSorted(sorted, 2 / 8);
  const e3 = quantileSorted(sorted, 3 / 8);
  const e5 = quantileSorted(sorted, 5 / 8);
  const e6 = quantileSorted(sorted, 6 / 8);
  const e7 = quantileSorted(sorted, 7 / 8);
  const denom = e6 - e2;
  if (Math.abs(denom) < 1e-12) return 0;
  const kr = (e7 - e5 + (e3 - e1)) / denom;
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(kr.toFixed(decimals));
}

export const BUILTIN_WEAVIATE_TRITON_KARPENTER_OPA_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@WeaviateShardQuorumVerdict',
      description:
        'Classifies Weaviate multi-tenant shard Raft replication lag ms, pending async repair objects & ready replica count into QUORUM_DEGRADED_READ_REPAIR_RISK | ASYNC_REPAIR_LAG_WATCH | RAFT_QUORUM_SYNCED: @WeaviateShardQuorumVerdict(lagMs, pendingAsync?, readyReplicas?).',
      fn: (args) =>
        weaviateShardQuorumVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@TritonBatchQueueVerdict',
      description:
        'Classifies NVIDIA Triton dynamic batcher P99 queue delay ms, batch fill % & rejected requests/min into QUEUE_TIMEOUT_REJECTION_RISK | QUEUE_DELAY_PADDING_WATCH | DYNAMIC_BATCH_SATURATED_OPTIMAL: @TritonBatchQueueVerdict(p99QueueMs, fillPct?, rejectedPerMin?).',
      fn: (args) => tritonBatchQueueVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KarpenterDriftVerdict',
      description:
        'Classifies Kubernetes Karpenter NodePool drifted node count, PDB-blocked evictions & CPU allocation % into PDB_BLOCKED_SPOT_INTERRUPTION_RISK | AMI_DRIFT_CONSOLIDATION_WATCH | NODEPOOL_BINPACKED_ALIGNED: @KarpenterDriftVerdict(driftedNodes, pdbBlocked?, cpuAllocPct?).',
      fn: (args) => karpenterDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OpaBundleLatencyVerdict',
      description:
        'Classifies OPA Rego/Wasm bundle P99 decision eval ms, bundle ETag age sec & signature verification into UNSIGNED_BUNDLE_OR_EVAL_TIMEOUT_RISK | BUNDLE_ETAG_STALENESS_WATCH | WASM_BUNDLE_SIGNED_SUBMS: @OpaBundleLatencyVerdict(p99EvalMs, bundleAgeSec?, signatureVerified?).',
      fn: (args) => opaBundleLatencyVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CloudEventsEnvelopeVerdict',
      description:
        'Validates a CNCF CloudEvents v1.0 envelope specification for required attributes, reverse-DNS versioned event types & legacy v0.3/wildcard risk: @CloudEventsEnvelopeVerdict(envelopeSpec).',
      fn: (args) => cloudEventsEnvelopeVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@JsonPatchSafetyVerdict',
      description:
        'Audits an RFC 6902 JSON Patch document for preceding test concurrency guards, RFC 6901 pointer safety & root-wipe risk: @JsonPatchSafetyVerdict(jsonPatchText).',
      fn: (args) => jsonPatchSafetyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@SystemdSandboxingVerdict',
      description:
        'Evaluates Linux systemd [Service] sandboxing directives for NoNewPrivileges, ProtectSystem=strict, PrivateTmp & root/CAP_SYS_ADMIN escape risk: @SystemdSandboxingVerdict(directivesText).',
      fn: (args) => systemdSandboxingVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@MoorsOctileKurtosis',
      description:
        'Computes prototype-safe Moors robust octile kurtosis ((E7 - E5 + E3 - E1) / (E6 - E2)) across a numeric array or object row field: @MoorsOctileKurtosis(rows, valueField?, decimals?).',
      fn: (args) => moorsOctileKurtosisOpenUI(args[0], args[1], args[2]),
    }),
  ];
