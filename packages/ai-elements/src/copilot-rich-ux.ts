/**
 * Agentic RICH UX Engine for `<CopilotPanel>` (`@svadmin/ai-elements`):
 * 1. Streaming `ChatMessagePart` (`reasoning` / `tool-call` / `tool-result` / `approval`) ->
 *    `ThoughtChainNode[]` folding with automatic step duration timing;
 * 2. Keyboard-first `/` Slash Command & `@` Resource/Record Mention trigger detection,
 *    filtering, and caret-accurate token insertion;
 * 3. Multimodal Clipboard Paste (`onpaste`) & Drag-and-Drop (`ondrop`) attachment reader
 *    with base64 `imageDataUrl` thumbnail previews and bounded text/CSV/JSON previews.
 */

import type { ChatMessagePart, ResourceDefinition } from '@svadmin/core';
import type { ThoughtChainNode } from './thought-chain.js';

export interface RichCopilotAttachment {
  readonly id: string;
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly contentPreview?: string;
  readonly imageDataUrl?: string;
}

export interface ThoughtStepClockMap {
  readonly [stepKey: string]: number;
}

export interface FoldThoughtPartResult {
  readonly nodes: readonly ThoughtChainNode[];
  readonly clocks: ThoughtStepClockMap;
}

/**
 * Folds a non-text `ChatMessagePart` (`reasoning`, `tool-call`, `tool-result`, `approval`)
 * into an immutable `ThoughtChainNode[]` array with millisecond elapsed durations.
 */
export function foldChatPartIntoThoughtNodes(
  currentNodes: readonly ThoughtChainNode[],
  clocks: ThoughtStepClockMap,
  part: ChatMessagePart,
  nowMs = Date.now(),
): FoldThoughtPartResult {
  if (part.type === 'reasoning') {
    const key = part.id ?? 'reasoning-trace';
    const existingIdx = currentNodes.findIndex((n) => n.key === key);
    const nextClocks = existingIdx < 0 ? { ...clocks, [key]: nowMs } : clocks;
    const started = nextClocks[key] ?? nowMs;
    const isFinished = part.streaming === false;
    const node: ThoughtChainNode = {
      key,
      title: 'Reasoning & Analysis',
      description:
        existingIdx >= 0
          ? `${currentNodes[existingIdx]?.description ?? ''}${part.text}`
          : part.text,
      status: isFinished ? 'success' : 'running',
      ...(isFinished ? { durationMs: Math.max(0, nowMs - started) } : {}),
    };
    const nodes =
      existingIdx >= 0
        ? currentNodes.map((n, i) => (i === existingIdx ? node : n))
        : [...currentNodes, node];
    return { nodes, clocks: nextClocks };
  }

  if (part.type === 'tool-call') {
    const key = part.callId ?? part.id ?? `tool:${part.tool}`;
    const existingIdx = currentNodes.findIndex((n) => n.key === key);
    const nextClocks = existingIdx < 0 ? { ...clocks, [key]: nowMs } : clocks;
    const isError = part.state === 'output-error' || part.state === 'output-denied';
    const isDone = part.state === 'output-available';
    const inputPayload =
      part.input && typeof part.input === 'object' && !Array.isArray(part.input)
        ? (part.input as Record<string, unknown>)
        : JSON.stringify(part.input ?? {});

    // 自动标记并发运行中的兄弟工具调用，使其在 ThoughtChain 中按并行 DAG 泳道展示
    const concurrentSibling =
      existingIdx < 0
        ? currentNodes.find(
            (n) => n.key !== key && n.status === 'running' && !n.key.startsWith('reasoning'),
          )
        : undefined;
    const parallelGroup = concurrentSibling
      ? (concurrentSibling.parallelGroup ?? `parallel-${concurrentSibling.key}`)
      : undefined;

    const node: ThoughtChainNode = {
      key,
      title: `Tool · ${part.tool}`,
      status: isError ? 'error' : isDone ? 'success' : 'running',
      startedAtMs: nextClocks[key] ?? nowMs,
      input: inputPayload,
      ...(parallelGroup ? { parallelGroup } : {}),
      ...(isDone || isError ? { durationMs: Math.max(0, nowMs - (nextClocks[key] ?? nowMs)) } : {}),
    };
    let nodes =
      existingIdx >= 0
        ? currentNodes.map((n, i) => (i === existingIdx ? { ...n, ...node } : n))
        : [...currentNodes, node];
    if (concurrentSibling && !concurrentSibling.parallelGroup && parallelGroup) {
      nodes = nodes.map((n) => (n.key === concurrentSibling.key ? { ...n, parallelGroup } : n));
    }
    return { nodes, clocks: nextClocks };
  }

  if (part.type === 'tool-result') {
    const key = part.callId ?? part.id ?? `tool:${part.tool}`;
    const started = clocks[key];
    const durationMs = started !== undefined ? Math.max(0, nowMs - started) : undefined;
    const existingIdx = currentNodes.findIndex((n) => n.key === key);
    const prev = existingIdx >= 0 ? currentNodes[existingIdx] : undefined;
    const updated: ThoughtChainNode = {
      ...prev,
      key,
      title: prev?.title ?? `Tool · ${part.tool}`,
      ...(prev?.input !== undefined ? { input: prev.input } : {}),
      status: part.error ? 'error' : 'success',
      ...(part.output !== undefined ? { output: part.output } : {}),
      ...(part.error ? { error: part.error } : {}),
      ...(durationMs !== undefined ? { durationMs } : {}),
    };
    const nodes =
      existingIdx >= 0
        ? currentNodes.map((n, i) => (i === existingIdx ? updated : n))
        : [...currentNodes, updated];
    return { nodes, clocks };
  }

  if (part.type === 'approval') {
    const key = `approval:${part.approvalId}`;
    const node: ThoughtChainNode = {
      key,
      title: `Approval · ${part.tool}`,
      description: part.description,
      input: part.input,
      status: part.approved === true ? 'success' : part.approved === false ? 'error' : 'pending',
    };
    const existingIdx = currentNodes.findIndex((n) => n.key === key);
    const nodes =
      existingIdx >= 0
        ? currentNodes.map((n, i) => (i === existingIdx ? node : n))
        : [...currentNodes, node];
    return { nodes, clocks };
  }

  return { nodes: currentNodes, clocks };
}

