/**
 * `@svadmin/devtools` 可选对等依赖动态桥接层。
 *
 * `@svadmin/devtools` 在 `package.json#peerDependenciesMeta` 中声明为 `optional: true`。
 * 当宿主已安装并构建 `@svadmin/devtools` 时优先调用其原生导出；当宿主未安装该可选依赖或构建产物尚未生成时，
 * 回退至同构纯函数报告与 `[SVADMIN_WRITEBACK_PATCH]` 生成器，确保 `@svadmin/mcp` 独立可运行。
 */

export interface DevtoolsDiagnosticFixLike {
  readonly kind?: string;
  readonly safe?: boolean;
  readonly input?: unknown;
}

export interface DevtoolsDiagnosticLike {
  readonly code?: string;
  readonly source?: string;
  readonly severity?: string;
  readonly message?: string;
  readonly fix?: DevtoolsDiagnosticFixLike;
}

export type FallbackResourcePatchAction =
  | 'updateField'
  | 'toggleColumnVisibility'
  | 'updateColumnTitle'
  | 'updatePageSize'
  | 'reorderColumns';

export interface FallbackResourcePatchInput {
  readonly resource: string;
  readonly action: FallbackResourcePatchAction;
  readonly field?: string;
  readonly column?: string;
  readonly targetComponent?: string;
  readonly value?: unknown;
}

function isModuleNotFoundError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  const code = (err as { readonly code?: unknown } | null)?.code;
  return (
    code === 'ERR_MODULE_NOT_FOUND' ||
    code === 'MODULE_NOT_FOUND' ||
    message.includes("Cannot find package '@svadmin/devtools'") ||
    message.includes("Cannot find module '@svadmin/devtools'")
  );
}

function buildFallbackSelfHealingReport(diagnostics: readonly DevtoolsDiagnosticLike[]): {
  readonly hasErrors: boolean;
  readonly errorCount: number;
  readonly warningCount: number;
  readonly diagnostics: readonly DevtoolsDiagnosticLike[];
  readonly agentPrompt: string;
} {
  const errors = diagnostics.filter((item) => (item.severity ?? 'error') === 'error');
  const warnings = diagnostics.filter((item) => item.severity === 'warning');
  const hasErrors = errors.length > 0;

  if (diagnostics.length === 0) {
    return {
      hasErrors: false,
      errorCount: 0,
      warningCount: 0,
      diagnostics: [],
      agentPrompt: 'No runtime errors or diagnostics captured.',
    };
  }

  const lines: string[] = [
    '[SVADMIN_SELF_HEALING_REPORT]',
    `Errors: ${errors.length}, Warnings: ${warnings.length}`,
  ];
  for (const diag of diagnostics) {
    const severity = (diag.severity ?? 'error').toUpperCase();
    const code = diag.code ?? 'runtime.unknown';
    const message = diag.message ?? 'Unknown diagnostic';
    lines.push(`- [${severity}] ${code}: ${message}`);
    if (diag.fix) {
      if (diag.fix.kind) {
        lines.push(`  Fix kind: ${diag.fix.kind}`);
      }
      if (diag.fix.input !== undefined) {
        lines.push(`  Context: ${JSON.stringify(diag.fix.input)}`);
      }
    }
  }

  return {
    hasErrors,
    errorCount: errors.length,
    warningCount: warnings.length,
    diagnostics,
    agentPrompt: lines.join('\n'),
  };
}

function buildFallbackResourcePatch(input: FallbackResourcePatchInput): {
  readonly success: boolean;
  readonly resource: string;
  readonly action: FallbackResourcePatchAction;
  readonly summary: string;
  readonly patch: Readonly<Record<string, unknown>>;
  readonly agentPrompt: string;
} {
  const col = input.column ?? input.field ?? 'unknown';
  let summary: string;

  switch (input.action) {
    case 'toggleColumnVisibility': {
      const hide = input.value === true || input.value === 'true' || input.value === 'hidden';
      summary = `${hide ? 'Hide' : 'Show'} column '${col}' in resource '${input.resource}'`;
      break;
    }
    case 'updateColumnTitle':
      summary = `Update column '${col}' title to '${String(input.value ?? '')}' in resource '${input.resource}'`;
      break;
    case 'updateField':
      summary = `Update field '${input.field ?? col}' in resource '${input.resource}'`;
      break;
    case 'updatePageSize':
      summary = `Update default pageSize to ${String(input.value ?? 10)} in resource '${input.resource}'`;
      break;
    case 'reorderColumns':
      summary = `Reorder columns in resource '${input.resource}'`;
      break;
  }

  const patch: Record<string, unknown> = {
    resource: input.resource,
    action: input.action,
    ...(input.field !== undefined ? { field: input.field } : {}),
    ...(input.column !== undefined ? { column: input.column } : {}),
    ...(input.targetComponent !== undefined ? { targetComponent: input.targetComponent } : {}),
    ...(input.value !== undefined ? { value: input.value } : {}),
  };

  const agentPrompt = [
    '[SVADMIN_WRITEBACK_PATCH]',
    `Summary: ${summary}`,
    `Target: data-svadmin-resource="${input.resource}"${input.targetComponent ? ` data-svadmin-component="${input.targetComponent}"` : ''}${input.field || input.column ? ` data-svadmin-field="${input.field ?? input.column}"` : ''}`,
    `Patch: ${JSON.stringify(patch)}`,
  ].join('\n');

  return {
    success: true,
    resource: input.resource,
    action: input.action,
    summary,
    patch,
    agentPrompt,
  };
}

