import { describe, expect, it, vi } from 'vitest';
import {
  createInitialStreamedSurfaceTurnState,
  reduceStreamedSurfaceTurn,
} from './openui-tool-stream-state.js';

describe('Horizon-10 P0 (@svadmin/ai-elements): progressive streaming tool-call state machine', () => {
  it('h10-3: handles lazy TOOL_CALL_CHUNK, caps artifactAutoOpen to 1 per turn respecting user dismiss, and preserves active artifact on RUN_ERROR', () => {
    let state = createInitialStreamedSurfaceTurnState();
    state = reduceStreamedSurfaceTurn(state, { type: 'TURN_START', turnId: 't1' });
    expect(state.statusPill).toBe('Ready');

    // Lazy chunk-only stream without explicit TOOL_CALL_START auto-opens drawer once
    state = reduceStreamedSurfaceTurn(state, {
      type: 'TOOL_CALL_CHUNK',
      toolCallId: 'call_1',
      toolName: 'render_dashboard',
      partialArtifactSource: 'kpi = Metric("k1", "GMV", "120k")',
    });
    expect(state.artifactOpen).toBe(true);
    expect(state.autoOpenCountThisTurn).toBe(1);
    expect(state.statusPill).toBe('Building');

    // User manually dismisses drawer mid-stream -> sticky lock prevents re-opening in same turn
    state = reduceStreamedSurfaceTurn(state, { type: 'USER_DISMISS_ARTIFACT' });
    expect(state.artifactOpen).toBe(false);

    state = reduceStreamedSurfaceTurn(state, {
      type: 'TOOL_CALL_START',
      toolCallId: 'call_2',
      toolName: 'render_chart',
    });
    expect(state.artifactOpen).toBe(false);
    expect(state.autoOpenCountThisTurn).toBe(1);

    // RUN_ERROR halts executing spinners WITHOUT wiping activeArtifactSource
    state = reduceStreamedSurfaceTurn(state, {
      type: 'RUN_ERROR',
      message: 'Upstream gateway timeout',
    });
    expect(state.inFlightToolCallIds).toEqual([]);
    expect(state.statusPill).toBe('Failed');
    expect(state.activeArtifactSource).toBe('kpi = Metric("k1", "GMV", "120k")');

    // Next turn with prior artifact shows 'Updating' then 'Updated'
    state = reduceStreamedSurfaceTurn(state, { type: 'TURN_START', turnId: 't2' });
    state = reduceStreamedSurfaceTurn(state, {
      type: 'TOOL_CALL_START',
      toolCallId: 'call_3',
      toolName: 'patch_dashboard',
    });
    expect(state.artifactOpen).toBe(true);
    expect(state.statusPill).toBe('Updating');

    state = reduceStreamedSurfaceTurn(state, {
      type: 'TOOL_CALL_RESULT',
      toolCallId: 'call_3',
      result: { ok: true },
      artifactSource: 'kpi = Metric("k1", "GMV", "145k")',
    });
    state = reduceStreamedSurfaceTurn(state, { type: 'TURN_END' });
    expect(state.statusPill).toBe('Updated');
    expect(vi.isMockFunction(reduceStreamedSurfaceTurn)).toBe(false);
  });
});
