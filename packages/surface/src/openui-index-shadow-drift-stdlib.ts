/**
 * Horizon-42: Zero-Eval OpenUI Relational Index Bloat Classifier, Reclaimable Storage MB Estimator,
 * Sequential-Scan Pressure Ratio %, Shadow Traffic Replay Parity Verdict, Population Stability Index (PSI)
 * Drift Band Classifier, Disaster-Recovery RTO/RPO SLA Validator, Prototype-Safe Group Standard Deviation,
 * and Prototype-Safe Weighted Quantile (`@IndexBloatSeverity`, `@BloatReclaimMb`, `@SeqScanRatioPct`,
 * `@ShadowParityStatus`, `@PsiDriftBand`, `@RtoRpoCompliant`, `@GroupStdDev`, `@WeightedQuantile`).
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

export function indexBloatSeverityOpenUI(
  bloatPctRaw: unknown,
  indexScansRaw?: unknown,
  reclaimThresholdRaw?: unknown,
): string {
  const bloat = toFiniteNumber(bloatPctRaw);
  const scans = indexScansRaw === undefined ? 1 : toFiniteNumber(indexScansRaw);
  const threshold = reclaimThresholdRaw === undefined ? 30 : toFiniteNumber(reclaimThresholdRaw);
  if (!Number.isFinite(bloat) || bloat < 0) return 'WATCH';
  if (Number.isFinite(scans) && scans <= 0 && bloat >= 10) return 'DROP_CANDIDATE';
  if (bloat >= (Number.isFinite(threshold) && threshold > 0 ? threshold : 30)) {
    return 'REINDEX_CONCURRENTLY';
  }
  if (bloat >= 15) return 'WATCH';
  return 'HEALTHY';
}

export function bloatReclaimMbOpenUI(
  sizeMbRaw: unknown,
  bloatPctRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const sizeMb = toFiniteNumber(sizeMbRaw);
  const bloatPct = toFiniteNumber(bloatPctRaw);
  if (!Number.isFinite(sizeMb) || !Number.isFinite(bloatPct) || sizeMb <= 0 || bloatPct <= 0) {
    return 0;
  }
  const clampedPct = Math.min(100, Math.max(0, bloatPct));
  const dec = clampDecimals(decimalsRaw, 2);
  return Number(((sizeMb * clampedPct) / 100).toFixed(dec));
}

export function seqScanRatioPctOpenUI(
  seqScansRaw: unknown,
  indexScansRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const seqScans = toFiniteNumber(seqScansRaw);
  const idxScans = toFiniteNumber(indexScansRaw);
  if (!Number.isFinite(seqScans) || seqScans <= 0) return 0;
  const safeIdx = Number.isFinite(idxScans) && idxScans > 0 ? idxScans : 0;
  const total = seqScans + safeIdx;
  if (total <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 2);
  return Number(((seqScans / total) * 100).toFixed(dec));
}

export function shadowParityStatusOpenUI(
  mismatchPctRaw: unknown,
  latencyDeltaMsRaw?: unknown,
  statusDivergenceRaw?: unknown,
  maxMismatchPctRaw?: unknown,
): string {
  const mismatch = toFiniteNumber(mismatchPctRaw);
  const latencyDelta = latencyDeltaMsRaw === undefined ? 0 : toFiniteNumber(latencyDeltaMsRaw);
  const divergence = statusDivergenceRaw === undefined ? 0 : toFiniteNumber(statusDivergenceRaw);
  const maxMismatch = maxMismatchPctRaw === undefined ? 0.5 : toFiniteNumber(maxMismatchPctRaw);
  if (
    !Number.isFinite(mismatch) ||
    mismatch < 0 ||
    (Number.isFinite(divergence) && divergence > 0) ||
    mismatch > (Number.isFinite(maxMismatch) && maxMismatch >= 0 ? maxMismatch : 0.5)
  ) {
    return 'REGRESSION_BLOCKED';
  }
  if (mismatch > 0.05 || (Number.isFinite(latencyDelta) && latencyDelta > 25)) {
    return 'DRIFT_WARNING';
  }
  return 'CUTOVER_READY';
}

export function psiDriftBandOpenUI(
  psiScoreRaw: unknown,
  watchCutRaw?: unknown,
  driftCutRaw?: unknown,
): string {
  const psi = toFiniteNumber(psiScoreRaw);
  const watchCut = watchCutRaw === undefined ? 0.1 : toFiniteNumber(watchCutRaw);
  const driftCut = driftCutRaw === undefined ? 0.25 : toFiniteNumber(driftCutRaw);
  if (!Number.isFinite(psi) || psi < 0) return 'CRITICAL_DRIFT';
  if (psi >= (Number.isFinite(driftCut) && driftCut > 0 ? driftCut : 0.25)) {
    return 'CRITICAL_DRIFT';
  }
  if (psi >= (Number.isFinite(watchCut) && watchCut > 0 ? watchCut : 0.1)) {
    return 'MODERATE_SHIFT';
  }
  return 'STABLE';
}

export function rtoRpoCompliantOpenUI(
  measuredRtoMinRaw: unknown,
  targetRtoMinRaw: unknown,
  measuredRpoSecRaw: unknown,
  targetRpoSecRaw: unknown,
  checksumOkRaw?: unknown,
): boolean {
  const mRto = toFiniteNumber(measuredRtoMinRaw);
  const tRto = toFiniteNumber(targetRtoMinRaw);
  const mRpo = toFiniteNumber(measuredRpoSecRaw);
  const tRpo = toFiniteNumber(targetRpoSecRaw);
  const checksumOk = checksumOkRaw === undefined ? true : Boolean(checksumOkRaw);
  if (
    !checksumOk ||
    !Number.isFinite(mRto) ||
    !Number.isFinite(tRto) ||
    !Number.isFinite(mRpo) ||
    !Number.isFinite(tRpo) ||
    tRto <= 0 ||
    tRpo < 0 ||
    mRto < 0 ||
    mRpo < 0
  ) {
    return false;
  }
  return mRto <= tRto && mRpo <= tRpo;
}

export function groupStdDevOpenUI(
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
    if (!Number.isFinite(val)) continue;
    const arr = buckets[key] ?? [];
    arr.push(val);
    buckets[key] = arr;
  }

  for (const key of Object.keys(buckets)) {
    const vals = buckets[key] ?? [];
    if (vals.length <= 1) {
      output[key] = 0;
      continue;
    }
    const mean = vals.reduce((acc, v) => acc + v, 0) / vals.length;
    const variance = vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / vals.length;
    output[key] = Number(Math.sqrt(variance).toFixed(dec));
  }
  return output;
}

export function weightedQuantileOpenUI(
  rowsInput: JsonValue | undefined,
  quantileRaw: unknown,
  valueFieldRaw: unknown,
  weightFieldRaw: unknown,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const qRaw = toFiniteNumber(quantileRaw);
  const q = Number.isFinite(qRaw) ? Math.min(1, Math.max(0, qRaw)) : 0.5;
  const valueField = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  const weightField = typeof weightFieldRaw === 'string' ? weightFieldRaw.trim() : '';
  if (
    !valueField ||
    !weightField ||
    FORBIDDEN_KEYS.has(valueField) ||
    FORBIDDEN_KEYS.has(weightField)
  ) {
    return 0;
  }
  const dec = clampDecimals(decimalsRaw, 2);

  const pairs: Array<{ v: number; w: number }> = [];
  let totalWeight = 0;
  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const v = toFiniteNumber(rec[valueField]);
    const w = toFiniteNumber(rec[weightField]);
    if (!Number.isFinite(v) || !Number.isFinite(w) || w <= 0) continue;
    pairs.push({ v, w });
    totalWeight += w;
  }
  if (pairs.length === 0 || totalWeight <= 0) return 0;

  pairs.sort((a, b) => a.v - b.v);
  const target = q * totalWeight;
  let cumulative = 0;
  for (const pair of pairs) {
    cumulative += pair.w;
    if (cumulative >= target) {
      return Number(pair.v.toFixed(dec));
    }
  }
  return Number((pairs[pairs.length - 1]?.v ?? 0).toFixed(dec));
}

export const BUILTIN_INDEX_SHADOW_DRIFT_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@IndexBloatSeverity',
    description:
      'Classifies relational database index bloat % & scan utilization into HEALTHY | WATCH | REINDEX_CONCURRENTLY | DROP_CANDIDATE: @IndexBloatSeverity(bloatPct, indexScans?, reclaimThresholdPct?).',
    fn: (args) => indexBloatSeverityOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@BloatReclaimMb',
    description:
      'Estimates reclaimable index storage in MB from index size MB and bloat %: @BloatReclaimMb(sizeMb, bloatPct, decimals?).',
    fn: (args) => bloatReclaimMbOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@SeqScanRatioPct',
    description:
      'Computes table sequential-scan pressure ratio percentage [0..100]: @SeqScanRatioPct(seqScans, indexScans, decimals?).',
    fn: (args) => seqScanRatioPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ShadowParityStatus',
    description:
      'Classifies shadow traffic replay parity into CUTOVER_READY | DRIFT_WARNING | REGRESSION_BLOCKED: @ShadowParityStatus(mismatchPct, latencyDeltaMs?, statusDivergenceCount?, maxMismatchPct?).',
    fn: (args) => shadowParityStatusOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@PsiDriftBand',
    description:
      'Classifies Population Stability Index (PSI) prompt/embedding drift into STABLE | MODERATE_SHIFT | CRITICAL_DRIFT: @PsiDriftBand(psiScore, watchCut?, driftCut?).',
    fn: (args) => psiDriftBandOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@RtoRpoCompliant',
    description:
      'Evaluates multi-region disaster-recovery failover RTO (min), RPO (sec), and checksum integrity SLA compliance: @RtoRpoCompliant(measuredRtoMin, targetRtoMin, measuredRpoSec, targetRpoSec, checksumOk?).',
    fn: (args) => rtoRpoCompliantOpenUI(args[0], args[1], args[2], args[3], args[4]),
  }),
  defineOpenUIFunction({
    name: '@GroupStdDev',
    description:
      'Computes prototype-safe grouped standard deviation across record rows: @GroupStdDev(rows, groupField, valueField, decimals?).',
    fn: (args) => groupStdDevOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@WeightedQuantile',
    description:
      'Computes prototype-safe weighted quantile [0..1] across record rows: @WeightedQuantile(rows, quantile, valueField, weightField, decimals?).',
    fn: (args) => weightedQuantileOpenUI(args[0], args[1], args[2], args[3], args[4]),
  }),
];
