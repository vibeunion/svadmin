/**
 * Horizon-47: Zero-Eval OpenUI mTLS SPIFFE SVID Trust Verdict, GraphQL AST Depth/Cost Verdict,
 * Object Storage Hot-to-Cold Tiering Savings %, Multi-Tenant Noisy-Neighbor Isolation Verdict,
 * RFC 9110 HTTP Header Security Risk Classifier, RFC 8141 IAM URN Wildcard Blast-Radius Classifier,
 * Prototype-Safe Jain's Fairness Index, and Prototype-Safe Coefficient of Variation
 * (`@SpiffeTrustVerdict`, `@GraphqlComplexityVerdict`, `@StorageTierSavingsPct`,
 * `@NoisyNeighborVerdict`, `@HttpHeaderSecurityRisk`, `@UrnBlastRadius`,
 * `@JainsFairnessIndex`, `@CoefficientOfVariation`).
 */

import {
  defineOpenUIFunction,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const RFC9110_HEADER_NAME_RE = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/u;
const CRLF_INJECTION_RE = /[\r\n\0]/u;
const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);
const RFC8141_NID_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,30}[A-Za-z0-9]$/u;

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

export function spiffeTrustVerdictOpenUI(
  svidTtlMinRaw: unknown,
  bundleAgeHoursRaw: unknown,
  federationHealthyRaw?: unknown,
): string {
  const ttlMin = toFiniteNumber(svidTtlMinRaw);
  const bundleHours = Math.max(0, toFiniteNumber(bundleAgeHoursRaw) || 0);
  const fedHealthy =
    federationHealthyRaw === undefined ? true : Boolean(federationHealthyRaw);

  if (!fedHealthy || !Number.isFinite(ttlMin) || ttlMin <= 0 || bundleHours > 72) {
    return 'FEDERATION_BROKEN';
  }
  if (ttlMin <= 15 || bundleHours >= 24) {
    return 'SVID_ROTATION_DUE';
  }
  return 'VERIFIED_STRICT';
}

export function graphqlComplexityVerdictOpenUI(
  depthRaw: unknown,
  maxDepthRaw: unknown,
  costPointsRaw: unknown,
  costBudgetRaw: unknown,
  fanoutRaw?: unknown,
): string {
  const depth = Math.max(1, Math.trunc(toFiniteNumber(depthRaw) || 1));
  const maxDepth = Math.max(1, Math.trunc(toFiniteNumber(maxDepthRaw) || 8));
  const cost = Math.max(0, toFiniteNumber(costPointsRaw) || 0);
  const budget = Math.max(1, toFiniteNumber(costBudgetRaw) || 1000);
  const fanout =
    fanoutRaw === undefined
      ? 1
      : Math.max(1, Math.trunc(toFiniteNumber(fanoutRaw) || 1));

  if (depth > maxDepth || cost > budget) return 'DEPTH_OR_COST_REJECTED';
  if (depth >= maxDepth - 1 || cost / budget >= 0.8 || fanout >= 32) {
    return 'COST_WARNING';
  }
  return 'WITHIN_BUDGET';
}

export function storageTierSavingsPctOpenUI(
  hotTbRaw: unknown,
  coldEligibleTbRaw: unknown,
  hotPricePerTbRaw?: unknown,
  coldPricePerTbRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const hotTb = Math.max(0, toFiniteNumber(hotTbRaw) || 0);
  if (hotTb <= 0) return 0;
  const coldTb = Math.min(
    hotTb,
    Math.max(0, toFiniteNumber(coldEligibleTbRaw) || 0),
  );
  const hotPrice =
    hotPricePerTbRaw === undefined
      ? 23
      : Math.max(0.01, toFiniteNumber(hotPricePerTbRaw) || 23);
  const coldPrice =
    coldPricePerTbRaw === undefined
      ? 4
      : Math.max(0, Math.min(hotPrice, toFiniteNumber(coldPricePerTbRaw) || 4));
  const dec = clampDecimals(decimalsRaw, 2);

  const baselineSpend = hotTb * hotPrice;
  const optimizedSpend = (hotTb - coldTb) * hotPrice + coldTb * coldPrice;
  const pct = ((baselineSpend - optimizedSpend) / baselineSpend) * 100;
  return Number(Math.max(0, Math.min(100, pct)).toFixed(dec));
}

