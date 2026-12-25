/**
 * Horizon-39: Zero-Eval OpenUI SRE Error Budget Remaining %, Multi-Window Burn Rate Multiplier,
 * CVSS v3.1/v4.0 Severity Band Classifier, SaaS Quota Utilization %, Chaos MTTR Compliance Evaluator,
 * EPSS Exploit Priority Tier, Prototype-Safe Group Weighted Mean & Full EMA Smoothing Series Stdlib
 * (`@ErrorBudgetRemainingPct`, `@BurnRateMultiplier`, `@CvssSeverityBand`, `@QuotaUtilizationPct`,
 * `@MttrCompliance`, `@EpssRiskTier`, `@GroupWeightedMean`, `@EmaSeries`).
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

export function errorBudgetRemainingPctOpenUI(
  actualPctRaw: unknown,
  targetPctRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const actual = toFiniteNumber(actualPctRaw);
  const target = toFiniteNumber(targetPctRaw);
  if (!Number.isFinite(actual) || !Number.isFinite(target) || target >= 100 || target < 0) return 0;
  const allowedError = 100 - target;
  if (allowedError <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 1);
  const remaining = Math.min(100, Math.max(0, ((actual - target) / allowedError) * 100));
  return Number(remaining.toFixed(dec));
}

export function burnRateMultiplierOpenUI(
  errorCountRaw: unknown,
  totalCountRaw: unknown,
  targetPctRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const errors = toFiniteNumber(errorCountRaw);
  const total = toFiniteNumber(totalCountRaw);
  const target = toFiniteNumber(targetPctRaw);
  if (
    !Number.isFinite(errors) ||
    !Number.isFinite(total) ||
    !Number.isFinite(target) ||
    total <= 0 ||
    errors <= 0 ||
    target >= 100 ||
    target < 0
  ) {
    return 0;
  }
  const allowedErrorRate = (100 - target) / 100;
  if (allowedErrorRate <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 2);
  const observedErrorRate = Math.min(1, Math.max(0, errors / total));
  return Number((observedErrorRate / allowedErrorRate).toFixed(dec));
}

export function cvssSeverityBandOpenUI(cvssRaw: unknown): string {
  const score = toFiniteNumber(cvssRaw);
  if (!Number.isFinite(score) || score <= 0) return 'NONE';
  if (score < 4.0) return 'LOW';
  if (score < 7.0) return 'MEDIUM';
  if (score < 9.0) return 'HIGH';
  return 'CRITICAL';
}

export function quotaUtilizationPctOpenUI(
  usedRaw: unknown,
  limitRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const used = toFiniteNumber(usedRaw);
  const limit = toFiniteNumber(limitRaw);
  if (!Number.isFinite(used) || !Number.isFinite(limit) || limit <= 0 || used <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 1);
  return Number(((used / limit) * 100).toFixed(dec));
}

export function mttrComplianceOpenUI(
  recoverySecRaw: unknown,
  targetSecRaw: unknown,
  steadyStatePassedRaw?: unknown,
): string {
  if (steadyStatePassedRaw === false) return 'HALTED';
  const recovery = toFiniteNumber(recoverySecRaw);
  const target = toFiniteNumber(targetSecRaw);
  if (!Number.isFinite(recovery) || !Number.isFinite(target) || recovery < 0 || target <= 0) {
    return 'BREACH';
  }
  return recovery <= target ? 'PASS' : 'BREACH';
}

export function epssRiskTierOpenUI(epssPctRaw: unknown, cvssRaw?: unknown): string {
  const epss = toFiniteNumber(epssPctRaw);
  const cvss = cvssRaw === undefined ? 0 : toFiniteNumber(cvssRaw);
  if (!Number.isFinite(epss) || epss <= 0) return 'ROUTINE';
  if (epss >= 10 || (epss >= 5 && Number.isFinite(cvss) && cvss >= 9.0)) return 'IMMEDIATE';
  if (epss >= 1) return 'ELEVATED';
  return 'ROUTINE';
}

export function groupWeightedMeanOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
  weightFieldRaw: unknown,
  decimalsRaw?: unknown,
): JsonObject {
  const safeMap: Record<string, { weightedSum: number; weightTotal: number }> = Object.create(
    null,
  ) as Record<string, { weightedSum: number; weightTotal: number }>;
  const output: Record<string, JsonValue> = {};
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return output;

  const groupField = typeof groupFieldRaw === 'string' ? groupFieldRaw.trim() : '';
  const valueField = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  const weightField = typeof weightFieldRaw === 'string' ? weightFieldRaw.trim() : '';
  if (
    !groupField ||
    !valueField ||
    !weightField ||
    FORBIDDEN_KEYS.has(groupField) ||
    FORBIDDEN_KEYS.has(valueField) ||
    FORBIDDEN_KEYS.has(weightField)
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
    const wt = toFiniteNumber(rec[weightField]);
    if (!Number.isFinite(val) || !Number.isFinite(wt) || wt <= 0) continue;
    const bucket = safeMap[key];
    if (!bucket) {
      safeMap[key] = { weightedSum: val * wt, weightTotal: wt };
    } else {
      bucket.weightedSum += val * wt;
      bucket.weightTotal += wt;
    }
  }

  for (const key of Object.keys(safeMap)) {
    const bucket = safeMap[key];
    if (bucket && bucket.weightTotal > 0) {
      output[key] = Number((bucket.weightedSum / bucket.weightTotal).toFixed(dec));
    }
  }
  return output;
}

export function emaSeriesOpenUI(
  rowsInput: JsonValue | undefined,
  alphaRaw?: unknown,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): JsonValue[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  const rawAlpha = alphaRaw === undefined ? 0.3 : toFiniteNumber(alphaRaw);
  const alpha = Number.isFinite(rawAlpha) ? Math.min(1, Math.max(0.01, rawAlpha)) : 0.3;
  const field = typeof fieldRaw === 'string' ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const dec = clampDecimals(decimalsRaw, 2);

  const values: number[] = [];
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const num = toFiniteNumber(raw);
    if (Number.isFinite(num)) values.push(num);
  }
  if (values.length === 0) return [];

  let current = values[0] ?? 0;
  const out: number[] = [Number(current.toFixed(dec))];
  for (let i = 1; i < values.length; i += 1) {
    const nextVal = values[i] ?? 0;
    current = alpha * nextVal + (1 - alpha) * current;
    out.push(Number(current.toFixed(dec)));
  }
  return out;
}

export const BUILTIN_SLO_SBOM_CHAOS_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@ErrorBudgetRemainingPct',
    description:
      'Computes bounded remaining SRE SLO error budget percentage [0..100]: @ErrorBudgetRemainingPct(actualPct, targetPct, decimals?).',
    fn: (args) => errorBudgetRemainingPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@BurnRateMultiplier',
    description:
      'Computes Google SRE multi-window SLO error-budget burn rate multiplier: @BurnRateMultiplier(errors, total, targetPct, decimals?).',
    fn: (args) => burnRateMultiplierOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@CvssSeverityBand',
    description:
      'Classifies CVSS v3.1/v4.0 score [0..10] into NONE | LOW | MEDIUM | HIGH | CRITICAL: @CvssSeverityBand(score).',
    fn: (args) => cvssSeverityBandOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@QuotaUtilizationPct',
    description:
      'Computes SaaS entitlement quota utilization percentage (uncapped >100% on overage): @QuotaUtilizationPct(used, limit, decimals?).',
    fn: (args) => quotaUtilizationPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@MttrCompliance',
    description:
      'Evaluates chaos fault-injection recovery posture into PASS | BREACH | HALTED: @MttrCompliance(recoverySec, targetSec, steadyStatePassed?).',
    fn: (args) => mttrComplianceOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@EpssRiskTier',
    description:
      'Prioritizes CVE exploit probability into IMMEDIATE | ELEVATED | ROUTINE: @EpssRiskTier(epssPct, cvssScore?).',
    fn: (args) => epssRiskTierOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@GroupWeightedMean',
    description:
      'Computes prototype-safe per-group weighted arithmetic mean across object rows: @GroupWeightedMean(rows, groupField, valueField, weightField, decimals?).',
    fn: (args) => groupWeightedMeanOpenUI(args[0], args[1], args[2], args[3], args[4]),
  }),
  defineOpenUIFunction({
    name: '@EmaSeries',
    description:
      'Computes full exponential moving average series array for sparkline/trend smoothing: @EmaSeries(rows, alpha?, field?, decimals?).',
    fn: (args) => emaSeriesOpenUI(args[0], args[1], args[2], args[3]),
  }),
];
