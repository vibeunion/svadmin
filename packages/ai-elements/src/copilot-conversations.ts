/**
 * Multi-Session Copilot Conversation Persistence, Grouping, Keyboard Shortcuts,
 * Composer Skill/Switch Decorators & Dynamic-Height Thread Virtualization (`@svadmin/ai-elements`).
 */

import type { CopilotBranchedTurn } from './components/CopilotTurnItem.svelte';

export interface CopilotConversationSession {
  readonly id: string;
  readonly title: string;
  readonly resource?: string;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly pinned?: boolean;
  readonly turns: readonly CopilotBranchedTurn[];
  readonly activeSkillId?: string | null;
  readonly switchValues?: Readonly<Record<string, boolean>>;
}

export interface CopilotConversationGroup {
  readonly key: string;
  readonly label: string;
  readonly sessions: readonly CopilotConversationSession[];
}

export interface CopilotSkillMode {
  readonly id: string;
  readonly label: string;
  readonly instruction: string;
}

export interface CopilotSwitchOption {
  readonly id: string;
  readonly label: string;
  readonly defaultChecked?: boolean;
  readonly enabledInstruction: string;
  readonly disabledInstruction?: string;
}

export const DEFAULT_COPILOT_SKILLS: readonly CopilotSkillMode[] = [
  {
    id: 'audit',
    label: 'Read-Only Audit',
    instruction: '[Skill: Read-Only Audit — verify metrics strictly without proposing destructive writes]',
  },
  {
    id: 'openui',
    label: 'OpenUI Canvas',
    instruction: '[Skill: OpenUI Canvas — respond with an interactive ```openui surface declaration]',
  },
  {
    id: 'triage',
    label: 'Deep Triage',
    instruction: '[Skill: Deep Triage — rank root causes, affected records, and concrete remediation steps]',
  },
];

const IN_MEMORY_SESSION_FALLBACK = new Map<string, string>();
const MAX_PERSISTED_SESSIONS = 40;

export function buildCopilotSessionStorageKey(scopeKey = 'default'): string {
  const safeScope = scopeKey.trim().replace(/[^A-Za-z0-9:_-]+/gu, '_') || 'default';
  return `svadmin:copilot:sessions:v1:${safeScope}`;
}

function sanitizeTurnForPersistence(turn: CopilotBranchedTurn): CopilotBranchedTurn {
  return {
    id: turn.id,
    attachments: turn.attachments.map((att) => ({
      id: att.id,
      name: att.name,
      mimeType: att.mimeType,
      sizeBytes: att.sizeBytes,
      ...(att.contentPreview ? { contentPreview: att.contentPreview.slice(0, 1024) } : {}),
    })),
    activeBranchIndex: turn.activeBranchIndex,
    branches: turn.branches.map((b) => ({
      branchId: b.branchId,
      requestId: b.requestId,
      prompt: b.prompt,
      text: b.text,
      ...(b.displayMarkdown !== undefined ? { displayMarkdown: b.displayMarkdown } : {}),
      ...(b.openUIProgram !== undefined ? { openUIProgram: b.openUIProgram } : {}),
      ...(b.thoughtNodes !== undefined ? { thoughtNodes: b.thoughtNodes } : {}),
      status: b.status === 'streaming' || b.status === 'queued' ? 'cancelled' : b.status,
      ...(b.feedback !== undefined ? { feedback: b.feedback } : {}),
    })),
  };
}

export function deriveCopilotSessionTitle(
  turns: readonly CopilotBranchedTurn[],
  fallbackResource?: string,
): string {
  for (const t of turns) {
    const firstPrompt = t.branches[t.activeBranchIndex]?.prompt ?? t.branches[0]?.prompt;
    if (firstPrompt && !firstPrompt.startsWith('Initial insights ·')) {
      const cleaned = firstPrompt.replace(/\s+/gu, ' ').trim();
      if (cleaned.length > 0) {
        return cleaned.length > 42 ? `${cleaned.slice(0, 41)}…` : cleaned;
      }
    }
  }
  return fallbackResource ? `${fallbackResource} session` : 'New conversation';
}

