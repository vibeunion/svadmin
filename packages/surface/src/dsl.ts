import {
  SURFACE_AGENT_LIMITS,
  SURFACE_AGENT_RESPONSE_SCHEMA_VERSION,
  createSurfaceCatalogManifest,
} from './agent-contract.js';
import type { SurfaceAgentCannotFulfill, SurfaceAgentMessage } from './agent.js';
import {
  DSL_FORBIDDEN_KEYS,
  DSL_IDENTIFIER_RE,
  SURFACE_DSL_FENCE_TAG,
  SURFACE_DSL_LIMITS,
  SURFACE_DSL_VERSION,
  SurfaceDslError,
  buildSurfaceDslCallMap,
  isDslRefToken,
  isValidDslBinding,
  isValidDslDataSource,
  isValidDslGridSpan,
  parseDslStatementTokens,
  type SurfaceDslErrorCode,
} from './dsl-lexer.js';
import { isJsonValue } from './json.js';
import {
  SURFACE_LIMITS,
  SURFACE_SCHEMA_VERSION,
  type JsonObject,
  type SurfaceBinding,
  type SurfaceCatalog,
  type SurfaceDataSource,
  type SurfaceGridSpan,
  type SurfacePolicy,
  type SurfaceSpec,
  type SurfaceValidationIssue,
  type SurfaceWidget,
} from './types.js';
import { validateSurfaceSpec } from './validation.js';

export {
  SURFACE_DSL_VERSION,
  SURFACE_DSL_FENCE_TAG,
  SURFACE_DSL_LIMITS,
  SurfaceDslError,
  buildSurfaceDslCallMap,
};
export type { SurfaceDslErrorCode };

export interface SurfacePendingWidget {
  /** 前向引用标识符或已声明组件的稳定 ID。 */
  readonly id: string;
  /** 在根 Surface widgets 数组中的声明顺序下标。 */
  readonly slotIndex: number;
  /** 若组件声明已到达但等待数据源，保留其栅格跨度；未到达时为 undefined。 */
  readonly columnSpan?: SurfaceGridSpan;
  /** 若组件因所绑定的数据源尚未流式到达而暂缓挂载，记录等待的 sourceId。 */
  readonly waitingForSourceId?: string;
}

export type SurfaceDslStreamStepResult =
  | {
    readonly ok: true;
    readonly complete: boolean;
    readonly action: 'propose';
    readonly preview: SurfaceSpec | null;
    readonly pendingWidgets: readonly SurfacePendingWidget[];
    readonly unresolvedSources: readonly string[];
  }
  | {
    readonly ok: true;
    readonly complete: true;
    readonly action: 'cannot-fulfill';
    readonly response: SurfaceAgentCannotFulfill;
    readonly preview: null;
    readonly pendingWidgets: readonly [];
    readonly unresolvedSources: readonly [];
  }
  | {
    readonly ok: false;
    readonly preview: null;
    readonly pendingWidgets: readonly [];
    readonly error: {
      readonly code: SurfaceDslErrorCode;
      readonly message: string;
      readonly issues: readonly SurfaceValidationIssue[];
    };
  };

export type SurfaceDslTextSegment =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'surface-dsl'; readonly dsl: string; readonly complete: boolean };

interface RootSurfaceDecl {
  readonly surfaceId: string;
  readonly title: string;
  readonly sourceRefs: readonly string[];
  readonly widgetRefs: readonly string[];
  readonly gap?: 'sm' | 'md' | 'lg';
}

const CANNOT_FULFILL_REASONS = new Set<SurfaceAgentCannotFulfill['reason']>([
  'unsupported_request',
  'insufficient_permissions',
  'insufficient_context',
]);

function toValidationIssues(error: unknown): readonly SurfaceValidationIssue[] {
  if (error instanceof SurfaceDslError && error.issues && error.issues.length > 0) {
    return error.issues;
  }
  const code = error instanceof SurfaceDslError && error.code === 'limit' ? 'limit_exceeded' : 'invalid_json';
  const message = error instanceof Error ? error.message : 'Invalid Surface DSL stream';
  return [{ code, path: '', message }];
}

function stripOptionalDslFence(text: string): string {
  const trimmed = text.trim();
  const match = /^```(?:surface-dsl)?\s*([\s\S]*?)```$/iu.exec(trimmed);
  return match?.[1] ? match[1].trim() : trimmed;
}

export interface CreateSurfaceDslStreamOptions {
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
}