export function noisyNeighborVerdictOpenUI(
  burstRpsRaw: unknown,
  quotaRpsRaw: unknown,
  cpuSharePctRaw?: unknown,
  throttlePctRaw?: unknown,
): string {
  const burst = Math.max(0, toFiniteNumber(burstRpsRaw) || 0);
  const quota = Math.max(1, toFiniteNumber(quotaRpsRaw) || 1);
  const cpuShare =
    cpuSharePctRaw === undefined
      ? 0
      : Math.max(0, toFiniteNumber(cpuSharePctRaw) || 0);
  const throttle =
    throttlePctRaw === undefined
      ? 0
      : Math.max(0, toFiniteNumber(throttlePctRaw) || 0);

  if ((burst / quota >= 2 && cpuShare >= 50) || throttle >= 25) {
    return 'NOISY_ISOLATION_NEEDED';
  }
  if (burst > quota || throttle > 0 || cpuShare >= 35) {
    return 'BURST_THROTTLED';
  }
  return 'FAIR_SHARE';
}

export function httpHeaderSecurityRiskOpenUI(
  headerNameRaw: unknown,
  headerValueRaw?: unknown,
): string {
  if (typeof headerNameRaw !== 'string') return 'INVALID_HEADER_TOKEN';
  const trimmedName = headerNameRaw.trim();
  const valStr = typeof headerValueRaw === 'string' ? headerValueRaw : '';
  if (
    !trimmedName ||
    trimmedName.length > 128 ||
    !RFC9110_HEADER_NAME_RE.test(trimmedName) ||
    CRLF_INJECTION_RE.test(valStr)
  ) {
    return 'INVALID_HEADER_TOKEN';
  }
  const lower = trimmedName.toLowerCase();
  if (FORBIDDEN_KEYS.has(lower)) return 'INVALID_HEADER_TOKEN';
  if (HOP_BY_HOP_HEADERS.has(lower)) return 'HOP_BY_HOP_RESTRICTED';
  if (
    /^(?:authorization|proxy-authorization|cookie|set-cookie|x-api-key|api-key|x-auth-token|x-csrf-token)$/iu.test(
      trimmedName,
    ) ||
    /(?:secret|token|apikey|api-key|password|signature)/iu.test(trimmedName)
  ) {
    return 'SENSITIVE_CREDENTIAL';
  }
  return 'STANDARD_SAFE';
}

export function urnBlastRadiusOpenUI(urnRaw: unknown): string {
  if (typeof urnRaw !== 'string') return 'INVALID_URN';
  const trimmed = urnRaw.trim();
  if (!trimmed || trimmed.length > 512 || /\s/u.test(trimmed)) {
    return 'INVALID_URN';
  }
  const parts = trimmed.split(':');
  if (parts.length < 6 || parts[0]?.toLowerCase() !== 'urn') {
    return 'INVALID_URN';
  }
  const nid = parts[1] ?? '';
  const service = parts[2] ?? '';
  const region = parts[3] ?? '';
  const tenant = parts[4] ?? '';
  const resource = parts.slice(5).join(':');
  if (!RFC8141_NID_RE.test(nid) || !service || !resource) {
    return 'INVALID_URN';
  }
  if (!trimmed.includes('*')) return 'EXACT_RESOURCE';
  if (
    service.includes('*') ||
    tenant === '*' ||
    tenant === '' ||
    resource === '*' ||
    (region === '*' && resource.endsWith('*'))
  ) {
    return 'WILDCARD_CRITICAL';
  }
  return 'SCOPED_PREFIX';
}

export function jainsFairnessIndexOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const values = extractNumericSeries(rowsRaw, fieldRaw).filter((n) => n >= 0);
  if (values.length === 0) return 0;
  const dec = clampDecimals(decimalsRaw, 4);
  let sum = 0;
  let sumSq = 0;
  for (const v of values) {
    sum += v;
    sumSq += v * v;
  }
  if (sumSq <= 0) return 1;
  const idx = (sum * sum) / (values.length * sumSq);
  return Number(Math.min(1, Math.max(0, idx)).toFixed(dec));
}

