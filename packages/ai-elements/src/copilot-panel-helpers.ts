import type { ChatMessage, ChatMessagePart, ChatProvider } from './contracts.js';
import type { PendingGenerativeApproval } from './chat-session.svelte.js';
import type {
  CopilotBranchedTurn,
  CopilotTurnAttachment,
  CopilotTurnBranchVersion,
} from './components/CopilotTurnItem.svelte';
import {
  dehydrateCopilotHistoryForModel,
  type PersistedOpenUIEnvelopeState,
} from './openui-chat-loop.js';

export type CopilotPanelSlot = 'root' | 'header' | 'contextBar' | 'thread' | 'composer';

export type CopilotSemanticResolver =
  | Partial<Readonly<Record<CopilotPanelSlot, string | undefined>>>
  | ((ctx: {
      readonly props: Readonly<Record<string, unknown>>;
    }) => Partial<Readonly<Record<CopilotPanelSlot, string | undefined>>> | undefined);

export function resolveSemanticAnatomy<TSlot extends string>(options: {
  readonly component: string;
  readonly slots: readonly TSlot[];
  readonly props: Readonly<Record<string, unknown>>;
  readonly baseStyle?: string | undefined;
  readonly classNames?:
    | Partial<Readonly<Record<TSlot, string | undefined>>>
    | ((ctx: { readonly props: Readonly<Record<string, unknown>> }) => Partial<Readonly<Record<TSlot, string | undefined>>> | undefined)
    | undefined;
  readonly styles?:
    | Partial<Readonly<Record<TSlot, string | undefined>>>
    | ((ctx: { readonly props: Readonly<Record<string, unknown>> }) => Partial<Readonly<Record<TSlot, string | undefined>>> | undefined)
    | undefined;
}): {
  readonly classes: Readonly<Record<TSlot, string>>;
  readonly styles: Readonly<Record<TSlot, string | undefined>>;
} {
  void options.component;
  const cls =
    typeof options.classNames === 'function'
      ? options.classNames({ props: options.props })
      : options.classNames;
  const st =
    typeof options.styles === 'function'
      ? options.styles({ props: options.props })
      : options.styles;
  const classes: Record<string, string> = {};
  const styles: Record<string, string | undefined> = {};
  for (const s of options.slots) {
    classes[s] = cls?.[s] ?? '';
    styles[s] =
      s === 'root'
        ? [options.baseStyle, st?.[s]].filter(Boolean).join('; ') || undefined
        : st?.[s];
  }
  return {
    classes: classes as Readonly<Record<TSlot, string>>,
    styles: styles as Readonly<Record<TSlot, string | undefined>>,
  };
}

export function activeBranchOfTurn(t: CopilotBranchedTurn): CopilotTurnBranchVersion | undefined {
  return t.branches[Math.max(0, Math.min(t.activeBranchIndex, Math.max(0, t.branches.length - 1)))];
}

export function buildCopilotLeafUserMessage(
  branchId: string,
  nextPrompt: string,
  attachments: readonly CopilotTurnAttachment[],
): ChatMessage[] {
  const parts: ChatMessagePart[] = [{ type: 'text', text: nextPrompt }];
  for (const att of attachments) {
    if (att.imageDataUrl) {
      parts.push({ type: 'image', src: att.imageDataUrl, alt: att.name });
    }
    const attSummary = att.contentPreview
      ? `[Attachment: ${att.name} (${att.mimeType})]\n${att.contentPreview}`
      : `[Attachment: ${att.name} (${att.mimeType}, ${att.sizeBytes}B)]`;
    parts.push({ type: 'text', text: attSummary });
  }
  return [
    {
      id: `${branchId}-leaf`,
      role: 'user',
      parts,
      createdAt: Date.now(),
      status: 'complete',
    },
  ];
}

export function createLiveHistoryChatProvider(options: {
  readonly baseProvider: ChatProvider;
  readonly getTurns: () => readonly CopilotBranchedTurn[];
  readonly getEnableMultiTurn: () => boolean;
  readonly getActiveOpenUIState: () => PersistedOpenUIEnvelopeState | null;
}): ChatProvider {
  return {
    sendMessage(queuedLeafMessages, sendOptions) {
      const leaf = queuedLeafMessages.at(-1);
      const rawTurns: Array<{ role: 'user' | 'assistant'; text: string; idPrefix: string }> = [];
      for (const prev of options.getTurns()) {
        const branch = activeBranchOfTurn(prev);
        if (!branch) continue;
        if (leaf && `${branch.branchId}-leaf` === leaf.id) break;
        if (branch.text.trim() && branch.status !== 'cancelled' && branch.status !== 'queued') {
          rawTurns.push({ role: 'user', text: branch.prompt, idPrefix: `${branch.branchId}-u` });
          rawTurns.push({ role: 'assistant', text: branch.text, idPrefix: `${branch.branchId}-a` });
        }
      }
      const leafText = leaf?.parts.map((p) => ('text' in p ? p.text : '')).join('\n') ?? '';
      const dehydrated = options.getEnableMultiTurn()
        ? dehydrateCopilotHistoryForModel(
            leaf ? [...rawTurns, { role: 'user' as const, text: leafText }] : rawTurns,
            options.getActiveOpenUIState(),
          )
        : leaf
          ? [...rawTurns, { role: 'user' as const, text: leafText }]
          : rawTurns;

      const priorCount = leaf ? dehydrated.length - 1 : dehydrated.length;
      const priorCompleted: ChatMessage[] = [];
      for (let i = 0; i < priorCount; i += 1) {
        const item = dehydrated[i];
        const meta = rawTurns[i];
        if (!item || !meta) continue;
        priorCompleted.push({
          id: meta.idPrefix,
          role: item.role,
          parts: [{ type: 'text', text: item.text }],
          createdAt: Date.now(),
          status: 'complete',
        });
      }
      const nextLeaf: ChatMessage | undefined = leaf
        ? {
            ...leaf,
            parts: [
              { type: 'text', text: dehydrated.at(-1)?.text ?? leafText },
              ...leaf.parts.slice(1),
            ],
          }
        : undefined;
      return options.baseProvider.sendMessage(
        nextLeaf ? [...priorCompleted, nextLeaf] : queuedLeafMessages,
        sendOptions,
      );
    },
  };
}

export function extractApprovalDiffEntries(
  op: PendingGenerativeApproval['operation'],
): Array<{ key: string; nextVal: string }> {
  const rec = op as unknown as Record<string, unknown>;
  const payload =
    (rec['values'] && typeof rec['values'] === 'object' ? rec['values'] : undefined) ??
    (rec['patch'] && typeof rec['patch'] === 'object' ? rec['patch'] : undefined) ??
    (rec['data'] && typeof rec['data'] === 'object' ? rec['data'] : undefined);
  if (!payload || Array.isArray(payload)) return [];
  return Object.entries(payload as Record<string, unknown>)
    .slice(0, 6)
    .map(([key, val]) => ({ key, nextVal: typeof val === 'string' ? val : JSON.stringify(val) }));
}
