/**
 * Per-Session Queued Streaming Controller Pool for Multi-Session `<CopilotPanel>` (`@svadmin/ai-elements`).
 */

import {
  createQueuedChatController,
  type QueuedChatController,
} from './chat-provider-queue.js';
import type { ChatMessagePart, ChatProvider } from './contracts.js';
import type {
  CopilotBranchedTurn,
  CopilotTurnBranchVersion,
} from './components/CopilotTurnItem.svelte';
import {
  activeBranchOfTurn,
  createLiveHistoryChatProvider,
} from './copilot-panel-helpers.js';
import {
  finalizeRunningThoughtNodes,
  foldChatPartIntoThoughtNodes,
} from './copilot-rich-ux.js';
import {
  resolveCumulativeOpenUIMarkdown,
  wrapAssistantOpenUIStateEnvelope,
  type PersistedOpenUIEnvelopeState,
} from './openui-chat-loop.js';

export interface CopilotSessionControllerPoolOptions {
  readonly getEnableMultiTurn: () => boolean;
  readonly getActiveOpenUIState: () => PersistedOpenUIEnvelopeState | null;
  readonly getTurnsForSession: (sessionId: string) => readonly CopilotBranchedTurn[];
  readonly setTurnsForSession: (
    sessionId: string,
    updater: (prev: readonly CopilotBranchedTurn[]) => CopilotBranchedTurn[],
  ) => void;
}

export interface CopilotSessionControllerPool {
  ensure(provider: ChatProvider, sessionId: string): QueuedChatController;
  attachCompletion(
    sessionId: string,
    requestId: string,
    resultPromise: Promise<readonly ChatMessagePart[]>,
  ): void;
  cancelSession(sessionId: string): void;
  deleteSession(sessionId: string): void;
  cancelAll(): void;
}

export function createCopilotSessionControllerPool(
  options: CopilotSessionControllerPoolOptions,
): CopilotSessionControllerPool {
  const pool = new Map<string, { ctrl: QueuedChatController; providerRef: ChatProvider }>();

  function latestOpenUIBefore(sessionId: string, requestId: string): string | null {
    if (!options.getEnableMultiTurn()) return null;
    let latest: string | null = options.getActiveOpenUIState()?.program ?? null;
    for (const t of options.getTurnsForSession(sessionId)) {
      if (t.branches.some((b) => b.requestId === requestId)) break;
      const b = activeBranchOfTurn(t);
      if (b?.openUIProgram) latest = b.openUIProgram;
    }
    return latest;
  }

  function updateBranch(
    sessionId: string,
    requestId: string,
    updater: (b: CopilotTurnBranchVersion) => CopilotTurnBranchVersion,
  ): void {
    options.setTurnsForSession(sessionId, (list) =>
      list.map((turn) => {
        if (!turn.branches.some((b) => b.requestId === requestId)) return turn;
        return {
          ...turn,
          branches: turn.branches.map((b) => (b.requestId === requestId ? updater(b) : b)),
        };
      }),
    );
  }

  function ensure(provider: ChatProvider, sessionId: string): QueuedChatController {
    const existing = pool.get(sessionId);
    if (existing && existing.providerRef === provider) return existing.ctrl;
    existing?.ctrl.clearQueue();
    existing?.ctrl.cancelActive();

    const liveHistoryProvider = createLiveHistoryChatProvider({
      baseProvider: provider,
      getTurns: () => options.getTurnsForSession(sessionId),
      getEnableMultiTurn: options.getEnableMultiTurn,
      getActiveOpenUIState: options.getActiveOpenUIState,
    });

    const ctrl = createQueuedChatController({
      provider: liveHistoryProvider,
      onSnapshotChange: (snap) => {
        const queuedSet = new Set(snap.queuedRequestIds);
        options.setTurnsForSession(sessionId, (list) =>
          list.map((turn) => ({
            ...turn,
            branches: turn.branches.map((b) => {
              if (b.requestId === snap.activeRequestId && b.status === 'queued') {
                return { ...b, status: 'streaming' };
              }
              if (
                b.status === 'queued' &&
                !queuedSet.has(b.requestId) &&
                b.requestId !== snap.activeRequestId
              ) {
                return { ...b, status: 'cancelled' };
              }
              return b;
            }),
          })),
        );
      },
      onChunk: (requestId, part) => {
        if (part.type === 'text' && typeof part.text === 'string') {
          const priorProgram = latestOpenUIBefore(sessionId, requestId);
          updateBranch(sessionId, requestId, (b) => {
            const nextRaw = `${b.text}${part.text}`;
            const cumulative = options.getEnableMultiTurn()
              ? resolveCumulativeOpenUIMarkdown(priorProgram, nextRaw)
              : { displayMarkdown: nextRaw, latestProgram: null };
            return {
              ...b,
              status: 'streaming',
              text: nextRaw,
              displayMarkdown: cumulative.displayMarkdown,
              openUIProgram: cumulative.latestProgram,
            };
          });
          return;
        }
        updateBranch(sessionId, requestId, (b) => {
          const folded = foldChatPartIntoThoughtNodes(
            b.thoughtNodes ?? [],
            b.thoughtClocks ?? {},
            part,
          );
          return {
            ...b,
            status: 'streaming',
            thoughtNodes: folded.nodes,
            thoughtClocks: folded.clocks,
          };
        });
      },
    });

    pool.set(sessionId, { ctrl, providerRef: provider });
    return ctrl;
  }

  function attachCompletion(
    sessionId: string,
    requestId: string,
    resultPromise: Promise<readonly ChatMessagePart[]>,
  ): void {
    void resultPromise
      .then((parts) => {
        const activeState = options.getActiveOpenUIState();
        updateBranch(sessionId, requestId, (b) => {
          if (b.status === 'cancelled') return b;
          const settledThoughts = finalizeRunningThoughtNodes(b.thoughtNodes ?? [], 'success');
          if (parts.length === 0 && !b.text && settledThoughts.length === 0) {
            return { ...b, status: 'cancelled' };
          }
          const persistedText =
            options.getEnableMultiTurn() && b.openUIProgram
              ? wrapAssistantOpenUIStateEnvelope(b.displayMarkdown ?? b.text, {
                  surfaceId: activeState?.surfaceId ?? 'copilot_surface',
                  paramValues: activeState?.paramValues ?? {},
                  program: b.openUIProgram,
                })
              : b.text;
          return {
            ...b,
            text: persistedText,
            thoughtNodes: settledThoughts,
            status: 'complete',
          };
        });
      })
      .catch(() => {
        updateBranch(sessionId, requestId, (b) => ({
          ...b,
          status: 'error',
          thoughtNodes: finalizeRunningThoughtNodes(b.thoughtNodes ?? [], 'error'),
          text: b.text || 'Failed to generate insights for this context.',
          displayMarkdown:
            b.displayMarkdown || b.text || 'Failed to generate insights for this context.',
        }));
      });
  }

  return {
    ensure,
    attachCompletion,
    cancelSession(sessionId: string) {
      const entry = pool.get(sessionId);
      entry?.ctrl.clearQueue();
      entry?.ctrl.cancelActive();
    },
    deleteSession(sessionId: string) {
      const entry = pool.get(sessionId);
      entry?.ctrl.clearQueue();
      entry?.ctrl.cancelActive();
      pool.delete(sessionId);
    },
    cancelAll() {
      for (const entry of pool.values()) {
        entry.ctrl.clearQueue();
        entry.ctrl.cancelActive();
      }
    },
  };
}
