/**
 * OpenUI Production Security, Data-Integrity Auditor, Stream Anti-Flicker Gate,
 * Bounded Autofix Loop, and User-Facing Revision Stack (`@svadmin/surface/openui`).
 */

import type { OpenUIActionInvocation, OpenUIActionSlotContract } from './openui-compact.js';
import { areChartDataRefsResolved } from './openui-lang-v1.js';
import {
  sanitizeOpenUIMarkdownUrls,
  sanitizeOpenUIUrl,
  type SanitizeMarkdownBeaconsOptions,
  type SanitizeOpenUIUrlOptions,
  type SanitizedMarkdownResult,
  type SanitizedOpenUIUrlResult,
} from './openui-markdown-sanitizer.js';
import { mergeOpenUIStatements } from './openui-multiturn.js';
import { sanitizeOpenUIProgramLines, type OpenUISanitizerIssue } from './openui-reliability.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type { JsonObject, SurfaceCatalog, SurfaceSpec } from './types.js';

export {
  sanitizeOpenUIMarkdownUrls,
  sanitizeOpenUIUrl,
  type SanitizeMarkdownBeaconsOptions,
  type SanitizeOpenUIUrlOptions,
  type SanitizedMarkdownResult,
  type SanitizedOpenUIUrlResult,
};

export interface RuntimeActionSlotPolicy extends OpenUIActionSlotContract {
  /** Optional allowlist of `@Run` target IDs permitted on this slot. */
  readonly allowedRunTargets?: readonly string[];
  /** Optional allowed origins when `@OpenUrl` is invoked from this slot. */
  readonly allowedUrlOrigins?: readonly string[];
}

/**
 * Runtime enforcement for restricted OpenUI action slots (closing OpenUI 1.0's prompt-only slot restriction gap).
 */
export function enforceRuntimeActionSlotAllowlist(
  slotName: string,
  policy: RuntimeActionSlotPolicy,
  steps: readonly OpenUIActionInvocation[],
): { readonly ok: true } | { readonly ok: false; readonly reason: string } {
  const allowedSet = new Set(policy.allowedActions);
  for (const step of steps) {
    if (!allowedSet.has(step.action)) {
      return {
        ok: false,
        reason: `Action "${step.action}" is denied at runtime by slot "${slotName}" (allowed: ${policy.allowedActions.join(', ')})`,
      };
    }
    if (step.action === '@Run' && policy.allowedRunTargets && policy.allowedRunTargets.length > 0) {
      const target = typeof step.args[0] === 'string' ? step.args[0].trim() : '';
      if (!policy.allowedRunTargets.includes(target)) {
        return {
          ok: false,
          reason: `@Run target "${target}" is not allowlisted on slot "${slotName}"`,
        };
      }
    }
    if (step.action === '@OpenUrl') {
      const rawUrl = typeof step.args[0] === 'string' ? step.args[0] : '';
      const urlCheck = sanitizeOpenUIUrl(rawUrl, {
        ...(policy.allowedUrlOrigins ? { allowedOrigins: policy.allowedUrlOrigins } : {}),
      });
      if (!urlCheck.ok) {
        return {
          ok: false,
          reason: `@OpenUrl blocked on slot "${slotName}": ${urlCheck.blockedReason ?? 'invalid_url'}`,
        };
      }
    }
  }
  return { ok: true };
}

export { areChartDataRefsResolved };

export interface DataIntegrityAuditOptions {
  /** Grounded source/tool records keyed by sourceId. */
  readonly sourceData: Readonly<Record<string, unknown>>;
  /** Optional `@` computed values evaluated on the client. */
  readonly computedValues?: Readonly<Record<string, unknown>>;
  /** Relative/absolute rounding tolerance when matching derived aggregates (default `0.02`). */
  readonly tolerance?: number;
}

export interface UngroundedNumericClaim {
  readonly widgetId: string;
  readonly propPath: string;
  readonly rawText: string;
  readonly claimedNumber: number;
}

export interface DataIntegrityAuditReport {
  readonly ok: boolean;
  readonly integrityScore: number;
  readonly totalClaims: number;
  readonly verifiedClaims: number;
  readonly ungroundedClaims: readonly UngroundedNumericClaim[];
}