export function coefficientOfVariationOpenUI(
  rowsRaw: unknown,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const values = extractNumericSeries(rowsRaw, fieldRaw);
  if (values.length <= 1) return 0;
  const dec = clampDecimals(decimalsRaw, 4);
  const mean = values.reduce((acc, n) => acc + n, 0) / values.length;
  if (mean === 0) return 0;
  const variance =
    values.reduce((acc, n) => acc + (n - mean) * (n - mean), 0) / values.length;
  const cv = Math.sqrt(variance) / Math.abs(mean);
  return Number(cv.toFixed(dec));
}

export const BUILTIN_SPIFFE_GRAPHQL_STORAGE_NEIGHBOR_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] =
  [
    defineOpenUIFunction({
      name: '@SpiffeTrustVerdict',
      description:
        'Classifies mTLS SPIFFE workload SVID TTL minutes, bundle age hours, and federation health into VERIFIED_STRICT | SVID_ROTATION_DUE | FEDERATION_BROKEN: @SpiffeTrustVerdict(svidTtlMin, bundleAgeHours, federationHealthy?).',
      fn: (args) => spiffeTrustVerdictOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@GraphqlComplexityVerdict',
      description:
        'Classifies GraphQL query depth, max depth, AST cost points, cost budget, and optional resolver fanout into WITHIN_BUDGET | COST_WARNING | DEPTH_OR_COST_REJECTED: @GraphqlComplexityVerdict(depth, maxDepth, costPoints, costBudget, fanout?).',
      fn: (args) =>
        graphqlComplexityVerdictOpenUI(
          args[0],
          args[1],
          args[2],
          args[3],
          args[4],
        ),
    }),
    defineOpenUIFunction({
      name: '@StorageTierSavingsPct',
      description:
        'Computes object-storage monthly spend reduction percentage when transitioning cold-eligible TB to cold archive pricing: @StorageTierSavingsPct(hotTb, coldEligibleTb, hotPrice?, coldPrice?, decimals?).',
      fn: (args) =>
        storageTierSavingsPctOpenUI(
          args[0],
          args[1],
          args[2],
          args[3],
          args[4],
        ),
    }),
    defineOpenUIFunction({
      name: '@NoisyNeighborVerdict',
      description:
        'Classifies multi-tenant burst RPS vs quota RPS, CPU share %, and throttle rate % into FAIR_SHARE | BURST_THROTTLED | NOISY_ISOLATION_NEEDED: @NoisyNeighborVerdict(burstRps, quotaRps, cpuSharePct?, throttlePct?).',
      fn: (args) =>
        noisyNeighborVerdictOpenUI(args[0], args[1], args[2], args[3]),
    }),
    defineOpenUIFunction({
      name: '@HttpHeaderSecurityRisk',
      description:
        'Classifies an HTTP header name and optional value under RFC 9110 into STANDARD_SAFE | SENSITIVE_CREDENTIAL | HOP_BY_HOP_RESTRICTED | INVALID_HEADER_TOKEN: @HttpHeaderSecurityRisk(headerName, headerValue?).',
      fn: (args) => httpHeaderSecurityRiskOpenUI(args[0], args[1]),
    }),
    defineOpenUIFunction({
      name: '@UrnBlastRadius',
      description:
        'Classifies an RFC 8141 cloud-neutral IAM URN resource identifier into EXACT_RESOURCE | SCOPED_PREFIX | WILDCARD_CRITICAL | INVALID_URN: @UrnBlastRadius(urn).',
      fn: (args) => urnBlastRadiusOpenUI(args[0]),
    }),
    defineOpenUIFunction({
      name: '@JainsFairnessIndex',
      description:
        "Computes prototype-safe Jain's fairness index (0..1) across a numeric array or object rows field: @JainsFairnessIndex(rows, valueField?, decimals?).",
      fn: (args) => jainsFairnessIndexOpenUI(args[0], args[1], args[2]),
    }),
    defineOpenUIFunction({
      name: '@CoefficientOfVariation',
      description:
        'Computes prototype-safe population coefficient of variation (sigma / |mean|) across a numeric array or object rows field: @CoefficientOfVariation(rows, valueField?, decimals?).',
      fn: (args) => coefficientOfVariationOpenUI(args[0], args[1], args[2]),
    }),
  ];
