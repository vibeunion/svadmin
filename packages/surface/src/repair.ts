import {
  SURFACE_AGENT_LIMITS,
  SURFACE_AGENT_RESPONSE_SCHEMA_VERSION,
  SURFACE_AGENT_SCHEMA_VERSION,
} from './agent-contract.js';
import {
  parseSurfaceAgentResponse,
  type SurfaceAgentResponse,
  type SurfaceAgentResponseResult,
} from './agent.js';
import { isJsonValue } from './json.js';
import {
  SURFACE_LIMITS,
  SURFACE_SCHEMA_VERSION,
  type SurfaceCatalog,
  type SurfacePolicy,
  type SurfaceValidationIssue,
} from './types.js';

/**
 * 本地确定性 Surface 提案修复器（零云端依赖、零权限放宽）。
 *
 * 仅修复模型常见的语法包裹、尾随逗号、缺失信封/版本常量、字符串型整数与栅格越界、
 * 以及误注入的纯样式噪音键；修复后的候选结构仍必须 100% 通过 `parseSurfaceAgentResponse`
 * 与 `validateSurfaceSpec` 的严格目录及资源策略校验（Fail-Closed）。
 */
export type SurfaceRepairCode =
  | 'extracted_fenced_payload'
  | 'stripped_trailing_commas'
  | 'wrapped_bare_surface_spec'
  | 'normalized_schema_version'
  | 'normalized_catalog_version'
  | 'defaulted_grid_layout'
  | 'coerced_numeric_value'
  | 'clamped_numeric_bound'
  | 'stripped_presentation_noise';

export interface SurfaceRepairAction {
  readonly code: SurfaceRepairCode;
  readonly path: string;
  readonly detail: string;
}

export type SurfaceRepairResult =
  | {
    readonly ok: true;
    readonly value: SurfaceAgentResponse;
    readonly repaired: boolean;
    readonly repairs: readonly SurfaceRepairAction[];
  }
  | {
    readonly ok: false;
    readonly issues: readonly SurfaceValidationIssue[];
    readonly repaired: boolean;
    readonly repairs: readonly SurfaceRepairAction[];
  };

const PRESENTATION_NOISE_KEYS = new Set(['class', 'className', 'style', 'css']);
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function stripTrailingCommasOutsideStrings(source: string): { text: string; changed: boolean } {
  let out = '';
  let inString = false;
  let escaped = false;
  let changed = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source.charAt(i);
    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === ',') {
      let lookahead = i + 1;
      while (lookahead < source.length && /\s/u.test(source.charAt(lookahead))) {
        lookahead += 1;
      }
      const next = lookahead < source.length ? source.charAt(lookahead) : '';
      if (next === '}' || next === ']') {
        changed = true;
        continue;
      }
    }
    out += ch;
  }
  return { text: out, changed };
}

function extractJsonText(raw: string, repairs: SurfaceRepairAction[]): string {
  const trimmed = raw.trim();
  const fenced = /```(?:surface|json)?\s*([\s\S]*?)```/iu.exec(trimmed);
  let body = trimmed;
  if (fenced?.[1] !== undefined && fenced[0] !== trimmed) {
    body = fenced[1].trim();
    repairs.push({
      code: 'extracted_fenced_payload',
      path: '',
      detail: 'Extracted fenced Surface JSON block from surrounding prose',
    });
  } else if (/^```(?:surface|json)?\s*([\s\S]*?)```$/iu.test(trimmed)) {
    body = fenced?.[1]?.trim() ?? trimmed;
    repairs.push({
      code: 'extracted_fenced_payload',
      path: '',
      detail: 'Unwrapped Markdown code fence around Surface JSON payload',
    });
  }

  const commaCleaned = stripTrailingCommasOutsideStrings(body);
  if (commaCleaned.changed) {
    repairs.push({
      code: 'stripped_trailing_commas',
      path: '',
      detail: 'Removed trailing commas before closing object or array delimiters',
    });
  }
  return commaCleaned.text;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function cloneSafeRecord(record: Record<string, unknown>): Record<string, unknown> {
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(record)) {
    if (UNSAFE_KEYS.has(key)) continue;
    copy[key] = record[key];
  }
  return copy;
}

