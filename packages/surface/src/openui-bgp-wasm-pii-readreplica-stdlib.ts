/**
 * Horizon-48: Zero-Eval OpenUI Hybrid-Cloud BGP Session Verdict, Edge Wasm Sandbox Fuel/Trap Verdict,
 * Warehouse PII Dynamic Masking Verdict, Distributed SQL Read-Replica Routing Verdict,
 * RFC 6838 MIME Active-Content Risk Classifier, Cryptographic Hash Digest Strength Classifier,
 * Prototype-Safe Ungrouped Harmonic Mean, and Prototype-Safe Mean Absolute Deviation
 * (`@BgpSessionVerdict`, `@WasmSandboxVerdict`, `@PiiMaskingVerdict`, `@ReplicaRoutingVerdict`,
 * `@MimeSecurityRisk`, `@HashDigestStrength`, `@HarmonicMean`, `@MeanAbsoluteDeviation`).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const RFC6838_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]{0,126}$/u;
const STANDARD_PRIMARY_MIMES = new Set([
  'application',
  'audio',
  'font',
  'haptics',
  'image',
  'message',
  'model',
  'multipart',
  'text',
  'video',
]);
const ACTIVE_CONTENT_MIMES = new Set([
  'text/html',
  'application/xhtml+xml',
  'image/svg+xml',
  'text/javascript',
  'application/javascript',
  'application/x-javascript',
  'application/wasm',
  'application/x-msdownload',
  'application/x-sh',
]);
const ALGO_HEX_LEN: Readonly<Record<string, number>> = {
  md5: 32,
  sha1: 40,
  sha256: 64,
  blake3: 64,
  sha384: 96,
  sha512: 128,
};

function toFiniteNumber(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
}

function clampDecimals(raw: unknown, fallback = 2): number {
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.max(0, Math.min(6, Math.trunc(raw)))
    : fallback;
}

function extractNumericSeries(rowsRaw: unknown, fieldRaw?: unknown): number[] {
  if (!Array.isArray(rowsRaw)) return [];
  const field =
    typeof fieldRaw === 'string' && fieldRaw.trim().length > 0
      ? fieldRaw.trim()
      : undefined;
  if (field && FORBIDDEN_KEYS.has(field)) return [];

  const values: number[] = [];
  for (const item of rowsRaw) {
    if (typeof item === 'number' && Number.isFinite(item)) {
      values.push(item);
      continue;
    }
    if (
      field &&
      item &&
      typeof item === 'object' &&
      !Array.isArray(item) &&
      Object.prototype.hasOwnProperty.call(item, field)
    ) {
      const n = toFiniteNumber((item as Record<string, unknown>)[field]);
      if (Number.isFinite(n)) values.push(n);
    }
  }
  return values;
}

export function bgpSessionVerdictOpenUI(
  acceptedPrefixesRaw: unknown,
  maxPrefixesRaw: unknown,
  flapCount1hRaw?: unknown,
  establishedRaw?: unknown,
): string {
  const accepted = Math.max(0, toFiniteNumber(acceptedPrefixesRaw) || 0);
  const maxPfx = Math.max(1, toFiniteNumber(maxPrefixesRaw) || 1);
  const flaps =
    flapCount1hRaw === undefined
      ? 0
      : Math.max(0, Math.trunc(toFiniteNumber(flapCount1hRaw) || 0));
  const established =
    establishedRaw === undefined ? true : Boolean(establishedRaw);

  if (!established || accepted / maxPfx >= 0.9 || flaps >= 5) {
    return 'PREFIX_OR_SESSION_CRITICAL';
  }
  if (accepted / maxPfx >= 0.75 || flaps > 0) {
    return 'FLAP_DAMPING_WATCH';
  }
  return 'ESTABLISHED_STABLE';
}

export function wasmSandboxVerdictOpenUI(
  memoryUsedMbRaw: unknown,
  memoryLimitMbRaw: unknown,
  trapCountRaw?: unknown,
  fuelPctRaw?: unknown,
): string {
  const usedMb = Math.max(0, toFiniteNumber(memoryUsedMbRaw) || 0);
  const limitMb = Math.max(1, toFiniteNumber(memoryLimitMbRaw) || 1);
  const traps =
    trapCountRaw === undefined
      ? 0
      : Math.max(0, Math.trunc(toFiniteNumber(trapCountRaw) || 0));
  const fuelPct =
    fuelPctRaw === undefined
      ? 0
      : Math.max(0, toFiniteNumber(fuelPctRaw) || 0);

  if (traps > 0 || usedMb >= limitMb) return 'TRAP_QUARANTINED';
  if (usedMb / limitMb >= 0.85 || fuelPct >= 80) return 'FUEL_THROTTLED';
  return 'SANDBOX_HEALTHY';
}

export function piiMaskingVerdictOpenUI(
  sensitivityRaw: unknown,
  maskedRaw: unknown,
  encryptedRaw?: unknown,
): string {
  const tier =
    typeof sensitivityRaw === 'string'
      ? sensitivityRaw.trim().toUpperCase()
      : 'PUBLIC';
  const masked = Boolean(maskedRaw);
  const encrypted = encryptedRaw === undefined ? true : Boolean(encryptedRaw);

  if (tier === 'PUBLIC' || tier === 'INTERNAL') {
    return 'LOW_SENSITIVITY_EXEMPT';
  }
  if (masked && encrypted) return 'MASKED_AND_ENCRYPTED';
  if (masked || encrypted) return 'PARTIAL_PROTECTION_GAP';
  return 'UNMASKED_PII_EXPOSURE';
}

export function replicaRoutingVerdictOpenUI(
  replayLagMsRaw: unknown,
  maxStaleMsRaw: unknown,
  healthyRaw?: unknown,
): string {
  const lagMs = Math.max(0, toFiniteNumber(replayLagMsRaw) || 0);
  const maxMs = Math.max(1, toFiniteNumber(maxStaleMsRaw) || 100);
  const healthy = healthyRaw === undefined ? true : Boolean(healthyRaw);

  if (!healthy || lagMs > maxMs * 3) return 'PROMOTION_BLOCKED';
  if (lagMs > maxMs) return 'STALE_FENCED';
  return 'SERVING_FRESH';
}

export function mimeSecurityRiskOpenUI(mimeRaw: unknown): string {
  if (typeof mimeRaw !== 'string') return 'INVALID_MIME';
  const trimmed = mimeRaw.trim();
  if (!trimmed || trimmed.length > 256 || /[\r\n\0]/u.test(trimmed)) {
    return 'INVALID_MIME';
  }
  const essence = (trimmed.split(';')[0] ?? '').trim().toLowerCase();
  const parts = essence.split('/');
  if (parts.length !== 2) return 'INVALID_MIME';
  const primary = (parts[0] ?? '').trim();
  const sub = (parts[1] ?? '').trim();
  if (primary === '*' && sub === '*') return 'ACTIVE_CONTENT_RISK';
  if (STANDARD_PRIMARY_MIMES.has(primary) && sub === '*') {
    return 'WILDCARD_MEDIA';
  }
  if (!STANDARD_PRIMARY_MIMES.has(primary) || !RFC6838_NAME_RE.test(sub)) {
    return 'INVALID_MIME';
  }
  if (ACTIVE_CONTENT_MIMES.has(`${primary}/${sub}`)) {
    return 'ACTIVE_CONTENT_RISK';
  }
  return 'SAFE_STRUCTURED';
}

export function hashDigestStrengthOpenUI(digestRaw: unknown): string {
  if (typeof digestRaw !== 'string') return 'INVALID_DIGEST';
  const trimmed = digestRaw.trim();
  if (!trimmed) return 'INVALID_DIGEST';
  const sep = trimmed.indexOf(':') >= 0 ? ':' : trimmed.indexOf('-') >= 0 ? '-' : '';
  const algo = sep
    ? trimmed.slice(0, trimmed.indexOf(sep)).trim().toLowerCase().replace(/^sha-/u, 'sha')
    : 'sha256';
  const hex = sep ? trimmed.slice(trimmed.indexOf(sep) + 1).trim() : trimmed;
  if (!Object.prototype.hasOwnProperty.call(ALGO_HEX_LEN, algo)) {
    return 'INVALID_DIGEST';
  }
  const expected = ALGO_HEX_LEN[algo];
  if (hex.length !== expected || !/^[0-9a-fA-F]+$/u.test(hex)) {
    return 'INVALID_DIGEST';
  }
  if (algo === 'md5' || algo === 'sha1') return 'LEGACY_COLLISION_WEAK';
  return 'FIPS_STRONG';
}

export function harmonicMeanOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const positives = extractNumericSeries(rowsRaw, fieldRaw).filter((n) => n > 0);
  if (positives.length === 0) return 0;
  const dec = clampDecimals(decimalsRaw, 4);
  let reciprocalSum = 0;
  for (const n of positives) {
    reciprocalSum += 1 / n;
  }
  if (reciprocalSum <= 0) return 0;
  return Number((positives.length / reciprocalSum).toFixed(dec));
}

export function meanAbsoluteDeviationOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const values = extractNumericSeries(rowsRaw, fieldRaw);
  if (values.length <= 1) return 0;
  const dec = clampDecimals(decimalsRaw, 4);
  const mean = values.reduce((acc, n) => acc + n, 0) / values.length;
  const mad =
    values.reduce((acc, n) => acc + Math.abs(n - mean), 0) / values.length;
  return Number(mad.toFixed(dec));
}

export const BUILTIN_BGP_WASM_PII_READREPLICA_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@BgpSessionVerdict',
      description:
        'Classifies BGP peering accepted prefixes, max prefix limit, 1h flap count, and established state into ESTABLISHED_STABLE | FLAP_DAMPING_WATCH | PREFIX_OR_SESSION_CRITICAL: @BgpSessionVerdict(acceptedPrefixes, maxPrefixes, flapCount1h?, established?).',
      fn: (args) =>
        bgpSessionVerdictOpenUI(args[0], args[1], args[2], args[3]),
    }),
    defineOpenUIFunction({
      name: '@WasmSandboxVerdict',
      description:
        'Classifies edge Wasm plugin linear memory MB, limit MB, hostcall trap count, and fuel % into SANDBOX_HEALTHY | FUEL_THROTTLED | TRAP_QUARANTINED: @WasmSandboxVerdict(memoryUsedMb, memoryLimitMb, trapCount?, fuelPct?).',
      fn: (args) =>
        wasmSandboxVerdictOpenUI(args[0], args[1], args[2], args[3]),
    }),
    defineOpenUIFunction({
      name: '@PiiMaskingVerdict',
      description:
        'Classifies warehouse column sensitivity tier, dynamic masking flag, and encryption-at-rest flag into MASKED_AND_ENCRYPTED | PARTIAL_PROTECTION_GAP | UNMASKED_PII_EXPOSURE | LOW_SENSITIVITY_EXEMPT: @PiiMaskingVerdict(sensitivityTier, masked, encryptedAtRest?).',
      fn: (args) => piiMaskingVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ReplicaRoutingVerdict',
      description:
        'Classifies SQL read-replica WAL replay lag ms, max stale-read budget ms, and node health into SERVING_FRESH | STALE_FENCED | PROMOTION_BLOCKED: @ReplicaRoutingVerdict(replayLagMs, maxStaleMs, healthy?).',
      fn: (args) => replicaRoutingVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@MimeSecurityRisk',
      description:
        'Classifies an RFC 6838 MIME media-type specification into SAFE_STRUCTURED | WILDCARD_MEDIA | ACTIVE_CONTENT_RISK | INVALID_MIME: @MimeSecurityRisk(mimeSpec).',
      fn: (args) => mimeSecurityRiskOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@HashDigestStrength',
      description:
        'Classifies an artifact cryptographic digest (sha256/sha384/sha512/blake3/sha1/md5) into FIPS_STRONG | LEGACY_COLLISION_WEAK | INVALID_DIGEST: @HashDigestStrength(digestSpec).',
      fn: (args) => hashDigestStrengthOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@HarmonicMean',
      description:
        'Computes prototype-safe ungrouped harmonic mean across positive rate or throughput series: @HarmonicMean(rows, valueField?, decimals?).',
      fn: (args) => harmonicMeanOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@MeanAbsoluteDeviation',
      description:
        'Computes prototype-safe mean absolute deviation (MAD) across a numeric array or object rows field: @MeanAbsoluteDeviation(rows, valueField?, decimals?).',
      fn: (args) => meanAbsoluteDeviationOpenUI(args[0], args[1], args[2]),
    }),
  ];