function collectGroundedNumbers(
  sourceData: Readonly<Record<string, unknown>>,
  computedValues: Readonly<Record<string, unknown>> = {},
): number[] {
  const grounded = new Set<number>([0, 1, 100]);

  const visit = (val: unknown, depth: number): void => {
    if (depth > 8 || val === null || val === undefined) return;
    if (typeof val === 'number' && Number.isFinite(val)) {
      grounded.add(val);
      return;
    }
    if (typeof val === 'string') {
      const cleaned = val.replace(/[$,%\s,]/gu, '');
      if (/^-?\d+(?:\.\d+)?$/u.test(cleaned)) {
        const parsed = Number(cleaned);
        if (Number.isFinite(parsed)) grounded.add(parsed);
      }
      return;
    }
    if (Array.isArray(val)) {
      grounded.add(val.length);
      const numericCols = new Map<string, number[]>();
      for (const item of val) {
        visit(item, depth + 1);
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          for (const [k, cell] of Object.entries(item as Record<string, unknown>)) {
            if (typeof cell === 'number' && Number.isFinite(cell)) {
              const list = numericCols.get(k) ?? [];
              list.push(cell);
              numericCols.set(k, list);
            }
          }
        }
      }
      // Pre-compute standard column aggregates (sum, avg, min, max) so honest summaries pass!
      for (const nums of numericCols.values()) {
        if (nums.length === 0) continue;
        const sum = nums.reduce((a, b) => a + b, 0);
        const avg = sum / nums.length;
        grounded.add(sum);
        grounded.add(avg);
        grounded.add(avg * 100);
        grounded.add(Math.min(...nums));
        grounded.add(Math.max(...nums));
      }
      return;
    }
    if (typeof val === 'object') {
      for (const nested of Object.values(val as Record<string, unknown>)) {
        visit(nested, depth + 1);
      }
    }
  };

  visit(sourceData, 0);
  visit(computedValues, 0);
  return [...grounded];
}

const CLAIM_NUMBER_RE = /(?<![A-Za-z0-9_-])(?:\$|¥|€)?(-?\d{1,3}(?:,\d{3})+|-?\d+)(?:\.(\d+))?(%?)(?![A-Za-z0-9_-])/gu;
const DATE_OR_CODE_LIKE_RE = /\b20\d{2}-\d{2}(?:-\d{2})?\b|\bv\d+\.\d+(?:\.\d+)?\b/gu;

/**
 * Verifies every literal numerical claim displayed in KPI/callout/text props of an OpenUI `SurfaceSpec`
 * against recorded tool/source payloads and client `@` computed values (Vendo Genbench Data-Integrity gate).
 */
export function auditOpenUIDataIntegrity(
  spec: SurfaceSpec,
  options: DataIntegrityAuditOptions,
): DataIntegrityAuditReport {
  const tolerance = options.tolerance ?? 0.02;
  const grounded = collectGroundedNumbers(options.sourceData, options.computedValues);
  const isBacked = (n: number): boolean =>
    grounded.some((g) => Math.abs(g - n) <= Math.max(tolerance, Math.abs(g) * tolerance));

  const ungroundedClaims: UngroundedNumericClaim[] = [];
  let totalClaims = 0;
  let verifiedClaims = 0;

  const inspectText = (widgetId: string, propPath: string, text: string): void => {
    const scrubbed = text.replace(DATE_OR_CODE_LIKE_RE, ' ');
    for (const match of scrubbed.matchAll(CLAIM_NUMBER_RE)) {
      const intPart = (match[1] ?? '').replace(/,/gu, '');
      const decPart = match[2] ? `.${match[2]}` : '';
      const num = Number(`${intPart}${decPart}`);
      if (!Number.isFinite(num)) continue;
      totalClaims += 1;
      if (isBacked(num)) {
        verifiedClaims += 1;
      } else {
        ungroundedClaims.push({
          widgetId,
          propPath,
          rawText: match[0],
          claimedNumber: num,
        });
      }
    }
  };

  for (const widget of spec.widgets) {
    for (const [propKey, propVal] of Object.entries(widget.props)) {
      if (propKey === 'appearance' || propKey === 'id' || propKey === 'field' || propKey === 'valueField' || propKey === 'labelField') {
        continue;
      }
      if (typeof propVal === 'number' && Number.isFinite(propVal)) {
        totalClaims += 1;
        if (isBacked(propVal)) verifiedClaims += 1;
        else {
          ungroundedClaims.push({
            widgetId: widget.id,
            propPath: propKey,
            rawText: String(propVal),
            claimedNumber: propVal,
          });
        }
      } else if (typeof propVal === 'string') {
        inspectText(widget.id, propKey, propVal);
      }
    }
  }

  const integrityScore = totalClaims === 0 ? 1 : verifiedClaims / totalClaims;
  return {
    ok: ungroundedClaims.length === 0,
    integrityScore,
    totalClaims,
    verifiedClaims,
    ungroundedClaims,
  };
}

