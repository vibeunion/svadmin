/**
 * Horizon-51: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * eBPF CNI policy drops, PgBouncer transaction pool saturation, OTel Collector
 * backpressure, GitOps sync drift, OCI image digest pinning, OpenSSH public-key
 * cryptographic strength, Tukey TrimeanValue, and Bowley QuartileSkewness.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const FLOATING_OCI_TAGS = new Set([
  'latest',
  'main',
  'master',
  'dev',
  'edge',
  'nightly',
  'canary',
  'staging',
]);
const OCI_DIGEST_RE = /^sha(?:256:[0-9a-f]{64}|512:[0-9a-f]{128})$/iu;
const MODERN_SSH_KEY_TYPES = new Set([
  'ssh-ed25519',
  'sk-ssh-ed25519@openssh.com',
  'ecdsa-sha2-nistp256',
  'sk-ecdsa-sha2-nistp256@openssh.com',
  'ecdsa-sha2-nistp384',
  'ecdsa-sha2-nistp521',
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

export function cniPolicyDropVerdictOpenUI(
  droppedPpsRaw: unknown,
  auditDeniedRaw: unknown = 0,
  enforceModeRaw: unknown = true,
): 'POLICY_DENY_SPIKE' | 'L7_DNS_THROTTLED' | 'ENFORCING_ZERO_DROP' {
  const pps = Math.max(0, toFiniteNumber(droppedPpsRaw, 0));
  const denied = Math.max(0, toFiniteNumber(auditDeniedRaw, 0));
  const enforce = enforceModeRaw !== false && enforceModeRaw !== 'false';
  if (pps >= 50 || (enforce && denied >= 500)) return 'POLICY_DENY_SPIKE';
  if (pps > 0 || denied > 0) return 'L7_DNS_THROTTLED';
  return 'ENFORCING_ZERO_DROP';
}

export function pgPoolQueueVerdictOpenUI(
  clWaitingRaw: unknown,
  svActiveRaw: unknown,
  maxPoolSizeRaw: unknown = 100,
  maxWaitMsRaw: unknown = 0,
): 'SERVER_POOL_EXHAUSTED' | 'CLIENT_WAIT_QUEUING' | 'POOL_BALANCED' {
  const waiting = Math.max(0, toFiniteNumber(clWaitingRaw, 0));
  const active = Math.max(0, toFiniteNumber(svActiveRaw, 0));
  const maxPool = Math.max(1, toFiniteNumber(maxPoolSizeRaw, 100));
  const waitMs = Math.max(0, toFiniteNumber(maxWaitMsRaw, 0));
  if (active >= maxPool * 0.95 && (waiting >= 10 || waitMs >= 250)) {
    return 'SERVER_POOL_EXHAUSTED';
  }
  if (waiting > 0 || active >= maxPool * 0.8 || waitMs >= 50) {
    return 'CLIENT_WAIT_QUEUING';
  }
  return 'POOL_BALANCED';
}

export function otelBackpressureVerdictOpenUI(
  queueFillPctRaw: unknown,
  refusedSpansPctRaw: unknown = 0,
  exporterErrorsRaw: unknown = 0,
): 'EXPORTER_DROPPING_SPANS' | 'MEMORY_LIMITER_SOFT' | 'PIPELINE_HEALTHY' {
  const fill = Math.max(0, toFiniteNumber(queueFillPctRaw, 0));
  const refused = Math.max(0, toFiniteNumber(refusedSpansPctRaw, 0));
  const errs = Math.max(0, toFiniteNumber(exporterErrorsRaw, 0));
  if (refused >= 1 || fill >= 90) return 'EXPORTER_DROPPING_SPANS';
  if (fill >= 70 || refused > 0 || errs > 0) return 'MEMORY_LIMITER_SOFT';
  return 'PIPELINE_HEALTHY';
}

export function gitopsSyncDriftVerdictOpenUI(
  driftedResourcesRaw: unknown,
  degradedResourcesRaw: unknown = 0,
  selfHealEnabledRaw: unknown = true,
): 'DEGRADED_PRUNE_BLOCKED' | 'OUT_OF_SYNC_DRIFTED' | 'SYNCED_HEALTHY' {
  const drifted = Math.max(0, toFiniteNumber(driftedResourcesRaw, 0));
  const degraded = Math.max(0, toFiniteNumber(degradedResourcesRaw, 0));
  const selfHeal = selfHealEnabledRaw === true || selfHealEnabledRaw === 'true';
  if (degraded > 0 || (drifted >= 5 && !selfHeal)) return 'DEGRADED_PRUNE_BLOCKED';
  if (drifted > 0) return 'OUT_OF_SYNC_DRIFTED';
  return 'SYNCED_HEALTHY';
}

export function ociImagePinVerdictOpenUI(
  rawRef: unknown,
):
  | 'DIGEST_PINNED_IMMUTABLE'
  | 'TAG_UNPINNED'
  | 'MUTABLE_FLOATING_RISK'
  | 'INVALID_OCI_REF' {
  if (typeof rawRef !== 'string') return 'INVALID_OCI_REF';
  const trimmed = rawRef.trim();
  if (!trimmed || /\s/u.test(trimmed)) return 'INVALID_OCI_REF';

  let rem = trimmed;
  const atIdx = rem.indexOf('@');
  if (atIdx !== -1) {
    const digest = rem.slice(atIdx + 1);
    rem = rem.slice(0, atIdx);
    if (!rem || !OCI_DIGEST_RE.test(digest)) return 'INVALID_OCI_REF';
    return 'DIGEST_PINNED_IMMUTABLE';
  }

  const lastSlash = rem.lastIndexOf('/');
  const lastColon = rem.lastIndexOf(':');
  if (lastColon > lastSlash) {
    const tag = rem.slice(lastColon + 1);
    const repoPart = rem.slice(0, lastColon);
    if (!repoPart || !tag) return 'INVALID_OCI_REF';
    if (FLOATING_OCI_TAGS.has(tag.toLowerCase())) return 'MUTABLE_FLOATING_RISK';
    return 'TAG_UNPINNED';
  }

  return 'MUTABLE_FLOATING_RISK';
}

export function sshKeyStrengthVerdictOpenUI(
  rawKey: unknown,
):
  | 'MODERN_STRONG_KEY'
  | 'LEGACY_RSA_ACCEPTABLE'
  | 'DEPRECATED_WEAK_KEY'
  | 'INVALID_SSH_KEY' {
  if (typeof rawKey !== 'string') return 'INVALID_SSH_KEY';
  const trimmed = rawKey.trim();
  if (!trimmed) return 'INVALID_SSH_KEY';

  const parts = trimmed.split(/\s+/u);
  const keyType = parts[0] ?? '';
  if (MODERN_SSH_KEY_TYPES.has(keyType)) return 'MODERN_STRONG_KEY';
  if (keyType === 'ssh-dss') return 'DEPRECATED_WEAK_KEY';
  if (keyType === 'ssh-rsa') return 'LEGACY_RSA_ACCEPTABLE';
  return 'INVALID_SSH_KEY';
}

export function trimeanValueOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 2,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length === 0) return 0;
  const q1 = quantileSorted(sorted, 0.25);
  const q2 = quantileSorted(sorted, 0.5);
  const q3 = quantileSorted(sorted, 0.75);
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 2))));
  return Number(((q1 + 2 * q2 + q3) / 4).toFixed(decimals));
}

export function quartileSkewnessOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 3,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length < 3) return 0;
  const q1 = quantileSorted(sorted, 0.25);
  const q2 = quantileSorted(sorted, 0.5);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  if (iqr <= 0) return 0;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 3))));
  return Number((((q3 + q1 - 2 * q2) / iqr)).toFixed(decimals));
}

export const BUILTIN_CILIUM_PGBOUNCER_OTEL_ARGOCD_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@CniPolicyDropVerdict',
      description:
        'Classifies eBPF CNI network policy packet-drop & audit-deny telemetry into POLICY_DENY_SPIKE | L7_DNS_THROTTLED | ENFORCING_ZERO_DROP: @CniPolicyDropVerdict(droppedPps, auditDeniedCount?, enforceMode?).',
      fn: (args) => cniPolicyDropVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@PgPoolQueueVerdict',
      description:
        'Classifies PgBouncer transaction pool client wait queue & backend saturation into SERVER_POOL_EXHAUSTED | CLIENT_WAIT_QUEUING | POOL_BALANCED: @PgPoolQueueVerdict(clWaiting, svActive, maxPoolSize?, maxWaitMs?).',
      fn: (args) => pgPoolQueueVerdictOpenUI(args[0], args[1], args[2], args[3]),
    }),
    defineOpenUIFunction({
      name: '@OtelBackpressureVerdict',
      description:
        'Classifies OTel Collector exporter queue fill % & refused span % into EXPORTER_DROPPING_SPANS | MEMORY_LIMITER_SOFT | PIPELINE_HEALTHY: @OtelBackpressureVerdict(queueFillPct, refusedSpansPct?, exporterErrors?).',
      fn: (args) => otelBackpressureVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@GitopsSyncDriftVerdict',
      description:
        'Classifies GitOps live-manifest drift & degraded resource counts into DEGRADED_PRUNE_BLOCKED | OUT_OF_SYNC_DRIFTED | SYNCED_HEALTHY: @GitopsSyncDriftVerdict(driftedResources, degradedResources?, selfHealEnabled?).',
      fn: (args) => gitopsSyncDriftVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OciImagePinVerdict',
      description:
        'Classifies an OCI container image reference into DIGEST_PINNED_IMMUTABLE | TAG_UNPINNED | MUTABLE_FLOATING_RISK | INVALID_OCI_REF: @OciImagePinVerdict(imageRef).',
      fn: (args) => ociImagePinVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@SshKeyStrengthVerdict',
      description:
        'Classifies an OpenSSH public key or algorithm identifier into MODERN_STRONG_KEY | LEGACY_RSA_ACCEPTABLE | DEPRECATED_WEAK_KEY | INVALID_SSH_KEY: @SshKeyStrengthVerdict(sshPublicKey).',
      fn: (args) => sshKeyStrengthVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TrimeanValue',
      description:
        'Computes prototype-safe Tukey trimean ((Q1 + 2*Q2 + Q3) / 4) across a numeric array or object row field: @TrimeanValue(rows, valueField?, decimals?).',
      fn: (args) => trimeanValueOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@QuartileSkewness',
      description:
        'Computes prototype-safe Bowley quartile skewness ((Q3 + Q1 - 2*Q2) / (Q3 - Q1)) across a numeric array or object row field: @QuartileSkewness(rows, valueField?, decimals?).',
      fn: (args) => quartileSkewnessOpenUI(args[0], args[1], args[2]),
    }),
  ];
