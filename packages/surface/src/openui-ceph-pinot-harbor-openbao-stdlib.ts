/**
 * Horizon-63: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * Ceph Placement Group scrub & OSD nearfull verdicts, Apache Pinot real-time LLC
 * ingestion lag verdicts, Harbor OCI artifact vulnerability & Cosign gate verdicts,
 * OpenBao PKI intermediate CA rotation & CRL verdicts, Sigstore Cosign verification
 * policy verdicts, Envoy circuit breaker & outlier ejection verdicts, S3 WORM
 * Object Lock retention verdicts, and Tukey's trimean statistic ((Q25 + 2*Q50 + Q75) / 4).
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

export function cephPgScrubVerdictOpenUI(
  degradedObjectsRaw: unknown,
  deepScrubAgeHoursRaw: unknown = 12,
  osdNearfullPctRaw: unknown = 50,
): 'DEGRADED-OR-OSD-NEARFULL-RISK' | 'DEEP-SCRUB-LAG-WATCH' | 'ACTIVE-CLEAN' {
  const deg = Math.max(0, Math.trunc(toFiniteNumber(degradedObjectsRaw, 0)));
  const ageH = Math.max(0, toFiniteNumber(deepScrubAgeHoursRaw, 12));
  const nearPct = Math.max(0, Math.min(100, toFiniteNumber(osdNearfullPctRaw, 50)));
  if (deg > 0 || nearPct >= 85 || ageH >= 336) {
    return 'DEGRADED-OR-OSD-NEARFULL-RISK';
  }
  if (nearPct >= 75 || ageH >= 168) return 'DEEP-SCRUB-LAG-WATCH';
  return 'ACTIVE-CLEAN';
}

export function pinotRealtimeLagVerdictOpenUI(
  offsetLagRecordsRaw: unknown,
  segmentCommitMsRaw: unknown = 150,
  pausedPartitionsRaw: unknown = 0,
): 'OFFSET-LAG-OR-PAUSED-RISK' | 'SEGMENT-COMMIT-WATCH' | 'LLC-CAUGHT-UP' {
  const lag = Math.max(0, Math.trunc(toFiniteNumber(offsetLagRecordsRaw, 0)));
  const commitMs = Math.max(0, toFiniteNumber(segmentCommitMsRaw, 150));
  const paused = Math.max(0, Math.trunc(toFiniteNumber(pausedPartitionsRaw, 0)));
  if (paused > 0 || lag >= 100_000 || commitMs >= 15_000) {
    return 'OFFSET-LAG-OR-PAUSED-RISK';
  }
  if (lag >= 10_000 || commitMs >= 2_500) {
    return 'SEGMENT-COMMIT-WATCH';
  }
  return 'LLC-CAUGHT-UP';
}

export function harborVulnGateVerdictOpenUI(
  criticalCveCountRaw: unknown,
  highFixableCveCountRaw: unknown = 0,
  cosignSignedRaw: unknown = true,
): 'CRITICAL-CVE-OR-UNSIGNED-BLOCKED' | 'FIXABLE-HIGH-CVE-WATCH' | 'SIGNED-ZERO-CRITICAL' {
  const crit = Math.max(0, Math.trunc(toFiniteNumber(criticalCveCountRaw, 0)));
  const highFix = Math.max(0, Math.trunc(toFiniteNumber(highFixableCveCountRaw, 0)));
  const signed =
    cosignSignedRaw === true ||
    cosignSignedRaw === 'true' ||
    cosignSignedRaw === 1;
  if (crit > 0 || !signed) return 'CRITICAL-CVE-OR-UNSIGNED-BLOCKED';
  if (highFix > 0) return 'FIXABLE-HIGH-CVE-WATCH';
  return 'SIGNED-ZERO-CRITICAL';
}

export function openbaoPkiRotationVerdictOpenUI(
  issuerDaysRemainingRaw: unknown,
  crlAgeMinutesRaw: unknown = 5,
  failedAcmeRenewalsRaw: unknown = 0,
): 'CA-EXPIRY-OR-ACME-FAILURE-RISK' | 'CRL-OR-ROTATION-WATCH' | 'PKI-CA-FRESH' {
  const days = Math.max(0, Math.trunc(toFiniteNumber(issuerDaysRemainingRaw, 0)));
  const crlMin = Math.max(0, toFiniteNumber(crlAgeMinutesRaw, 5));
  const acmeFail = Math.max(0, Math.trunc(toFiniteNumber(failedAcmeRenewalsRaw, 0)));
  if (days <= 14 || acmeFail > 0 || crlMin >= 720) {
    return 'CA-EXPIRY-OR-ACME-FAILURE-RISK';
  }
  if (days <= 45 || crlMin >= 120) return 'CRL-OR-ROTATION-WATCH';
  return 'PKI-CA-FRESH';
}

export function sigstoreCosignPolicyVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'MUTABLE-TAG-OR-TLOG-SKIP-RISK' | 'SUBJECT-OR-SLSA-WATCH' | 'COSIGN-SLSA-HARDENED' {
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
  const img = kv.get('imagePattern') ?? '';
  const issuer = kv.get('oidcIssuer') ?? '';
  const subj = kv.get('subjectRegExp') ?? '';
  const tlog = kv.get('rekorTlog') ?? '';
  const slsa = kv.get('slsaPredicate') ?? '';
  if (!img || !issuer || !subj || !['enforce', 'skip'].includes(tlog) || !slsa) {
    return 'INVALID';
  }
  const digestPinned = img.includes('@sha256:');
  if (
    !issuer.startsWith(TLS_SCHEME) ||
    tlog === 'skip' ||
    !digestPinned ||
    img.endsWith(':latest')
  ) {
    return 'MUTABLE-TAG-OR-TLOG-SKIP-RISK';
  }
  if (subj === '.*' || !subj.startsWith('^') || slsa !== 'slsa-v1.0') {
    return 'SUBJECT-OR-SLSA-WATCH';
  }
  return 'COSIGN-SLSA-HARDENED';
}

export function envoyOutlierCircuitVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'RETRY-STORM-OR-BLACKOUT-RISK' | 'QUEUE-OR-EJECTION-WATCH' | 'ENVOY-CB-HARDENED' {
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
  const cluster = kv.get('cluster') ?? '';
  const pending = Math.trunc(toFiniteNumber(kv.get('maxPendingRequests'), -1));
  const retries = Math.trunc(toFiniteNumber(kv.get('maxRetries'), -1));
  const ejectPct = Math.trunc(toFiniteNumber(kv.get('maxEjectionPercent'), -1));
  if (!cluster || pending < 1 || retries < 0 || ejectPct < 0 || ejectPct > 100) {
    return 'INVALID';
  }
  if (ejectPct >= 80 || retries >= 25 || pending >= 16_384) {
    return 'RETRY-STORM-OR-BLACKOUT-RISK';
  }
  if (ejectPct > 50 || ejectPct === 0 || retries > 5 || pending > 2_048) {
    return 'QUEUE-OR-EJECTION-WATCH';
  }
  return 'ENVOY-CB-HARDENED';
}

export function s3ObjectLockRetentionVerdictOpenUI(
  specRaw: unknown,
): 'INVALID' | 'UNLOCKED-OR-MULTIPART-LEAK-RISK' | 'GOVERNANCE-OR-SHORT-RETENTION-WATCH' | 'WORM-COMPLIANCE-HARDENED' {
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
  const bucket = kv.get('bucket') ?? '';
  const mode = (kv.get('lockMode') ?? '').toUpperCase();
  const retain = Math.trunc(toFiniteNumber(kv.get('retentionDays'), -1));
  const abortMp = Math.trunc(toFiniteNumber(kv.get('abortMultipartDays'), -1));
  if (!bucket || !['COMPLIANCE', 'GOVERNANCE', 'NONE'].includes(mode) || retain < 0 || abortMp < 0) {
    return 'INVALID';
  }
  if (mode === 'NONE' || retain === 0 || abortMp === 0) {
    return 'UNLOCKED-OR-MULTIPART-LEAK-RISK';
  }
  if (mode !== 'COMPLIANCE' || retain < 30 || abortMp > 14) {
    return 'GOVERNANCE-OR-SHORT-RETENTION-WATCH';
  }
  return 'WORM-COMPLIANCE-HARDENED';
}

export function trimeanStatisticValueOpenUI(
  rows: unknown,
  fieldRaw?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, fieldRaw);
  if (sorted.length === 0) return 0;
  const q25 = quantileSorted(sorted, 0.25);
  const q50 = quantileSorted(sorted, 0.5);
  const q75 = quantileSorted(sorted, 0.75);
  const decimals = Math.max(
    0,
    Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))),
  );
  return Number(((q25 + 2 * q50 + q75) / 4).toFixed(decimals));
}

export const BUILTIN_CEPH_PINOT_HARBOR_OPENBAO_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@CephPgScrubVerdict',
      description:
        'Classifies Ceph RADOS Placement Group degraded object count, deep-scrub lag hours & OSD nearfull % into DEGRADED-OR-OSD-NEARFULL-RISK | DEEP-SCRUB-LAG-WATCH | ACTIVE-CLEAN: @CephPgScrubVerdict(degradedObjects, deepScrubAgeHours?, osdNearfullPct?).',
      fn: (args) => cephPgScrubVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@PinotRealtimeLagVerdict',
      description:
        'Classifies Apache Pinot real-time table LLC offset lag records, segment commit latency ms & paused partitions into OFFSET-LAG-OR-PAUSED-RISK | SEGMENT-COMMIT-WATCH | LLC-CAUGHT-UP: @PinotRealtimeLagVerdict(offsetLagRecords, segmentCommitMs?, pausedPartitions?).',
      fn: (args) => pinotRealtimeLagVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@HarborVulnGateVerdict',
      description:
        'Classifies CNCF Harbor OCI artifact critical CVE count, fixable high CVE count & Cosign signature boolean into CRITICAL-CVE-OR-UNSIGNED-BLOCKED | FIXABLE-HIGH-CVE-WATCH | SIGNED-ZERO-CRITICAL: @HarborVulnGateVerdict(criticalCves, highFixableCves?, cosignSigned?).',
      fn: (args) => harborVulnGateVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@OpenbaoPkiRotationVerdict',
      description:
        'Classifies OpenBao PKI intermediate CA remaining days, CRL rebuild age minutes & failed ACME renewals into CA-EXPIRY-OR-ACME-FAILURE-RISK | CRL-OR-ROTATION-WATCH | PKI-CA-FRESH: @OpenbaoPkiRotationVerdict(issuerDaysRemaining, crlAgeMinutes?, failedAcmeRenewals?).',
      fn: (args) => openbaoPkiRotationVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@SigstoreCosignPolicyVerdict',
      description:
        'Audits a Sigstore Cosign keyless verification policy for @sha256 digest pinning, TLS Fulcio OIDC issuer, Rekor tlog=enforce & SLSA v1.0 provenance: @SigstoreCosignPolicyVerdict(cosignSpec).',
      fn: (args) => sigstoreCosignPolicyVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@EnvoyOutlierCircuitVerdict',
      description:
        'Audits an Envoy cluster circuit-breaker & outlier-detection policy against retry-amplification storms and 100% cascading host-ejection blackouts: @EnvoyOutlierCircuitVerdict(envoySpec).',
      fn: (args) => envoyOutlierCircuitVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@S3ObjectLockRetentionVerdict',
      description:
        'Audits an S3 WORM Object Lock & lifecycle rule specification for SEC 17a-4 COMPLIANCE mode, retention horizon & incomplete multipart upload cleanup: @S3ObjectLockRetentionVerdict(lockSpec).',
      fn: (args) => s3ObjectLockRetentionVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@TrimeanStatisticValue',
      description:
        "Computes Tukey's prototype-safe trimean ((Q25 + 2*Q50 + Q75) / 4) across a numeric array or object row field: @TrimeanStatisticValue(rows, valueField?, decimals?).",
      fn: (args) => trimeanStatisticValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
