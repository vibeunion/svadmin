/**
 * Progressive Statement-by-Statement Live OpenUI Fence Stream Parser (`@svadmin/ai-elements`).
 *
 * Bridges unclosed (and closed) ```openui / ```openui-lang / ```surface code fences inside
 * `<Response>` and `<CopilotPanel>` without introducing a circular runtime dependency on
 * `@svadmin/surface`:
 * - Immediately extracts `root = Surface(id, title, [sources], [widgets])` on line 1;
 * - Emits stable `statementId`-keyed `LiveOpenUIStreamNode` cards as each balanced statement
 *   arrives so sibling nodes never remount or lose focus mid-stream;
 * - Guards chart widgets (`chartDataReady`) against half-streamed empty/truncated series;
 * - Tracks forward-referenced `pendingSlots` declared in `root` that have not arrived yet.
 */

export type LiveOpenUINodeKind =
  | 'metric'
  | 'chart'
  | 'table'
  | 'form'
  | 'control'
  | 'widget';

export interface LiveOpenUIStreamNode {
  /** Stable OpenUI LHS variable identifier (e.g. `m1`, `c_rev`, `f_region`) used as Svelte `#each` key. */
  readonly statementId: string;
  readonly callee: string;
  readonly widgetId: string;
  readonly title: string;
  readonly kind: LiveOpenUINodeKind;
  readonly columnSpan: number;
  /** False when a chart node's data array or source binding is still streaming/unresolved. */
  readonly chartDataReady: boolean;
  readonly rawStatement: string;
}

export interface LiveOpenUIParamMeta {
  readonly name: string;
  readonly kind: string;
  readonly defaultValue: string;
}

export interface LiveOpenUIFenceSnapshot {
  readonly language: string;
  readonly complete: boolean;
  readonly surfaceId: string;
  readonly title: string;
  readonly params: readonly LiveOpenUIParamMeta[];
  readonly nodes: readonly LiveOpenUIStreamNode[];
  readonly pendingSlots: readonly string[];
  readonly inFlightStatement: string | null;
  readonly rawBody: string;
}

const OPENUI_FENCE_LANGUAGES = new Set([
  'openui',
  'openui-lang',
  'surface',
  'svadmin-surface',
  'surface-dsl',
]);

export function isOpenUIFenceLanguage(language: string): boolean {
  return OPENUI_FENCE_LANGUAGES.has(language.trim().toLowerCase());
}

function splitBalancedLines(raw: string): {
  readonly completed: readonly string[];
  readonly pending: string;
} {
  const completed: string[] = [];
  let start = 0;
  let inStr = false;
  let esc = false;
  let inComment = false;
  let parens = 0;
  let brackets = 0;
  let braces = 0;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw.charAt(i);
    const next = i + 1 < raw.length ? raw.charAt(i + 1) : '';
    if (inComment) {
      if (ch === '\n') {
        inComment = false;
        if (parens === 0 && brackets === 0 && braces === 0) {
          const slice = raw.slice(start, i).trim();
          if (slice && !slice.startsWith('//')) completed.push(slice);
          start = i + 1;
        }
      }
      continue;
    }
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '/' && next === '/') {
      inComment = true;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '(') parens += 1;
    else if (ch === ')') parens = Math.max(0, parens - 1);
    else if (ch === '[') brackets += 1;
    else if (ch === ']') brackets = Math.max(0, brackets - 1);
    else if (ch === '{') braces += 1;
    else if (ch === '}') braces = Math.max(0, braces - 1);
    else if (ch === '\n' && parens === 0 && brackets === 0 && braces === 0) {
      const slice = raw.slice(start, i).trim();
      if (slice && !slice.startsWith('//')) completed.push(slice);
      start = i + 1;
    }
  }

  const tail = raw.slice(start).trim();
  if (!tail || tail.startsWith('//')) {
    return { completed, pending: '' };
  }
  if (!inStr && !inComment && parens === 0 && brackets === 0 && braces === 0 && tail.endsWith(')')) {
    completed.push(tail);
    return { completed, pending: '' };
  }
  return { completed, pending: tail };
}

function classifyCallee(callee: string): LiveOpenUINodeKind {
  if (/Control$|SegmentedFilter$/u.test(callee)) return 'control';
  if (/Chart|Trend|Pie|Bar|Line|Area|Scatter|Spark/iu.test(callee)) return 'chart';
  if (/Table|Grid|List/iu.test(callee)) return 'table';
  if (/Form/iu.test(callee)) return 'form';
  if (/Metric|Stat|Kpi/iu.test(callee)) return 'metric';
  return 'widget';
}

function parseTopLevelStrings(argsText: string): readonly string[] {
  const found: string[] = [];
  const re = /"((?:[^"\\]|\\.)*)"/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(argsText)) !== null) {
    if (m[1] !== undefined) {
      found.push(m[1]);
      if (found.length >= 4) break;
    }
  }
  return found;
}

function parseBracketRefList(fragment: string): readonly string[] {
  const trimmed = fragment.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) return [];
  const inner = trimmed.slice(1, -1).trim();
  if (!inner) return [];
  return inner
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[A-Za-z_][A-Za-z0-9_]*$/u.test(s));
}

