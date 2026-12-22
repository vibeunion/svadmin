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
import {
  createInitialStreamedSurfaceTurnState,
  reduceStreamedSurfaceTurn,
  type StreamedSurfaceTurnState,
  type StreamingToolTurnOptions,
} from './openui-tool-stream-state.js';

export interface CopilotSessionControllerPoolOptions {
  readonly getEnableMultiTurn: () => boolean;
  readonly getActiveOpenUIState: () => PersistedOpenUIEnvelopeState | null;
  readonly getTurnsForSession: (sessionId: string) => readonly CopilotBranchedTurn[];
  readonly setTurnsForSession: (
    sessionId: string,
    updater: (prev: readonly CopilotBranchedTurn[]) => CopilotBranchedTurn[],
  ) => void;
  readonly getArtifactTurnOptions?: () => StreamingToolTurnOptions | undefined;
  readonly onSurfaceTurnStateChange?: (
    sessionId: string,
    state: StreamedSurfaceTurnState,
    autoOpenedNow: boolean,
  ) => void;
}

export interface CopilotSessionControllerPool {
  ensure(provider: ChatProvider, sessionId: string): QueuedChatController;
  attachCompletion(
    sessionId: string,
    requestId: string,
    resultPromise: Promise<readonly ChatMessagePart[]>,
  ): void;
  getSurfaceTurnState(sessionId: string): StreamedSurfaceTurnState;
  dismissArtifactPanel(sessionId: string): StreamedSurfaceTurnState;
  openArtifactPanel(sessionId: string): StreamedSurfaceTurnState;
  cancelSession(sessionId: string): void;
  deleteSession(sessionId: string): void;
  cancelAll(): void;
}

function isSurfaceOrArtifactToolName(toolName: string): boolean {
  return /(?:openui|surface|artifact|canvas|dashboard|chart|table|form)/iu.test(toolName);
}

