/**
 * Progressive Streaming Tool-Call State Machine (`TOOL_CALL_START/ARGS/END` + Lazy `TOOL_CALL_CHUNK`),
 * Early `artifactAutoOpen` Panel Controller (Max 1 Auto-Open per Turn, Respecting Manual Close),
 * Non-Destructive `RUN_ERROR` In-Flight Artifact Preservation, and Standardized Status Pills
 * (`@svadmin/ai-elements` — Horizon-10 `h10-3`).
 */

export type ArtifactLifecycleStatusPill =
  | 'Building'
  | 'Updating'
  | 'Loading data'
  | 'Ready'
  | 'Updated'
  | 'Failed';

export type StreamedToolTurnEvent =
  | { readonly type: 'TURN_START'; readonly turnId: string }
  | {
      readonly type: 'TOOL_CALL_START';
      readonly toolCallId: string;
      readonly toolName: string;
      readonly isArtifactTool?: boolean;
    }
  | {
      readonly type: 'TOOL_CALL_ARGS';
      readonly toolCallId: string;
      readonly argsDelta: string;
    }
  | {
      readonly type: 'TOOL_CALL_END';
      readonly toolCallId: string;
    }
  | {
      /** Chunk-only stream delta emitted by MCP/gateways without prior `TOOL_CALL_START`. */
      readonly type: 'TOOL_CALL_CHUNK';
      readonly toolCallId: string;
      readonly toolName?: string;
      readonly argsDelta?: string;
      readonly partialArtifactSource?: string;
      readonly isArtifactTool?: boolean;
    }
  | {
      readonly type: 'TOOL_CALL_RESULT';
      readonly toolCallId: string;
      readonly result: unknown;
      readonly artifactSource?: string;
      readonly isLoadingData?: boolean;
    }
  | {
      readonly type: 'ARTIFACT_DATA_LOADING';
      readonly loading: boolean;
    }
  | {
      readonly type: 'USER_DISMISS_ARTIFACT';
    }
  | {
      readonly type: 'USER_OPEN_ARTIFACT';
    }
  | {
      readonly type: 'RUN_ERROR';
      readonly message: string;
    }
  | {
      readonly type: 'TURN_END';
    };

export interface StreamedToolCallRecord {
  readonly toolCallId: string;
  readonly toolName: string;
  readonly argsText: string;
  readonly executing: boolean;
  readonly result: unknown;
  readonly hasResult: boolean;
  readonly error: string | null;
}

export interface StreamedSurfaceTurnState {
  readonly turnId: string | null;
  readonly toolCalls: Readonly<Record<string, StreamedToolCallRecord>>;
  readonly toolOrder: readonly string[];
  readonly inFlightToolCallIds: readonly string[];
  readonly artifactOpen: boolean;
  readonly autoOpenCountThisTurn: number;
  readonly userDismissedThisTurn: boolean;
  readonly activeArtifactSource: string | null;
  readonly hadPriorCompletedArtifact: boolean;
  readonly dataLoading: boolean;
  readonly statusPill: ArtifactLifecycleStatusPill;
  readonly runError: string | null;
}

export interface StreamingToolTurnOptions {
  /** Automatically slide open the artifact drawer on the first artifact tool call per turn. Defaults to `true`. */
  readonly artifactAutoOpen?: boolean;
  /** Maximum automatic drawer opens per assistant turn. Defaults to `1`. */
  readonly maxAutoOpensPerTurn?: number;
}

export function createInitialStreamedSurfaceTurnState(): StreamedSurfaceTurnState {
  return {
    turnId: null,
    toolCalls: {},
    toolOrder: [],
    inFlightToolCallIds: [],
    artifactOpen: false,
    autoOpenCountThisTurn: 0,
    userDismissedThisTurn: false,
    activeArtifactSource: null,
    hadPriorCompletedArtifact: false,
    dataLoading: false,
    statusPill: 'Ready',
    runError: null,
  };
}

function computeInFlightIds(calls: Readonly<Record<string, StreamedToolCallRecord>>, order: readonly string[]): string[] {
  return order.filter((id) => Boolean(calls[id]?.executing));
}

function deriveStatusPill(
  inFlightCount: number,
  dataLoading: boolean,
  runError: string | null,
  hadPriorCompleted: boolean,
  hasActiveArtifact: boolean,
  updatedThisTurn: boolean,
): ArtifactLifecycleStatusPill {
  if (runError) return 'Failed';
  if (inFlightCount > 0) return hadPriorCompleted ? 'Updating' : 'Building';
  if (dataLoading) return 'Loading data';
  if (hasActiveArtifact && updatedThisTurn && hadPriorCompleted) return 'Updated';
  return 'Ready';
}