function cloneWithoutPresentationNoise(
  record: Record<string, unknown>,
  basePath: string,
  targetLabel: string,
  repairs: SurfaceRepairAction[],
): Record<string, unknown> {
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(record)) {
    if (UNSAFE_KEYS.has(key)) continue;
    if (PRESENTATION_NOISE_KEYS.has(key)) {
      repairs.push({
        code: 'stripped_presentation_noise',
        path: `${basePath}/${key}`,
        detail: `Removed unsupported ${targetLabel} "${key}"`,
      });
      continue;
    }
    copy[key] = record[key];
  }
  return copy;
}

function coerceInteger(value: unknown): { num: number; coerced: boolean } | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const rounded = Math.trunc(value);
    return { num: rounded, coerced: rounded !== value };
  }
  if (typeof value === 'string' && /^-?\d+$/u.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isSafeInteger(parsed)) return { num: parsed, coerced: true };
  }
  return null;
}

function normalizeSpecObject(
  rawSpec: Record<string, unknown>,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
  repairs: SurfaceRepairAction[],
): Record<string, unknown> {
  const spec = cloneWithoutPresentationNoise(rawSpec, '/spec', 'presentation field', repairs);

  if (spec['schemaVersion'] !== SURFACE_SCHEMA_VERSION) {
    spec['schemaVersion'] = SURFACE_SCHEMA_VERSION;
    repairs.push({
      code: 'normalized_schema_version',
      path: '/spec/schemaVersion',
      detail: `Normalized spec.schemaVersion to "${SURFACE_SCHEMA_VERSION}"`,
    });
  }

  if (spec['catalogVersion'] !== catalog.version) {
    spec['catalogVersion'] = catalog.version;
    repairs.push({
      code: 'normalized_catalog_version',
      path: '/spec/catalogVersion',
      detail: `Aligned spec.catalogVersion with trusted host catalog "${catalog.version}"`,
    });
  }

  if (!isPlainRecord(spec['layout'])) {
    spec['layout'] = { type: 'grid', columns: 12, gap: 'md' };
    repairs.push({
      code: 'defaulted_grid_layout',
      path: '/spec/layout',
      detail: 'Filled default 12-column grid layout',
    });
  } else {
    const layout = cloneSafeRecord(spec['layout']);
    if (layout['type'] !== 'grid' || layout['columns'] !== 12) {
      layout['type'] = 'grid';
      layout['columns'] = 12;
      repairs.push({
        code: 'defaulted_grid_layout',
        path: '/spec/layout',
        detail: 'Normalized layout to 12-column grid',
      });
    }
    spec['layout'] = layout;
  }

  if (Array.isArray(spec['dataSources'])) {
    spec['dataSources'] = spec['dataSources'].map((entry, idx) => {
      if (!isPlainRecord(entry)) return entry;
      const source = cloneSafeRecord(entry);
      if (source['type'] === 'resource-list' && source['pageSize'] !== undefined) {
        const coerced = coerceInteger(source['pageSize']);
        if (coerced) {
          if (coerced.coerced) {
            repairs.push({
              code: 'coerced_numeric_value',
              path: `/spec/dataSources/${idx}/pageSize`,
              detail: 'Coerced pageSize to integer',
            });
          }
          const resourceName = typeof source['resource'] === 'string' ? source['resource'] : '';
          const policyCap = resourceName && Object.hasOwn(policy.resources, resourceName)
            ? Math.min(policy.resources[resourceName]?.maxPageSize ?? SURFACE_LIMITS.maxPageSize, SURFACE_LIMITS.maxPageSize)
            : SURFACE_LIMITS.maxPageSize;
          const clamped = Math.max(1, Math.min(policyCap, coerced.num));
          if (clamped !== coerced.num) {
            repairs.push({
              code: 'clamped_numeric_bound',
              path: `/spec/dataSources/${idx}/pageSize`,
              detail: `Clamped pageSize from ${coerced.num} to policy bound ${clamped}`,
            });
          }
          source['pageSize'] = clamped;
        }
      }
      return source;
    });
  }

  if (Array.isArray(spec['widgets'])) {
    spec['widgets'] = spec['widgets'].map((entry, idx) => {
      if (!isPlainRecord(entry)) return entry;
      const widget = cloneWithoutPresentationNoise(
        entry,
        `/spec/widgets/${idx}`,
        'widget presentation field',
        repairs,
      );
      if (isPlainRecord(widget['props'])) {
        widget['props'] = cloneWithoutPresentationNoise(
          widget['props'],
          `/spec/widgets/${idx}/props`,
          'widget prop',
          repairs,
        );
      }
      if (isPlainRecord(widget['placement']) && widget['placement']['columnSpan'] !== undefined) {
        const placement = cloneSafeRecord(widget['placement']);
        const coerced = coerceInteger(placement['columnSpan']);
        if (coerced) {
          if (coerced.coerced) {
            repairs.push({
              code: 'coerced_numeric_value',
              path: `/spec/widgets/${idx}/placement/columnSpan`,
              detail: 'Coerced columnSpan to integer',
            });
          }
          const clamped = Math.max(1, Math.min(12, coerced.num));
          if (clamped !== coerced.num) {
            repairs.push({
              code: 'clamped_numeric_bound',
              path: `/spec/widgets/${idx}/placement/columnSpan`,
              detail: `Clamped columnSpan from ${coerced.num} to ${clamped}`,
            });
          }
          placement['columnSpan'] = clamped;
          widget['placement'] = placement;
        }
      }
      return widget;
    });
  }

  return spec;
}

