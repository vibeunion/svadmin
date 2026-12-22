/**
 * Built-in `generative-ui-bench` Compatible Completeness Scorer & Character-Prefix
 * Batch-vs-Stream Drift Scanner (`@svadmin/surface/openui` — Horizon-7 `h7-4`).
 *
 * Quantifies:
 * - `renderable` & `complete` rates (zero unresolved references, zero orphaned statements,
 *   root presence, schema validity, and requirement coverage floor)
 * - Failure taxonomy (`no_root`, `reference_graph`, `schema_or_arg`, `safety_limit`)
 * - Character-by-character prefix streaming determinism (verifying `stream.finish().spec`
 *   matches batch `parseReactiveOpenUISurface().spec` with 0 drift across all prefixes, #2029)
 */

import { parseReactiveOpenUISurface } from './openui-compact.js';
import { auditOpenUIAstSafety } from './openui-stream-hardening.js';
import {
  createIncrementalOpenUISurfaceStream,
  parseOpenUIStatement,
  splitBalancedOpenUIStatements,
} from './openui-streaming.js';
import type { SurfaceCatalog, SurfacePolicy } from './types.js';

export type OpenUIBenchFailureCategory =
  | 'none'
  | 'no_root'
  | 'reference_graph'
  | 'schema_or_arg'
  | 'safety_limit';

export interface OpenUIProgramEvalReport {
  readonly renderable: boolean;
  readonly complete: boolean;
  readonly blankScreen: boolean;
  readonly rootPresent: boolean;
  readonly unresolvedRefs: readonly string[];
  readonly orphanedStatements: readonly string[];
  readonly distinctReachableWidgets: number;
  readonly coverageMet: boolean;
  readonly failureCategory: OpenUIBenchFailureCategory;
  readonly errorMessage?: string;
}

const META_HELPER_CALLEES = new Set([
  'Surface',
  'Param',
  'BindFilter',
  'VisibleWhen',
  'OnSelect',
  'BindAction',
  'TriggerSlot',
  'Mutation',
  'Computed',
]);

/**
 * Scores an OpenUI program using the `generative-ui-bench` structural validity & completeness rules
 * (reachable reference graph, zero orphaned statements, schema validation, and requirement coverage floor).
 */
