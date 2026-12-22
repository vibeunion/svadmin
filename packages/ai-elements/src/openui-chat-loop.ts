/**
 * Automatic Multi-Turn OpenUI Session Merger & `]]>openui:state` Envelope Dehydrator
 * for `@svadmin/ai-elements` (`<CopilotPanel>` / `<ChatWorkspace>`).
 *
 * Implements zero-boilerplate multi-turn generative UI continuity:
 * 1. Strips `]]>openui:state ... ]]>openui:end` markers from stored assistant turns before
 *    forwarding conversation history to `ChatProvider.sendMessage`, while injecting a compact
 *    `[Active UI State (surfaceId): $k=v]` header onto the latest user prompt;
 * 2. Automatically merges follow-up statement deltas (`m_rev = Metric(...)` or `#delete m_old`)
 *    into the prior turn's OpenUI program when the follow-up fence omits `root = Surface(...)`,
 *    so `<Response>` / `<LiveOpenUISurfaceBridge>` renders the complete cumulative canvas.
 */

export interface PersistedOpenUIEnvelopeState {
  readonly surfaceId: string;
  readonly paramValues: Readonly<Record<string, string | number | boolean | null>>;
  readonly program?: string;
}

const STATE_START = ']]>openui:state';
const STATE_END = ']]>openui:end';
const OPENUI_FENCE_RE = /```(openui(?:-lang)?|surface)\r?\n([\s\S]*?)```/gu;
const UNCLOSED_OPENUI_FENCE_RE = /```(openui(?:-lang)?|surface)\r?\n([\s\S]*)$/u;
const DELETE_DIRECTIVE_RE = /^(?:#delete\s+([A-Za-z_$][A-Za-z0-9_]*)|([A-Za-z_$][A-Za-z0-9_]*)\s*=\s*Delete\s*\(\s*\))$/u;
const LHS_DECL_RE = /^(\$?[A-Za-z_][A-Za-z0-9_]*)\s*=\s*([A-Z][A-Za-z0-9]*)\s*\(([\s\S]*)\)$/u;

export function wrapAssistantOpenUIStateEnvelope(
  assistantText: string,
  state: PersistedOpenUIEnvelopeState,
): string {
  const clean = stripAssistantOpenUIStateEnvelope(assistantText).content;
  const serialized = JSON.stringify(state);
  return `${clean}\n${STATE_START}\n${serialized}\n${STATE_END}`;
}

export function stripAssistantOpenUIStateEnvelope(rawText: string): {
  readonly content: string;
  readonly state: PersistedOpenUIEnvelopeState | null;
} {
  const startIdx = rawText.indexOf(STATE_START);
  if (startIdx < 0) {
    return { content: rawText, state: null };
  }
  const endIdx = rawText.indexOf(STATE_END, startIdx + STATE_START.length);
  const before = rawText.slice(0, startIdx).replace(/\r?\n$/u, '');
  if (endIdx < 0) {
    // Hold back partial trailing marker line during live streaming
    return { content: before, state: null };
  }
  const jsonBody = rawText.slice(startIdx + STATE_START.length, endIdx).trim();
  const after = rawText.slice(endIdx + STATE_END.length).replace(/^\r?\n/u, '');
  const content = after ? `${before}\n${after}` : before;
  try {
    const parsed = JSON.parse(jsonBody) as Record<string, unknown>;
    if (typeof parsed['surfaceId'] === 'string' && parsed['paramValues'] && typeof parsed['paramValues'] === 'object') {
      return {
        content,
        state: {
          surfaceId: parsed['surfaceId'],
          paramValues: parsed['paramValues'] as Readonly<Record<string, string | number | boolean | null>>,
          ...(typeof parsed['program'] === 'string' ? { program: parsed['program'] } : {}),
        },
      };
    }
  } catch {
    // ignore malformed envelope JSON
  }
  return { content, state: null };
}

export function dehydrateCopilotHistoryForModel<
  TTurn extends { readonly role: 'user' | 'assistant' | 'system'; readonly text: string },
>(
  turns: readonly TTurn[],
  explicitActiveState?: PersistedOpenUIEnvelopeState | null,
): Array<{ readonly role: TTurn['role']; readonly text: string }> {
  let latestState: PersistedOpenUIEnvelopeState | null = explicitActiveState ?? null;
  const cleaned = turns.map((turn) => {
    if (turn.role !== 'assistant') return { role: turn.role, text: turn.text };
    const parsed = stripAssistantOpenUIStateEnvelope(turn.text);
    if (parsed.state) latestState = parsed.state;
    return { role: turn.role, text: parsed.content };
  });

  if (latestState && Object.keys(latestState.paramValues).length > 0) {
    for (let i = cleaned.length - 1; i >= 0; i -= 1) {
      const item = cleaned[i];
      if (item?.role === 'user') {
        const pairs = Object.entries(latestState.paramValues)
          .map(([k, v]) => `$${k}=${JSON.stringify(v)}`)
          .join(', ');
        cleaned[i] = {
          role: 'user',
          text: `[Active UI State (${latestState.surfaceId}): ${pairs}]\n${item.text}`,
        };
        break;
      }
    }
  }
  return cleaned;
}

function parseRefBracket(raw: string): string[] {
  const t = raw.trim();
  if (!t.startsWith('[') || !t.endsWith(']')) return [];
  const inner = t.slice(1, -1).trim();
  if (!inner) return [];
  return inner
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[A-Za-z_][A-Za-z0-9_]*$/u.test(s));
}

function splitTopArgs(argsBody: string): string[] {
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
    if (ch === '"') inStr = true;
    else if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      out.push(argsBody.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = argsBody.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

const NON_WIDGET_CALLEES = new Set([
  'Surface',
  'Source',
  'Param',
  'BindFilter',
  'VisibleWhen',
  'BindAction',
  'TriggerSlot',
]);

/**
 * Statement-level OpenUI delta merger (zero external package dependency) so `<CopilotPanel>`
 * automatically folds 2-line follow-up patches or `#delete` tombstones into the active program.
 */