/**
 * Pure reducer handling explicit `START/ARGS/END`, chunk-only `TOOL_CALL_CHUNK`, idempotent
 * `TOOL_CALL_RESULT` upserts, bounded `artifactAutoOpen`, and non-destructive `RUN_ERROR` preservation.
 */
export function reduceStreamedSurfaceTurn(
  state: StreamedSurfaceTurnState,
  event: StreamedToolTurnEvent,
  options?: StreamingToolTurnOptions,
): StreamedSurfaceTurnState {
  const autoOpenEnabled = options?.artifactAutoOpen ?? true;
  const maxAutoOpens = Math.max(0, options?.maxAutoOpensPerTurn ?? 1);

  switch (event.type) {
    case 'TURN_START': {
      const hadPrior = Boolean(state.activeArtifactSource);
      return {
        ...state,
        turnId: event.turnId,
        inFlightToolCallIds: [],
        autoOpenCountThisTurn: 0,
        userDismissedThisTurn: false,
        hadPriorCompletedArtifact: hadPrior,
        runError: null,
        statusPill: deriveStatusPill(0, state.dataLoading, null, hadPrior, hadPrior, false),
      };
    }

    case 'TOOL_CALL_START': {
      const existing = state.toolCalls[event.toolCallId];
      const nextCalls: Record<string, StreamedToolCallRecord> = {
        ...state.toolCalls,
        [event.toolCallId]: {
          toolCallId: event.toolCallId,
          toolName: event.toolName,
          argsText: existing?.argsText ?? '',
          executing: true,
          result: existing?.result,
          hasResult: existing?.hasResult ?? false,
          error: null,
        },
      };
      const nextOrder = state.toolOrder.includes(event.toolCallId)
        ? state.toolOrder
        : [...state.toolOrder, event.toolCallId];
      const inFlight = computeInFlightIds(nextCalls, nextOrder);
      const shouldAutoOpen =
        autoOpenEnabled &&
        event.isArtifactTool !== false &&
        !state.artifactOpen &&
        !state.userDismissedThisTurn &&
        state.autoOpenCountThisTurn < maxAutoOpens;

      return {
        ...state,
        toolCalls: nextCalls,
        toolOrder: nextOrder,
        inFlightToolCallIds: inFlight,
        artifactOpen: shouldAutoOpen ? true : state.artifactOpen,
        autoOpenCountThisTurn: shouldAutoOpen
          ? state.autoOpenCountThisTurn + 1
          : state.autoOpenCountThisTurn,
        runError: null,
        statusPill: deriveStatusPill(
          inFlight.length,
          state.dataLoading,
          null,
          state.hadPriorCompletedArtifact,
          Boolean(state.activeArtifactSource),
          true,
        ),
      };
    }

    case 'TOOL_CALL_ARGS': {
      const existing = state.toolCalls[event.toolCallId];
      const record: StreamedToolCallRecord = existing
        ? { ...existing, argsText: existing.argsText + event.argsDelta, executing: true }
        : {
            toolCallId: event.toolCallId,
            toolName: 'unknown_tool',
            argsText: event.argsDelta,
            executing: true,
            result: undefined,
            hasResult: false,
            error: null,
          };
      const nextCalls = { ...state.toolCalls, [event.toolCallId]: record };
      const nextOrder = state.toolOrder.includes(event.toolCallId)
        ? state.toolOrder
        : [...state.toolOrder, event.toolCallId];
      const inFlight = computeInFlightIds(nextCalls, nextOrder);
      return {
        ...state,
        toolCalls: nextCalls,
        toolOrder: nextOrder,
        inFlightToolCallIds: inFlight,
      };
    }

    case 'TOOL_CALL_CHUNK': {
      const existing = state.toolCalls[event.toolCallId];
      const record: StreamedToolCallRecord = {
        toolCallId: event.toolCallId,
        toolName: event.toolName ?? existing?.toolName ?? 'streamed_tool',
        argsText: (existing?.argsText ?? '') + (event.argsDelta ?? ''),
        executing: true,
        result: existing?.result,
        hasResult: existing?.hasResult ?? false,
        error: null,
      };
      const nextCalls = { ...state.toolCalls, [event.toolCallId]: record };
      const nextOrder = state.toolOrder.includes(event.toolCallId)
        ? state.toolOrder
        : [...state.toolOrder, event.toolCallId];
      const inFlight = computeInFlightIds(nextCalls, nextOrder);
      const nextArtifactSource =
        event.partialArtifactSource !== undefined && event.partialArtifactSource.length > 0
          ? event.partialArtifactSource
          : state.activeArtifactSource;
      const shouldAutoOpen =
        autoOpenEnabled &&
        event.isArtifactTool !== false &&
        !state.artifactOpen &&
        !state.userDismissedThisTurn &&
        state.autoOpenCountThisTurn < maxAutoOpens;

      return {
        ...state,
        toolCalls: nextCalls,
        toolOrder: nextOrder,
        inFlightToolCallIds: inFlight,
        activeArtifactSource: nextArtifactSource,
        artifactOpen: shouldAutoOpen ? true : state.artifactOpen,
        autoOpenCountThisTurn: shouldAutoOpen
          ? state.autoOpenCountThisTurn + 1
          : state.autoOpenCountThisTurn,
        runError: null,
        statusPill: deriveStatusPill(
          inFlight.length,
          state.dataLoading,
          null,
          state.hadPriorCompletedArtifact,
          Boolean(nextArtifactSource),
          true,
        ),
      };
    }

    case 'TOOL_CALL_END': {
      const existing = state.toolCalls[event.toolCallId];
      if (!existing) return state;
      const nextCalls = {
        ...state.toolCalls,
        [event.toolCallId]: { ...existing, executing: false },
      };
      const inFlight = computeInFlightIds(nextCalls, state.toolOrder);
      return {
        ...state,
        toolCalls: nextCalls,
        inFlightToolCallIds: inFlight,
        statusPill: deriveStatusPill(
          inFlight.length,
          state.dataLoading,
          state.runError,
          state.hadPriorCompletedArtifact,
          Boolean(state.activeArtifactSource),
          true,
        ),
      };
    }

    case 'TOOL_CALL_RESULT': {
      const existing = state.toolCalls[event.toolCallId];
      const nextCalls = {
        ...state.toolCalls,
        [event.toolCallId]: {
          toolCallId: event.toolCallId,
          toolName: existing?.toolName ?? 'resolved_tool',
          argsText: existing?.argsText ?? '',
          executing: false,
          result: event.result,
          hasResult: true,
          error: null,
        },
      };
      const nextOrder = state.toolOrder.includes(event.toolCallId)
        ? state.toolOrder
        : [...state.toolOrder, event.toolCallId];
      const inFlight = computeInFlightIds(nextCalls, nextOrder);
      const nextArtifact =
        event.artifactSource !== undefined && event.artifactSource.length > 0
          ? event.artifactSource
          : state.activeArtifactSource;
      const nextLoading = event.isLoadingData ?? state.dataLoading;
      return {
        ...state,
        toolCalls: nextCalls,
        toolOrder: nextOrder,
        inFlightToolCallIds: inFlight,
        activeArtifactSource: nextArtifact,
        dataLoading: nextLoading,
        statusPill: deriveStatusPill(
          inFlight.length,
          nextLoading,
          state.runError,
          state.hadPriorCompletedArtifact,
          Boolean(nextArtifact),
          true,
        ),
      };
    }

    case 'ARTIFACT_DATA_LOADING': {
      return {
        ...state,
        dataLoading: event.loading,
        statusPill: deriveStatusPill(
          state.inFlightToolCallIds.length,
          event.loading,
          state.runError,
          state.hadPriorCompletedArtifact,
          Boolean(state.activeArtifactSource),
          true,
        ),
      };
    }

    case 'USER_DISMISS_ARTIFACT':
      return {
        ...state,
        artifactOpen: false,
        userDismissedThisTurn: true,
      };

    case 'USER_OPEN_ARTIFACT':
      return {
        ...state,
        artifactOpen: true,
        userDismissedThisTurn: false,
      };

    case 'RUN_ERROR': {
      // Non-destructive abort: halt executing spinners WITHOUT synthesizing empty tool results or blanking activeArtifactSource
      const nextCalls: Record<string, StreamedToolCallRecord> = {};
      for (const [id, rec] of Object.entries(state.toolCalls)) {
        nextCalls[id] = rec.executing ? { ...rec, executing: false, error: event.message } : rec;
      }
      return {
        ...state,
        toolCalls: nextCalls,
        inFlightToolCallIds: [],
        dataLoading: false,
        runError: event.message,
        statusPill: 'Failed',
      };
    }

    case 'TURN_END': {
      const nextCalls: Record<string, StreamedToolCallRecord> = {};
      for (const [id, rec] of Object.entries(state.toolCalls)) {
        nextCalls[id] = rec.executing ? { ...rec, executing: false } : rec;
      }
      return {
        ...state,
        toolCalls: nextCalls,
        inFlightToolCallIds: [],
        statusPill: deriveStatusPill(
          0,
          state.dataLoading,
          state.runError,
          state.hadPriorCompletedArtifact,
          Boolean(state.activeArtifactSource),
          Boolean(state.activeArtifactSource),
        ),
      };
    }
  }
}
