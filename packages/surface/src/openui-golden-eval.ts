/**
 * Horizon-15 `h15-8`: OpenUI Golden Stream Benchmark Evaluator.
 *
 * Replays golden OpenUI Lang programs chunk-by-chunk (default chunk sizes `[3, 17, 64]`),
 * measuring crash-free rate, time-to-first-component in chunks, sanitizer repairs, unknown
 * widget rate, and DSL vs equivalent JSON token compression ratio.
 */

import { createCompactOpenUISignatureManifest, OPENUI_CONSTRUCTOR_ALIASES } from './openui-compact.js';
import { OPENUI_CONTROL_MACROS } from './openui-controls.js';
import { normalizeArbitraryRootOpenUIProgram } from './openui-arbitrary-root.js';
import { sanitizeOpenUIProgramLines } from './openui-reliability.js';
import { createIncrementalOpenUISurfaceStream } from './openui-streaming.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { SurfaceCatalog, SurfacePolicy, SurfaceSpec } from './types.js';

const CHARS_PER_TOKEN = 4;

function estimateTokens(chars: number): number {
  return chars <= 0 ? 0 : Math.max(1, Math.ceil(chars / CHARS_PER_TOKEN));
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

export interface OpenUIGoldenCase {
  readonly id: string;
  readonly program: string;
  readonly description?: string;
  readonly expectedWidgetTypes?: readonly string[];
  readonly expectedWidgetCount?: number;
}

export interface OpenUIGoldenChunkReport {
  readonly chunkSize: number;
  readonly chunksPushed: number;
  readonly crashes: number;
  readonly firstPartialOrCompleteWidgetChunkIndex: number | null;
  readonly ttfcChunks: number | null;
  readonly renderedWidgets: number;
  readonly passed: boolean;
  readonly error?: string;
}

export interface OpenUIGoldenCaseReport {
  readonly id: string;
  readonly passed: boolean;
  readonly zeroCrash: boolean;
  readonly firstPartialOrCompleteWidgetChunkIndex: number | null;
  readonly ttfcChunks: number | null;
  readonly sanitizerRepairs: number;
  readonly unknownWidgets: number;
  readonly renderedWidgets: number;
  readonly tokenCompressionRatio: number;
  readonly chunkReports: readonly OpenUIGoldenChunkReport[];
  readonly diagnostics: readonly string[];
  readonly error?: string;
}

export interface OpenUIGoldenSuiteReport {
  readonly totalCases: number;
  readonly passedCases: number;
  readonly failedCases: number;
  readonly zeroCrashPassRate: number;
  readonly firstPartialOrCompleteWidgetChunkIndex: number | null;
  readonly avgTtfcChunks: number;
  readonly totalSanitizerRepairs: number;
  readonly unknownWidgetRate: number;
  readonly avgTokenCompressionRatio: number;
  readonly results: readonly OpenUIGoldenCaseReport[];
  readonly cases: readonly OpenUIGoldenCaseReport[];
}

export interface OpenUIGoldenSuiteOptions {
  readonly chunkSizes?: readonly number[];
  readonly catalog?: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
}

const BUILTIN_CALLEES: ReadonlySet<string> = new Set([
  'Surface', 'Source', 'Query', 'Mutation', 'Computed', 'Param', 'BindFilter', 'VisibleWhen',
  'OnSelect', 'BindAction', 'TriggerSlot', 'Delete', 'Literal',
]);

function countUnknownWidgets(
  program: string,
  catalog: SurfaceCatalog,
): { readonly unknown: number; readonly total: number } {
  let known: Set<string>;
  try {
    known = new Set(createCompactOpenUISignatureManifest(catalog).map((s) => s.openUiName));
  } catch {
    known = new Set();
  }
  let total = 0;
  const unknown = new Set<string>();
  const re = /^\s*[A-Za-z_][A-Za-z0-9_]*\s*=\s*([A-Z][A-Za-z0-9]*)\s*\(/gmu;
  let match: RegExpExecArray | null;
  while ((match = re.exec(program)) !== null) {
    const callee = match[1];
    if (!callee || BUILTIN_CALLEES.has(callee) || OPENUI_CONTROL_MACROS.has(callee)) continue;
    total += 1;
    const canonical = OPENUI_CONSTRUCTOR_ALIASES[callee] ?? callee;
    if (!known.has(callee) && !known.has(canonical)) unknown.add(callee);
  }
  return { unknown: unknown.size, total };
}

function compressionRatio(rawProgram: string, finalSpec: SurfaceSpec | null): number {
  const dslTokens = estimateTokens(rawProgram.length);
  if (dslTokens <= 0) return 1;
  if (!finalSpec) return 1;
  let jsonChars: number;
  try {
    jsonChars = JSON.stringify(finalSpec).length;
  } catch {
    jsonChars = rawProgram.length * 2;
  }
  const jsonTokens = estimateTokens(jsonChars);
  return round4(jsonTokens / dslTokens);
}

interface GoldenChunkRun {
  readonly report: OpenUIGoldenChunkReport;
  readonly finalSpec: SurfaceSpec | null;
}

function replayChunks(
  normalizedProgram: string,
  chunkSize: number,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
): GoldenChunkRun {
  const stream = createIncrementalOpenUISurfaceStream({
    catalog,
    policy,
    emitTelemetry: false,
  });
  let crashes = 0;
  let chunksPushed = 0;
  let firstChunkIndex: number | null = null;
  let lastError: string | undefined;
  let finalSpec: SurfaceSpec | null = null;

  for (let offset = 0; offset < normalizedProgram.length; offset += chunkSize) {
    const chunk = normalizedProgram.slice(offset, offset + chunkSize);
    chunksPushed += 1;
    const chunkIndex = chunksPushed;
    try {
      const snap = stream.push(chunk);
      if (
        firstChunkIndex === null
        && ((snap.spec !== null && snap.spec.widgets.length > 0) || snap.partialWidget !== null)
      ) {
        firstChunkIndex = chunkIndex;
      }
    } catch (err) {
      crashes += 1;
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  try {
    const finalSnap = stream.finish();
    finalSpec = finalSnap.spec;
    if (
      firstChunkIndex === null
      && ((finalSnap.spec !== null && finalSnap.spec.widgets.length > 0) || finalSnap.partialWidget !== null)
    ) {
      firstChunkIndex = chunksPushed;
    }
  } catch (err) {
    crashes += 1;
    lastError = err instanceof Error ? err.message : String(err);
  }

  const renderedWidgets = finalSpec?.widgets.length ?? 0;
  return {
    finalSpec,
    report: {
      chunkSize,
      chunksPushed,
      crashes,
      firstPartialOrCompleteWidgetChunkIndex: firstChunkIndex,
      ttfcChunks: firstChunkIndex,
      renderedWidgets,
      passed: crashes === 0 && renderedWidgets > 0,
      ...(lastError ? { error: lastError } : {}),
    },
  };
}

/**
 * Replays every golden program at each configured chunk size and aggregates streaming quality metrics.
 */
export function evaluateOpenUIGoldenSuite(
  cases: readonly OpenUIGoldenCase[],
  options: OpenUIGoldenSuiteOptions = {},
): OpenUIGoldenSuiteReport {
  const catalog = options.catalog ?? createRichSurfaceDefinitions();
  const policy = options.policy ?? { resources: {} };
  const requestedSizes = options.chunkSizes?.filter((size) => Number.isInteger(size) && size > 0) ?? [];
  const chunkSizes = requestedSizes.length > 0 ? [...new Set(requestedSizes)] : [3, 17, 64];

  const results: OpenUIGoldenCaseReport[] = [];
  let totalReplayRuns = 0;
  let zeroCrashRuns = 0;
  let totalSanitizerRepairs = 0;
  let totalUnknownWidgets = 0;
  let totalWidgetDeclarations = 0;
  const tokenRatios: number[] = [];
  const ttfcValues: number[] = [];
  const firstChunkIndices: number[] = [];

  for (const goldenCase of cases) {
    const diagnostics: string[] = [];
    const sanitized = sanitizeOpenUIProgramLines(goldenCase.program, { catalog });
    const sanitizerRepairs = sanitized.issues.length;
    totalSanitizerRepairs += sanitizerRepairs;
    if (sanitizerRepairs > 0) {
      for (const issue of sanitized.issues.slice(0, 5)) {
        diagnostics.push(`${issue.kind}: ${issue.detail}`);
      }
    }

    const unknownCounts = countUnknownWidgets(goldenCase.program, catalog);
    totalUnknownWidgets += unknownCounts.unknown;
    totalWidgetDeclarations += unknownCounts.total;
    if (unknownCounts.unknown > 0) {
      diagnostics.push(`unknown_widgets:${unknownCounts.unknown}`);
    }

    let normalizedProgram = goldenCase.program;
    try {
      normalizedProgram = normalizeArbitraryRootOpenUIProgram(goldenCase.program, { catalog });
    } catch (err) {
      diagnostics.push(`normalize_error:${err instanceof Error ? err.message : String(err)}`);
    }

    const chunkReports: OpenUIGoldenChunkReport[] = [];
    let finalSpec: SurfaceSpec | null = null;
    let caseFirstChunk: number | null = null;
    let caseTtfc: number | null = null;
    let allChunksPassed = true;

    for (const chunkSize of chunkSizes) {
      const run = replayChunks(normalizedProgram, chunkSize, catalog, policy);
      chunkReports.push(run.report);
      if (run.finalSpec) finalSpec = run.finalSpec;
      totalReplayRuns += 1;
      if (run.report.crashes === 0) zeroCrashRuns += 1;
      if (!run.report.passed) {
        allChunksPassed = false;
        if (run.report.error) diagnostics.push(`chunk_${chunkSize}:${run.report.error}`);
      }
      const firstIdx = run.report.firstPartialOrCompleteWidgetChunkIndex;
      if (firstIdx !== null) {
        firstChunkIndices.push(firstIdx);
        ttfcValues.push(firstIdx);
        if (caseFirstChunk === null || firstIdx < caseFirstChunk) caseFirstChunk = firstIdx;
        if (caseTtfc === null || firstIdx < caseTtfc) caseTtfc = firstIdx;
      }
    }

    const renderedWidgets = finalSpec?.widgets.length ?? 0;
    const actualTypes = new Set((finalSpec?.widgets ?? []).map((widget) => widget.type));
    if (goldenCase.expectedWidgetCount !== undefined && renderedWidgets !== goldenCase.expectedWidgetCount) {
      allChunksPassed = false;
      diagnostics.push(`expected_widget_count:${goldenCase.expectedWidgetCount},got:${renderedWidgets}`);
    }
    for (const expectedType of goldenCase.expectedWidgetTypes ?? []) {
      if (!actualTypes.has(expectedType)) {
        allChunksPassed = false;
        diagnostics.push(`missing_widget_type:${expectedType}`);
      }
    }

    const ratio = compressionRatio(goldenCase.program, finalSpec);
    tokenRatios.push(ratio);
    const zeroCrash = chunkReports.every((report) => report.crashes === 0);
    const passed = allChunksPassed && zeroCrash && renderedWidgets > 0;
    if (!passed && diagnostics.length === 0) diagnostics.push('no_renderable_widgets');

    const failureError = diagnostics.find((entry) => entry.includes('error') || entry.includes(':'));

    results.push({
      id: goldenCase.id,
      passed,
      zeroCrash,
      firstPartialOrCompleteWidgetChunkIndex: caseFirstChunk,
      ttfcChunks: caseTtfc,
      sanitizerRepairs,
      unknownWidgets: unknownCounts.unknown,
      renderedWidgets,
      tokenCompressionRatio: ratio,
      chunkReports,
      diagnostics,
      ...(failureError ? { error: failureError } : {}),
    });
  }

  const passedCases = results.filter((entry) => entry.passed).length;
  const failedCases = results.length - passedCases;
  const avgTtfcChunks = ttfcValues.length > 0
    ? round4(ttfcValues.reduce((sum, value) => sum + value, 0) / ttfcValues.length)
    : 0;
  const avgTokenCompressionRatio = tokenRatios.length > 0
    ? round4(tokenRatios.reduce((sum, value) => sum + value, 0) / tokenRatios.length)
    : 1;
  const unknownWidgetRate = totalWidgetDeclarations > 0
    ? round4(totalUnknownWidgets / totalWidgetDeclarations)
    : 0;
  const zeroCrashPassRate = totalReplayRuns > 0
    ? round4(zeroCrashRuns / totalReplayRuns)
    : 0;

  return {
    totalCases: results.length,
    passedCases,
    failedCases,
    zeroCrashPassRate,
    firstPartialOrCompleteWidgetChunkIndex: firstChunkIndices.length > 0 ? Math.min(...firstChunkIndices) : null,
    avgTtfcChunks,
    totalSanitizerRepairs,
    unknownWidgetRate,
    avgTokenCompressionRatio,
    results,
    cases: results,
  };
}