export function mergeOpenUIDeltaInChat(baseProgram: string, deltaProgram: string): string {
  const baseTrimmed = baseProgram.trim();
  const deltaTrimmed = deltaProgram.trim();
  if (!baseTrimmed) return deltaTrimmed;
  if (!deltaTrimmed) return baseTrimmed;
  // If delta explicitly re-declares `root = Surface(...)`, treat it as a complete replacement unless it has `#delete`
  if (/^\s*root\s*=\s*Surface\s*\(/mu.test(deltaTrimmed) && !/#delete\s+/u.test(deltaTrimmed)) {
    return deltaTrimmed;
  }

  const order: string[] = [];
  const stmtByLhs = new Map<string, { callee: string; raw: string; argsBody: string }>();

  const ingest = (line: string): void => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//')) return;
    const del = DELETE_DIRECTIVE_RE.exec(trimmed);
    const delTarget = del?.[1] ?? del?.[2];
    if (delTarget) {
      stmtByLhs.delete(delTarget);
      return;
    }
    const decl = LHS_DECL_RE.exec(trimmed);
    if (!decl?.[1] || !decl[2]) return;
    const lhs = decl[1];
    if (!stmtByLhs.has(lhs)) order.push(lhs);
    stmtByLhs.set(lhs, { callee: decl[2], raw: trimmed, argsBody: decl[3] ?? '' });
  };

  for (const line of baseTrimmed.split(/\r?\n/u)) ingest(line);

  let inFlightTail = '';
  for (const line of deltaTrimmed.split(/\r?\n/u)) {
    const t = line.trim();
    if (!t || t.startsWith('//')) continue;
    if (DELETE_DIRECTIVE_RE.test(t) || LHS_DECL_RE.test(t)) {
      ingest(t);
    } else {
      inFlightTail = inFlightTail ? `${inFlightTail}\n${t}` : t;
    }
  }

  const rootEntry = stmtByLhs.get('root');
  if (rootEntry && rootEntry.callee === 'Surface') {
    const rootArgs = splitTopArgs(rootEntry.argsBody);
    if (rootArgs.length >= 4) {
      const validSources = new Set<string>();
      const validWidgets = new Set<string>();
      for (const lhs of order) {
        const entry = stmtByLhs.get(lhs);
        if (!entry) continue;
        if (entry.callee === 'Source') validSources.add(lhs);
        else if (!lhs.startsWith('$') && !NON_WIDGET_CALLEES.has(entry.callee)) validWidgets.add(lhs);
      }
      const nextSources = parseRefBracket(rootArgs[2] ?? '').filter((r) => validSources.has(r));
      for (const s of validSources) if (!nextSources.includes(s)) nextSources.push(s);
      const nextWidgets = parseRefBracket(rootArgs[3] ?? '').filter((r) => validWidgets.has(r));
      for (const w of validWidgets) if (!nextWidgets.includes(w)) nextWidgets.push(w);
      rootArgs[2] = `[${nextSources.join(', ')}]`;
      rootArgs[3] = `[${nextWidgets.join(', ')}]`;
      stmtByLhs.set('root', {
        callee: 'Surface',
        argsBody: rootArgs.join(', '),
        raw: `root = Surface(${rootArgs.join(', ')})`,
      });
    }
  }

  const lines: string[] = [];
  for (const lhs of order) {
    const item = stmtByLhs.get(lhs);
    if (item) lines.push(item.raw);
  }
  if (inFlightTail) lines.push(inFlightTail);
  return lines.join('\n');
}