export interface SurfaceDslStream {
  push(chunk: string): SurfaceDslStreamStepResult;
  finish(): SurfaceDslStreamStepResult;
}

export function createSurfaceDslStream(options: CreateSurfaceDslStreamOptions): SurfaceDslStream {
  const { catalog, policy } = options;
  const callToWidgetType = buildSurfaceDslCallMap(catalog);
  const allowedCalls = new Set<string>(['Surface', 'Source', 'CannotFulfill', ...callToWidgetType.keys()]);

  const declaredNames = new Set<string>();
  const sourcesByRef = new Map<string, SurfaceDataSource>();
  const widgetsByRef = new Map<string, SurfaceWidget>();
  let rootDecl: RootSurfaceDecl | undefined;
  let cannotFulfillDecl: SurfaceAgentCannotFulfill | undefined;

  let pendingBuffer = '';
  let totalCharacters = 0;
  const delimiterStack: string[] = [];
  let inString = false;
  let escaped = false;
  let closed = false;
  let terminalFailure: Extract<SurfaceDslStreamStepResult, { ok: false }> | undefined;
  let latestStep: SurfaceDslStreamStepResult = {
    ok: true,
    complete: false,
    action: 'propose',
    preview: null,
    pendingWidgets: [],
    unresolvedSources: [],
  };

  function fail(error: unknown): Extract<SurfaceDslStreamStepResult, { ok: false }> {
    const code: SurfaceDslErrorCode = error instanceof SurfaceDslError ? error.code : 'syntax';
    const message = error instanceof Error ? error.message : 'Surface DSL parsing failed';
    terminalFailure = {
      ok: false,
      preview: null,
      pendingWidgets: [],
      error: { code, message, issues: toValidationIssues(error) },
    };
    pendingBuffer = '';
    return terminalFailure;
  }

  function registerStatement(rawLine: string): boolean {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//') || /^```/u.test(trimmed)) return false;

    const stmt = parseDslStatementTokens(trimmed, allowedCalls);
    if (declaredNames.has(stmt.name)) {
      throw new SurfaceDslError('syntax', `Duplicate Surface DSL declaration "${stmt.name}"`);
    }
    declaredNames.add(stmt.name);
    if (declaredNames.size > SURFACE_DSL_LIMITS.maxStatements) {
      throw new SurfaceDslError('limit', 'Surface DSL statement count exceeds limit');
    }

    if (stmt.callName === 'CannotFulfill') {
      if (declaredNames.size > 1) {
        throw new SurfaceDslError('unsupported', 'CannotFulfill cannot be combined with other declarations');
      }
      const [reason, message] = stmt.args;
      if (
        stmt.args.length !== 2 ||
        typeof reason !== 'string' ||
        !CANNOT_FULFILL_REASONS.has(reason as SurfaceAgentCannotFulfill['reason']) ||
        typeof message !== 'string' ||
        message.trim().length === 0 ||
        message.length > 480
      ) {
        throw new SurfaceDslError('syntax', 'CannotFulfill requires (validReason, nonEmptyMessage)');
      }
      cannotFulfillDecl = {
        schemaVersion: SURFACE_AGENT_RESPONSE_SCHEMA_VERSION,
        action: 'cannot-fulfill',
        reason: reason as SurfaceAgentCannotFulfill['reason'],
        message,
      };
      return true;
    }

    if (cannotFulfillDecl) {
      throw new SurfaceDslError('unsupported', 'Additional declarations are not allowed after CannotFulfill');
    }

    if (stmt.callName === 'Surface') {
      if (stmt.args.length < 4 || stmt.args.length > 5) {
        throw new SurfaceDslError('syntax', 'Surface requires (surfaceId, title, sources, widgets[, gap])');
      }
      const [surfaceId, title, sourceList, widgetList, gap] = stmt.args;
      if (typeof surfaceId !== 'string' || typeof title !== 'string') {
        throw new SurfaceDslError('syntax', 'Surface surfaceId and title must be strings');
      }
      if (!Array.isArray(sourceList) || !sourceList.every(isDslRefToken)) {
        throw new SurfaceDslError('syntax', 'Surface sources must be an array of Source identifiers');
      }
      if (!Array.isArray(widgetList) || !widgetList.every(isDslRefToken)) {
        throw new SurfaceDslError('syntax', 'Surface widgets must be an array of Widget identifiers');
      }
      if (gap !== undefined && gap !== null && gap !== 'sm' && gap !== 'md' && gap !== 'lg') {
        throw new SurfaceDslError('syntax', 'Surface gap must be "sm", "md", or "lg"');
      }
      const sourceRefs = sourceList.map((item) => item.name);
      const widgetRefs = widgetList.map((item) => item.name);
      const uniqueRefs = new Set([...sourceRefs, ...widgetRefs]);
      if (uniqueRefs.size !== sourceRefs.length + widgetRefs.length) {
        throw new SurfaceDslError('syntax', 'Each Source and Widget identifier may be referenced only once in Surface');
      }
      rootDecl = { surfaceId, title, sourceRefs, widgetRefs, ...(typeof gap === 'string' ? { gap } : {}) };
      return true;
    }

    if (stmt.callName === 'Source') {
      if (stmt.args.length !== 1 || !isValidDslDataSource(stmt.args[0])) {
        throw new SurfaceDslError('syntax', `Invalid Source declaration "${stmt.name}"`);
      }
      sourcesByRef.set(stmt.name, stmt.args[0]);
      return true;
    }

    const widgetType = callToWidgetType.get(stmt.callName);
    if (!widgetType) throw new SurfaceDslError('unsupported', `Unknown widget call "${stmt.callName}"`);
    if (stmt.args.length < 2 || stmt.args.length > 4) {
      throw new SurfaceDslError('syntax', `${stmt.callName} requires (id, props[, bindingOrNull, columnSpan])`);
    }
    const [id, props, bindingArg, spanArg] = stmt.args;
    if (typeof id !== 'string' || !props || typeof props !== 'object' || Array.isArray(props) || !isJsonValue(props)) {
      throw new SurfaceDslError('syntax', `${stmt.callName} requires string id and JSON object props`);
    }
    let binding: SurfaceBinding | undefined;
    if (bindingArg !== undefined && bindingArg !== null) {
      if (!isValidDslBinding(bindingArg)) {
        throw new SurfaceDslError('syntax', `${stmt.callName} binding must be { "sourceId": "...", "pointer"?: "..." } or null`);
      }
      binding = bindingArg;
    }
    let columnSpan: SurfaceGridSpan | undefined;
    if (spanArg !== undefined && spanArg !== null) {
      if (!isValidDslGridSpan(spanArg)) {
        throw new SurfaceDslError('syntax', `${stmt.callName} columnSpan must be an integer between 1 and 12`);
      }
      columnSpan = spanArg;
    }
    widgetsByRef.set(stmt.name, {
      id,
      type: widgetType,
      props: props as JsonObject,
      ...(binding === undefined ? {} : { binding }),
      ...(columnSpan === undefined ? {} : { placement: { columnSpan } }),
    });
    return true;
  }

  function materialize(final: boolean): SurfaceDslStreamStepResult {
    if (cannotFulfillDecl) {
      return {
        ok: true,
        complete: true,
        action: 'cannot-fulfill',
        response: cannotFulfillDecl,
        preview: null,
        pendingWidgets: [],
        unresolvedSources: [],
      };
    }

    if (!rootDecl) {
      if (final) throw new SurfaceDslError('syntax', 'A root = Surface(...) declaration is required');
      return { ok: true, complete: false, action: 'propose', preview: null, pendingWidgets: [], unresolvedSources: [] };
    }

    const unresolvedSources: string[] = [];
    const resolvedSources: SurfaceDataSource[] = [];
    for (const sourceRef of rootDecl.sourceRefs) {
      const source = sourcesByRef.get(sourceRef);
      if (!source) unresolvedSources.push(sourceRef);
      else resolvedSources.push(source);
    }

    const resolvedSourceIds = new Set(resolvedSources.map((source) => source.id));
    const resolvedWidgets: SurfaceWidget[] = [];
    const pendingWidgets: SurfacePendingWidget[] = [];

    rootDecl.widgetRefs.forEach((widgetRef, slotIndex) => {
      const widget = widgetsByRef.get(widgetRef);
      if (!widget) {
        pendingWidgets.push({ id: widgetRef, slotIndex });
        return;
      }
      if (!final && widget.binding && !resolvedSourceIds.has(widget.binding.sourceId)) {
        pendingWidgets.push({
          id: widget.id,
          slotIndex,
          ...(widget.placement?.columnSpan === undefined ? {} : { columnSpan: widget.placement.columnSpan }),
          waitingForSourceId: widget.binding.sourceId,
        });
        return;
      }
      resolvedWidgets.push(widget);
    });

    if (final) {
      if (unresolvedSources.length > 0 || pendingWidgets.length > 0) {
        const missing = [...unresolvedSources, ...pendingWidgets.map((item) => item.id)];
        throw new SurfaceDslError('syntax', `Unresolved Surface DSL references: ${missing.join(', ')}`);
      }
      const referencedNames = new Set<string>(['root', ...rootDecl.sourceRefs, ...rootDecl.widgetRefs]);
      const orphaned = [...declaredNames].filter((name) => !referencedNames.has(name));
      if (orphaned.length > 0) {
        throw new SurfaceDslError('syntax', `Orphaned Surface DSL declarations: ${orphaned.join(', ')}`);
      }
    }

    const candidateSpec: SurfaceSpec = {
      schemaVersion: SURFACE_SCHEMA_VERSION,
      catalogVersion: catalog.version,
      surfaceId: rootDecl.surfaceId,
      title: rootDecl.title,
      layout: { type: 'grid', columns: 12, ...(rootDecl.gap === undefined ? {} : { gap: rootDecl.gap }) },
      dataSources: resolvedSources,
      widgets: resolvedWidgets,
    };

    const validated = validateSurfaceSpec(candidateSpec, catalog, policy);
    if (!validated.ok) {
      throw new SurfaceDslError(
        'invalid_surface',
        validated.issues.map((issue) => `${issue.code}:${issue.path || '/'}`).join(', '),
        validated.issues,
      );
    }

    return {
      ok: true,
      complete: final,
      action: 'propose',
      preview: validated.value,
      pendingWidgets: final ? [] : pendingWidgets,
      unresolvedSources: final ? [] : unresolvedSources,
    };
  }

  function consumeChunk(chunk: string): boolean {
    let emitted = false;
    for (const char of chunk) {
      if (!inString && delimiterStack.length === 0 && (char === '\n' || char === ';')) {
        if (registerStatement(pendingBuffer)) emitted = true;
        pendingBuffer = '';
        continue;
      }
      pendingBuffer += char;
      if (pendingBuffer.length > SURFACE_DSL_LIMITS.maxStatementCharacters) {
        throw new SurfaceDslError('limit', 'Surface DSL statement exceeds maximum character length');
      }
      if (inString) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') inString = false;
      } else if (char === '"') {
        inString = true;
      } else if ('([{'.includes(char)) {
        delimiterStack.push(char);
        if (delimiterStack.length > SURFACE_DSL_LIMITS.maxDepth) {
          throw new SurfaceDslError('limit', 'Surface DSL delimiter depth exceeded');
        }
      } else if (')]}'.includes(char)) {
        const expected = ({ ')': '(', ']': '[', '}': '{' } as Readonly<Record<string, string>>)[char];
        if (delimiterStack.pop() !== expected) {
          throw new SurfaceDslError('syntax', 'Unbalanced delimiter in Surface DSL');
        }
      }
    }
    return emitted;
  }

  return {
    push(chunk: string): SurfaceDslStreamStepResult {
      if (terminalFailure) return terminalFailure;
      if (closed) {
        return {
          ok: false,
          preview: null,
          pendingWidgets: [],
          error: {
            code: 'closed',
            message: 'Surface DSL stream is already closed',
            issues: [{ code: 'invalid_json', path: '', message: 'Surface DSL stream is already closed' }],
          },
        };
      }
      try {
        if (typeof chunk !== 'string') throw new SurfaceDslError('syntax', 'Surface DSL stream chunks must be strings');
        totalCharacters += chunk.length;
        if (totalCharacters > SURFACE_DSL_LIMITS.maxCharacters) {
          throw new SurfaceDslError('limit', 'Surface DSL input exceeds maximum size');
        }
        const changed = consumeChunk(chunk);
        if (!changed) return latestStep;
        latestStep = materialize(false);
        return latestStep;
      } catch (error) {
        return fail(error);
      }
    },
    finish(): SurfaceDslStreamStepResult {
      if (terminalFailure) return terminalFailure;
      if (closed) return latestStep;
      closed = true;
      try {
        if (inString || delimiterStack.length > 0) {
          throw new SurfaceDslError('syntax', 'Truncated Surface DSL statement at end of stream');
        }
        if (pendingBuffer.trim().length > 0) {
          registerStatement(pendingBuffer);
          pendingBuffer = '';
        }
        latestStep = materialize(true);
        return latestStep;
      } catch (error) {
        return fail(error);
      }
    },
  };
}