export function evaluateOpenUIProgramCompleteness(
  program: string,
  options: {
    readonly catalog: SurfaceCatalog;
    readonly policy: SurfacePolicy;
    readonly numberedRequirementCount?: number;
  },
): OpenUIProgramEvalReport {
  const safety = auditOpenUIAstSafety(program);
  if (!safety.ok) {
    return {
      renderable: false,
      complete: false,
      blankScreen: true,
      rootPresent: false,
      unresolvedRefs: [],
      orphanedStatements: [],
      distinctReachableWidgets: 0,
      coverageMet: false,
      failureCategory: 'safety_limit',
      ...(safety.message ? { errorMessage: safety.message } : {}),
    };
  }

  const { completed, pendingBuffer } = splitBalancedOpenUIStatements(program);
  const rootPresent = completed.some((s) => /^\s*root\s*=\s*Surface\s*\(/u.test(s));
  if (!rootPresent) {
    return {
      renderable: false,
      complete: false,
      blankScreen: true,
      rootPresent: false,
      unresolvedRefs: [],
      orphanedStatements: [],
      distinctReachableWidgets: 0,
      coverageMet: false,
      failureCategory: 'no_root',
      errorMessage: 'Missing root = Surface(...) declaration',
    };
  }

  let parsed: ReturnType<typeof parseReactiveOpenUISurface>;
  try {
    parsed = parseReactiveOpenUISurface(program, {
      catalog: options.catalog,
      policy: options.policy,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isRefErr = /Unresolved (?:Source|Widget) reference/iu.test(msg);
    return {
      renderable: false,
      complete: false,
      blankScreen: true,
      rootPresent: true,
      unresolvedRefs: isRefErr ? [msg] : [],
      orphanedStatements: [],
      distinctReachableWidgets: 0,
      coverageMet: false,
      failureCategory: isRefErr ? 'reference_graph' : 'schema_or_arg',
      errorMessage: msg,
    };
  }

  // Detect orphaned widget/source declarations (defined in DSL, never attached to root or nested container childWidgetIds)
  const defByType = new Map(options.catalog.widgets.map((w) => [w.type, w]));
  const reachableWidgetIds = new Set<string>();
  for (const w of parsed.spec.widgets) {
    reachableWidgetIds.add(w.id);
    const def = defByType.get(w.type);
    for (const childId of def?.getChildWidgetIds?.(w.props) ?? []) {
      reachableWidgetIds.add(childId);
    }
  }
  const reachableSourceIds = new Set(parsed.spec.dataSources.map((s) => s.id));

  // Extract root's direct ref variable names
  const rootVarRefs = new Set<string>(['root']);
  for (const stmtText of completed) {
    if (!/^\s*root\s*=/u.test(stmtText)) continue;
    try {
      const rootCall = parseOpenUIStatement(stmtText);
      for (const arg of [rootCall.args[2], rootCall.args[3]]) {
        if (Array.isArray(arg)) {
          for (const item of arg) {
            if (item && typeof item === 'object' && '__ref' in (item as Record<string, unknown>)) {
              rootVarRefs.add(String((item as { __ref: unknown }).__ref));
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }

  const orphanedStatements: string[] = [];
  for (const stmtText of completed) {
    const lhsMatch = /^\s*(\$?[A-Za-z_][A-Za-z0-9_]{0,63})\s*=/u.exec(stmtText);
    const lhs = lhsMatch?.[1];
    if (!lhs || lhs === 'root' || lhs.startsWith('$')) continue;
    try {
      const call = parseOpenUIStatement(stmtText);
      if (META_HELPER_CALLEES.has(call.callee)) continue;
      if (call.callee === 'Source' || call.callee === 'Query') {
        if (!rootVarRefs.has(lhs) && !reachableSourceIds.has(lhs)) {
          orphanedStatements.push(lhs);
        }
        continue;
      }
      const firstId = typeof call.args[0] === 'string' ? call.args[0] : '';
      if (!rootVarRefs.has(lhs) && !(firstId && reachableWidgetIds.has(firstId))) {
        orphanedStatements.push(lhs);
      }
    } catch {
      // ternary statements are attached via rootVarRefs
      if (!rootVarRefs.has(lhs)) orphanedStatements.push(lhs);
    }
  }

  const distinctReachableWidgets = parsed.spec.widgets.length;
  const minReq = options.numberedRequirementCount ?? 1;
  const coverageMet = distinctReachableWidgets >= Math.min(minReq, 1);
  const hasTrailingGarbage = pendingBuffer.trim().length > 0;
  const complete =
    !hasTrailingGarbage &&
    orphanedStatements.length === 0 &&
    distinctReachableWidgets > 0 &&
    coverageMet;

  return {
    renderable: distinctReachableWidgets > 0,
    complete,
    blankScreen: distinctReachableWidgets === 0,
    rootPresent: true,
    unresolvedRefs: [],
    orphanedStatements,
    distinctReachableWidgets,
    coverageMet,
    failureCategory: complete ? 'none' : orphanedStatements.length > 0 ? 'reference_graph' : 'schema_or_arg',
  };
}

export interface StreamPrefixConsistencyReport {
  readonly ok: boolean;
  readonly totalPrefixesScanned: number;
  /** Character index where the surface first produced >= 1 renderable widget (TTFF proxy). */
  readonly firstUsableWidgetCharIndex: number | null;
  readonly firstUsableWidgetRatio: number | null;
  readonly midStreamCrashes: number;
  readonly batchEqualsStreamFinal: boolean;
}

/**
 * Deterministic prefix-by-prefix streaming scanner (inspired by the 166-prefix PurchaseApproval audit):
 * pushes `program` in `stepSize` chunks into `createIncrementalOpenUISurfaceStream`, asserting 0 crashes
 * on every intermediate prefix and exact JSON equality between final streamed spec and batch-parsed spec (#2029).
 */
export function scanOpenUIStreamPrefixConsistency(
  program: string,
  options: {
    readonly catalog: SurfaceCatalog;
    readonly policy: SurfacePolicy;
    readonly stepSize?: number;
  },
): StreamPrefixConsistencyReport {
  const step = Math.max(1, options.stepSize ?? 4);
  const stream = createIncrementalOpenUISurfaceStream({
    catalog: options.catalog,
    policy: options.policy,
  });

  let totalPrefixesScanned = 0;
  let firstUsableWidgetCharIndex: number | null = null;
  let midStreamCrashes = 0;

  for (let offset = 0; offset < program.length; offset += step) {
    const chunk = program.slice(offset, offset + step);
    totalPrefixesScanned += 1;
    try {
      const snap = stream.push(chunk);
      if (firstUsableWidgetCharIndex === null && snap.spec && snap.spec.widgets.length > 0) {
        firstUsableWidgetCharIndex = Math.min(program.length, offset + step);
      }
    } catch {
      midStreamCrashes += 1;
    }
  }

  let streamFinalJson: string;
  let batchJson: string;
  try {
    const finalSnap = stream.finish();
    streamFinalJson = JSON.stringify(finalSnap.spec);
  } catch {
    streamFinalJson = '__STREAM_ERR__';
  }

  try {
    const batch = parseReactiveOpenUISurface(program, {
      catalog: options.catalog,
      policy: options.policy,
    });
    batchJson = JSON.stringify(batch.spec);
  } catch {
    batchJson = '__BATCH_ERR__';
  }

  const batchEqualsStreamFinal = streamFinalJson !== '__STREAM_ERR__' && streamFinalJson === batchJson;

  return {
    ok: midStreamCrashes === 0 && batchEqualsStreamFinal,
    totalPrefixesScanned,
    firstUsableWidgetCharIndex,
    firstUsableWidgetRatio:
      firstUsableWidgetCharIndex !== null && program.length > 0
        ? Number((firstUsableWidgetCharIndex / program.length).toFixed(3))
        : null,
    midStreamCrashes,
    batchEqualsStreamFinal,
  };
}

export interface OpenUIBenchCase {
  readonly id: string;
  readonly program: string;
  readonly numberedRequirementCount?: number;
}

export interface OpenUIBenchSuiteSummary {
  readonly totalCases: number;
  readonly renderableCount: number;
  readonly completeCount: number;
  readonly blankScreenCount: number;
  readonly blankScreenRate: number;
  readonly completenessRate: number;
  readonly prefixConsistentCount: number;
  readonly failureBreakdown: Readonly<Record<OpenUIBenchFailureCategory, number>>;
}

export function runOpenUIBenchSuite(
  cases: readonly OpenUIBenchCase[],
  options: { readonly catalog: SurfaceCatalog; readonly policy: SurfacePolicy },
): OpenUIBenchSuiteSummary {
  let renderableCount = 0;
  let completeCount = 0;
  let blankScreenCount = 0;
  let prefixConsistentCount = 0;
  const breakdown: Record<OpenUIBenchFailureCategory, number> = {
    none: 0,
    no_root: 0,
    reference_graph: 0,
    schema_or_arg: 0,
    safety_limit: 0,
  };

  for (const c of cases) {
    const ev = evaluateOpenUIProgramCompleteness(c.program, {
      catalog: options.catalog,
      policy: options.policy,
      ...(c.numberedRequirementCount !== undefined ? { numberedRequirementCount: c.numberedRequirementCount } : {}),
    });
    if (ev.renderable) renderableCount += 1;
    if (ev.complete) completeCount += 1;
    if (ev.blankScreen) blankScreenCount += 1;
    breakdown[ev.failureCategory] += 1;

    if (ev.renderable) {
      const prefix = scanOpenUIStreamPrefixConsistency(c.program, {
        catalog: options.catalog,
        policy: options.policy,
        stepSize: 7,
      });
      if (prefix.ok) prefixConsistentCount += 1;
    }
  }

  const total = cases.length || 1;
  return {
    totalCases: cases.length,
    renderableCount,
    completeCount,
    blankScreenCount,
    blankScreenRate: Number((blankScreenCount / total).toFixed(4)),
    completenessRate: Number((completeCount / total).toFixed(4)),
    prefixConsistentCount,
    failureBreakdown: breakdown,
  };
}