/**
 * 在不放宽任何安全与资源策略的前提下，确定性地修复模型生成的 Surface 提案并执行完整校验。
 */
export function repairSurfaceProposal(
  input: unknown,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
): SurfaceRepairResult {
  if (typeof input === 'string' && input.length > SURFACE_AGENT_LIMITS.maxInputCharacters) {
    return {
      ok: false,
      issues: [{ code: 'limit_exceeded', path: '', message: 'Surface input is too large' }],
      repaired: false,
      repairs: [],
    };
  }

  const direct: SurfaceAgentResponseResult = parseSurfaceAgentResponse(input, catalog, policy);
  if (direct.ok) {
    return { ok: true, value: direct.value, repaired: false, repairs: [] };
  }

  const repairs: SurfaceRepairAction[] = [];
  let parsedCandidate: unknown = input;

  if (typeof input === 'string') {
    const cleaned = extractJsonText(input, repairs);
    try {
      parsedCandidate = JSON.parse(cleaned);
    } catch {
      return {
        ok: false,
        issues: direct.issues,
        repaired: repairs.length > 0,
        repairs,
      };
    }
  }

  if (!isPlainRecord(parsedCandidate) || !isJsonValue(parsedCandidate)) {
    return {
      ok: false,
      issues: direct.issues,
      repaired: repairs.length > 0,
      repairs,
    };
  }

  let envelope = cloneSafeRecord(parsedCandidate);

  if (
    envelope['action'] === undefined &&
    (typeof envelope['surfaceId'] === 'string' || Array.isArray(envelope['widgets']))
  ) {
    envelope = {
      schemaVersion: SURFACE_AGENT_RESPONSE_SCHEMA_VERSION,
      action: 'propose',
      spec: envelope,
    };
    repairs.push({
      code: 'wrapped_bare_surface_spec',
      path: '',
      detail: 'Wrapped bare SurfaceSpec in surface-agent/v2 propose envelope',
    });
  } else if (
    envelope['schemaVersion'] !== SURFACE_AGENT_SCHEMA_VERSION &&
    envelope['schemaVersion'] !== SURFACE_AGENT_RESPONSE_SCHEMA_VERSION
  ) {
    envelope['schemaVersion'] = SURFACE_AGENT_RESPONSE_SCHEMA_VERSION;
    repairs.push({
      code: 'normalized_schema_version',
      path: '/schemaVersion',
      detail: `Normalized envelope schemaVersion to "${SURFACE_AGENT_RESPONSE_SCHEMA_VERSION}"`,
    });
  }

  if (envelope['action'] === 'propose' && isPlainRecord(envelope['spec'])) {
    envelope['spec'] = normalizeSpecObject(envelope['spec'], catalog, policy, repairs);
  }

  const validated = parseSurfaceAgentResponse(envelope, catalog, policy);
  if (!validated.ok) {
    return {
      ok: false,
      issues: validated.issues,
      repaired: repairs.length > 0,
      repairs,
    };
  }

  return {
    ok: true,
    value: validated.value,
    repaired: repairs.length > 0,
    repairs,
  };
}