export function finalizeRunningThoughtNodes(
  nodes: readonly ThoughtChainNode[],
  outcome: 'success' | 'error' | 'abort' = 'success',
): readonly ThoughtChainNode[] {
  return nodes.map((n) => (n.status === 'running' ? { ...n, status: outcome } : n));
}

export type ComposerTriggerKind = 'slash' | 'mention';

export interface ActiveComposerTrigger {
  readonly kind: ComposerTriggerKind;
  readonly query: string;
  readonly replaceStart: number;
  readonly replaceEnd: number;
}

export interface CopilotSuggestionItem {
  readonly id: string;
  readonly kind: ComposerTriggerKind;
  readonly label: string;
  readonly description: string;
  readonly insertText: string;
}

/**
 * Detects an active `/` slash command or `@` entity mention token right before `caretIndex`.
 */
export function detectComposerTrigger(
  draft: string,
  caretIndex = draft.length,
): ActiveComposerTrigger | null {
  const safeCaret = Math.max(0, Math.min(caretIndex, draft.length));
  const prefix = draft.slice(0, safeCaret);

  // Slash command: `/` at start of input or preceded by whitespace
  const slashMatch = /(?:^|\s)(\/[A-Za-z0-9_-]*)$/u.exec(prefix);
  if (slashMatch?.[1]) {
    const token = slashMatch[1];
    const replaceStart = safeCaret - token.length;
    return {
      kind: 'slash',
      query: token.slice(1).toLowerCase(),
      replaceStart,
      replaceEnd: safeCaret,
    };
  }

  // Entity mention: `@` at start of input or preceded by whitespace
  const mentionMatch = /(?:^|\s)(@[A-Za-z0-9_#:/.-]*)$/u.exec(prefix);
  if (mentionMatch?.[1]) {
    const token = mentionMatch[1];
    const replaceStart = safeCaret - token.length;
    return {
      kind: 'mention',
      query: token.slice(1).toLowerCase(),
      replaceStart,
      replaceEnd: safeCaret,
    };
  }

  return null;
}

export function buildCopilotSuggestionItems(options: {
  readonly trigger: ActiveComposerTrigger | null;
  readonly resources: readonly ResourceDefinition[];
  readonly currentResource?: string;
  readonly selectedRecordId?: string | number;
}): readonly CopilotSuggestionItem[] {
  const { trigger, resources, currentResource, selectedRecordId } = options;
  if (!trigger) return [];

  if (trigger.kind === 'slash') {
    const target = currentResource ?? 'workspace';
    const allSlash: CopilotSuggestionItem[] = [
      {
        id: 'slash-summarize',
        kind: 'slash',
        label: '/summarize',
        description: `Summarize key metrics & risks in ${target}`,
        insertText: `Summarize operational status and key risks for ${target} `,
      },
      {
        id: 'slash-surface',
        kind: 'slash',
        label: '/surface',
        description: `Generate interactive OpenUI dashboard for ${target}`,
        insertText: `Generate an interactive OpenUI operational dashboard for ${target} `,
      },
      {
        id: 'slash-anomalies',
        kind: 'slash',
        label: '/anomalies',
        description: `Detect anomalies and SLA outliers in ${target}`,
        insertText: `Inspect anomalies and SLA outliers in ${target} `,
      },
      {
        id: 'slash-filter',
        kind: 'slash',
        label: '/filter',
        description: 'Build parameterized filter query with [status=active]',
        insertText: `Filter ${target} where [status=active] `,
      },
      {
        id: 'slash-export',
        kind: 'slash',
        label: '/export',
        description: `Prepare formatted export summary for ${target}`,
        insertText: `Prepare an audit-ready export summary for ${target} `,
      },
    ];
    return allSlash.filter(
      (item) => !trigger.query || item.label.slice(1).toLowerCase().includes(trigger.query),
    );
  }

  const mentionItems: CopilotSuggestionItem[] = [];
  if (currentResource && selectedRecordId !== undefined) {
    const pinned = `@${currentResource}#${String(selectedRecordId)}`;
    mentionItems.push({
      id: `mention-active-${pinned}`,
      kind: 'mention',
      label: pinned,
      description: 'Active selected record',
      insertText: `${pinned} `,
    });
  }
  const seenNames = new Set<string>();
  if (currentResource) {
    seenNames.add(currentResource);
    mentionItems.push({
      id: `mention-res-${currentResource}`,
      kind: 'mention',
      label: `@${currentResource}`,
      description: 'Current active resource',
      insertText: `@${currentResource} `,
    });
  }
  for (const res of resources) {
    if (seenNames.has(res.name)) continue;
    seenNames.add(res.name);
    mentionItems.push({
      id: `mention-res-${res.name}`,
      kind: 'mention',
      label: `@${res.name}`,
      description: res.label ?? `Resource · ${res.name}`,
      insertText: `@${res.name} `,
    });
  }

  return mentionItems.filter(
    (item) => !trigger.query || item.label.slice(1).toLowerCase().includes(trigger.query),
  );
}

export function applyComposerSuggestion(
  draft: string,
  trigger: ActiveComposerTrigger,
  suggestion: CopilotSuggestionItem,
): { readonly nextDraft: string; readonly nextCaret: number } {
  const before = draft.slice(0, trigger.replaceStart);
  const after = draft.slice(trigger.replaceEnd).replace(/^\s+/u, '');
  const nextDraft = `${before}${suggestion.insertText}${after}`;
  return {
    nextDraft,
    nextCaret: before.length + suggestion.insertText.length,
  };
}

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  if (typeof FileReader === 'undefined') return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : undefined);
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

/**
 * Reads multimodal files from `<input type="file">`, `ClipboardEvent` (`onpaste`), or `DragEvent` (`ondrop`),
 * generating inline `imageDataUrl` thumbnails for pasted screenshots (`<= 512 KB`) and `contentPreview` for text/CSV/JSON.
 */
export async function readMultimodalCopilotFiles(
  files: Iterable<File>,
  nextId: () => string,
): Promise<RichCopilotAttachment[]> {
  const out: RichCopilotAttachment[] = [];
  for (const file of files) {
    const mimeType = file.type || 'application/octet-stream';
    let contentPreview: string | undefined;
    let imageDataUrl: string | undefined;

    if (mimeType.startsWith('image/') && file.size <= 524_288) {
      imageDataUrl = await readFileAsDataUrl(file);
    } else if (
      file.size <= 32_768 &&
      (mimeType.startsWith('text/') || /\.(?:csv|json|md|txt|tsv|yaml|yml)$/iu.test(file.name))
    ) {
      try {
        contentPreview = (await file.text()).slice(0, 2000);
      } catch {
        contentPreview = undefined;
      }
    }

    out.push({
      id: nextId(),
      name: file.name || (mimeType.startsWith('image/') ? `clipboard-${Date.now()}.png` : 'attachment'),
      mimeType,
      sizeBytes: file.size,
      ...(contentPreview ? { contentPreview } : {}),
      ...(imageDataUrl ? { imageDataUrl } : {}),
    });
  }
  return out;
}

export function extractClipboardFiles(clipboardData: DataTransfer | null | undefined): File[] {
  if (!clipboardData) return [];
  const direct = Array.from(clipboardData.files ?? []);
  if (direct.length > 0) return direct;
  const fromItems: File[] = [];
  for (const item of Array.from(clipboardData.items ?? [])) {
    if (item.kind === 'file') {
      const f = item.getAsFile();
      if (f) fromItems.push(f);
    }
  }
  return fromItems;
}
