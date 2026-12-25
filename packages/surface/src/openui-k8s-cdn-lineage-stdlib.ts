/**
 * Horizon-37: Zero-Eval OpenUI CDN Cache Hit Ratio, K8s Replica Health %,
 * Data Lineage Freshness SLA Classifier, Edge Bandwidth Offload Calculator,
 * HPA Headroom %, RLS Policy Coverage %, Prototype-Safe Distinct Counter & Weighted Score Stdlib
 * (`@CacheHitRatio`, `@ReplicaHealthPct`, `@FreshnessStatus`, `@BandwidthSavedGb`, `@HpaHeadroomPct`, `@PolicyCoveragePct`, `@DistinctCount`, `@WeightedScore`)
 * — reaching 165 built-in extended zero-eval stdlib functions!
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

export function cacheHitRatioOpenUI(
  hitsRaw: unknown,
  totalRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const hits = toFiniteNumber(hitsRaw);
  const total = toFiniteNumber(totalRaw);
  if (!Number.isFinite(hits) || !Number.isFinite(total) || total <= 0 || hits <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 2);
  const pct = Math.min(100, Math.max(0, (hits / total) * 100));
  return Number(pct.toFixed(dec));
}

export function replicaHealthPctOpenUI(
  readyRaw: unknown,
  desiredRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const ready = toFiniteNumber(readyRaw);
  const desired = toFiniteNumber(desiredRaw);
  if (!Number.isFinite(ready) || !Number.isFinite(desired) || desired < 0 || ready < 0) return 0;
  if (desired === 0) return 100;
  const dec = clampDecimals(decimalsRaw, 1);
  const pct = Math.min(100, Math.max(0, (ready / desired) * 100));
  return Number(pct.toFixed(dec));
}

export function freshnessStatusOpenUI(lagMinutesRaw: unknown, slaMinutesRaw: unknown): string {
  const lag = toFiniteNumber(lagMinutesRaw);
  const sla = toFiniteNumber(slaMinutesRaw);
  if (!Number.isFinite(lag) || !Number.isFinite(sla) || lag < 0 || sla <= 0) return 'unknown';
  if (lag > sla) return 'breached';
  if (lag > sla * 0.8) return 'warning';
  return 'healthy';
}

export function bandwidthSavedGbOpenUI(
  totalGbRaw: unknown,
  hitRatioPctRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const totalGb = toFiniteNumber(totalGbRaw);
  const hitRatioPct = toFiniteNumber(hitRatioPctRaw);
  if (
    !Number.isFinite(totalGb) ||
    !Number.isFinite(hitRatioPct) ||
    totalGb <= 0 ||
    hitRatioPct <= 0
  ) {
    return 0;
  }
  const dec = clampDecimals(decimalsRaw, 2);
  const clampedPct = Math.min(100, Math.max(0, hitRatioPct));
  return Number(((totalGb * clampedPct) / 100).toFixed(dec));
}

export function hpaHeadroomPctOpenUI(
  currentReplicasRaw: unknown,
  maxReplicasRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const current = toFiniteNumber(currentReplicasRaw);
  const max = toFiniteNumber(maxReplicasRaw);
  if (!Number.isFinite(current) || !Number.isFinite(max) || max <= 0 || current < 0) return 0;
  const dec = clampDecimals(decimalsRaw, 1);
  const pct = Math.min(100, Math.max(0, ((max - current) / max) * 100));
  return Number(pct.toFixed(dec));
}

export function policyCoveragePctOpenUI(
  enforcedCountRaw: unknown,
  totalCountRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const enforced = toFiniteNumber(enforcedCountRaw);
  const total = toFiniteNumber(totalCountRaw);
  if (!Number.isFinite(enforced) || !Number.isFinite(total) || total <= 0 || enforced <= 0) {
    return 0;
  }
  const dec = clampDecimals(decimalsRaw, 1);
  const pct = Math.min(100, Math.max(0, (enforced / total) * 100));
  return Number(pct.toFixed(dec));
}

export function distinctCountOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const field = typeof fieldRaw === 'string' ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return 0;

  const seen = new Set<string>();
  for (const item of rowsInput) {
    const val =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    if (val === undefined || val === null) continue;
    seen.add(`${typeof val}:${String(val)}`);
  }
  return seen.size;
}

export function weightedScoreOpenUI(
  rowsInput: JsonValue | undefined,
  valueFieldRaw?: unknown,
  weightFieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const valueField =
    typeof valueFieldRaw === 'string' && valueFieldRaw.trim() ? valueFieldRaw.trim() : 'value';
  const weightField =
    typeof weightFieldRaw === 'string' && weightFieldRaw.trim() ? weightFieldRaw.trim() : 'weight';
  if (FORBIDDEN_KEYS.has(valueField) || FORBIDDEN_KEYS.has(weightField)) return 0;
  const dec = clampDecimals(decimalsRaw, 2);

  let weightedSum = 0;
  let totalWeight = 0;
  for (const item of rowsInput) {
    let val = NaN;
    let wt = NaN;
    if (Array.isArray(item) && item.length >= 2) {
      val = toFiniteNumber(item[0]);
      wt = toFiniteNumber(item[1]);
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      const rec = item as Record<string, JsonValue>;
      val = toFiniteNumber(rec[valueField]);
      wt = toFiniteNumber(rec[weightField]);
    }
    if (!Number.isFinite(val) || !Number.isFinite(wt) || wt <= 0) continue;
    weightedSum += val * wt;
    totalWeight += wt;
  }
  if (totalWeight <= 0) return 0;
  return Number((weightedSum / totalWeight).toFixed(dec));
}

export const BUILTIN_K8S_CDN_LINEAGE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@CacheHitRatio',
    description:
      'Computes bounded CDN or KV cache hit ratio percentage [0..100]: @CacheHitRatio(hits, total, decimals?).',
    fn: (args) => cacheHitRatioOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ReplicaHealthPct',
    description:
      'Computes Kubernetes pod/replica readiness percentage [0..100] (100 when desired === 0): @ReplicaHealthPct(ready, desired, decimals?).',
    fn: (args) => replicaHealthPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@FreshnessStatus',
    description:
      'Classifies data pipeline freshness lag vs SLA minutes into healthy | warning | breached: @FreshnessStatus(lagMinutes, slaMinutes).',
    fn: (args) => freshnessStatusOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@BandwidthSavedGb',
    description:
      'Computes edge-offloaded bandwidth in GB from total traffic GB and cache hit ratio %: @BandwidthSavedGb(totalGb, hitRatioPct, decimals?).',
    fn: (args) => bandwidthSavedGbOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@HpaHeadroomPct',
    description:
      'Computes remaining HPA autoscaling replica headroom percentage [0..100]: @HpaHeadroomPct(currentReplicas, maxReplicas, decimals?).',
    fn: (args) => hpaHeadroomPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@PolicyCoveragePct',
    description:
      'Computes RLS or security policy enforcement coverage percentage [0..100]: @PolicyCoveragePct(enforcedCount, totalCount, decimals?).',
    fn: (args) => policyCoveragePctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@DistinctCount',
    description:
      'Counts prototype-safe distinct non-null values across an array or object field: @DistinctCount(rows, field?).',
    fn: (args) => distinctCountOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@WeightedScore',
    description:
      'Computes normalized weighted score over [{value, weight}] records or [value, weight] pairs: @WeightedScore(items, valueField?, weightField?, decimals?).',
    fn: (args) => weightedScoreOpenUI(args[0], args[1], args[2], args[3]),
  }),
];
