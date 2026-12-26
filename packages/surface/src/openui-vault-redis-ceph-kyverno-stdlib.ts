/**
 * Horizon-52: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * dynamic secret Vault lease renewal health, Valkey/Redis Cluster 16,384-slot
 * skew, Ceph placement-group & OSD nearfull health, Kyverno admission webhook
 * posture, SPIFFE workload identity URI scoping, ISO 13616 Mod-97-10 IBAN
 * checksum verification, Tukey MidhingeValue, and MedianAbsoluteDeviation.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const TRUST_DOMAIN_RE = /^[a-z0-9](?:[a-z0-9._-]{0,253}[a-z0-9])?$/u;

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

export function vaultLeaseVerdictOpenUI(
  expiringSoonRaw: unknown,
  failedRenewalsRaw: unknown = 0,
  orphanRootTokensRaw: unknown = 0,
): 'RENEWAL_FAILED_ORPHAN_RISK' | 'TTL_EXPIRING_WATCH' | 'RENEWING_HEALTHY' {
  const expiring = Math.max(0, toFiniteNumber(expiringSoonRaw, 0));
  const failed = Math.max(0, toFiniteNumber(failedRenewalsRaw, 0));
  const roots = Math.max(0, toFiniteNumber(orphanRootTokensRaw, 0));
  if (failed > 0 || roots > 0 || expiring >= 50) {
    return 'RENEWAL_FAILED_ORPHAN_RISK';
  }
  if (expiring >= 5) return 'TTL_EXPIRING_WATCH';
  return 'RENEWING_HEALTHY';
}

export function clusterSlotSkewVerdictOpenUI(
  migratingSlotsRaw: unknown,
  evictedKeysPerSecRaw: unknown = 0,
  maxMemoryPctRaw: unknown = 0,
): 'EVICTION_OR_SLOT_SKEW' | 'RESHARDING_ACTIVE' | 'SLOTS_BALANCED' {
  const migrating = Math.max(0, toFiniteNumber(migratingSlotsRaw, 0));
  const evicted = Math.max(0, toFiniteNumber(evictedKeysPerSecRaw, 0));
  const memPct = Math.max(0, toFiniteNumber(maxMemoryPctRaw, 0));
  if (evicted >= 10 || memPct >= 90) return 'EVICTION_OR_SLOT_SKEW';
  if (migrating > 0 || evicted > 0 || memPct >= 78) return 'RESHARDING_ACTIVE';
  return 'SLOTS_BALANCED';
}

export function storagePgHealthVerdictOpenUI(
  degradedPgsRaw: unknown,
  slowOpsCountRaw: unknown = 0,
  maxOsdFillPctRaw: unknown = 0,
): 'DEGRADED_SLOW_OPS' | 'SCRUB_LAG_OR_NEARFULL' | 'ACTIVE_CLEAN' {
  const degraded = Math.max(0, toFiniteNumber(degradedPgsRaw, 0));
  const slowOps = Math.max(0, toFiniteNumber(slowOpsCountRaw, 0));
  const fillPct = Math.max(0, toFiniteNumber(maxOsdFillPctRaw, 0));
  if (degraded > 0 || slowOps >= 10 || fillPct >= 90) {
    return 'DEGRADED_SLOW_OPS';
  }
  if (slowOps > 0 || fillPct >= 80) return 'SCRUB_LAG_OR_NEARFULL';
  return 'ACTIVE_CLEAN';
}

export function admissionWebhookVerdictOpenUI(
  enforceBlockedRaw: unknown,
  webhookP99MsRaw: unknown = 0,
  failOpenPoliciesRaw: unknown = 0,
): 'FAIL_OPEN_OR_TIMEOUT_RISK' | 'AUDIT_VIOLATIONS_WATCH' | 'ENFORCING_COMPLIANT' {
  const blocked = Math.max(0, toFiniteNumber(enforceBlockedRaw, 0));
  const p99Ms = Math.max(0, toFiniteNumber(webhookP99MsRaw, 0));
  const failOpen = Math.max(0, toFiniteNumber(failOpenPoliciesRaw, 0));
  if (failOpen > 0 || p99Ms >= 300) return 'FAIL_OPEN_OR_TIMEOUT_RISK';
  if (blocked > 0 || p99Ms >= 120) return 'AUDIT_VIOLATIONS_WATCH';
  return 'ENFORCING_COMPLIANT';
}

export function spiffeIdScopeVerdictOpenUI(
  rawUri: unknown,
):
  | 'SCOPED_WORKLOAD_SVID'
  | 'WILDCARD_NAMESPACE_WATCH'
  | 'ROOT_DOMAIN_UNSCOPED'
  | 'INVALID_SPIFFE_ID' {
  if (typeof rawUri !== 'string') return 'INVALID_SPIFFE_ID';
  const trimmed = rawUri.trim();
  if (
    !trimmed.startsWith('spiffe://') ||
    /\s/u.test(trimmed) ||
    trimmed.includes('?') ||
    trimmed.includes('#') ||
    trimmed.endsWith('/')
  ) {
    return 'INVALID_SPIFFE_ID';
  }
  const rest = trimmed.slice('spiffe://'.length);
  const slashIdx = rest.indexOf('/');
  const domain = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
  if (!domain || domain.includes('..') || !TRUST_DOMAIN_RE.test(domain)) {
    return 'INVALID_SPIFFE_ID';
  }
  if (slashIdx === -1) return 'ROOT_DOMAIN_UNSCOPED';
  const segments = rest.slice(slashIdx + 1).split('/');
  if (
    segments.some(
      (s) => !s || s === '.' || s === '..' || FORBIDDEN_PROPS.has(s),
    )
  ) {
    return 'INVALID_SPIFFE_ID';
  }
  if (
    segments.some((s) => s.includes('*') || s === 'shared') ||
    segments.includes('default')
  ) {
    return 'WILDCARD_NAMESPACE_WATCH';
  }
  return 'SCOPED_WORKLOAD_SVID';
}

export function ibanMod97VerdictOpenUI(
  rawIban: unknown,
): 'MOD97_VERIFIED' | 'CHECKSUM_FAILED' | 'INVALID_IBAN' {
  if (typeof rawIban !== 'string') return 'INVALID_IBAN';
  const compact = rawIban.replace(/[\s-]+/gu, '').toUpperCase();
  if (
    compact.length < 15 ||
    compact.length > 34 ||
    !/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/u.test(compact)
  ) {
    return 'INVALID_IBAN';
  }
  const rearranged = compact.slice(4) + compact.slice(0, 4);
  let rem = 0;
  for (let i = 0; i < rearranged.length; i += 1) {
    const code = rearranged.charCodeAt(i);
    if (code >= 48 && code <= 57) rem = (rem * 10 + (code - 48)) % 97;
    else rem = (rem * 100 + (code - 55)) % 97;
  }
  return rem === 1 ? 'MOD97_VERIFIED' : 'CHECKSUM_FAILED';
}

export function midhingeValueOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 2,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length === 0) return 0;
  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 2))));
  return Number(((q1 + q3) / 2).toFixed(decimals));
}

export function medianAbsoluteDeviationOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 2,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length === 0) return 0;
  const med = quantileSorted(sorted, 0.5);
  const absDevs = sorted.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
  const mad = quantileSorted(absDevs, 0.5);
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 2))));
  return Number(mad.toFixed(decimals));
}

export const BUILTIN_VAULT_REDIS_CEPH_KYVERNO_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@VaultLeaseVerdict',
      description:
        'Classifies dynamic secret Vault lease expiry & renewal failures into RENEWAL_FAILED_ORPHAN_RISK | TTL_EXPIRING_WATCH | RENEWING_HEALTHY: @VaultLeaseVerdict(expiringSoon, failedRenewals?, orphanRootTokens?).',
      fn: (args) => vaultLeaseVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ClusterSlotSkewVerdict',
      description:
        'Classifies Valkey/Redis Cluster 16,384-slot migration, eviction rate & memory fill % into EVICTION_OR_SLOT_SKEW | RESHARDING_ACTIVE | SLOTS_BALANCED: @ClusterSlotSkewVerdict(migratingSlots, evictedKeysPerSec?, maxMemoryPct?).',
      fn: (args) => clusterSlotSkewVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@StoragePgHealthVerdict',
      description:
        'Classifies Ceph placement-group degraded count, slow OSD ops & nearfull % into DEGRADED_SLOW_OPS | SCRUB_LAG_OR_NEARFULL | ACTIVE_CLEAN: @StoragePgHealthVerdict(degradedPgs, slowOpsCount?, maxOsdFillPct?).',
      fn: (args) => storagePgHealthVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@AdmissionWebhookVerdict',
      description:
        'Classifies Kubernetes admission webhook block count, P99 latency & fail-open policy count into FAIL_OPEN_OR_TIMEOUT_RISK | AUDIT_VIOLATIONS_WATCH | ENFORCING_COMPLIANT: @AdmissionWebhookVerdict(enforceBlockedCount, webhookP99Ms?, failOpenPolicies?).',
      fn: (args) => admissionWebhookVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SpiffeIdScopeVerdict',
      description:
        'Classifies a CNCF SPIFFE workload identity URI into SCOPED_WORKLOAD_SVID | WILDCARD_NAMESPACE_WATCH | ROOT_DOMAIN_UNSCOPED | INVALID_SPIFFE_ID: @SpiffeIdScopeVerdict(spiffeUri).',
      fn: (args) => spiffeIdScopeVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@IbanMod97Verdict',
      description:
        'Verifies an ISO 13616 IBAN string via ISO 7064 Mod-97-10 arithmetic into MOD97_VERIFIED | CHECKSUM_FAILED | INVALID_IBAN: @IbanMod97Verdict(ibanText).',
      fn: (args) => ibanMod97VerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@MidhingeValue',
      description:
        'Computes prototype-safe Tukey midhinge ((Q1 + Q3) / 2) across a numeric array or object row field: @MidhingeValue(rows, valueField?, decimals?).',
      fn: (args) => midhingeValueOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@MedianAbsoluteDeviation',
      description:
        'Computes prototype-safe median absolute deviation (median(|x - median(x)|)) across a numeric array or object row field: @MedianAbsoluteDeviation(rows, valueField?, decimals?).',
      fn: (args) => medianAbsoluteDeviationOpenUI(args[0], args[1], args[2]),
    }),
  ];