export interface BoundedAutofixOptions {
  readonly catalog: SurfaceCatalog;
  readonly validateProgram: (program: string) => readonly string[];
  readonly repairWithModel?: (brokenProgram: string, errors: readonly string[], attempt: number) => Promise<string>;
  /** Maximum model repair attempts after stream completes (clamped to `1..2`, default `2`). */
  readonly maxAttempts?: number;
}

export interface BoundedAutofixResult {
  readonly status: 'already_valid' | 'fixed_locally' | 'fixed_by_repair' | 'fix_failed';
  readonly program: string;
  readonly attemptsUsed: number;
  readonly localIssues: readonly OpenUISanitizerIssue[];
  readonly remainingErrors: readonly string[];
}

/**
 * Stream-end bounded Autofix loop: runs zero-cost local sanitizer first, and invokes
 * at most 1-2 bounded repair passes only when validation errors still remain at stream end.
 */
export async function runBoundedOpenUIAutofix(
  rawProgram: string,
  options: BoundedAutofixOptions,
): Promise<BoundedAutofixResult> {
  const initialErrors = options.validateProgram(rawProgram);
  if (initialErrors.length === 0) {
    return {
      status: 'already_valid',
      program: rawProgram,
      attemptsUsed: 0,
      localIssues: [],
      remainingErrors: [],
    };
  }

  const localSanitized = sanitizeOpenUIProgramLines(rawProgram, { catalog: options.catalog });
  const postLocalErrors = options.validateProgram(localSanitized.program);
  if (postLocalErrors.length === 0) {
    return {
      status: 'fixed_locally',
      program: localSanitized.program,
      attemptsUsed: 0,
      localIssues: localSanitized.issues,
      remainingErrors: [],
    };
  }

  if (!options.repairWithModel) {
    return {
      status: 'fix_failed',
      program: localSanitized.program,
      attemptsUsed: 0,
      localIssues: localSanitized.issues,
      remainingErrors: postLocalErrors,
    };
  }

  const cap = Math.max(1, Math.min(2, options.maxAttempts ?? 2));
  let workingProgram = localSanitized.program;
  let workingErrors = postLocalErrors;

  for (let attempt = 1; attempt <= cap; attempt += 1) {
    const candidate = await options.repairWithModel(workingProgram, workingErrors, attempt);
    const cleaned = sanitizeOpenUIProgramLines(candidate, { catalog: options.catalog }).program;
    const errs = options.validateProgram(cleaned);
    workingProgram = cleaned;
    workingErrors = errs;
    if (errs.length === 0) {
      return {
        status: 'fixed_by_repair',
        program: cleaned,
        attemptsUsed: attempt,
        localIssues: localSanitized.issues,
        remainingErrors: [],
      };
    }
  }

  return {
    status: 'fix_failed',
    program: workingProgram,
    attemptsUsed: cap,
    localIssues: localSanitized.issues,
    remainingErrors: workingErrors,
  };
}

export interface OpenUIRevisionEntry {
  readonly revision: number;
  readonly program: string;
  readonly timestampMs: number;
  readonly label: string;
  readonly addedIdentifiers: readonly string[];
  readonly updatedIdentifiers: readonly string[];
  readonly deletedIdentifiers: readonly string[];
  readonly savedParams: SurfaceParamValues;
  readonly savedFormDrafts: Readonly<Record<string, JsonObject>>;
}

export interface OpenUIRevisionStack {
  getCurrent(): OpenUIRevisionEntry | null;
  getHistory(): readonly OpenUIRevisionEntry[];
  canUndo(): boolean;
  commitFull(
    program: string,
    state?: { readonly label?: string; readonly params?: SurfaceParamValues; readonly formDrafts?: Readonly<Record<string, JsonObject>> },
  ): OpenUIRevisionEntry;
  commitDelta(
    deltaProgram: string,
    state?: { readonly label?: string; readonly params?: SurfaceParamValues; readonly formDrafts?: Readonly<Record<string, JsonObject>> },
  ): OpenUIRevisionEntry;
  rollbackTo(
    revision: number,
    options?: { readonly preserveCurrentDrafts?: boolean },
  ): OpenUIRevisionEntry | null;
}

