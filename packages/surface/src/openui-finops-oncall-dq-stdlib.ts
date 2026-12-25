/**
 * Horizon-41: Zero-Eval OpenUI FinOps Chargeback Share %, Monthly Budget Burn Posture Classifier,
 * Data-Quality Assertion Pass Rate %, On-Call Shift Coverage Classifier, Model Inference TTFT SLO Grade,
 * Champion-Challenger Traffic Split Validator, Prototype-Safe Group Share %, and Tukey IQR Outlier Fence Summary
 * (`@ChargebackSharePct`, `@BudgetBurnStatus`, `@DqPassRatePct`, `@OncallCoverageStatus`, `@TtftSloGrade`,
 * `@TrafficSplitValid`, `@GroupSharePct`, `@IqrBounds`).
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

export function chargebackSharePctOpenUI(
  unitSpendRaw: unknown,
  totalPoolSpendRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const unit = toFiniteNumber(unitSpendRaw);
  const total = toFiniteNumber(totalPoolSpendRaw);
  if (!Number.isFinite(unit) || !Number.isFinite(total) || total <= 0 || unit <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 2);
  return Number(Math.min(100, (unit / total) * 100).toFixed(dec));
}

export function budgetBurnStatusOpenUI(
  actualSpendRaw: unknown,
  budgetSpendRaw: unknown,
  warnRatioRaw?: unknown,
): string {
  const actual = toFiniteNumber(actualSpendRaw);
  const budget = toFiniteNumber(budgetSpendRaw);
  const warnRatio = warnRatioRaw === undefined ? 0.9 : toFiniteNumber(warnRatioRaw);
  if (!Number.isFinite(actual) || !Number.isFinite(budget) || budget <= 0) return 'OVER_BUDGET';
  const ratio = actual / budget;
  if (ratio > 1) return 'OVER_BUDGET';
  if (ratio >= (Number.isFinite(warnRatio) && warnRatio > 0 ? warnRatio : 0.9)) return 'NEAR_LIMIT';
  return 'UNDER_BUDGET';
}

export function dqPassRatePctOpenUI(
  evaluatedRowsRaw: unknown,
  failedRowsRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const evaluated = toFiniteNumber(evaluatedRowsRaw);
  const failed = toFiniteNumber(failedRowsRaw);
  if (!Number.isFinite(evaluated) || evaluated <= 0) return 0;
  const clampedFailed = Number.isFinite(failed) ? Math.min(evaluated, Math.max(0, failed)) : 0;
  const dec = clampDecimals(decimalsRaw, 2);
  return Number((((evaluated - clampedFailed) / evaluated) * 100).toFixed(dec));
}

export function oncallCoverageStatusOpenUI(
  handoffHoursRaw: unknown,
  activeIncidentsRaw?: unknown,
  hasSecondaryRaw?: unknown,
): string {
  const hours = toFiniteNumber(handoffHoursRaw);
  const incidents = activeIncidentsRaw === undefined ? 0 : toFiniteNumber(activeIncidentsRaw);
  const hasSecondary =
    hasSecondaryRaw === undefined
      ? true
      : typeof hasSecondaryRaw === 'string'
        ? hasSecondaryRaw.trim().length > 0 && hasSecondaryRaw.trim().toLowerCase() !== 'unassigned'
        : Boolean(hasSecondaryRaw);
  if (!Number.isFinite(hours) || !hasSecondary || (hours <= 2 && Number.isFinite(incidents) && incidents > 0)) {
    return 'ESCALATE';
  }
  if (hours <= 2) return 'HANDOFF_SOON';
  return 'COVERED';
}

export function ttftSloGradeOpenUI(
  ttftP95MsRaw: unknown,
  fastTargetMsRaw?: unknown,
  maxSloMsRaw?: unknown,
): string {
  const ttft = toFiniteNumber(ttftP95MsRaw);
  const fastMs = fastTargetMsRaw === undefined ? 350 : toFiniteNumber(fastTargetMsRaw);
  const maxMs = maxSloMsRaw === undefined ? 1000 : toFiniteNumber(maxSloMsRaw);
  if (!Number.isFinite(ttft) || ttft < 0) return 'BREACH';
  if (ttft <= (Number.isFinite(fastMs) && fastMs > 0 ? fastMs : 350)) return 'FAST';
  if (ttft <= (Number.isFinite(maxMs) && maxMs > 0 ? maxMs : 1000)) return 'ACCEPTABLE';
  return 'BREACH';
}

export function trafficSplitValidOpenUI(
  rowsInput: JsonValue | undefined,
  weightFieldRaw?: unknown,
  toleranceRaw?: unknown,
): boolean {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return false;
  const field = typeof weightFieldRaw === 'string' ? weightFieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return false;
  const tol =
    toleranceRaw === undefined
      ? 0.5
      : Math.max(0, Number.isFinite(toFiniteNumber(toleranceRaw)) ? toFiniteNumber(toleranceRaw) : 0.5);

  let sum = 0;
  let count = 0;
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const val = toFiniteNumber(raw);
    if (!Number.isFinite(val) || val < 0 || val > 100) return false;
    sum += val;
    count += 1;
  }
  return count > 0 && Math.abs(sum - 100) <= tol;
}

export function groupSharePctOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
  decimalsRaw?: unknown,
): JsonObject {
  const bucketMap: Record<string, number> = Object.create(null) as Record<string, number>;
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

  let grandTotal = 0;
  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const rawGroup = rec[groupField];
    if (rawGroup === undefined || rawGroup === null) continue;
    const key = String(rawGroup);
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    const val = toFiniteNumber(rec[valueField]);
    if (!Number.isFinite(val) || val < 0) continue;
    bucketMap[key] = (bucketMap[key] ?? 0) + val;
    grandTotal += val;
  }

  for (const key of Object.keys(bucketMap)) {
    const val = bucketMap[key] ?? 0;
    output[key] = grandTotal > 0 ? Number(((val / grandTotal) * 100).toFixed(dec)) : 0;
  }
  return output;
}

function interpolateQuartile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0] ?? 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const frac = pos - lo;
  const a = sorted[lo] ?? 0;
  const b = sorted[hi] ?? a;
  return a + (b - a) * frac;
}

export function iqrBoundsOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
  multiplierRaw?: unknown,
  decimalsRaw?: unknown,
): JsonObject {
  const empty: JsonObject = {
    q1: 0,
    q3: 0,
    iqr: 0,
    lowerFence: 0,
    upperFence: 0,
    outlierCount: 0,
  };
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return empty;
  const field = typeof fieldRaw === 'string' ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return empty;
  const k =
    multiplierRaw === undefined || !Number.isFinite(toFiniteNumber(multiplierRaw))
      ? 1.5
      : Math.max(0, toFiniteNumber(multiplierRaw));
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
  if (values.length === 0) return empty;

  const sorted = [...values].sort((a, b) => a - b);
  const q1 = interpolateQuartile(sorted, 0.25);
  const q3 = interpolateQuartile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - k * iqr;
  const upperFence = q3 + k * iqr;
  const outlierCount = sorted.filter((v) => v < lowerFence || v > upperFence).length;

  return {
    q1: Number(q1.toFixed(dec)),
    q3: Number(q3.toFixed(dec)),
    iqr: Number(iqr.toFixed(dec)),
    lowerFence: Number(lowerFence.toFixed(dec)),
    upperFence: Number(upperFence.toFixed(dec)),
    outlierCount,
  };
}

export const BUILTIN_FINOPS_ONCALL_DQ_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@ChargebackSharePct',
    description:
      'Computes FinOps business-unit chargeback share percentage [0..100] of total pool spend: @ChargebackSharePct(unitSpend, totalPoolSpend, decimals?).',
    fn: (args) => chargebackSharePctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@BudgetBurnStatus',
    description:
      'Classifies monthly spend against budget into UNDER_BUDGET | NEAR_LIMIT | OVER_BUDGET: @BudgetBurnStatus(actualSpend, budgetSpend, warnRatio?).',
    fn: (args) => budgetBurnStatusOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@DqPassRatePct',
    description:
      'Computes lakehouse/warehouse data-quality rule pass rate percentage [0..100]: @DqPassRatePct(evaluatedRows, failedRows, decimals?).',
    fn: (args) => dqPassRatePctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@OncallCoverageStatus',
    description:
      'Classifies SRE on-call rotation handoff & secondary backup readiness into COVERED | HANDOFF_SOON | ESCALATE: @OncallCoverageStatus(handoffHoursLeft, activeIncidents?, hasSecondary?).',
    fn: (args) => oncallCoverageStatusOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@TtftSloGrade',
    description:
      'Classifies P95 time-to-first-token inference latency into FAST | ACCEPTABLE | BREACH: @TtftSloGrade(ttftP95Ms, fastTargetMs?, maxSloMs?).',
    fn: (args) => ttftSloGradeOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@TrafficSplitValid',
    description:
      'Verifies champion/challenger canary traffic weights are non-negative and sum to 100% within tolerance: @TrafficSplitValid(rows, weightField?, tolerance?).',
    fn: (args) => trafficSplitValidOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@GroupSharePct',
    description:
      'Computes prototype-safe per-group percentage share [0..100] of grand total across object rows: @GroupSharePct(rows, groupField, valueField, decimals?).',
    fn: (args) => groupSharePctOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@IqrBounds',
    description:
      'Computes zero-eval Tukey interquartile range fences and outlier count {q1, q3, iqr, lowerFence, upperFence, outlierCount}: @IqrBounds(rows, field?, multiplier?, decimals?).',
    fn: (args) => iqrBoundsOpenUI(args[0], args[1], args[2], args[3]),
  }),
];
