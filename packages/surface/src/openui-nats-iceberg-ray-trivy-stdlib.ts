/**
 * Horizon-53: Zero-eval, prototype-pollution-safe OpenUI stdlib functions for
 * NATS JetStream consumer ack-pending & redelivery storm verdicts, Apache
 * Iceberg small-file amplification & delete-file debt verdicts, Ray Plasma
 * object-store spill verdicts, container CVE/EPSS/KEV admission gate verdicts,
 * Kubernetes SI quantity byte normalization, W3C DID Core 1.0 method anchoring
 * verdicts, Bowley quartile skewness, and quartile dispersion coefficient.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';

const FORBIDDEN_PROPS = new Set(['__proto__', 'prototype', 'constructor']);

const BINARY_SI_MULT: Readonly<Record<string, number>> = {
  Ki: 1024,
  Mi: 1024 ** 2,
  Gi: 1024 ** 3,
  Ti: 1024 ** 4,
  Pi: 1024 ** 5,
  Ei: 1024 ** 6,
};

const DECIMAL_SI_MULT: Readonly<Record<string, number>> = {
  m: 1e-3,
  k: 1e3,
  M: 1e6,
  G: 1e9,
  T: 1e12,
  P: 1e15,
  E: 1e18,
};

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

export function jetstreamConsumerVerdictOpenUI(
  ackPendingRaw: unknown,
  redeliveredCountRaw: unknown = 0,
  maxAckPendingRaw: unknown = 2000,
): 'REDELIVERY_STORM_OR_STALLED' | 'ACK_FLOOR_LAG_WATCH' | 'DRAINING_NOMINAL' {
  const ackPending = Math.max(0, toFiniteNumber(ackPendingRaw, 0));
  const redelivered = Math.max(0, toFiniteNumber(redeliveredCountRaw, 0));
  const maxAck = Math.max(1, toFiniteNumber(maxAckPendingRaw, 2000));
  const fillRatio = ackPending / maxAck;
  if (fillRatio >= 0.9 || redelivered >= 100) {
    return 'REDELIVERY_STORM_OR_STALLED';
  }
  if (fillRatio >= 0.4 || redelivered >= 10) return 'ACK_FLOOR_LAG_WATCH';
  return 'DRAINING_NOMINAL';
}

export function icebergSmallFileVerdictOpenUI(
  smallFileRatioPctRaw: unknown,
  deleteFileCountRaw: unknown = 0,
  uncollectedSnapshotsRaw: unknown = 0,
):
  | 'SMALL_FILE_AMPLIFICATION_RISK'
  | 'DELETE_FILE_DEBT_WATCH'
  | 'COMPACTED_OPTIMAL' {
  const smallPct = Math.max(0, toFiniteNumber(smallFileRatioPctRaw, 0));
  const deletes = Math.max(0, toFiniteNumber(deleteFileCountRaw, 0));
  const snaps = Math.max(0, toFiniteNumber(uncollectedSnapshotsRaw, 0));
  if (smallPct >= 45 || deletes >= 500 || snaps >= 100) {
    return 'SMALL_FILE_AMPLIFICATION_RISK';
  }
  if (smallPct >= 20 || deletes >= 50 || snaps >= 30) {
    return 'DELETE_FILE_DEBT_WATCH';
  }
  return 'COMPACTED_OPTIMAL';
}

export function rayObjectSpillVerdictOpenUI(
  plasmaFillPctRaw: unknown,
  spilledMbPerSecRaw: unknown = 0,
  pendingGpuTasksRaw: unknown = 0,
): 'OBJECT_SPILL_OR_OOM_RISK' | 'PLACEMENT_PENDING_WATCH' | 'SCHEDULED_HEALTHY' {
  const plasmaPct = Math.max(0, toFiniteNumber(plasmaFillPctRaw, 0));
  const spillRate = Math.max(0, toFiniteNumber(spilledMbPerSecRaw, 0));
  const pendingGpu = Math.max(0, toFiniteNumber(pendingGpuTasksRaw, 0));
  if (plasmaPct >= 90 || spillRate >= 50) return 'OBJECT_SPILL_OR_OOM_RISK';
  if (plasmaPct >= 75 || spillRate > 0 || pendingGpu > 0) {
    return 'PLACEMENT_PENDING_WATCH';
  }
  return 'SCHEDULED_HEALTHY';
}

export function containerVulnGateVerdictOpenUI(
  criticalFixableRaw: unknown,
  maxEpssPctRaw: unknown = 0,
  kevMatchedCountRaw: unknown = 0,
): 'KEV_OR_CRITICAL_FIXABLE_BLOCKED' | 'VEX_TRIAGED_WATCH' | 'GATE_PASSED_CLEAN' {
  const critFixable = Math.max(0, toFiniteNumber(criticalFixableRaw, 0));
  const epssPct = Math.max(0, toFiniteNumber(maxEpssPctRaw, 0));
  const kev = Math.max(0, toFiniteNumber(kevMatchedCountRaw, 0));
  if (kev > 0 || critFixable > 0 || epssPct >= 50) {
    return 'KEV_OR_CRITICAL_FIXABLE_BLOCKED';
  }
  if (epssPct >= 10) return 'VEX_TRIAGED_WATCH';
  return 'GATE_PASSED_CLEAN';
}

export function k8sQuantityBytesOpenUI(rawQuantity: unknown): number {
  if (typeof rawQuantity === 'number') {
    return Number.isFinite(rawQuantity) && rawQuantity >= 0 ? rawQuantity : 0;
  }
  if (typeof rawQuantity !== 'string') return 0;
  const trimmed = rawQuantity.trim();
  const match = /^([0-9]+(?:\.[0-9]+)?)([A-Za-z]{0,2})$/u.exec(trimmed);
  if (!match || match[1] === undefined) return 0;
  const num = Number(match[1]);
  const suffix = match[2] ?? '';
  if (!Number.isFinite(num) || num < 0) return 0;
  if (suffix === '') return num;
  if (Object.prototype.hasOwnProperty.call(BINARY_SI_MULT, suffix)) {
    return Math.round(num * (BINARY_SI_MULT[suffix] ?? 1));
  }
  if (Object.prototype.hasOwnProperty.call(DECIMAL_SI_MULT, suffix)) {
    const val = num * (DECIMAL_SI_MULT[suffix] ?? 1);
    return suffix === 'm' ? Number(val.toFixed(6)) : Math.round(val);
  }
  return 0;
}

export function didMethodVerdictOpenUI(
  rawDid: unknown,
):
  | 'VERIFIABLE_ANCHORED_DID'
  | 'EPHEMERAL_SELF_CERTIFYING_WATCH'
  | 'LOCALHOST_OR_UNPINNED_WEB_RISK'
  | 'INVALID_DID' {
  if (typeof rawDid !== 'string') return 'INVALID_DID';
  const trimmed = rawDid.trim();
  const match =
    /^did:([a-z0-9]{2,24}):([A-Za-z0-9._:%-]+)(?:#([A-Za-z0-9._-]+))?$/u.exec(
      trimmed,
    );
  if (!match || !match[1] || !match[2]) return 'INVALID_DID';
  const method = match[1];
  const msid = match[2];
  if (msid.startsWith(':') || msid.endsWith(':') || msid.includes('::')) {
    return 'INVALID_DID';
  }
  const lower = msid.toLowerCase();
  for (const bad of FORBIDDEN_PROPS) {
    if (lower.includes(bad)) return 'INVALID_DID';
  }
  if (method === 'key' && (!msid.startsWith('z') || msid.length < 24)) {
    return 'INVALID_DID';
  }
  if (method === 'web') {
    const host = (msid.split(':')[0] ?? '').toLowerCase();
    if (
      host.startsWith('localhost') ||
      host.startsWith('127.') ||
      host.endsWith('.local') ||
      host.includes('%3a')
    ) {
      return 'LOCALHOST_OR_UNPINNED_WEB_RISK';
    }
    return 'VERIFIABLE_ANCHORED_DID';
  }
  if (method === 'key' || method === 'jwk' || method === 'peer') {
    return 'EPHEMERAL_SELF_CERTIFYING_WATCH';
  }
  return 'VERIFIABLE_ANCHORED_DID';
}

export function bowleySkewnessOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length < 3) return 0;
  const q1 = quantileSorted(sorted, 0.25);
  const q2 = quantileSorted(sorted, 0.5);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  if (Math.abs(iqr) < 1e-12) return 0;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(((q3 + q1 - 2 * q2) / iqr).toFixed(decimals));
}

export function quartileDispersionCoeffOpenUI(
  rows: unknown,
  valueField?: unknown,
  decimalsRaw: unknown = 4,
): number {
  const sorted = extractSortedSeries(rows, valueField);
  if (sorted.length < 2) return 0;
  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);
  const denom = q3 + q1;
  if (Math.abs(denom) < 1e-12) return 0;
  const decimals = Math.max(0, Math.min(8, Math.trunc(toFiniteNumber(decimalsRaw, 4))));
  return Number(((q3 - q1) / denom).toFixed(decimals));
}

export const BUILTIN_NATS_ICEBERG_RAY_TRIVY_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@JetstreamConsumerVerdict',
      description:
        'Classifies NATS JetStream consumer ack-pending & redelivery storm posture into REDELIVERY_STORM_OR_STALLED | ACK_FLOOR_LAG_WATCH | DRAINING_NOMINAL: @JetstreamConsumerVerdict(ackPending, redeliveredCount?, maxAckPending?).',
      fn: (args) => jetstreamConsumerVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@IcebergSmallFileVerdict',
      description:
        'Classifies Apache Iceberg small-file amplification %, delete-file debt & uncollected snapshots into SMALL_FILE_AMPLIFICATION_RISK | DELETE_FILE_DEBT_WATCH | COMPACTED_OPTIMAL: @IcebergSmallFileVerdict(smallFileRatioPct, deleteFileCount?, uncollectedSnapshots?).',
      fn: (args) => icebergSmallFileVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@RayObjectSpillVerdict',
      description:
        'Classifies Ray cluster Plasma object-store fill %, disk spill MB/s & pending GPU placement tasks into OBJECT_SPILL_OR_OOM_RISK | PLACEMENT_PENDING_WATCH | SCHEDULED_HEALTHY: @RayObjectSpillVerdict(plasmaFillPct, spilledMbPerSec?, pendingGpuTasks?).',
      fn: (args) => rayObjectSpillVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@ContainerVulnGateVerdict',
      description:
        'Classifies container image critical fixable CVEs, max EPSS % & CISA KEV match count into KEV_OR_CRITICAL_FIXABLE_BLOCKED | VEX_TRIAGED_WATCH | GATE_PASSED_CLEAN: @ContainerVulnGateVerdict(criticalFixable, maxEpssPct?, kevMatchedCount?).',
      fn: (args) => containerVulnGateVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@K8sQuantityBytes',
      description:
        'Normalizes a Kubernetes binary or decimal SI resource quantity string (e.g. "2Gi", "512Mi", "500m") into exact numeric bytes or scalar units with zero eval: @K8sQuantityBytes(quantityText).',
      fn: (args) => k8sQuantityBytesOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@DidMethodVerdict',
      description:
        'Classifies a W3C DID Core 1.0 identifier into VERIFIABLE_ANCHORED_DID | EPHEMERAL_SELF_CERTIFYING_WATCH | LOCALHOST_OR_UNPINNED_WEB_RISK | INVALID_DID: @DidMethodVerdict(didUri).',
      fn: (args) => didMethodVerdictOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@BowleySkewness',
      description:
        'Computes prototype-safe Bowley-Yule quartile skewness ((Q3 + Q1 - 2*Q2) / (Q3 - Q1)) across a numeric array or object row field: @BowleySkewness(rows, valueField?, decimals?).',
      fn: (args) => bowleySkewnessOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@QuartileDispersionCoeff',
      description:
        'Computes prototype-safe quartile coefficient of dispersion ((Q3 - Q1) / (Q3 + Q1)) across a numeric array or object row field: @QuartileDispersionCoeff(rows, valueField?, decimals?).',
      fn: (args) => quartileDispersionCoeffOpenUI(args[0], args[1], args[2]),
    }),
  ];
