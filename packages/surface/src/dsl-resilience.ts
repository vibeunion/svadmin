import type { SurfaceAgentCannotFulfill } from './agent.js';
import { SURFACE_AGENT_RESPONSE_SCHEMA_VERSION } from './agent-contract.js';
import { formatSurfaceDsl, parseSurfaceDsl, type SurfaceDslErrorCode, type SurfacePendingWidget } from './dsl.js';
import {
  buildSurfaceDslCallMap, DSL_FORBIDDEN_KEYS, DSL_IDENTIFIER_RE, isDslRefToken, isValidDslBinding,
  isValidDslDataSource, isValidDslGridSpan, parseDslStatementTokens, SURFACE_DSL_LIMITS, SurfaceDslError,
} from './dsl-lexer.js';
import { isJsonValue } from './json.js';
import {
  SURFACE_LIMITS, SURFACE_SCHEMA_VERSION, type JsonObject, type SurfaceBinding, type SurfaceCatalog,
  type SurfaceDataSource, type SurfaceGridSpan, type SurfacePolicy, type SurfaceSpec,
  type SurfaceValidationCode, type SurfaceValidationIssue, type SurfaceWidget,
} from './types.js';
import { extractPartialStreamingWidget, type PartialStreamingWidgetSnapshot } from './streaming-partial.js';
import { validateSurfaceSpec } from './validation.js';

/**
 * 行级流式 DSL 确定性自愈、增量 Patch 合并与单组件故障隔离（Drop-Invalid Widget）。
 *
 * 安全铁律：
 * - 任何资源/字段越权（`resource_denied`、`field_denied`）或危险属性注入（如 `innerHTML`/`href`/`src`/`on*`）
 *   一律立即整树失败关闭（Fail-Closed），绝不降级放行；
 * - 仅对非安全性的单 Widget 语法瑕疵、未知组件调用或非敏感 Schema 类型偏差执行槽位级隔离，
 *   保留其余合法 Widget 正常流式渲染。
 */
export interface SurfaceDroppedWidget {
  readonly ref: string;
  readonly widgetId?: string;
  readonly slotIndex: number;
  readonly code: SurfaceDslErrorCode | SurfaceValidationCode;
  readonly message: string;
}

export interface SurfaceDslRepairRecord {
  readonly line: number;
  readonly detail: string;
}

export type ResilientSurfaceDslResult =
  | {
    readonly ok: true;
    readonly complete: boolean;
    readonly action: 'propose';
    readonly preview: SurfaceSpec | null;
    readonly pendingWidgets: readonly SurfacePendingWidget[];
    readonly droppedWidgets: readonly SurfaceDroppedWidget[];
    readonly repairs: readonly SurfaceDslRepairRecord[];
    /** 当前尚未闭合行内已渐进解析出的表格列或表单字段快照。 */
    readonly partialWidget?: PartialStreamingWidgetSnapshot;
  }
  | {
    readonly ok: true;
    readonly complete: true;
    readonly action: 'cannot-fulfill';
    readonly response: SurfaceAgentCannotFulfill;
    readonly preview: null;
    readonly pendingWidgets: readonly [];
    readonly droppedWidgets: readonly [];
    readonly repairs: readonly SurfaceDslRepairRecord[];
  }
  | {
    readonly ok: false;
    readonly preview: null;
    readonly pendingWidgets: readonly [];
    readonly droppedWidgets: readonly SurfaceDroppedWidget[];
    readonly repairs: readonly SurfaceDslRepairRecord[];
    readonly error: {
      readonly code: SurfaceDslErrorCode;
      readonly message: string;
      readonly issues: readonly SurfaceValidationIssue[];
    };
  };

const SECURITY_FATAL_CODES = new Set<SurfaceValidationCode>(['resource_denied', 'field_denied']);
const FORBIDDEN_SECURITY_PROPS = new Set(['href', 'html', 'innerHTML', 'src', 'url']);
const SAFE_PRESENTATION_NOISE = new Set(['class', 'className', 'style', 'css']);
const CANNOT_FULFILL_REASONS = new Set<SurfaceAgentCannotFulfill['reason']>([
  'unsupported_request',
  'insufficient_permissions',
  'insufficient_context',
]);