export function parseSurfaceDsl(
  input: string,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
): SurfaceDslStreamStepResult {
  if (typeof input !== 'string') {
    return {
      ok: false,
      preview: null,
      pendingWidgets: [],
      error: {
        code: 'syntax',
        message: 'Surface DSL input must be a string',
        issues: [{ code: 'invalid_json', path: '', message: 'Surface DSL input must be a string' }],
      },
    };
  }
  const stream = createSurfaceDslStream({ catalog, policy });
  stream.push(stripOptionalDslFence(input));
  return stream.finish();
}

function safeIdentifier(prefix: string, rawId: string, index: number, used: Set<string>): string {
  const cleaned = rawId.replace(/[^A-Za-z0-9_]/gu, '_').replace(/^[0-9]/u, '_$&');
  let candidate = cleaned && DSL_IDENTIFIER_RE.test(cleaned) && !DSL_FORBIDDEN_KEYS.has(cleaned) && cleaned !== 'root'
    ? `${prefix}_${cleaned}`
    : `${prefix}_${index + 1}`;
  if (candidate.length > SURFACE_LIMITS.maxIdLength) candidate = `${prefix}_${index + 1}`;
  let suffix = 2;
  while (used.has(candidate)) candidate = `${prefix}_${index + 1}_${suffix++}`;
  used.add(candidate);
  return candidate;
}

