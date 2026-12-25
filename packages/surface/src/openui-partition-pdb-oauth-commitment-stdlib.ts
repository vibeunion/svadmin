/**
 * Horizon-46: Zero-Eval OpenUI Event-Stream Partition Skew Verdict, Kubernetes PDB Node-Drain Verdict,
 * OAuth 2.1 Scope & Rotation Risk Classifier, FinOps Commitment Coverage Grade, IANA Port-Range Tier
 * Classifier, ReDoS Regex Safety Classifier, Prototype-Safe Grouped Geometric Mean, and Prototype-Safe
 * Theil Entropy Inequality Index (`@PartitionSkewVerdict`, `@PdbDrainVerdict`, `@OauthScopeRisk`,
 * `@CommitmentCoverageGrade`, `@PortRangeClass`, `@RegexSafetyVerdict`, `@GroupGeometricMean`,
 * `@TheilEntropyIndex`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const NESTED_QUANTIFIER_RE =
  /\((?:[^()\\]|\\.)*(?:[+*]|\{\d+,\d*\})(?:[^()\\]|\\.)*\)\s*(?:[+*?]|\{\d+,\d*\})/u;

function toFiniteNumber(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
}

function clampDecimals(raw: unknown, fallback = 2): number {
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.max(0, Math.min(6, Math.trunc(raw)))
    : fallback;
}

export function partitionSkewVerdictOpenUI(
  maxLagRaw: unknown,
  medianLagRaw: unknown,
  urpCountRaw?: unknown,
): string {
  const maxLag = Math.max(0, toFiniteNumber(maxLagRaw) || 0);
  const medianLag = Math.max(0, toFiniteNumber(medianLagRaw) || 0);
  const urp = urpCountRaw === undefined ? 0 : Math.max(0, Math.trunc(toFiniteNumber(urpCountRaw) || 0));
  if (urp > 0) return 'UNDER_REPLICATED_CRITICAL';
  const skewRatio = medianLag > 0 ? maxLag / medianLag : maxLag > 0 ? maxLag : 1;
  if (maxLag >= 5000 && skewRatio >= 4) return 'HOT_PARTITION_SKEW';
  return 'BALANCED';
}

export function pdbDrainVerdictOpenUI(
  disruptionsAllowedRaw: unknown,
  desiredHealthyRaw: unknown,
  currentHealthyRaw: unknown,
): string {
  const allowed = Math.max(0, Math.trunc(toFiniteNumber(disruptionsAllowedRaw) || 0));
  const desired = Math.max(1, Math.trunc(toFiniteNumber(desiredHealthyRaw) || 1));
  const current = Math.max(0, Math.trunc(toFiniteNumber(currentHealthyRaw) || 0));
  if (allowed <= 0 || current <= desired) return 'EVICTION_BLOCKED';
  if (allowed === 1) return 'SINGLE_POD_MARGIN';
  return 'DRAIN_SAFE';
}

export function oauthScopeRiskOpenUI(
  ttlHoursRaw: unknown,
  refreshRotatedRaw: unknown,
  wildcardScopeCountRaw?: unknown,
): string {
  const ttlHours = Math.max(0, toFiniteNumber(ttlHoursRaw) || 0);
  const rotated = Boolean(refreshRotatedRaw);
  const wildcards =
    wildcardScopeCountRaw === undefined
      ? 0
      : Math.max(0, Math.trunc(toFiniteNumber(wildcardScopeCountRaw) || 0));
  if (wildcards > 0 || ttlHours > 168) return 'WILDCARD_HIGH_RISK';
  if (!rotated || ttlHours > 24) return 'ROTATION_RECOMMENDED';
  return 'SHORT_LIVED_SCOPED';
}

export function commitmentCoverageGradeOpenUI(
  committedUsdRaw: unknown,
  totalEligibleUsdRaw: unknown,
  unusedWasteUsdRaw?: unknown,
): string {
  const committed = Math.max(0, toFiniteNumber(committedUsdRaw) || 0);
  const eligible = toFiniteNumber(totalEligibleUsdRaw);
  const waste = unusedWasteUsdRaw === undefined ? 0 : Math.max(0, toFiniteNumber(unusedWasteUsdRaw) || 0);
  if (!Number.isFinite(eligible) || eligible <= 0) {
    return waste > 0 ? 'OVER_COMMITTED_WASTE' : 'UNDER_HEDGED';
  }
  if (committed > 0 && waste / Math.max(1, committed) >= 0.12) {
    return 'OVER_COMMITTED_WASTE';
  }
  const ratio = committed / eligible;
  if (ratio >= 0.75) return 'OPTIMAL_COMMITTED';
  return 'UNDER_HEDGED';
}

export function portRangeClassOpenUI(portOrRangeRaw: unknown): string {
  if (typeof portOrRangeRaw === 'number' && Number.isInteger(portOrRangeRaw)) {
    if (portOrRangeRaw < 1 || portOrRangeRaw > 65535) return 'INVALID_PORT_RANGE';
    if (portOrRangeRaw <= 1023) return 'WELL_KNOWN_PRIVILEGED';
    if (portOrRangeRaw <= 49151) return 'REGISTERED_SERVICE';
    return 'EPHEMERAL_DYNAMIC';
  }
  if (typeof portOrRangeRaw !== 'string' || !portOrRangeRaw.trim()) {
    return 'INVALID_PORT_RANGE';
  }
  const match = /^(\d{1,5})(?:\s*-\s*(\d{1,5}))?$/u.exec(portOrRangeRaw.trim());
  if (!match) return 'INVALID_PORT_RANGE';
  const start = Number(match[1]);
  const end = match[2] !== undefined ? Number(match[2]) : start;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > 65535 || start > end) {
    return 'INVALID_PORT_RANGE';
  }
  const classify = (p: number): string =>
    p <= 1023
      ? 'WELL_KNOWN_PRIVILEGED'
      : p <= 49151
        ? 'REGISTERED_SERVICE'
        : 'EPHEMERAL_DYNAMIC';
  const sClass = classify(start);
  const eClass = classify(end);
  return sClass === eClass ? sClass : 'MIXED_PORT_SPAN';
}

export function regexSafetyVerdictOpenUI(patternRaw: unknown): string {
  if (typeof patternRaw !== 'string' || !patternRaw || patternRaw.length > 512) {
    return 'INVALID_REGEX';
  }
  if (NESTED_QUANTIFIER_RE.test(patternRaw)) {
    return 'NESTED_QUANTIFIER_REDOS';
  }
  try {
    new RegExp(patternRaw);
    return 'SAFE_LINEAR';
  } catch {
    return 'INVALID_REGEX';
  }
}

export function groupGeometricMeanOpenUI(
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
    const logSum = vals.reduce((acc, v) => acc + Math.log(v), 0);
    output[key] = Number(Math.exp(logSum / vals.length).toFixed(dec));
  }
  return output;
}

export function theilEntropyIndexOpenUI(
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

  const mean = sum / n;
  let theilSum = 0;
  for (const v of values) {
    if (v <= 0) continue;
    const ratio = v / mean;
    theilSum += ratio * Math.log(ratio);
  }
  const theil = Math.max(0, theilSum / n);
  return Number(theil.toFixed(dec));
}

export const BUILTIN_PARTITION_PDB_COMMITMENT_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@PartitionSkewVerdict',
    description:
      'Classifies streaming broker partition consumer lag skew & ISR URP counts into BALANCED | HOT_PARTITION_SKEW | UNDER_REPLICATED_CRITICAL: @PartitionSkewVerdict(maxLag, medianLag, urpCount?).',
    fn: (args) => partitionSkewVerdictOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@PdbDrainVerdict',
    description:
      'Classifies Kubernetes PodDisruptionBudget node-drain readiness into DRAIN_SAFE | SINGLE_POD_MARGIN | EVICTION_BLOCKED: @PdbDrainVerdict(disruptionsAllowed, desiredHealthy, currentHealthy).',
    fn: (args) => pdbDrainVerdictOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@OauthScopeRisk',
    description:
      'Classifies OAuth 2.1 token TTL hours, refresh-token rotation & wildcard scope counts into SHORT_LIVED_SCOPED | ROTATION_RECOMMENDED | WILDCARD_HIGH_RISK: @OauthScopeRisk(ttlHours, refreshRotated, wildcardCount?).',
    fn: (args) => oauthScopeRiskOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@CommitmentCoverageGrade',
    description:
      'Classifies FinOps Savings Plan / Reserved Instance coverage & unused commitment waste into OPTIMAL_COMMITTED | UNDER_HEDGED | OVER_COMMITTED_WASTE: @CommitmentCoverageGrade(committedUsd, totalEligibleUsd, unusedWasteUsd?).',
    fn: (args) => commitmentCoverageGradeOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@PortRangeClass',
    description:
      'Classifies an IANA network port or port range (1-65535) into WELL_KNOWN_PRIVILEGED | REGISTERED_SERVICE | EPHEMERAL_DYNAMIC | MIXED_PORT_SPAN | INVALID_PORT_RANGE: @PortRangeClass(portOrRange).',
    fn: (args) => portRangeClassOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@RegexSafetyVerdict',
    description:
      'Audits regular expression syntax & nested-quantifier ReDoS backtracking risk into SAFE_LINEAR | NESTED_QUANTIFIER_REDOS | INVALID_REGEX: @RegexSafetyVerdict(pattern).',
    fn: (args) => regexSafetyVerdictOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@GroupGeometricMean',
    description:
      'Computes prototype-safe grouped geometric mean across positive ratio/latency records: @GroupGeometricMean(rows, groupField, valueField, decimals?).',
    fn: (args) => groupGeometricMeanOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@TheilEntropyIndex',
    description:
      'Computes prototype-safe Theil T information-theoretic entropy inequality/skew index across non-negative partition or tenant load records: @TheilEntropyIndex(rows, valueField?, decimals?).',
    fn: (args) => theilEntropyIndexOpenUI(args[0], args[1], args[2]),
  }),
];