export function createCopilotSessionControllerPool(
  options: CopilotSessionControllerPoolOptions,
): CopilotSessionControllerPool {
  const pool = new Map<string, { ctrl: QueuedChatController; providerRef: ChatProvider }>();
  const turnStates = new Map<string, StreamedSurfaceTurnState>();

  function getTurnState(sessionId: string): StreamedSurfaceTurnState {
    let cur = turnStates.get(sessionId);
    if (!cur) {
      cur = createInitialStreamedSurfaceTurnState();
      turnStates.set(sessionId, cur);
    }
    return cur;
  }

  function dispatchTurnEvent(
    sessionId: string,
    event: Parameters<typeof reduceStreamedSurfaceTurn>[1],
  ): StreamedSurfaceTurnState {
    const prev = getTurnState(sessionId);
    const next = reduceStreamedSurfaceTurn(prev, event, options.getArtifactTurnOptions?.());
    turnStates.set(sessionId, next);
    const autoOpenedNow = !prev.artifactOpen && next.artifactOpen && event.type !== 'USER_OPEN_ARTIFACT';
    options.onSurfaceTurnStateChange?.(sessionId, next, autoOpenedNow);
    return next;
  }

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
        if (snap.activeRequestId && getTurnState(sessionId).turnId !== snap.activeRequestId) {
          dispatchTurnEvent(sessionId, { type: 'TURN_START', turnId: snap.activeRequestId });
        }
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
        if (getTurnState(sessionId).turnId !== requestId) {
          dispatchTurnEvent(sessionId, { type: 'TURN_START', turnId: requestId });
        }
        if (part.type === 'text' && typeof part.text === 'string') {
          const priorProgram = latestOpenUIBefore(sessionId, requestId);
          let nextProgramSnapshot: string | null = null;
          updateBranch(sessionId, requestId, (b) => {
            const nextRaw = `${b.text}${part.text}`;
            const cumulative = options.getEnableMultiTurn()
              ? resolveCumulativeOpenUIMarkdown(priorProgram, nextRaw)
              : { displayMarkdown: nextRaw, latestProgram: null };
            nextProgramSnapshot = cumulative.latestProgram;
            const curTurnState = nextProgramSnapshot
              ? dispatchTurnEvent(sessionId, {
                  type: 'TOOL_CALL_CHUNK',
                  toolCallId: `openui:${requestId}`,
                  toolName: 'openui_surface',
                  partialArtifactSource: nextProgramSnapshot,
                  isArtifactTool: true,
                })
              : getTurnState(sessionId);
            return {
              ...b,
              status: 'streaming',
              text: nextRaw,
              displayMarkdown: cumulative.displayMarkdown,
              openUIProgram: cumulative.latestProgram,
              ...(nextProgramSnapshot ? { artifactStatusPill: curTurnState.statusPill } : {}),
            };
          });
          return;
        }

        let nextPill = getTurnState(sessionId).statusPill;
        if (part.type === 'tool-call') {
          const callId = part.callId ?? part.id ?? `${part.tool}:${requestId}`;
          nextPill = dispatchTurnEvent(sessionId, {
            type: 'TOOL_CALL_CHUNK',
            toolCallId: callId,
            toolName: part.tool,
            argsDelta: part.input ? JSON.stringify(part.input) : '',
            isArtifactTool: isSurfaceOrArtifactToolName(part.tool),
          }).statusPill;
        } else if (part.type === 'tool-result') {
          const callId = part.callId ?? part.id ?? `${part.tool}:${requestId}`;
          const artifactSrc =
            typeof part.output === 'string' && part.output.includes('Surface(')
              ? part.output
              : undefined;
          nextPill = dispatchTurnEvent(sessionId, {
            type: 'TOOL_CALL_RESULT',
            toolCallId: callId,
            result: part.output ?? part.error,
            ...(artifactSrc ? { artifactSource: artifactSrc } : {}),
          }).statusPill;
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
            artifactStatusPill: nextPill,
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
        let settledState = getTurnState(sessionId);
        if (settledState.inFlightToolCallIds.includes(`openui:${requestId}`)) {
          settledState = dispatchTurnEvent(sessionId, {
            type: 'TOOL_CALL_RESULT',
            toolCallId: `openui:${requestId}`,
            result: settledState.activeArtifactSource,
            ...(settledState.activeArtifactSource
              ? { artifactSource: settledState.activeArtifactSource }
              : {}),
          });
        }
        settledState = dispatchTurnEvent(sessionId, { type: 'TURN_END' });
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
            ...(b.openUIProgram || b.artifactStatusPill
              ? { artifactStatusPill: settledState.statusPill }
              : {}),
          };
        });
      })
      .catch((err) => {
        const msg = err instanceof Error && err.message ? err.message : 'Failed to generate insights for this context.';
        const errTurnState = dispatchTurnEvent(sessionId, { type: 'RUN_ERROR', message: msg });
        updateBranch(sessionId, requestId, (b) => ({
          ...b,
          status: 'error',
          // Non-destructive RUN_ERROR preservation: keep any streamed openUIProgram intact
          openUIProgram: b.openUIProgram ?? errTurnState.activeArtifactSource,
          artifactStatusPill: errTurnState.statusPill,
          thoughtNodes: finalizeRunningThoughtNodes(b.thoughtNodes ?? [], 'error'),
          text: b.text || msg,
          displayMarkdown: b.displayMarkdown || b.text || msg,
        }));
      });
  }

  return {
    ensure,
    attachCompletion,
    getSurfaceTurnState: getTurnState,
    dismissArtifactPanel: (sessionId) => dispatchTurnEvent(sessionId, { type: 'USER_DISMISS_ARTIFACT' }),
    openArtifactPanel: (sessionId) => dispatchTurnEvent(sessionId, { type: 'USER_OPEN_ARTIFACT' }),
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
      turnStates.delete(sessionId);
    },
    cancelAll() {
      for (const entry of pool.values()) {
        entry.ctrl.clearQueue();
        entry.ctrl.cancelActive();
      }
    },
  };
}