export function loadPersistedCopilotSessions(
  scopeKey = 'default',
  customStorage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): readonly CopilotConversationSession[] {
  const key = buildCopilotSessionStorageKey(scopeKey);
  let raw: string | null;
  try {
    const store =
      customStorage !== undefined
        ? customStorage
        : typeof globalThis.window !== 'undefined'
          ? globalThis.window.localStorage
          : null;
    raw = store ? store.getItem(key) : (IN_MEMORY_SESSION_FALLBACK.get(key) ?? null);
  } catch {
    raw = IN_MEMORY_SESSION_FALLBACK.get(key) ?? null;
  }
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const sessions: CopilotConversationSession[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      if (typeof rec['id'] !== 'string' || !Array.isArray(rec['turns'])) continue;
      sessions.push({
        id: rec['id'],
        title: typeof rec['title'] === 'string' && rec['title'].trim() ? rec['title'] : 'Conversation',
        ...(typeof rec['resource'] === 'string' ? { resource: rec['resource'] } : {}),
        createdAt: typeof rec['createdAt'] === 'number' ? rec['createdAt'] : Date.now(),
        updatedAt: typeof rec['updatedAt'] === 'number' ? rec['updatedAt'] : Date.now(),
        ...(typeof rec['pinned'] === 'boolean' ? { pinned: rec['pinned'] } : {}),
        turns: (rec['turns'] as CopilotBranchedTurn[]).map(sanitizeTurnForPersistence),
        ...(typeof rec['activeSkillId'] === 'string' || rec['activeSkillId'] === null
          ? { activeSkillId: rec['activeSkillId'] as string | null }
          : {}),
        ...(rec['switchValues'] && typeof rec['switchValues'] === 'object'
          ? { switchValues: rec['switchValues'] as Readonly<Record<string, boolean>> }
          : {}),
      });
    }
    return sessions.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function savePersistedCopilotSessions(
  scopeKey: string,
  sessions: readonly CopilotConversationSession[],
  customStorage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): void {
  const key = buildCopilotSessionStorageKey(scopeKey);
  const trimmed = [...sessions]
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt)
    .slice(0, MAX_PERSISTED_SESSIONS)
    .map((s) => ({
      ...s,
      turns: s.turns.map(sanitizeTurnForPersistence),
    }));
  const serialized = JSON.stringify(trimmed);
  IN_MEMORY_SESSION_FALLBACK.set(key, serialized);
  try {
    const store =
      customStorage !== undefined
        ? customStorage
        : typeof globalThis.window !== 'undefined'
          ? globalThis.window.localStorage
          : null;
    store?.setItem(key, serialized);
  } catch {
    // Quota or SSR environments fall back cleanly to IN_MEMORY_SESSION_FALLBACK
  }
}

export function groupCopilotConversations(
  sessions: readonly CopilotConversationSession[],
  options: {
    readonly searchQuery?: string;
    readonly groupBy?: 'resource' | 'date';
    readonly nowMs?: number;
  } = {},
): readonly CopilotConversationGroup[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  const filtered = q
    ? sessions.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          (s.resource?.toLowerCase().includes(q) ?? false) ||
          s.turns.some((t) =>
            t.branches.some(
              (b) => b.prompt.toLowerCase().includes(q) || b.text.toLowerCase().includes(q),
            ),
          ),
      )
    : [...sessions];

  const sorted = [...filtered].sort(
    (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt,
  );

  const mode = options.groupBy ?? 'date';
  const now = options.nowMs ?? Date.now();
  const dayMs = 86_400_000;
  const buckets = new Map<string, { label: string; items: CopilotConversationSession[] }>();

  for (const session of sorted) {
    let key: string;
    let label: string;
    if (session.pinned) {
      key = 'pinned';
      label = 'Pinned';
    } else if (mode === 'resource') {
      key = session.resource ?? 'workspace';
      label = session.resource ?? 'Workspace';
    } else {
      const age = Math.max(0, now - session.updatedAt);
      if (age < dayMs) {
        key = 'today';
        label = 'Today';
      } else if (age < 2 * dayMs) {
        key = 'yesterday';
        label = 'Yesterday';
      } else if (age < 7 * dayMs) {
        key = 'week';
        label = 'Previous 7 Days';
      } else {
        key = 'older';
        label = 'Older';
      }
    }
    const existing = buckets.get(key);
    if (existing) existing.items.push(session);
    else buckets.set(key, { label, items: [session] });
  }

  return [...buckets.entries()].map(([key, val]) => ({
    key,
    label: val.label,
    sessions: val.items,
  }));
}

export type CopilotSessionShortcutAction =
  | { readonly type: 'toggle_drawer' }
  | { readonly type: 'new_session' }
  | { readonly type: 'select_session'; readonly sessionId: string; readonly index: number };