function stripTrailingCommasInLine(line: string): { text: string; changed: boolean } {
  let out = '';
  let inString = false;
  let escaped = false;
  let changed = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line.charAt(i);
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
      let look = i + 1;
      while (look < line.length && /\s/u.test(line.charAt(look))) look += 1;
      const next = look < line.length ? line.charAt(look) : '';
      if (next === '}' || next === ']' || next === ')') {
        changed = true;
        continue;
      }
    }
    out += ch;
  }
  return { text: out, changed };
}

export function repairSurfaceDslLine(rawLine: string): { readonly line: string; readonly changed: boolean } {
  let text = rawLine.trim();
  let changed = false;
  if (text.endsWith(';')) {
    text = text.slice(0, -1).trimEnd();
    changed = true;
  }
  const stripped = stripTrailingCommasInLine(text);
  if (stripped.changed) {
    text = stripped.text;
    changed = true;
  }
  return { line: text, changed };
}

export function repairSurfaceDsl(input: string): {
  readonly dsl: string;
  readonly repairs: readonly SurfaceDslRepairRecord[];
} {
  const trimmed = input.trim();
  const fenced = /^```(?:surface-dsl)?\s*([\s\S]*?)```$/iu.exec(trimmed);
  const body = fenced?.[1] ? fenced[1] : trimmed;
  const repairs: SurfaceDslRepairRecord[] = [];
  if (fenced?.[1]) {
    repairs.push({ line: 0, detail: 'Stripped outer surface-dsl Markdown fence' });
  }
  const outLines: string[] = [];
  body.split(/\r?\n/u).forEach((rawLine, idx) => {
    const fixed = repairSurfaceDslLine(rawLine);
    if (fixed.changed) {
      repairs.push({ line: idx + 1, detail: 'Normalized trailing comma or semicolon delimiter' });
    }
    if (fixed.line.length > 0) outLines.push(fixed.line);
  });
  return { dsl: outLines.join('\n'), repairs };
}

function hasSecurityForbiddenProp(props: JsonObject): string | null {
  const stack: unknown[] = [props];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur || typeof cur !== 'object') continue;
    if (Array.isArray(cur)) {
      stack.push(...cur);
      continue;
    }
    for (const [key, val] of Object.entries(cur)) {
      if (DSL_FORBIDDEN_KEYS.has(key) || FORBIDDEN_SECURITY_PROPS.has(key) || key.startsWith('on')) {
        return key;
      }
      stack.push(val);
    }
  }
  return null;
}

function sanitizePresentationNoise(
  props: JsonObject,
  lineNo: number,
  repairs: SurfaceDslRepairRecord[],
): JsonObject {
  const clean: Record<string, JsonObject[string]> = {};
  for (const [key, val] of Object.entries(props)) {
    if (SAFE_PRESENTATION_NOISE.has(key)) {
      repairs.push({ line: lineNo, detail: `Stripped non-semantic presentation prop "${key}"` });
      continue;
    }
    clean[key] = val;
  }
  return clean;
}

export interface ResilientSurfaceDslOptions {
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  /** 开启确定性语法修复（尾随逗号、跨度越界钳制、样式噪音剥离）；默认 true。 */
  readonly autoRepair?: boolean;
  /** 开启单 Widget 故障隔离（非安全错误仅丢弃单个坏组件）；默认 true。 */
  readonly isolateWidgetErrors?: boolean;
  /** 允许同名标识符覆盖先前声明（用于流式多轮行级 Patch）；默认 false。 */
  readonly allowOverwrite?: boolean;
}

