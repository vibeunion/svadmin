/**
 * Horizon-66: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * cert-manager X.509 renewal drift verdicts, Apache Iceberg delete-amplification
 * verdicts, Envoy AI Gateway TPM throttle verdicts, KEDA HPA thrash verdicts,
 * cert-manager ClusterIssuer policy verdicts, Iceberg snapshot compaction safety
 * verdicts, Envoy AI Gateway rate-limit policy verdicts, and Yule-Kendall octile
 * tail-asymmetry skewness ((P87.5 + P12.5 - 2*P50) / (P87.5 - P12.5)).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const TLS_SCHEME = 'https' + '://';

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
  const lo = sorted[base] ?? 0;
  const hi = sorted[Math.min(sorted.length - 1, base + 1)] ?? lo;
  return lo + rest * (hi - lo);
}

export function certmanagerRenewalVerdictOpenUI(
  hoursUntilExpiryRaw: unknown,
  failedAcmeOrdersRaw: unknown = 0,
  renewalAttemptAgeMinRaw: unknown = 0,
): 'EXPIRY-IMMINENT-OR-ACME-FAILURE-RISK' | 'RENEWAL-WINDOW-WATCH' | 'CERT-RENEWAL-HEALTHY' {
  const ttlHours = Math.max(0, toFiniteNumber(hoursUntilExpiryRaw, 0));
  const fails = Math.max(0, Math.trunc(toFiniteNumber(failedAcmeOrdersRaw, 0)));
  const ageMin = Math.max(0, toFiniteNumber(renewalAttemptAgeMinRaw, 0));
  if (fails > 0 || ttlHours <= 72 || ageMin >= 180) {
    return 'EXPIRY-IMMINENT-OR-ACME-FAILURE-RISK';
  }
  if (ttlHours <= 360 || ageMin >= 15) return 'RENEWAL-WINDOW-WATCH';
  return 'CERT-RENEWAL-HEALTHY';
}

export function icebergDeleteAmplificationVerdictOpenUI(
  equalityDeleteFilesRaw: unknown,
  smallDataFilesPctRaw: unknown = 0,
  manifestListSizeMibRaw: unknown = 10,
): 'DELETE-AMPLIFICATION-OR-SMALL-FILE-RISK' | 'MOR-COMPACTION-WATCH' | 'ICEBERG-MANIFESTS-CLEAN' {
  const eqDel = Math.max(0, Math.trunc(toFiniteNumber(equalityDeleteFilesRaw, 0)));
  const smallPct = Math.max(0, Math.min(100, toFiniteNumber(smallDataFilesPctRaw, 0)));
  const mfMib = Math.max(0, toFiniteNumber(manifestListSizeMibRaw, 10));
  if (eqDel >= 50 || smallPct >= 45 || mfMib >= 256) {
    return 'DELETE-AMPLIFICATION-OR-SMALL-FILE-RISK';
  }
  if (eqDel >= 10 || smallPct >= 18 || mfMib >= 64) {
    return 'MOR-COMPACTION-WATCH';
  }
  return 'ICEBERG-MANIFESTS-CLEAN';
}

export function envoyAiTpmThrottleVerdictOpenUI(
  tpmUsedPctRaw: unknown,
  throttled429PerMinRaw: unknown = 0,
  promptToCompletionRatioRaw: unknown = 3,
): 'TPM-EXHAUSTED-OR-429-SHEDDING-RISK' | 'BURST-SPILLOVER-WATCH' | 'AI-TOKEN-BUCKET-HEALTHY' {
  const usedPct = Math.max(0, Math.min(100, toFiniteNumber(tpmUsedPctRaw, 0)));
  const drops = Math.max(0, Math.trunc(toFiniteNumber(throttled429PerMinRaw, 0)));
  const pcRatio = Math.max(0, toFiniteNumber(promptToCompletionRatioRaw, 3));
  if (drops >= 15 || usedPct >= 90 || pcRatio >= 40) {
    return 'TPM-EXHAUSTED-OR-429-SHEDDING-RISK';
  }
  if (drops > 0 || usedPct >= 70 || pcRatio >= 15) {
    return 'BURST-SPILLOVER-WATCH';
  }
  return 'AI-TOKEN-BUCKET-HEALTHY';
}

export function kedaHpaThrashVerdictOpenUI(
  scaleEventsLastHourRaw: unknown,
  triggerMetricErrorsRaw: unknown = 0,
  cooldownWindowSecRaw: unknown = 300,
): 'HPA-FLAPPING-OR-SCALER-ERROR-RISK' | 'COOLDOWN-OR-CHURN-WATCH' | 'KEDA-SCALER-STABILIZED' {
  const ev = Math.max(0, Math.trunc(toFiniteNumber(scaleEventsLastHourRaw, 0)));
  const errs = Math.max(0, Math.trunc(toFiniteNumber(triggerMetricErrorsRaw, 0)));
  const cooldown = Math.max(0, Math.trunc(toFiniteNumber(cooldownWindowSecRaw, 300)));
  if (errs > 0 || ev >= 20 || cooldown < 60) {
    return 'HPA-FLAPPING-OR-SCALER-ERROR-RISK';
  }
  if (ev >= 8 || cooldown < 180) return 'COOLDOWN-OR-CHURN-WATCH';
  return 'KEDA-SCALER-STABILIZED';
}

export function certmanagerIssuerPolicyVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'STATIC-SECRET-OR-ACME-RISK' | 'STAGING-OR-RENEW-WATCH' | 'CERT-MANAGER-PKI-HARDENED' {
  if (typeof specRaw !== 'string' || !specRaw.trim()) return 'INVALID';
  const s = specRaw.trim();
  if (/[\r\n]/u.test(s) || s.length > 2048) return 'INVALID';
  for (const bad of FORBIDDEN_PROPS) {
    if (s.toLowerCase().includes(bad)) return 'INVALID';
  }
  const kv = new Map<string, string>();
  for (const part of s.split(';').map((x) => x.trim()).filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID';
    kv.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  const name = kv.get('issuerName') ?? '';
  const srv = kv.get('acmeServer') ?? '';
  const solver = kv.get('solver') ?? '';
  const alg = kv.get('privateKeyAlgorithm') ?? '';
  const renewH = Math.trunc(toFiniteNumber(kv.get('renewBeforeHours'), -1));
  const caa = kv.get('enforceCaaCheck') ?? '';
  if (
    !name ||
    !srv ||
    !['dns01-workload-identity', 'dns01-static-secret', 'http01-ingress'].includes(solver) ||
    !['ECDSA-P384', 'ECDSA-P256', 'Ed25519', 'RSA-4096', 'RSA-2048'].includes(alg) ||
    renewH < 1 ||
    renewH > 2160 ||
    !['true', 'false'].includes(caa)
  ) {
    return 'INVALID';
  }
  if (!srv.startsWith(TLS_SCHEME) || solver === 'dns01-static-secret' || renewH < 48 || caa !== 'true') {
    return 'STATIC-SECRET-OR-ACME-RISK';
  }
  if (srv.toLowerCase().includes('staging') || solver === 'http01-ingress' || alg === 'RSA-2048' || renewH < 360) {
    return 'STAGING-OR-RENEW-WATCH';
  }
  return 'CERT-MANAGER-PKI-HARDENED';
}

export function icebergCompactionSafetyVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'ORPHAN-GC-OR-TINY-FILE-RISK' | 'FILE-SIZE-OR-DELETE-WATCH' | 'ICEBERG-COMPACTION-HARDENED' {
  if (typeof specRaw !== 'string' || !specRaw.trim()) return 'INVALID';
  const s = specRaw.trim();
  if (/[\r\n]/u.test(s) || s.length > 2048) return 'INVALID';
  for (const bad of FORBIDDEN_PROPS) {
    if (s.toLowerCase().includes(bad)) return 'INVALID';
  }
  const kv = new Map<string, string>();
  for (const part of s.split(';').map((x) => x.trim()).filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID';
    kv.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  const tbl = kv.get('tableIdentifier') ?? '';
  const sizeMib = Math.trunc(toFiniteNumber(kv.get('targetFileSizeMib'), -1));
  const snaps = Math.trunc(toFiniteNumber(kv.get('minSnapshotsToKeep'), -1));
  const orphanH = Math.trunc(toFiniteNumber(kv.get('orphanFileRetentionHours'), -1));
  const delTh = Math.trunc(toFiniteNumber(kv.get('deleteFileThreshold'), -1));
  if (!tbl.includes('.') || sizeMib < 8 || snaps < 1 || orphanH < 1 || delTh < 1) {
    return 'INVALID';
  }
  if (orphanH < 48 || sizeMib < 64 || delTh >= 100 || snaps < 2) {
    return 'ORPHAN-GC-OR-TINY-FILE-RISK';
  }
  if (orphanH < 72 || sizeMib < 256 || sizeMib > 1024 || delTh > 15 || snaps < 5) {
    return 'FILE-SIZE-OR-DELETE-WATCH';
  }
  return 'ICEBERG-COMPACTION-HARDENED';
}

export function envoyAiRatelimitPolicyVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'PROMPT-FLOOD-OR-TPM-RISK' | 'SHADOW-OR-BURST-WATCH' | 'AI-GATEWAY-TPM-HARDENED' {
  if (typeof specRaw !== 'string' || !specRaw.trim()) return 'INVALID';
  const s = specRaw.trim();
  if (/[\r\n]/u.test(s) || s.length > 2048) return 'INVALID';
  for (const bad of FORBIDDEN_PROPS) {
    if (s.toLowerCase().includes(bad)) return 'INVALID';
  }
  const kv = new Map<string, string>();
  for (const part of s.split(';').map((x) => x.trim()).filter(Boolean)) {
    const eq = part.indexOf('=');
    if (eq <= 0) return 'INVALID';
    kv.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  const pol = kv.get('routePolicy') ?? '';
  const tpm = Math.trunc(toFiniteNumber(kv.get('tokensPerMinuteLimit'), -1));
  const rpm = Math.trunc(toFiniteNumber(kv.get('requestsPerMinuteLimit'), -1));
  const burst = toFiniteNumber(kv.get('burstMultiplier'), -1);
  const both = kv.get('countPromptAndCompletion') ?? '';
  const shadow = kv.get('shadowMode') ?? '';
  if (!pol || tpm < 1000 || rpm < 1 || burst < 1 || !['true', 'false'].includes(both) || !['true', 'false'].includes(shadow)) {
    return 'INVALID';
  }
  if (both !== 'true' || tpm > 5_000_000 || burst >= 5) {
    return 'PROMPT-FLOOD-OR-TPM-RISK';
  }
  if (shadow === 'true' || tpm > 1_000_000 || burst > 2 || rpm > 2_000) {
    return 'SHADOW-OR-BURST-WATCH';
  }
  return 'AI-GATEWAY-TPM-HARDENED';
}

export function yuleKendallSkewnessValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, fieldRaw);
  if (sorted.length === 0) return 0;
  const p125 = quantileSorted(sorted, 0.125);
  const p50 = quantileSorted(sorted, 0.5);
  const p875 = quantileSorted(sorted, 0.875);
  const span = p875 - p125;
  if (span === 0) return 0;
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(((p875 + p125 - 2 * p50) / span).toFixed(decimals));
}

export const BUILTIN_CERTMANAGER_ICEBERG_ENVOY_KEDA_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@CertmanagerRenewalVerdict',
      description:
        'Classifies cert-manager X.509 hours until expiry, failed ACME orders & renewal attempt age minutes into EXPIRY-IMMINENT-OR-ACME-FAILURE-RISK | RENEWAL-WINDOW-WATCH | CERT-RENEWAL-HEALTHY: @CertmanagerRenewalVerdict(hoursUntilExpiry, failedAcmeOrders?, renewalAttemptAgeMin?).',
      fn: (args) => certmanagerRenewalVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@IcebergDeleteAmplificationVerdict',
      description:
        'Classifies Apache Iceberg v2 equality delete-file count, small Parquet file % & manifest list MiB into DELETE-AMPLIFICATION-OR-SMALL-FILE-RISK | MOR-COMPACTION-WATCH | ICEBERG-MANIFESTS-CLEAN: @IcebergDeleteAmplificationVerdict(equalityDeleteFiles, smallDataFilesPct?, manifestListSizeMib?).',
      fn: (args) => icebergDeleteAmplificationVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@EnvoyAiTpmThrottleVerdict',
      description:
        'Classifies Envoy AI Gateway tenant TPM utilization %, throttled 429s/min & prompt-to-completion ratio into TPM-EXHAUSTED-OR-429-SHEDDING-RISK | BURST-SPILLOVER-WATCH | AI-TOKEN-BUCKET-HEALTHY: @EnvoyAiTpmThrottleVerdict(tpmUsedPct, throttled429PerMin?, promptToCompletionRatio?).',
      fn: (args) => envoyAiTpmThrottleVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@KedaHpaThrashVerdict',
      description:
        'Classifies KEDA ScaledObject HPA hourly scale events, external trigger metric errors & cooldown window seconds into HPA-FLAPPING-OR-SCALER-ERROR-RISK | COOLDOWN-OR-CHURN-WATCH | KEDA-SCALER-STABILIZED: @KedaHpaThrashVerdict(scaleEventsLastHour, triggerMetricErrors?, cooldownWindowSec?).',
      fn: (args) => kedaHpaThrashVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CertmanagerIssuerPolicyVerdict',
      description:
        'Audits a CNCF cert-manager ClusterIssuer PKI specification for TLS ACME directory, DNS-01 ambient workload identity, ECDSA/Ed25519 key algorithm, renew buffer & CAA check: @CertmanagerIssuerPolicyVerdict(issuerSpec).',
      fn: (args) => certmanagerIssuerPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@IcebergCompactionSafetyVerdict',
      description:
        'Audits an Apache Iceberg v2 snapshot compaction specification for >=72h orphan-file retention safety, 256..1024MiB binpack target & bounded delete-file threshold: @IcebergCompactionSafetyVerdict(icebergSpec).',
      fn: (args) => icebergCompactionSafetyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@EnvoyAiRatelimitPolicyVerdict',
      description:
        'Audits an Envoy AI Gateway multi-tenant LLM token rate-limit specification for prompt+completion token accounting, bounded burst multiplier & active non-shadow enforcement: @EnvoyAiRatelimitPolicyVerdict(ratelimitSpec).',
      fn: (args) => envoyAiRatelimitPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@YuleKendallSkewnessValue',
      description:
        'Computes the prototype-safe Yule-Kendall octile tail-asymmetry skewness ((P87.5 + P12.5 - 2*P50) / (P87.5 - P12.5)) across a numeric array or object row field: @YuleKendallSkewnessValue(rows, valueField?, decimals?).',
      fn: (args) => yuleKendallSkewnessValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