export interface MatchCopilotSessionShortcutOptions {
  /** Customizes Cmd/Ctrl+K behavior (`'toggle_drawer'` default on panel root, `'new_session'` inside conversation manager). */
  readonly cmdKAction?: 'toggle_drawer' | 'new_session';
}

export function matchCopilotSessionShortcut(
  event: Pick<KeyboardEvent, 'key' | 'altKey' | 'metaKey' | 'ctrlKey' | 'shiftKey'>,
  orderedSessions: readonly CopilotConversationSession[],
  options?: MatchCopilotSessionShortcutOptions,
): CopilotSessionShortcutAction | null {
  const mod = event.metaKey || event.ctrlKey;
  if (mod && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
    return { type: options?.cmdKAction ?? 'toggle_drawer' };
  }
  if (mod && !event.altKey && event.shiftKey && event.key.toLowerCase() === 'k') {
    return { type: 'new_session' };
  }
  if (event.altKey && !mod && !event.shiftKey && event.key.toLowerCase() === 'n') {
    return { type: 'new_session' };
  }
  if (event.altKey && !mod && !event.shiftKey && /^[1-9]$/u.test(event.key)) {
    const idx = Number(event.key) - 1;
    const target = orderedSessions[idx];
    if (target) {
      return { type: 'select_session', sessionId: target.id, index: idx };
    }
  }
  return null;
}

export function decoratePromptWithSkillAndSwitches(
  rawPrompt: string,
  options: {
    readonly activeSkill?: CopilotSkillMode | null;
    readonly switches?: readonly CopilotSwitchOption[];
    readonly switchValues?: Readonly<Record<string, boolean>>;
  },
): string {
  const directives: string[] = [];
  if (options.activeSkill) {
    directives.push(options.activeSkill.instruction);
  }
  for (const sw of options.switches ?? []) {
    const enabled = options.switchValues?.[sw.id] ?? Boolean(sw.defaultChecked);
    if (enabled && sw.enabledInstruction) {
      directives.push(sw.enabledInstruction);
    } else if (!enabled && sw.disabledInstruction) {
      directives.push(sw.disabledInstruction);
    }
  }
  if (directives.length === 0) return rawPrompt;
  return `${directives.join('\n')}\n${rawPrompt}`;
}

export interface VirtualizedTurnWindowInput<TTurn extends { readonly id: string }> {
  readonly turns: readonly TTurn[];
  readonly measuredHeights?: Readonly<Record<string, number>>;
  readonly scrollTop: number;
  readonly viewportHeight: number;
  readonly estimatedTurnHeight?: number;
  readonly overscanCount?: number;
  readonly virtualizeThreshold?: number;
}

export interface VirtualizedTurnWindowResult<TTurn> {
  readonly virtualized: boolean;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly visibleTurns: readonly TTurn[];
  readonly topSpacerPx: number;
  readonly bottomSpacerPx: number;
  readonly totalHeightPx: number;
}

/**
 * Dynamic-height prefix-sum virtualizer for long Copilot threads (200-1,000+ turns).
 * Renders 100% of items without spacer overhead below `virtualizeThreshold` (default 40),
 * and windows only visible + overscan turns with exact measured heights above threshold.
 */
export function computeVirtualizedTurnWindow<TTurn extends { readonly id: string }>(
  input: VirtualizedTurnWindowInput<TTurn>,
): VirtualizedTurnWindowResult<TTurn> {
  const total = input.turns.length;
  const threshold = Math.max(1, input.virtualizeThreshold ?? 40);
  const est = Math.max(32, input.estimatedTurnHeight ?? 148);
  const heights = input.measuredHeights ?? {};

  const offsets = new Float64Array(total + 1);
  for (let i = 0; i < total; i += 1) {
    const id = input.turns[i]?.id ?? '';
    const h = heights[id];
    const itemHeight = typeof h === 'number' && Number.isFinite(h) && h > 16 ? h : est;
    offsets[i + 1] = (offsets[i] ?? 0) + itemHeight;
  }
  const totalHeightPx = offsets[total] ?? 0;

  if (total < threshold || input.viewportHeight <= 0) {
    return {
      virtualized: false,
      startIndex: 0,
      endIndex: total,
      visibleTurns: input.turns,
      topSpacerPx: 0,
      bottomSpacerPx: 0,
      totalHeightPx,
    };
  }

  const overscan = Math.max(1, input.overscanCount ?? 4);
  const viewTop = Math.max(0, input.scrollTop);
  const viewBottom = viewTop + Math.max(est, input.viewportHeight);

  // Binary search first turn whose bottom > viewTop
  let lo = 0;
  let hi = total - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((offsets[mid + 1] ?? 0) <= viewTop) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  const firstVisible = lo;

  let lastVisible = firstVisible;
  while (lastVisible < total && (offsets[lastVisible] ?? 0) < viewBottom) {
    lastVisible += 1;
  }

  const startIndex = Math.max(0, firstVisible - overscan);
  const endIndex = Math.min(total, lastVisible + overscan);
  const topSpacerPx = offsets[startIndex] ?? 0;
  const bottomSpacerPx = Math.max(0, totalHeightPx - (offsets[endIndex] ?? totalHeightPx));

  return {
    virtualized: true,
    startIndex,
    endIndex,
    visibleTurns: input.turns.slice(startIndex, endIndex),
    topSpacerPx,
    bottomSpacerPx,
    totalHeightPx,
  };
}