export function createResilientSurfaceDslStream(options: ResilientSurfaceDslOptions) {
  const {
    catalog,
    policy,
    autoRepair = true,
    isolateWidgetErrors = true,
    allowOverwrite = false,
  } = options;
  const callMap = buildSurfaceDslCallMap(catalog);
  const allowedCalls = new Set<string>(['Surface', 'Source', 'CannotFulfill', ...callMap.keys()]);

  let rootDecl: {
    surfaceId: string;
    title: string;
    sourceRefs: readonly string[];
    widgetRefs: readonly string[];
    gap?: 'sm' | 'md' | 'lg';
  } | undefined;
  let cannotFulfillDecl: SurfaceAgentCannotFulfill | undefined;

  const declaredNames = new Set<string>();
  const sourcesByRef = new Map<string, SurfaceDataSource>();
  const widgetsByRef = new Map<string, SurfaceWidget>();
  const syntaxQuarantinedRefs = new Map<string, { code: SurfaceDslErrorCode; message: string; widgetId?: string }>();
  const repairs: SurfaceDslRepairRecord[] = [];

  let pendingBuffer = '';
  let totalCharacters = 0;
  let lineCounter = 0;
  const delimiterStack: string[] = [];
  let inString = false;
  let escaped = false;
  let closed = false;
  let terminalFailure: Extract<ResilientSurfaceDslResult, { ok: false }> | undefined;
  let latestResult: ResilientSurfaceDslResult = {
    ok: true,
    complete: false,
    action: 'propose',
    preview: null,
    pendingWidgets: [],
    droppedWidgets: [],
    repairs: [],
  };

  function failClosed(code: SurfaceDslErrorCode, message: string, issues: readonly SurfaceValidationIssue[] = []): Extract<ResilientSurfaceDslResult, { ok: false }> {
    terminalFailure = {
      ok: false,
      preview: null,
      pendingWidgets: [],
      droppedWidgets: [],
      repairs: [...repairs],
      error: {
        code,
        message,
        issues: issues.length > 0 ? issues : [{ code: code === 'limit' ? 'limit_exceeded' : 'invalid_json', path: '', message }],
      },
    };
    pendingBuffer = '';
    return terminalFailure;
  }

  function processLine(rawLine: string): boolean {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//') || /^```/u.test(trimmed)) return false;
    lineCounter += 1;

    const prepared = autoRepair ? repairSurfaceDslLine(trimmed) : { line: trimmed, changed: false };
    if (prepared.changed) {
      repairs.push({ line: lineCounter, detail: 'Repaired trailing delimiter in DSL statement' });
    }

    const headMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([A-Za-z_][A-Za-z0-9_]*)\s*\(/u.exec(prepared.line);
    const lhsName = headMatch?.[1];
    const rhsCall = headMatch?.[2];

    if (lhsName && declaredNames.has(lhsName) && !allowOverwrite) {
      throw new SurfaceDslError('syntax', `Duplicate Surface DSL declaration "${lhsName}"`);
    }
    if (declaredNames.size >= SURFACE_DSL_LIMITS.maxStatements && (!lhsName || !declaredNames.has(lhsName))) {
      throw new SurfaceDslError('limit', 'Surface DSL statement count exceeds limit');
    }

    let stmt;
    try {
      stmt = parseDslStatementTokens(prepared.line, allowedCalls);
    } catch (parseErr) {
      const isNonRootWidgetCandidate = Boolean(
        isolateWidgetErrors &&
        lhsName &&
        lhsName !== 'root' &&
        DSL_IDENTIFIER_RE.test(lhsName) &&
        !DSL_FORBIDDEN_KEYS.has(lhsName) &&
        rhsCall !== 'Surface' &&
        rhsCall !== 'Source' &&
        rhsCall !== 'CannotFulfill',
      );
      if (isNonRootWidgetCandidate && lhsName) {
        // 检查原始行是否包含高危脚本/事件键，命中则绝不隔离放行
        if (/\b(?:__proto__|prototype|constructor|innerHTML|href|src|url|on[A-Z][A-Za-z]+)\b/u.test(prepared.line)) {
          throw parseErr;
        }
        declaredNames.add(lhsName);
        widgetsByRef.delete(lhsName);
        syntaxQuarantinedRefs.set(lhsName, {
          code: parseErr instanceof SurfaceDslError ? parseErr.code : 'syntax',
          message: parseErr instanceof Error ? parseErr.message : 'Invalid widget statement',
        });
        return true;
      }
      throw parseErr;
    }

    declaredNames.add(stmt.name);
    syntaxQuarantinedRefs.delete(stmt.name);

    if (stmt.callName === 'CannotFulfill') {
      const [reason, msg] = stmt.args;
      if (
        stmt.args.length !== 2 ||
        typeof reason !== 'string' ||
        !CANNOT_FULFILL_REASONS.has(reason as SurfaceAgentCannotFulfill['reason']) ||
        typeof msg !== 'string' ||
        msg.trim().length === 0 ||
        msg.length > 480
      ) {
        throw new SurfaceDslError('syntax', 'CannotFulfill requires (validReason, nonEmptyMessage)');
      }
      cannotFulfillDecl = {
        schemaVersion: SURFACE_AGENT_RESPONSE_SCHEMA_VERSION,
        action: 'cannot-fulfill',
        reason: reason as SurfaceAgentCannotFulfill['reason'],
        message: msg,
      };
      return true;
    }

    if (stmt.callName === 'Surface') {
      const [surfaceId, title, sourceList, widgetList, gap] = stmt.args;
      if (
        stmt.args.length < 4 ||
        stmt.args.length > 5 ||
        typeof surfaceId !== 'string' ||
        typeof title !== 'string' ||
        !Array.isArray(sourceList) ||
        !sourceList.every(isDslRefToken) ||
        !Array.isArray(widgetList) ||
        !widgetList.every(isDslRefToken)
      ) {
        throw new SurfaceDslError('syntax', 'Invalid root Surface(...) signature');
      }
      const normalizedGap = gap === 'sm' || gap === 'md' || gap === 'lg' ? gap : undefined;
      rootDecl = {
        surfaceId,
        title,
        sourceRefs: sourceList.map((item) => item.name),
        widgetRefs: widgetList.map((item) => item.name),
        ...(normalizedGap === undefined ? {} : { gap: normalizedGap }),
      };
      return true;
    }

    if (stmt.callName === 'Source') {
      const rawSource = stmt.args[0];
      let candidateSource: unknown = rawSource;
      if (autoRepair && rawSource && typeof rawSource === 'object' && !Array.isArray(rawSource)) {
        const copy = { ...(rawSource as Record<string, unknown>) };
        if (copy['type'] === 'resource-list' && typeof copy['pageSize'] === 'string' && /^\d+$/u.test(copy['pageSize'])) {
          copy['pageSize'] = Number.parseInt(copy['pageSize'], 10);
          repairs.push({ line: lineCounter, detail: `Coerced Source "${stmt.name}" pageSize to integer` });
        }
        if (copy['type'] === 'resource-list' && typeof copy['pageSize'] === 'number' && typeof copy['resource'] === 'string') {
          const cap = Math.min(
            policy.resources[copy['resource']]?.maxPageSize ?? SURFACE_LIMITS.maxPageSize,
            SURFACE_LIMITS.maxPageSize,
          );
          const clamped = Math.max(1, Math.min(cap, Math.trunc(copy['pageSize'])));
          if (clamped !== copy['pageSize']) {
            copy['pageSize'] = clamped;
            repairs.push({ line: lineCounter, detail: `Clamped Source "${stmt.name}" pageSize to ${clamped}` });
          }
        }
        candidateSource = copy;
      }
      if (stmt.args.length !== 1 || !isValidDslDataSource(candidateSource)) {
        throw new SurfaceDslError('syntax', `Invalid Source declaration "${stmt.name}"`);
      }
      sourcesByRef.set(stmt.name, candidateSource);
      return true;
    }

    const widgetType = callMap.get(stmt.callName);
    if (!widgetType) {
      if (isolateWidgetErrors) {
        syntaxQuarantinedRefs.set(stmt.name, { code: 'unsupported', message: `Unknown widget "${stmt.callName}"` });
        return true;
      }
      throw new SurfaceDslError('unsupported', `Unknown widget "${stmt.callName}"`);
    }

    const [id, rawProps, bindingArg, rawSpan] = stmt.args;
    if (typeof id !== 'string' || !rawProps || typeof rawProps !== 'object' || Array.isArray(rawProps) || !isJsonValue(rawProps)) {
      if (isolateWidgetErrors) {
        syntaxQuarantinedRefs.set(stmt.name, {
          code: 'syntax',
          message: `${stmt.callName} requires string id and object props`,
          ...(typeof id === 'string' ? { widgetId: id } : {}),
        });
        return true;
      }
      throw new SurfaceDslError('syntax', `${stmt.callName} requires string id and object props`);
    }

    const securityViolationKey = hasSecurityForbiddenProp(rawProps as JsonObject);
    if (securityViolationKey !== null) {
      throw new SurfaceDslError('invalid_surface', `Forbidden security property "${securityViolationKey}" in widget "${id}"`);
    }

    const cleanedProps = autoRepair
      ? sanitizePresentationNoise(rawProps as JsonObject, lineCounter, repairs)
      : (rawProps as JsonObject);

    let binding: SurfaceBinding | undefined;
    if (bindingArg !== undefined && bindingArg !== null) {
      if (!isValidDslBinding(bindingArg)) {
        if (isolateWidgetErrors) {
          syntaxQuarantinedRefs.set(stmt.name, { code: 'syntax', message: `Invalid binding on widget "${id}"`, widgetId: id });
          return true;
        }
        throw new SurfaceDslError('syntax', `Invalid binding on widget "${id}"`);
      }
      binding = bindingArg;
    }

    let columnSpan: SurfaceGridSpan | undefined;
    if (rawSpan !== undefined && rawSpan !== null) {
      let spanCandidate: unknown = rawSpan;
      if (autoRepair && typeof rawSpan === 'string' && /^-?\d+$/u.test(rawSpan.trim())) {
        spanCandidate = Number.parseInt(rawSpan.trim(), 10);
        repairs.push({ line: lineCounter, detail: `Coerced widget "${id}" columnSpan to integer` });
      }
      if (autoRepair && typeof spanCandidate === 'number' && Number.isFinite(spanCandidate)) {
        const clamped = Math.max(1, Math.min(12, Math.trunc(spanCandidate)));
        if (clamped !== spanCandidate) {
          spanCandidate = clamped;
          repairs.push({ line: lineCounter, detail: `Clamped widget "${id}" columnSpan to ${clamped}` });
        }
      }
      if (!isValidDslGridSpan(spanCandidate)) {
        if (isolateWidgetErrors) {
          syntaxQuarantinedRefs.set(stmt.name, { code: 'syntax', message: `Invalid columnSpan on widget "${id}"`, widgetId: id });
          return true;
        }
        throw new SurfaceDslError('syntax', `Invalid columnSpan on widget "${id}"`);
      }
      columnSpan = spanCandidate;
    }

    widgetsByRef.set(stmt.name, {
      id,
      type: widgetType,
      props: cleanedProps,
      ...(binding === undefined ? {} : { binding }),
      ...(columnSpan === undefined ? {} : { placement: { columnSpan } }),
    });
    return true;
  }

  function materialize(final: boolean): ResilientSurfaceDslResult {
    if (cannotFulfillDecl) {
      return {
        ok: true,
        complete: true,
        action: 'cannot-fulfill',
        response: cannotFulfillDecl,
        preview: null,
        pendingWidgets: [],
        droppedWidgets: [],
        repairs: [...repairs],
      };
    }

    if (!rootDecl) {
      if (final) return failClosed('syntax', 'A root = Surface(...) declaration is required');
      return {
        ok: true,
        complete: false,
        action: 'propose',
        preview: null,
        pendingWidgets: [],
        droppedWidgets: [],
        repairs: [...repairs],
      };
    }

    const resolvedSources: SurfaceDataSource[] = [];
    const unresolvedSources: string[] = [];
    for (const sourceRef of rootDecl.sourceRefs) {
      const src = sourcesByRef.get(sourceRef);
      if (src) resolvedSources.push(src);
      else unresolvedSources.push(sourceRef);
    }

    if (final && unresolvedSources.length > 0) {
      return failClosed('syntax', `Unresolved Surface DSL sources: ${unresolvedSources.join(', ')}`);
    }

    const resolvedSourceIds = new Set(resolvedSources.map((s) => s.id));
    const droppedWidgets: SurfaceDroppedWidget[] = [];
    const pendingWidgets: SurfacePendingWidget[] = [];
    let activeWidgets: Array<{ ref: string; slotIndex: number; widget: SurfaceWidget }> = [];

    rootDecl.widgetRefs.forEach((ref, slotIndex) => {
      const quarantined = syntaxQuarantinedRefs.get(ref);
      if (quarantined) {
        droppedWidgets.push({
          ref,
          slotIndex,
          code: quarantined.code,
          message: quarantined.message,
          ...(quarantined.widgetId === undefined ? {} : { widgetId: quarantined.widgetId }),
        });
        return;
      }
      const widget = widgetsByRef.get(ref);
      if (!widget) {
        if (final) {
          if (isolateWidgetErrors) {
            droppedWidgets.push({
              ref,
              slotIndex,
              code: 'syntax',
              message: `Unresolved widget reference "${ref}"`,
            });
          } else {
            pendingWidgets.push({ id: ref, slotIndex });
          }
        } else {
          pendingWidgets.push({ id: ref, slotIndex });
        }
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
      activeWidgets.push({ ref, slotIndex, widget });
    });

    if (final && !isolateWidgetErrors && pendingWidgets.length > 0) {
      return failClosed('syntax', `Unresolved widget references: ${pendingWidgets.map((p) => p.id).join(', ')}`);
    }

    // 循环剥离非安全性的单 Widget 校验错误，遇到权限/安全违例立即整树失败关闭
    for (;;) {
      const candidateSpec: SurfaceSpec = {
        schemaVersion: SURFACE_SCHEMA_VERSION,
        catalogVersion: catalog.version,
        surfaceId: rootDecl.surfaceId,
        title: rootDecl.title,
        layout: { type: 'grid', columns: 12, ...(rootDecl.gap === undefined ? {} : { gap: rootDecl.gap }) },
        dataSources: resolvedSources,
        widgets: activeWidgets.map((entry) => entry.widget),
      };

      const validated = validateSurfaceSpec(candidateSpec, catalog, policy);
      if (validated.ok) {
        return {
          ok: true,
          complete: final,
          action: 'propose',
          preview: validated.value,
          pendingWidgets: final ? [] : pendingWidgets,
          droppedWidgets,
          repairs: [...repairs],
        };
      }

      const fatalSecurityIssue = validated.issues.find((issue) => SECURITY_FATAL_CODES.has(issue.code));
      if (fatalSecurityIssue || !isolateWidgetErrors) {
        return failClosed(
          'invalid_surface',
          validated.issues.map((i) => `${i.code}:${i.path || '/'}`).join(', '),
          validated.issues,
        );
      }

      const isolatedWidgetIssue = validated.issues.find(
        (issue) => issue.widgetId !== undefined && !SECURITY_FATAL_CODES.has(issue.code),
      );
      if (!isolatedWidgetIssue?.widgetId) {
        return failClosed(
          'invalid_surface',
          validated.issues.map((i) => `${i.code}:${i.path || '/'}`).join(', '),
          validated.issues,
        );
      }

      const badEntry = activeWidgets.find((entry) => entry.widget.id === isolatedWidgetIssue.widgetId);
      if (!badEntry) {
        return failClosed(
          'invalid_surface',
          validated.issues.map((i) => `${i.code}:${i.path || '/'}`).join(', '),
          validated.issues,
        );
      }

      droppedWidgets.push({
        ref: badEntry.ref,
        widgetId: badEntry.widget.id,
        slotIndex: badEntry.slotIndex,
        code: isolatedWidgetIssue.code,
        message: isolatedWidgetIssue.message,
      });
      activeWidgets = activeWidgets.filter((entry) => entry !== badEntry);
    }
  }

  function consumeChunk(chunk: string): boolean {
    let changed = false;
    for (const char of chunk) {
      if (!inString && delimiterStack.length === 0 && char === '\n') {
        if (processLine(pendingBuffer)) changed = true;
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
          if (isolateWidgetErrors && !/^\s*root\s*=/u.test(pendingBuffer)) {
            // 非 root 行括号不匹配：等待到换行处由行级隔离器捕获
            delimiterStack.length = 0;
          } else {
            throw new SurfaceDslError('syntax', 'Unbalanced delimiter in Surface DSL');
          }
        }
      }
    }
    return changed;
  }

  function withPartial(
    res: ResilientSurfaceDslResult,
    partial: PartialStreamingWidgetSnapshot | null,
  ): ResilientSurfaceDslResult {
    if (!res.ok || res.action !== 'propose') return res;
    const { partialWidget: _prev, ...clean } = res;
    return partial ? { ...clean, partialWidget: partial } : clean;
  }

  return {
    push(chunk: string): ResilientSurfaceDslResult {
      if (terminalFailure) return terminalFailure;
      if (closed) return failClosed('closed', 'Surface DSL stream is already closed');
      try {
        totalCharacters += chunk.length;
        if (totalCharacters > SURFACE_DSL_LIMITS.maxCharacters) {
          return failClosed('limit', 'Surface DSL input exceeds maximum size');
        }
        const changed = consumeChunk(chunk);
        const partial = pendingBuffer.length > 0 ? extractPartialStreamingWidget(pendingBuffer) : null;
        if (!changed) {
          latestResult = withPartial(latestResult, partial);
          return latestResult;
        }
        latestResult = withPartial(materialize(false), partial);
        return latestResult;
      } catch (err) {
        const code = err instanceof SurfaceDslError ? err.code : 'syntax';
        return failClosed(code, err instanceof Error ? err.message : 'Surface DSL parsing failed');
      }
    },
    finish(): ResilientSurfaceDslResult {
      if (terminalFailure) return terminalFailure;
      if (closed) return latestResult;
      closed = true;
      try {
        if (pendingBuffer.trim().length > 0) {
          if ((inString || delimiterStack.length > 0) && !(isolateWidgetErrors && !/^\s*root\s*=/u.test(pendingBuffer))) {
            return failClosed('syntax', 'Truncated Surface DSL statement at end of stream');
          }
          inString = false;
          delimiterStack.length = 0;
          processLine(pendingBuffer);
          pendingBuffer = '';
        }
        latestResult = materialize(true);
        return latestResult;
      } catch (err) {
        const code = err instanceof SurfaceDslError ? err.code : 'syntax';
        return failClosed(code, err instanceof Error ? err.message : 'Surface DSL parsing failed');
      }
    },
  };
}

export function parseSurfaceDslResilient(
  input: string,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
  options: Omit<ResilientSurfaceDslOptions, 'catalog' | 'policy'> = {},
): ResilientSurfaceDslResult {
  const cleaned = input.trim().replace(/^```(?:surface-dsl)?\s*/iu, '').replace(/\s*```$/iu, '');
  const stream = createResilientSurfaceDslStream({ catalog, policy, ...options });
  stream.push(cleaned);
  return stream.finish();
}

/**
 * 行级增量 DSL Patch 合并：将基线 `SurfaceSpec` 序列化为规范行级声明，再叠加 1..N 行增量语句。
 * 模型在多轮追问中仅需输出变更的 `root = ...` 与新增/修改的节点声明（约 50~80 Tokens）。
 */
export function applySurfaceDslPatch(
  baseSpec: SurfaceSpec,
  patchDsl: string,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
  options: { readonly autoRepair?: boolean; readonly isolateWidgetErrors?: boolean } = {},
): ResilientSurfaceDslResult {
  const baseCheck = validateSurfaceSpec(baseSpec, catalog, policy);
  if (!baseCheck.ok) {
    return {
      ok: false,
      preview: null,
      pendingWidgets: [],
      droppedWidgets: [],
      repairs: [],
      error: {
        code: 'invalid_surface',
        message: 'Base SurfaceSpec failed validation before applying DSL patch',
        issues: baseCheck.issues,
      },
    };
  }
  const canonicalBaseDsl = formatSurfaceDsl(baseCheck.value, catalog, policy);
  const patchBody = patchDsl.trim().replace(/^```(?:surface-dsl(?:-patch)?)?\s*/iu, '').replace(/\s*```$/iu, '');
  if (!patchBody) {
    const unchanged = parseSurfaceDsl(canonicalBaseDsl, catalog, policy);
    if (!unchanged.ok || unchanged.action === 'cannot-fulfill') {
      return parseSurfaceDslResilient(canonicalBaseDsl, catalog, policy, options);
    }
    return {
      ok: true,
      complete: true,
      action: 'propose',
      preview: unchanged.preview,
      pendingWidgets: [],
      droppedWidgets: [],
      repairs: [],
    };
  }
  return parseSurfaceDslResilient(
    `${canonicalBaseDsl}\n${patchBody}`,
    catalog,
    policy,
    {
      allowOverwrite: true,
      autoRepair: options.autoRepair ?? true,
      isolateWidgetErrors: options.isolateWidgetErrors ?? false,
    },
  );
}