export function extractLatestOpenUIProgramFromMarkdown(markdown: string): string | null {
  const clean = stripAssistantOpenUIStateEnvelope(markdown).content;
  let lastProgram: string | null = null;
  OPENUI_FENCE_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = OPENUI_FENCE_RE.exec(clean)) !== null) {
    if (m[2]?.trim()) lastProgram = m[2].trim();
  }
  if (lastProgram) return lastProgram;
  const unclosed = UNCLOSED_OPENUI_FENCE_RE.exec(clean);
  return unclosed?.[2]?.trim() ? unclosed[2].trim() : null;
}

/**
 * Rewrites any delta-only `openui` fence inside `assistantMarkdown` with the merged cumulative
 * OpenUI program from `baseProgram` so live & completed canvas rendering displays the full surface.
 */
export function resolveCumulativeOpenUIMarkdown(
  baseProgram: string | null,
  assistantMarkdown: string,
): { readonly displayMarkdown: string; readonly latestProgram: string | null } {
  const stripped = stripAssistantOpenUIStateEnvelope(assistantMarkdown).content;
  if (!baseProgram) {
    return {
      displayMarkdown: stripped,
      latestProgram: extractLatestOpenUIProgramFromMarkdown(stripped),
    };
  }
  let mergedLatest: string | null = baseProgram;
  let replacedClosed = false;
  const withClosedMerged = stripped.replace(OPENUI_FENCE_RE, (_full, lang: string, body: string) => {
    replacedClosed = true;
    const merged = mergeOpenUIDeltaInChat(baseProgram, body);
    mergedLatest = merged;
    return `\`\`\`${lang}\n${merged}\n\`\`\``;
  });
  if (replacedClosed) {
    return { displayMarkdown: withClosedMerged, latestProgram: mergedLatest };
  }
  const withUnclosedMerged = stripped.replace(
    UNCLOSED_OPENUI_FENCE_RE,
    (_full, lang: string, body: string) => {
      const merged = mergeOpenUIDeltaInChat(baseProgram, body);
      mergedLatest = merged;
      return `\`\`\`${lang}\n${merged}`;
    },
  );
  return { displayMarkdown: withUnclosedMerged, latestProgram: mergedLatest };
}