export function formatSurfaceDsl(
  spec: SurfaceSpec,
  catalog: SurfaceCatalog,
  policy?: SurfacePolicy,
): string {
  if (policy) {
    const checked = validateSurfaceSpec(spec, catalog, policy);
    if (!checked.ok) {
      throw new SurfaceDslError(
        'invalid_surface',
        checked.issues.map((issue) => `${issue.code}:${issue.path}`).join(', '),
        checked.issues,
      );
    }
  }
  const callMap = buildSurfaceDslCallMap(catalog);
  const typeToCall = new Map<string, string>();
  for (const [callName, widgetType] of callMap.entries()) typeToCall.set(widgetType, callName);

  const usedNames = new Set<string>(['root']);
  const sourceRefs: string[] = [];
  const sourceLines: string[] = [];
  spec.dataSources.forEach((source, index) => {
    const ref = safeIdentifier('src', source.id, index, usedNames);
    sourceRefs.push(ref);
    sourceLines.push(`${ref} = Source(${JSON.stringify(source)})`);
  });

  const widgetRefs: string[] = [];
  const widgetLines: string[] = [];
  spec.widgets.forEach((widget, index) => {
    const callName = typeToCall.get(widget.type);
    if (!callName) throw new SurfaceDslError('unsupported', `Widget type "${widget.type}" is not registered in catalog`);
    const ref = safeIdentifier('w', widget.id, index, usedNames);
    widgetRefs.push(ref);
    const bindingText = widget.binding ? JSON.stringify(widget.binding) : 'null';
    const span = widget.placement?.columnSpan;
    const args = span !== undefined
      ? `${JSON.stringify(widget.id)}, ${JSON.stringify(widget.props)}, ${bindingText}, ${span}`
      : widget.binding
        ? `${JSON.stringify(widget.id)}, ${JSON.stringify(widget.props)}, ${bindingText}`
        : `${JSON.stringify(widget.id)}, ${JSON.stringify(widget.props)}`;
    widgetLines.push(`${ref} = ${callName}(${args})`);
  });

  const gapArg = spec.layout.gap ? `, ${JSON.stringify(spec.layout.gap)}` : '';
  const rootLine = `root = Surface(${JSON.stringify(spec.surfaceId)}, ${JSON.stringify(spec.title)}, [${sourceRefs.join(', ')}], [${widgetRefs.join(', ')}]${gapArg})`;
  return [rootLine, ...sourceLines, ...widgetLines].join('\n');
}