export async function invokeBuildSelfHealingReport(
  diagnostics: readonly DevtoolsDiagnosticLike[],
): Promise<unknown> {
  try {
    const mod = await import('@svadmin/devtools');
    return mod.buildSelfHealingReport(
      diagnostics as Parameters<typeof mod.buildSelfHealingReport>[0],
    );
  } catch (err: unknown) {
    if (isModuleNotFoundError(err)) {
      return buildFallbackSelfHealingReport(diagnostics);
    }
    throw err;
  }
}

export async function invokeBuildResourcePatch(
  input: FallbackResourcePatchInput,
): Promise<unknown> {
  try {
    const mod = await import('@svadmin/devtools');
    return mod.buildResourcePatch(input as Parameters<typeof mod.buildResourcePatch>[0]);
  } catch (err: unknown) {
    if (isModuleNotFoundError(err)) {
      return buildFallbackResourcePatch(input);
    }
    throw err;
  }
}

export interface WritebackSemanticReviewBridgeInput {
  readonly file: string;
  readonly before: string;
  readonly after: string;
}

function tokenizeFallback(source: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < source.length) {
    const ch = source.charAt(i);
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < source.length && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      const start = i;
      i += 1;
      while (i < source.length) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      tokens.push(source.slice(start, i));
      continue;
    }
    if (/[A-Za-z0-9_$-]/.test(ch)) {
      const start = i;
      i += 1;
      while (i < source.length && /[A-Za-z0-9_$-]/.test(source.charAt(i))) i += 1;
      tokens.push(source.slice(start, i));
      continue;
    }
    tokens.push(ch);
    i += 1;
  }
  return tokens;
}

function buildFallbackWritebackSemanticReview(input: WritebackSemanticReviewBridgeInput) {
  const bTokens = tokenizeFallback(input.before);
  const aTokens = tokenizeFallback(input.after);
  let prefix = 0;
  while (prefix < bTokens.length && prefix < aTokens.length && bTokens[prefix] === aTokens[prefix]) prefix += 1;
  let suffix = 0;
  while (
    suffix < bTokens.length - prefix
    && suffix < aTokens.length - prefix
    && bTokens[bTokens.length - 1 - suffix] === aTokens[aTokens.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const removedTokens = Math.max(0, bTokens.length - prefix - suffix);
  const addedTokens = Math.max(0, aTokens.length - prefix - suffix);
  const formattingOnly = removedTokens === 0 && addedTokens === 0;
  const schemaChanges = ['ResourceDefinition', 'inferFromDatabaseColumns', 'inferFromJSONSchema', 'fields']
    .filter((tok) => input.before.includes(tok) !== input.after.includes(tok) || (input.after.includes(tok) && !formattingOnly));
  const slotAndGroundingChanges = [
    'AutoTable',
    'AutoForm',
    'SettingsFieldRow',
    'data-svadmin-component',
    'data-svadmin-resource',
    'data-svadmin-field',
  ].filter((tok) => input.before.includes(tok) !== input.after.includes(tok) || (input.after.includes(tok) && !formattingOnly));
  const escapeRegex = /@vibe-escape(?:\s*:\s*([^\r\n*]*))?/g;
  const beforeEscCount = (input.before.match(escapeRegex) ?? []).length;
  const afterMatches = [...input.after.matchAll(escapeRegex)];
  const escapeAnnotationsAdded = afterMatches.slice(beforeEscCount).map((m) => {
    const reason = (m[1] ?? '').replace(/-->\s*$/, '').trim();
    return { reason, validReason: reason.length > 0 };
  });
  const hasLevel4 = /\buse[A-Z][A-Za-z0-9_]*\b/.test(input.after) && !/\buse(?:Table|Form)\b/.test(input.after);
  const hasLevel3 = /\buse(?:Table|Form)\b/.test(input.after);
  const highestTier = hasLevel4
    ? 'level-4-hook'
    : hasLevel3
      ? 'level-3-headless'
      : slotAndGroundingChanges.length > 0
        ? 'level-2-slot'
        : 'level-1-schema';
  const unmanagedFetchDetected = !/(?:\/\/|\/\*|<!--)[^\n]*@vibe-escape\s*:\s*\S+/.test(input.after)
    && /\b(?:fetch\s*\(|axios\.)/.test(input.after);
  const safeFile = input.file.replaceAll('"', "'");
  const mermaidDiagram = [
    'flowchart LR',
    `  file["${safeFile}"] --> tier["${highestTier}"] --> gate["check:vibe-governance"]`,
  ].join('\n');
  return {
    formattingOnly,
    addedTokens,
    removedTokens,
    highestTier,
    schemaChanges,
    slotAndGroundingChanges,
    escapeAnnotationsAdded,
    unmanagedFetchDetected,
    mermaidDiagram,
  };
}

export async function reviewWritebackSemanticDiffBridge(
  input: WritebackSemanticReviewBridgeInput,
): Promise<unknown> {
  try {
    const mod = await import('@svadmin/devtools');
    if (typeof mod.analyzeWritebackSemanticDiff === 'function') {
      return mod.analyzeWritebackSemanticDiff(input.before, input.after, input.file);
    }
    return buildFallbackWritebackSemanticReview(input);
  } catch (err: unknown) {
    if (isModuleNotFoundError(err)) {
      return buildFallbackWritebackSemanticReview(input);
    }
    throw err;
  }
}
