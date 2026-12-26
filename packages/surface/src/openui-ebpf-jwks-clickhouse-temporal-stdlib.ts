/**
 * Horizon-50: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * eBPF probe overhead, OIDC JWKS keyset rotation, OLAP MergeTree active parts,
 * durable workflow replay determinism, IEEE 802 MAC & JOSE JWT alg posture,
 * RootMeanSquare, and MidrangeValue.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);
const MAC48_RE =
  /^(?:(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}|(?:[0-9A-Fa-f]{2}-){5}[0-9A-Fa-f]{2}|(?:[0-9A-Fa-f]{4}\.){2}[0-9A-Fa-f]{4})$/u;
const MAC64_RE =
  /^(?:(?:[0-9A-Fa-f]{2}:){7}[0-9A-Fa-f]{2}|(?:[0-9A-Fa-f]{2}-){7}[0-9A-Fa-f]{2})$/u;
const ASYMMETRIC_JOSE_ALGS = new Set([
  'ES256',
  'ES384',
  'ES512',
  'EdDSA',
  'RS256',
  'RS384',
  'RS512',
  'PS256',
  'PS384',
  'PS512',
]);
const SYMMETRIC_JOSE_ALGS = new Set(['HS256', 'HS384', 'HS512']);

function toFiniteNumber(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function extractNumericSeries(rows: unknown, fieldRaw?: unknown): number[] {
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
  return out;
}

export function ebpfOverheadVerdictOpenUI(
  cpuPctRaw: unknown,
  ringDropPctRaw: unknown,
  verifierInsnPctRaw: unknown = 0,
): 'CPU_BUDGET_BREACH' | 'RINGBUF_DROPPING' | 'JIT_NOMINAL' {
  const cpuPct = Math.max(0, toFiniteNumber(cpuPctRaw, 0));
  const dropPct = Math.max(0, toFiniteNumber(ringDropPctRaw, 0));
  const insnPct = Math.max(0, toFiniteNumber(verifierInsnPctRaw, 0));
  if (cpuPct >= 5 || dropPct >= 10) return 'CPU_BUDGET_BREACH';
  if (cpuPct >= 2 || dropPct > 0 || insnPct >= 85) return 'RINGBUF_DROPPING';
  return 'JIT_NOMINAL';
}

export function jwksRotationVerdictOpenUI(
  activeAgeDaysRaw: unknown,
  maxAgeDaysRaw: unknown = 90,
  hasNextStandbyRaw: unknown = true,
): 'NO_STANDBY_OVERDUE' | 'ROTATION_DUE_SOON' | 'DUAL_KEY_HEALTHY' {
  const age = Math.max(0, toFiniteNumber(activeAgeDaysRaw, 0));
  const maxAge = Math.max(1, toFiniteNumber(maxAgeDaysRaw, 90));
  const hasStandby = hasNextStandbyRaw === true || hasNextStandbyRaw === 'true';
  if (age > maxAge || (!hasStandby && age >= maxAge * 0.85)) {
    return 'NO_STANDBY_OVERDUE';
  }
  if (!hasStandby || age >= maxAge * 0.8) return 'ROTATION_DUE_SOON';
  return 'DUAL_KEY_HEALTHY';
}

export function mergeTreePartsVerdictOpenUI(
  activePartsRaw: unknown,
  throttleThresholdRaw: unknown = 300,
  mergeBacklogMbRaw: unknown = 0,
): 'INSERT_THROTTLED' | 'MERGE_BACKLOG' | 'COMPACTION_OPTIMAL' {
  const parts = Math.max(0, toFiniteNumber(activePartsRaw, 0));
  const thresh = Math.max(1, toFiniteNumber(throttleThresholdRaw, 300));
  const backlogMb = Math.max(0, toFiniteNumber(mergeBacklogMbRaw, 0));
  if (parts >= thresh * 0.9) return 'INSERT_THROTTLED';
  if (parts >= thresh * 0.5 || backlogMb >= 4096) return 'MERGE_BACKLOG';
  return 'COMPACTION_OPTIMAL';
}

export function workflowReplayVerdictOpenUI(
  stuckCountRaw: unknown,
  nonDetErrorsRaw: unknown,
  dlqTasksRaw: unknown = 0,
): 'NONDET_REPLAY_POISON' | 'RETRY_EXHAUSTING' | 'DETERMINISTIC_CLEAN' {
  const stuck = Math.max(0, toFiniteNumber(stuckCountRaw, 0));
  const nonDet = Math.max(0, toFiniteNumber(nonDetErrorsRaw, 0));
  const dlq = Math.max(0, toFiniteNumber(dlqTasksRaw, 0));
  if (nonDet > 0 || dlq >= 10) return 'NONDET_REPLAY_POISON';
  if (stuck > 0 || dlq > 0) return 'RETRY_EXHAUSTING';
  return 'DETERMINISTIC_CLEAN';
}

export function macAddressClassOpenUI(
  rawMac: unknown,
): 'UNICAST_GLOBAL' | 'UNICAST_LOCAL_ADMIN' | 'MULTICAST_GROUP' | 'BROADCAST_ALL' | 'INVALID_MAC' {
  if (typeof rawMac !== 'string') return 'INVALID_MAC';
  const trimmed = rawMac.trim();
  if (!MAC48_RE.test(trimmed) && !MAC64_RE.test(trimmed)) return 'INVALID_MAC';
  const hexOnly = trimmed.replace(/[:.-]/gu, '').toUpperCase();
  if (/^F+$/u.test(hexOnly)) return 'BROADCAST_ALL';
  const firstByte = Number.parseInt(hexOnly.slice(0, 2), 16);
  if ((firstByte & 0x01) === 1) return 'MULTICAST_GROUP';
  if ((firstByte & 0x02) === 2) return 'UNICAST_LOCAL_ADMIN';
  return 'UNICAST_GLOBAL';
}

export function jwtAlgSecurityVerdictOpenUI(
  rawTokenOrAlg: unknown,
): 'ASYMMETRIC_STRONG' | 'SYMMETRIC_HMAC' | 'ALG_NONE_CRITICAL' | 'INVALID_JOSE' {
  if (typeof rawTokenOrAlg !== 'string') return 'INVALID_JOSE';
  const trimmed = rawTokenOrAlg.trim().replace(/^Bearer\s+/iu, '');
  if (!trimmed) return 'INVALID_JOSE';

  let alg = trimmed;
  if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    if (parts.length !== 3) return 'INVALID_JOSE';
    const hSeg = parts[0] ?? '';
    const sSeg = parts[2] ?? '';
    try {
      const padded =
        hSeg.replace(/-/gu, '+').replace(/_/gu, '/') +
        '='.repeat((4 - (hSeg.length % 4)) % 4);
      const bin =
        typeof atob === 'function'
          ? atob(padded)
          : Buffer.from(padded, 'base64').toString('binary');
      const parsed = JSON.parse(bin) as Record<string, unknown>;
      alg = typeof parsed['alg'] === 'string' ? parsed['alg'].trim() : '';
      if (!sSeg && alg.toLowerCase() !== 'none') return 'ALG_NONE_CRITICAL';
    } catch {
      return 'INVALID_JOSE';
    }
  }

  if (alg.toLowerCase() === 'none') return 'ALG_NONE_CRITICAL';
  if (ASYMMETRIC_JOSE_ALGS.has(alg)) return 'ASYMMETRIC_STRONG';
  if (SYMMETRIC_JOSE_ALGS.has(alg)) return 'SYMMETRIC_HMAC';
  return 'INVALID_JOSE';
}

export function rootMeanSquareOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 2,
): number {
  const nums = extractNumericSeries(rows, valueField);
  if (nums.length === 0) return 0;
  let sqSum = 0;
  for (const n of nums) sqSum += n * n;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 2))));
  return Number(Math.sqrt(sqSum / nums.length).toFixed(decimals));
}

export function midrangeValueOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 2,
): number {
  const nums = extractNumericSeries(rows, valueField);
  if (nums.length === 0) return 0;
  let minVal = nums[0] ?? 0;
  let maxVal = nums[0] ?? 0;
  for (const n of nums) {
    if (n < minVal) minVal = n;
    if (n > maxVal) maxVal = n;
  }
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 2))));
  return Number(((minVal + maxVal) / 2).toFixed(decimals));
}

export const BUILTIN_EBPF_JWKS_CLICKHOUSE_TEMPORAL_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@EbpfOverheadVerdict',
      description:
        'Classifies kernel eBPF probe CPU & ring-buffer drop posture into CPU_BUDGET_BREACH | RINGBUF_DROPPING | JIT_NOMINAL: @EbpfOverheadVerdict(cpuPct, ringDropPct, verifierInsnPct?).',
      fn: (args) => ebpfOverheadVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@JwksRotationVerdict',
      description:
        'Classifies OIDC JWKS signing key age & standby overlap into NO_STANDBY_OVERDUE | ROTATION_DUE_SOON | DUAL_KEY_HEALTHY: @JwksRotationVerdict(activeAgeDays, maxAgeDays?, hasNextStandby?).',
      fn: (args) => jwksRotationVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@MergeTreePartsVerdict',
      description:
        'Classifies OLAP MergeTree active part fragmentation into INSERT_THROTTLED | MERGE_BACKLOG | COMPACTION_OPTIMAL: @MergeTreePartsVerdict(activeParts, throttleThreshold?, mergeBacklogMb?).',
      fn: (args) => mergeTreePartsVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@WorkflowReplayVerdict',
      description:
        'Classifies durable workflow engine stuck executions & non-deterministic replay errors into NONDET_REPLAY_POISON | RETRY_EXHAUSTING | DETERMINISTIC_CLEAN: @WorkflowReplayVerdict(stuckCount, nonDetErrors, dlqTasks?).',
      fn: (args) => workflowReplayVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@MacAddressClass',
      description:
        'Classifies an IEEE 802 EUI-48/EUI-64 MAC address into UNICAST_GLOBAL | UNICAST_LOCAL_ADMIN | MULTICAST_GROUP | BROADCAST_ALL | INVALID_MAC: @MacAddressClass(mac).',
      fn: (args) => macAddressClassOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@JwtAlgSecurityVerdict',
      description:
        'Classifies an RFC 7519 JWT token or JOSE alg header into ASYMMETRIC_STRONG | SYMMETRIC_HMAC | ALG_NONE_CRITICAL | INVALID_JOSE: @JwtAlgSecurityVerdict(jwtOrAlg).',
      fn: (args) => jwtAlgSecurityVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@RootMeanSquare',
      description:
        'Computes prototype-safe quadratic mean (RMS) across a numeric array or object row field: @RootMeanSquare(rows, valueField?, decimals?).',
      fn: (args) => rootMeanSquareOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@MidrangeValue',
      description:
        'Computes prototype-safe midrange ((min + max) / 2) across a numeric array or object row field: @MidrangeValue(rows, valueField?, decimals?).',
      fn: (args) => midrangeValueOpenUI(args[0], args[1], args[2]),
    }),
  ];