export interface SurfaceDslMessageOptions {
  readonly presentation?: 'dsl' | 'chat';
  readonly resourceContext?: string;
}

export function buildSurfaceDslMessages(
  request: string,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
  options: SurfaceDslMessageOptions = {},
): readonly SurfaceAgentMessage[] {
  if (typeof request !== 'string' || request.trim().length === 0 || request.length > SURFACE_AGENT_LIMITS.maxRequestCharacters) {
    throw new Error('Surface DSL request must be non-empty and within the request character limit');
  }
  const manifest = createSurfaceCatalogManifest(catalog);
  const callMap = buildSurfaceDslCallMap(catalog);
  const signatures: string[] = [];
  for (const [callName, widgetType] of callMap.entries()) {
    const widget = manifest.widgets.find((item) => item.type === widgetType);
    if (!widget) continue;
    const bindingRule = widget.dataKind === 'none'
      ? 'null'
      : widget.dataKind === 'items'
        ? '{"sourceId":"...","pointer":"/items"}'
        : widget.dataKind === 'record'
          ? '{"sourceId":"...","pointer":""}'
          : '{"sourceId":"...","pointer":"/total_or_field"}';
    signatures.push(
      `- ${callName}(id, propsJSON, ${bindingRule}, columnSpan1To12)${widget.description ? ` // ${widget.description}` : ''}\n  propsSchema=${JSON.stringify(widget.propsSchema)}`,
    );
  }

  const presentationRule = options.presentation === 'chat'
    ? `Answer briefly in prose first, then emit at most one \`\`\`${SURFACE_DSL_FENCE_TAG} fenced block.`
    : 'Return only valid surface-dsl/v1 lines with no Markdown fences or surrounding prose.';

  const lines = [
    `[svadmin ${SURFACE_DSL_VERSION} protocol]`,
    presentationRule,
    'Emit root = Surface(surfaceId, title, [sourceRefs], [widgetRefs], "md") on the FIRST line so the UI can stream progressive grid skeletons.',
    'Declare each Source with: srcName = Source({"id":"...","type":"resource-list","resource":"...","pageSize":10})',
    'Declare each widget on its own line with double-quoted JSON keys and values. Never emit nested calls, expressions, HTML, CSS, JavaScript, SQL, URLs, or mutations.',
    'If the request cannot be fulfilled safely within the policy, emit only: root = CannotFulfill("unsupported_request" | "insufficient_permissions" | "insufficient_context", "short reason")',
    `Allowed widget calls (catalog=${manifest.catalogVersion}):\n${signatures.join('\n')}`,
    `Authorized resource policy: ${JSON.stringify(policy)}`,
    ...(options.resourceContext ? [`Resource dictionary:\n${options.resourceContext}`] : []),
  ];

  const systemContent = lines.join('\n');
  if (systemContent.length > SURFACE_AGENT_LIMITS.maxContractCharacters) {
    throw new Error('Surface DSL prompt exceeds contract character limit; select a smaller catalog');
  }
  return [
    { role: 'system', content: systemContent },
    { role: 'user', content: request },
  ];
}