function splitTopLevelArgs(argsBody: string): readonly string[] {
  const out: string[] = [];
  let start = 0;
  let inStr = false;
  let esc = false;
  let depth = 0;
  for (let i = 0; i < argsBody.length; i += 1) {
    const ch = argsBody.charAt(i);
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      out.push(argsBody.slice(start, i).trim());
      start = i + 1;
    }
  }
  const last = argsBody.slice(start).trim();
  if (last) out.push(last);
  return out;
}

const HELPER_CALLEES = new Set([
  'Surface',
  'Source',
  'Param',
  'BindFilter',
  'VisibleWhen',
  'BindAction',
  'TriggerSlot',
]);

export function parseLiveOpenUIFencePreview(
  rawBody: string,
  options: { readonly language?: string; readonly complete?: boolean } = {},
): LiveOpenUIFenceSnapshot {
  const language = options.language ?? 'openui';
  const complete = options.complete === true;
  const { completed, pending } = splitBalancedLines(rawBody);

  let surfaceId = 'live_surface';
  let title = 'Streaming Surface…';
  let declaredWidgetOrder: readonly string[] = [];
  const definedSourceIds = new Set<string>();
  const params: LiveOpenUIParamMeta[] = [];
  const nodesByVar = new Map<string, LiveOpenUIStreamNode>();
  const arrivalOrder: string[] = [];

  for (const stmt of completed) {
    const header = /^(\$?[A-Za-z_][A-Za-z0-9_]*)\s*=\s*([A-Z][A-Za-z0-9]*)\s*\(([\s\S]*)\)$/u.exec(stmt);
    if (!header?.[1] || !header[2]) continue;
    const lhs = header[1];
    const callee = header[2];
    const argsBody = header[3] ?? '';
    const topArgs = splitTopLevelArgs(argsBody);

    if (lhs === 'root' && callee === 'Surface') {
      const strs = parseTopLevelStrings(argsBody);
      if (strs[0]) surfaceId = strs[0];
      if (strs[1]) title = strs[1];
      if (topArgs[3]) {
        declaredWidgetOrder = parseBracketRefList(topArgs[3]);
      }
      continue;
    }

    if (lhs.startsWith('$') && callee === 'Param') {
      const strs = parseTopLevelStrings(argsBody);
      params.push({
        name: lhs.slice(1),
        kind: strs[0] ?? 'string',
        defaultValue: topArgs[1] ?? '""',
      });
      continue;
    }

    if (callee === 'Source') {
      const idMatch = /"id"\s*:\s*"([^"]+)"/u.exec(argsBody);
      if (idMatch?.[1]) definedSourceIds.add(idMatch[1]);
      definedSourceIds.add(lhs);
      continue;
    }

    if (HELPER_CALLEES.has(callee)) continue;

    const strs = parseTopLevelStrings(argsBody);
    const widgetId = strs[0] ?? lhs;
    const nodeTitle = strs[1] ?? `${callee} · ${widgetId}`;
    const kind = classifyCallee(callee);
    const lastArg = topArgs.at(-1) ?? '';
    const parsedSpan = /^\d+$/u.test(lastArg) ? Number.parseInt(lastArg, 10) : 6;
    const columnSpan = parsedSpan >= 1 && parsedSpan <= 12 ? parsedSpan : 6;

    // Guard chart rendering until either an inline non-empty data array `[`..`]` or a known Source ref is present
    let chartDataReady = true;
    if (kind === 'chart') {
      const hasInlinePoints = /\[\s*\{[\s\S]*\}\s*\]/u.test(argsBody);
      const referencesKnownSource = [...definedSourceIds].some((sid) =>
        argsBody.includes(`"${sid}"`) || argsBody.includes(`"${sid}:`),
      );
      chartDataReady = hasInlinePoints || referencesKnownSource || complete;
    }

    if (!nodesByVar.has(lhs)) arrivalOrder.push(lhs);
    nodesByVar.set(lhs, {
      statementId: lhs,
      callee,
      widgetId,
      title: nodeTitle,
      kind,
      columnSpan,
      chartDataReady,
      rawStatement: stmt,
    });
  }

  const orderedRefs = declaredWidgetOrder.length > 0 ? declaredWidgetOrder : arrivalOrder;
  const nodes: LiveOpenUIStreamNode[] = [];
  const pendingSlots: string[] = [];
  const seen = new Set<string>();

  for (const ref of orderedRefs) {
    seen.add(ref);
    const node = nodesByVar.get(ref);
    if (node) nodes.push(node);
    else if (!complete) pendingSlots.push(ref);
  }
  for (const extraRef of arrivalOrder) {
    if (!seen.has(extraRef)) {
      const node = nodesByVar.get(extraRef);
      if (node) nodes.push(node);
    }
  }

  return {
    language,
    complete,
    surfaceId,
    title,
    params,
    nodes,
    pendingSlots,
    inFlightStatement: !complete && pending.length > 0 ? pending : null,
    rawBody,
  };
}
