/**
 * Horizon-45: Zero-Eval OpenUI Outbound SSRF Host Risk Classifier, Feature-Flag Blast-Radius Severity,
 * Relational Database Lock-Wait Contention Verdict, GreenOps Grid Carbon Intensity Band, IEC/SI Byte
 * Capacity Humanizer, RFC 1123 DNS-Safe Slug Normalizer, Prototype-Safe Grouped Harmonic Mean, and
 * Prototype-Safe Lorenz/Gini Inequality Coefficient (`@SsrfHostRisk`, `@FlagBlastSeverity`,
 * `@LockContentionVerdict`, `@CarbonGridBand`, `@ByteSizeHumanize`, `@SlugifyIdentifier`,
 * `@GroupHarmonicMean`, `@GiniCoefficient`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function toFiniteNumber(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
}

function clampDecimals(raw: unknown, fallback = 2): number {
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.max(0, Math.min(6, Math.trunc(raw)))
    : fallback;
}

export function ssrfHostRiskOpenUI(
  hostOrUrlRaw: unknown,
  allowPrivateRaw?: unknown,
): string {
  if (typeof hostOrUrlRaw !== 'string' || !hostOrUrlRaw.trim()) return 'LOOPBACK_BLOCKED';
  let host = hostOrUrlRaw.trim().toLowerCase();
  if (host.includes('://')) {
    try {
      host = new URL(host).hostname.toLowerCase();
    } catch {
      return 'LOOPBACK_BLOCKED';
    }
  }
  host = host.replace(/^\[|\]$/gu, '');
  const allowPrivate = Boolean(allowPrivateRaw);

  if (
    host === '169.254.169.254' ||
    host === 'metadata.google.internal' ||
    host === 'fd00:ec2::254'
  ) {
    return 'METADATA_IMDS_CRITICAL';
  }
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '::1' ||
    host.startsWith('127.')
  ) {
    return allowPrivate ? 'SAFE_PUBLIC' : 'LOOPBACK_BLOCKED';
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/u.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (
      a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return allowPrivate ? 'SAFE_PUBLIC' : 'RFC1918_PRIVATE';
    }
  }
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
    return allowPrivate ? 'SAFE_PUBLIC' : 'RFC1918_PRIVATE';
  }
  return 'SAFE_PUBLIC';
}

export function flagBlastSeverityOpenUI(
  exposedTenantsRaw: unknown,
  totalTenantsRaw: unknown,
  errorDeltaBpsRaw?: unknown,
): string {
  const exposed = Math.max(0, toFiniteNumber(exposedTenantsRaw) || 0);
  const total = toFiniteNumber(totalTenantsRaw);
  const errBps = errorDeltaBpsRaw === undefined ? 0 : toFiniteNumber(errorDeltaBpsRaw) || 0;
  if (!Number.isFinite(total) || total <= 0) return 'CONTAINED';
  const ratio = exposed / total;
  if (errBps >= 50 || (ratio >= 0.25 && errBps >= 20)) {
    return 'KILL_SWITCH_RECOMMENDED';
  }
  if (ratio >= 0.5 || errBps >= 15) {
    return 'ELEVATED_EXPOSURE';
  }
  return 'CONTAINED';
}

export function lockContentionVerdictOpenUI(
  waitMsRaw: unknown,
  blockedWaitersRaw: unknown,
  lockModeRaw?: unknown,
): string {
  const waitMs = Math.max(0, toFiniteNumber(waitMsRaw) || 0);
  const waiters = Math.max(0, Math.trunc(toFiniteNumber(blockedWaitersRaw) || 0));
  const mode = typeof lockModeRaw === 'string' ? lockModeRaw.trim() : '';
  const isExclusiveDdl = mode === 'AccessExclusive';
  if (waitMs >= 5000 || waiters >= 15 || (isExclusiveDdl && waitMs >= 1500 && waiters >= 3)) {
    return 'DEADLOCK_RISK';
  }
  if (waitMs >= 500 || waiters >= 2) {
    return 'QUEUEING';
  }
  return 'NOMINAL';
}

export function carbonGridBandOpenUI(
  gramsCo2PerKwhRaw: unknown,
  renewablePctRaw?: unknown,
): string {
  const intensity = toFiniteNumber(gramsCo2PerKwhRaw);
  const renewable = renewablePctRaw === undefined ? 50 : toFiniteNumber(renewablePctRaw);
  if (!Number.isFinite(intensity) || intensity < 0) return 'MODERATE_GRID';
  if (intensity <= 120 && (!Number.isFinite(renewable) || renewable >= 60)) {
    return 'LOW_CARBON_GREEN';
  }
  if (intensity >= 350 || (Number.isFinite(renewable) && renewable < 25)) {
    return 'HIGH_CARBON_DEFER';
  }
  return 'MODERATE_GRID';
}

export function byteSizeHumanizeOpenUI(
  bytesRaw: unknown,
  binaryIecRaw?: unknown,
  decimalsRaw?: unknown,
): string {
  const num = toFiniteNumber(bytesRaw);
  if (!Number.isFinite(num) || num <= 0) return '0 B';
  const binary = binaryIecRaw === undefined ? true : Boolean(binaryIecRaw);
  const dec = clampDecimals(decimalsRaw, 2);
  const base = binary ? 1024 : 1000;
  const units = binary
    ? (['B', 'KiB', 'MiB', 'GiB', 'TiB'] as const)
    : (['B', 'KB', 'MB', 'GB', 'TB'] as const);
  let idx = 0;
  let scaled = num;
  while (scaled >= base && idx < units.length - 1) {
    scaled /= base;
    idx += 1;
  }
  if (idx === 0) return `${Math.round(scaled)} B`;
  return `${Number(scaled.toFixed(dec))} ${units[idx]}`;
}

export function slugifyIdentifierOpenUI(
  textRaw: unknown,
  maxLenRaw?: unknown,
): string {
  if (typeof textRaw !== 'string') return '';
  const maxLenNum = toFiniteNumber(maxLenRaw);
  const maxLen =
    Number.isFinite(maxLenNum) && maxLenNum >= 1 ? Math.min(63, Math.trunc(maxLenNum)) : 63;
  const clean = textRaw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .replace(/-{2,}/gu, '-');
  return clean.slice(0, maxLen).replace(/-+$/gu, '');
}

export function groupHarmonicMeanOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
  decimalsRaw?: unknown,
): JsonObject {
  const buckets: Record<string, number[]> = Object.create(null) as Record<string, number[]>;
  const output: Record<string, JsonValue> = {};
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return output;

  const groupField = typeof groupFieldRaw === 'string' ? groupFieldRaw.trim() : '';
  const valueField = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  if (
    !groupField ||
    !valueField ||
    FORBIDDEN_KEYS.has(groupField) ||
    FORBIDDEN_KEYS.has(valueField)
  ) {
    return output;
  }
  const dec = clampDecimals(decimalsRaw, 2);

  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const rawGroup = rec[groupField];
    if (rawGroup === undefined || rawGroup === null) continue;
    const key = String(rawGroup);
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    const val = toFiniteNumber(rec[valueField]);
    if (!Number.isFinite(val) || val <= 0) continue;
    const arr = buckets[key] ?? [];
    arr.push(val);
    buckets[key] = arr;
  }

  for (const key of Object.keys(buckets)) {
    const vals = buckets[key] ?? [];
    if (vals.length === 0) continue;
    const reciprocalSum = vals.reduce((acc, v) => acc + 1 / v, 0);
    output[key] =
      reciprocalSum > 0 ? Number((vals.length / reciprocalSum).toFixed(dec)) : 0;
  }
  return output;
}

export function giniCoefficientOpenUI(
  rowsInput: JsonValue | undefined,
  valueFieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const field = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return 0;
  const dec = clampDecimals(decimalsRaw, 4);

  const values: number[] = [];
  let sum = 0;
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const val = toFiniteNumber(raw);
    if (!Number.isFinite(val) || val < 0) continue;
    values.push(val);
    sum += val;
  }
  const n = values.length;
  if (n <= 1 || sum <= 0) return 0;

  values.sort((a, b) => a - b);
  let weightedRankSum = 0;
  for (let i = 0; i < n; i += 1) {
    weightedRankSum += (2 * (i + 1) - n - 1) * (values[i] ?? 0);
  }
  const gini = Math.min(1, Math.max(0, weightedRankSum / (n * sum)));
  return Number(gini.toFixed(dec));
}

export const BUILTIN_EGRESS_LOCK_CARBON_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@SsrfHostRisk',
    description:
      'Classifies outbound host/URL SSRF posture into SAFE_PUBLIC | RFC1918_PRIVATE | LOOPBACK_BLOCKED | METADATA_IMDS_CRITICAL: @SsrfHostRisk(hostOrUrl, allowPrivate?).',
    fn: (args) => ssrfHostRiskOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@FlagBlastSeverity',
    description:
      'Classifies feature-flag tenant rollout exposure & error-rate delta (bps) into CONTAINED | ELEVATED_EXPOSURE | KILL_SWITCH_RECOMMENDED: @FlagBlastSeverity(exposedTenants, totalTenants, errorDeltaBps?).',
    fn: (args) => flagBlastSeverityOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@LockContentionVerdict',
    description:
      'Classifies database lock-wait duration (ms) & waiter backlog into NOMINAL | QUEUEING | DEADLOCK_RISK: @LockContentionVerdict(waitMs, blockedWaiters, lockMode?).',
    fn: (args) => lockContentionVerdictOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@CarbonGridBand',
    description:
      'Classifies datacenter grid carbon intensity (gCO2eq/kWh) & renewable share % into LOW_CARBON_GREEN | MODERATE_GRID | HIGH_CARBON_DEFER: @CarbonGridBand(gramsCo2PerKwh, renewablePct?).',
    fn: (args) => carbonGridBandOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@ByteSizeHumanize',
    description:
      'Formats integer byte counts into IEC binary (KiB/MiB/GiB/TiB) or SI decimal (KB/MB/GB/TB) strings: @ByteSizeHumanize(bytes, binaryIec?, decimals?).',
    fn: (args) => byteSizeHumanizeOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@SlugifyIdentifier',
    description:
      'Normalizes arbitrary display text into an RFC 1123 DNS-safe lowercase slug identifier: @SlugifyIdentifier(text, maxLen?).',
    fn: (args) => slugifyIdentifierOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@GroupHarmonicMean',
    description:
      'Computes prototype-safe grouped harmonic mean across positive rate/throughput records: @GroupHarmonicMean(rows, groupField, valueField, decimals?).',
    fn: (args) => groupHarmonicMeanOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@GiniCoefficient',
    description:
      'Computes prototype-safe Lorenz/Gini inequality coefficient [0..1] across non-negative tenant load/spend values: @GiniCoefficient(rows, valueField?, decimals?).',
    fn: (args) => giniCoefficientOpenUI(args[0], args[1], args[2]),
  }),
];
