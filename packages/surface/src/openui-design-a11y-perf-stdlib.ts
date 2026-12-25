/**
 * Horizon-38: Zero-Eval OpenUI Design-Token, Accessibility Contrast, CSS Bundle Budget &
 * Statistical Dispersion Stdlib
 * (`@ContrastRatio`, `@WcagComplianceGrade`, `@TokenCoveragePct`, `@BundleBudgetPct`,
 *  `@StyleZeroScore`, `@RemToPx`, `@GroupRange`, `@ZScoreOutliers`)
 * — reaching 173 built-in extended zero-eval stdlib functions!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function toFiniteNumber(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
}

function clampDecimals(raw: unknown, fallback = 2): number {
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.max(0, Math.min(6, Math.trunc(raw)))
    : fallback;
}

export function contrastRatioOpenUI(lumARaw: unknown, lumBRaw: unknown, decimalsRaw?: unknown): number {
  const lumA = toFiniteNumber(lumARaw);
  const lumB = toFiniteNumber(lumBRaw);
  if (!Number.isFinite(lumA) || !Number.isFinite(lumB) || lumA < 0 || lumB < 0) return 1;
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  const dec = clampDecimals(decimalsRaw, 2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(dec));
}

export function wcagComplianceGradeOpenUI(ratioRaw: unknown, largeTextRaw?: unknown): string {
  const ratio = toFiniteNumber(ratioRaw);
  const largeText = Boolean(largeTextRaw);
  if (!Number.isFinite(ratio) || ratio < 1) return 'FAIL';
  if (largeText) {
    if (ratio >= 4.5) return 'AAA';
    if (ratio >= 3) return 'AA';
    return 'FAIL';
  }
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  return 'FAIL';
}

export function tokenCoveragePctOpenUI(
  compliantRaw: unknown,
  totalRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const compliant = toFiniteNumber(compliantRaw);
  const total = toFiniteNumber(totalRaw);
  if (!Number.isFinite(compliant) || !Number.isFinite(total) || total <= 0 || compliant <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 1);
  return Number(Math.min(100, Math.max(0, (compliant / total) * 100)).toFixed(dec));
}

export function bundleBudgetPctOpenUI(
  actualKbRaw: unknown,
  budgetKbRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const actual = toFiniteNumber(actualKbRaw);
  const budget = toFiniteNumber(budgetKbRaw);
  if (!Number.isFinite(actual) || !Number.isFinite(budget) || budget <= 0 || actual < 0) return 0;
  const dec = clampDecimals(decimalsRaw, 1);
  return Number(((actual / budget) * 100).toFixed(dec));
}

export function styleZeroScoreOpenUI(
  zeroStyleFilesRaw: unknown,
  totalFilesRaw: unknown,
  violationsRaw?: unknown,
): number {
  const zeroFiles = toFiniteNumber(zeroStyleFilesRaw);
  const totalFiles = toFiniteNumber(totalFilesRaw);
  const violations = violationsRaw === undefined ? 0 : Math.max(0, toFiniteNumber(violationsRaw));
  if (!Number.isFinite(zeroFiles) || !Number.isFinite(totalFiles) || totalFiles <= 0) return 0;
  const basePct = Math.min(100, Math.max(0, (zeroFiles / totalFiles) * 100));
  const penalty = Number.isFinite(violations) ? violations * 2 : 0;
  return Number(Math.max(0, basePct - penalty).toFixed(1));
}

export function remToPxOpenUI(remRaw: unknown, rootFontPxRaw?: unknown): number {
  const rem = toFiniteNumber(remRaw);
  const rootPx = rootFontPxRaw === undefined ? 16 : toFiniteNumber(rootFontPxRaw);
  if (!Number.isFinite(rem) || !Number.isFinite(rootPx) || rootPx <= 0) return 0;
  return Number((rem * rootPx).toFixed(2));
}

export function groupRangeOpenUI(
  rowsRaw: unknown,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
): Record<string, number> {
  const out: Record<string, number> = Object.create(null) as Record<string, number>;
  if (!Array.isArray(rowsRaw) || typeof groupFieldRaw !== 'string' || typeof valueFieldRaw !== 'string') {
    return out;
  }
  if (FORBIDDEN_KEYS.has(groupFieldRaw) || FORBIDDEN_KEYS.has(valueFieldRaw)) {
    return out;
  }
  const bounds = new Map<string, { min: number; max: number }>();
  for (const row of rowsRaw) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(rec, groupFieldRaw) || !Object.prototype.hasOwnProperty.call(rec, valueFieldRaw)) continue;
    const groupVal = String(rec[groupFieldRaw] ?? '');
    if (!groupVal || FORBIDDEN_KEYS.has(groupVal)) continue;
    const num = toFiniteNumber(rec[valueFieldRaw]);
    if (!Number.isFinite(num)) continue;
    const prev = bounds.get(groupVal);
    if (!prev) bounds.set(groupVal, { min: num, max: num });
    else bounds.set(groupVal, { min: Math.min(prev.min, num), max: Math.max(prev.max, num) });
  }
  for (const [key, pair] of bounds.entries()) {
    out[key] = Number((pair.max - pair.min).toFixed(4));
  }
  return out;
}

export function zScoreOutliersOpenUI(seriesRaw: unknown, thresholdRaw?: unknown): number {
  if (!Array.isArray(seriesRaw)) return 0;
  const nums = seriesRaw.map(toFiniteNumber).filter((n) => Number.isFinite(n));
  if (nums.length < 2) return 0;
  const threshold = thresholdRaw === undefined ? 2 : Math.abs(toFiniteNumber(thresholdRaw));
  if (!Number.isFinite(threshold) || threshold <= 0) return 0;
  const mean = nums.reduce((acc, n) => acc + n, 0) / nums.length;
  const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
  const stdDev = Math.sqrt(variance);
  if (stdDev === 0) return 0;
  return nums.filter((n) => Math.abs((n - mean) / stdDev) >= threshold).length;
}

export const BUILTIN_DESIGN_A11Y_PERF_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@ContrastRatio',
    description: 'Computes WCAG 2.2 luminance contrast ratio [1..21]: @ContrastRatio(lumA, lumB, decimals?).',
    fn: (args) => contrastRatioOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@WcagComplianceGrade',
    description: 'Classifies WCAG 2.2 compliance grade (AAA | AA | FAIL): @WcagComplianceGrade(ratio, largeText?).',
    fn: (args) => wcagComplianceGradeOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@TokenCoveragePct',
    description: 'Computes semantic token adoption percentage [0..100]: @TokenCoveragePct(compliant, total, decimals?).',
    fn: (args) => tokenCoveragePctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@BundleBudgetPct',
    description: 'Computes CSS/JS bundle budget utilization percentage: @BundleBudgetPct(actualKb, budgetKb, decimals?).',
    fn: (args) => bundleBudgetPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@StyleZeroScore',
    description: 'Computes 0..100 zero-<style> governance health score: @StyleZeroScore(zeroStyleFiles, totalFiles, violations?).',
    fn: (args) => styleZeroScoreOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@RemToPx',
    description: 'Converts rem length to px using root font size (default 16): @RemToPx(rem, rootFontPx?).',
    fn: (args) => remToPxOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@GroupRange',
    description: 'Computes prototype-safe max-min numeric spread per group: @GroupRange(rows, groupField, valueField).',
    fn: (args) => groupRangeOpenUI(args[0], args[1], args[2]) as unknown as JsonValue,
  }),
  defineOpenUIFunction({
    name: '@ZScoreOutliers',
    description: 'Counts values whose absolute z-score meets threshold (default 2): @ZScoreOutliers(series, threshold?).',
    fn: (args) => zScoreOutliersOpenUI(args[0], args[1]),
  }),
];