/**
 * User-facing Artifact Revision Stack: tracks multi-turn OpenUI patches and allows 1-click
 * rollback to any earlier revision while optionally preserving user-entered `$params` & form drafts.
 */
export function createOpenUIRevisionStack(initialProgram?: string): OpenUIRevisionStack {
  const entries: OpenUIRevisionEntry[] = [];
  let activeIndex = -1;
  let nextRevisionNumber = 1;

  const stack: OpenUIRevisionStack = {
    getCurrent: () => (activeIndex >= 0 ? (entries[activeIndex] ?? null) : null),
    getHistory: () => [...entries],
    canUndo: () => activeIndex > 0,
    commitFull(program, state) {
      const trimmed = program.trim();
      const current = stack.getCurrent();
      if (current && current.program === trimmed) return current;
      if (activeIndex < entries.length - 1) {
        entries.splice(activeIndex + 1);
      }
      const entry: OpenUIRevisionEntry = {
        revision: nextRevisionNumber++,
        program: trimmed,
        timestampMs: Date.now(),
        label: state?.label ?? (entries.length === 0 ? 'Initial surface' : `Revision ${nextRevisionNumber - 1}`),
        addedIdentifiers: [],
        updatedIdentifiers: [],
        deletedIdentifiers: [],
        savedParams: { ...(current?.savedParams ?? {}), ...(state?.params ?? {}) },
        savedFormDrafts: { ...(current?.savedFormDrafts ?? {}), ...(state?.formDrafts ?? {}) },
      };
      entries.push(entry);
      activeIndex = entries.length - 1;
      return entry;
    },
    commitDelta(deltaProgram, state) {
      const current = stack.getCurrent();
      if (!current) {
        return stack.commitFull(deltaProgram, state);
      }
      const merged = mergeOpenUIStatements(current.program, deltaProgram);
      if (activeIndex < entries.length - 1) {
        entries.splice(activeIndex + 1);
      }
      const summaryParts: string[] = [];
      if (merged.addedIdentifiers.length > 0) summaryParts.push(`+${merged.addedIdentifiers.join(',')}`);
      if (merged.updatedIdentifiers.length > 0) summaryParts.push(`~${merged.updatedIdentifiers.join(',')}`);
      if (merged.deletedIdentifiers.length > 0) summaryParts.push(`-${merged.deletedIdentifiers.join(',')}`);

      const entry: OpenUIRevisionEntry = {
        revision: nextRevisionNumber++,
        program: merged.mergedProgram,
        timestampMs: Date.now(),
        label: state?.label ?? (summaryParts.join(' ') || `Patch r${nextRevisionNumber - 1}`),
        addedIdentifiers: merged.addedIdentifiers,
        updatedIdentifiers: merged.updatedIdentifiers,
        deletedIdentifiers: merged.deletedIdentifiers,
        savedParams: { ...current.savedParams, ...(state?.params ?? {}) },
        savedFormDrafts: { ...current.savedFormDrafts, ...(state?.formDrafts ?? {}) },
      };
      entries.push(entry);
      activeIndex = entries.length - 1;
      return entry;
    },
    rollbackTo(revision, options) {
      const targetIdx = entries.findIndex((e) => e.revision === revision);
      if (targetIdx < 0) return null;
      const current = stack.getCurrent();
      const target = entries[targetIdx];
      if (!target) return null;
      activeIndex = targetIdx;
      if (options?.preserveCurrentDrafts ?? true) {
        const hydrated: OpenUIRevisionEntry = {
          ...target,
          savedParams: { ...target.savedParams, ...(current?.savedParams ?? {}) },
          savedFormDrafts: { ...target.savedFormDrafts, ...(current?.savedFormDrafts ?? {}) },
        };
        entries[targetIdx] = hydrated;
        return hydrated;
      }
      return target;
    },
  };

  if (initialProgram && initialProgram.trim()) {
    stack.commitFull(initialProgram, { label: 'Initial surface' });
  }
  return stack;
}