export function splitSurfaceDslText(
  input: string,
  options: { readonly streaming?: boolean } = {},
): readonly SurfaceDslTextSegment[] {
  if (typeof input !== 'string' || input.length === 0) return [];
  if (input.length > SURFACE_AGENT_LIMITS.maxInputCharacters) {
    throw new Error('Surface DSL chat text exceeds maximum input character limit');
  }
  const segments: SurfaceDslTextSegment[] = [];
  const fenceStartRe = /```surface-dsl[ \t]*\r?\n/giu;
  let cursor = 0;

  while (cursor < input.length) {
    fenceStartRe.lastIndex = cursor;
    const startMatch = fenceStartRe.exec(input);
    if (!startMatch) {
      if (options.streaming) {
        const trailingFence = input.slice(cursor).match(/```(?:s(?:u(?:r(?:f(?:a(?:c(?:e(?:-(?:d(?:s(?:l)?)?)?)?)?)?)?)?)?)?)?[ \t]*$/iu);
        if (trailingFence && trailingFence.index !== undefined) {
          const prose = input.slice(cursor, cursor + trailingFence.index);
          if (prose) segments.push({ kind: 'text', text: prose });
          segments.push({ kind: 'surface-dsl', dsl: '', complete: false });
          break;
        }
      }
      segments.push({ kind: 'text', text: input.slice(cursor) });
      break;
    }

    if (startMatch.index > cursor) {
      segments.push({ kind: 'text', text: input.slice(cursor, startMatch.index) });
    }
    const bodyStart = fenceStartRe.lastIndex;
    const closeIndex = input.indexOf('```', bodyStart);
    if (closeIndex === -1) {
      if (options.streaming) {
        segments.push({ kind: 'surface-dsl', dsl: input.slice(bodyStart), complete: false });
      } else {
        segments.push({ kind: 'text', text: input.slice(startMatch.index) });
      }
      break;
    }
    segments.push({ kind: 'surface-dsl', dsl: input.slice(bodyStart, closeIndex), complete: true });
    cursor = closeIndex + 3;
  }

  return segments;
}