export function shouldStickCopilotThreadToBottom(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
  tolerancePx = 56,
): boolean {
  if (scrollHeight <= clientHeight) return true;
  return scrollHeight - (scrollTop + clientHeight) <= tolerancePx;
}

export function togglePinCopilotSession(
  sessions: readonly CopilotConversationSession[],
  sessionId: string,
): CopilotConversationSession[] {
  return sessions
    .map((session) =>
      session.id === sessionId ? { ...session, pinned: !session.pinned } : { ...session },
    )
    .sort(
      (a, b) =>
        Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt,
    );
}

export function renameCopilotSession(
  sessions: readonly CopilotConversationSession[],
  sessionId: string,
  nextTitle: string,
): CopilotConversationSession[] {
  const title = nextTitle.trim();
  if (!title) return sessions.map((session) => ({ ...session }));
  return sessions.map((session) =>
    session.id === sessionId ? { ...session, title, updatedAt: Date.now() } : { ...session },
  );
}

export function exportCopilotSession(
  session: CopilotConversationSession,
  format: 'markdown' | 'json',
): string {
  if (format === 'json') {
    return JSON.stringify(
      {
        id: session.id,
        title: session.title,
        ...(session.resource ? { resource: session.resource } : {}),
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        pinned: Boolean(session.pinned),
        turns: session.turns.map((turn) => ({
          id: turn.id,
          attachments: turn.attachments.map((att) => ({
            id: att.id,
            name: att.name,
            mimeType: att.mimeType,
            sizeBytes: att.sizeBytes,
          })),
          activeBranchIndex: turn.activeBranchIndex,
          branches: turn.branches.map((branch) => ({
            branchId: branch.branchId,
            prompt: branch.prompt,
            text: branch.text,
            ...(branch.displayMarkdown !== undefined ? { displayMarkdown: branch.displayMarkdown } : {}),
            ...(branch.openUIProgram ? { openUIProgram: branch.openUIProgram } : {}),
            status: branch.status,
          })),
        })),
      },
      null,
      2,
    );
  }

  const lines: string[] = [`# ${session.title}`, ''];
  if (session.resource) lines.push(`- Resource: ${session.resource}`);
  lines.push(`- Session ID: ${session.id}`);
  lines.push(`- Created: ${new Date(session.createdAt).toISOString()}`);
  lines.push(`- Updated: ${new Date(session.updatedAt).toISOString()}`);
  if (session.pinned) lines.push('- Pinned: yes');
  lines.push('');

  session.turns.forEach((turn, index) => {
    const branch =
      turn.branches[Math.max(0, Math.min(turn.activeBranchIndex, turn.branches.length - 1))] ??
      turn.branches[0];
    if (!branch) return;
    lines.push(`## Turn ${index + 1}`);
    lines.push('');
    if (turn.attachments.length > 0) {
      lines.push(`Attachments: ${turn.attachments.map((att) => att.name).join(', ')}`);
      lines.push('');
    }
    lines.push('### User');
    lines.push('');
    lines.push(branch.prompt);
    lines.push('');
    lines.push('### Assistant');
    lines.push('');
    const responseText = branch.displayMarkdown ?? branch.text;
    if (responseText.trim()) {
      lines.push(responseText);
      lines.push('');
    }
    if (branch.openUIProgram && !responseText.includes(branch.openUIProgram)) {
      lines.push('```openui');
      lines.push(branch.openUIProgram);
      lines.push('```');
      lines.push('');
    }
  });

  return lines.join('\n').trimEnd() + '\n';
}
