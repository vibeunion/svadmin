import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CopilotInlineSlotComposer from './components/CopilotInlineSlotComposer.svelte';
import VoiceInput from './components/VoiceInput.svelte';
import {
  applyAgUiStateDelta,
  createStructuredSlotComposerController,
  extractOpenUIParamsFromAgUiState,
  parseTemplateToSlotSegments,
} from './index.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-6 P1 — Structured Inline Slot Capsule State Machine, Pluggable STT Hook & Atomic AG-UI STATE_DELTA', () => {
  it('parses 6-kind slot templates, guards IME CJK composition, supports undo/redo, and formats structured prompts', () => {
    const segments = parseTemplateToSlotSegments(
      'Inspect [resource=orders] over [window:select=7d|24h|30d] tagged [tags:tag=vip,urgent] with note [note:input=latency]',
    );
    expect(segments.filter((s) => s.kind !== 'text').map((s) => s.kind)).toEqual([
      'resource',
      'select',
      'tag',
      'input',
    ]);

    const ctrl = createStructuredSlotComposerController(segments);
    const initialFormatted = ctrl.formatResult();
    expect(initialFormatted.slotMap).toEqual({
      resource: 'orders',
      window: '7d',
      tags: ['vip', 'urgent'],
      note: 'latency',
    });
    expect(initialFormatted.structuredPrompt).toContain('[resource: orders]');
    expect(initialFormatted.structuredPrompt).toContain('[tags: vip, urgent]');

    // During active IME composition, Backspace at start of text segment MUST NOT delete the preceding capsule!
    const textAfterResource = ctrl.getSegments()[2];
    if (!textAfterResource) throw new Error('Expected text segment after resource capsule');
    expect(textAfterResource.kind).toBe('text');
    ctrl.beginComposition();
    expect(ctrl.isComposing()).toBe(true);
    expect(ctrl.handleBackspaceAtStartOfText(textAfterResource.id)).toBe(false);
    expect(ctrl.getSegments().filter((s) => s.kind !== 'text')).toHaveLength(4);
    ctrl.endComposition();

    // Once IME composition ends, Backspace at offset 0 removes the preceding capsule and records undo snapshot
    expect(ctrl.handleBackspaceAtStartOfText(textAfterResource.id)).toBe(true);
    expect(ctrl.getSegments().filter((s) => s.kind !== 'text')).toHaveLength(3);

    // Undo & Redo restore/reapply capsule deletion deterministically
    expect(ctrl.undo()).toBe(true);
    expect(ctrl.getSegments().filter((s) => s.kind !== 'text')).toHaveLength(4);
    expect(ctrl.redo()).toBe(true);
    expect(ctrl.getSegments().filter((s) => s.kind !== 'text')).toHaveLength(3);
  });

  it('renders CopilotInlineSlotComposer and triggers custom SpeechConfig STT recording toggles', async () => {
    const onSubmit = vi.fn();
    const onRecordingChange = vi.fn();

    const view = render(CopilotInlineSlotComposer, {
      props: {
        template: 'Audit [resource=invoices] for [window:select=24h|7d]',
        speechConfig: {
          recording: false,
          onRecordingChange,
        },
        onsubmit: onSubmit,
      },
    });

    expect(view.getByTestId('copilot-structured-slot-composer')).toBeTruthy();
    const micBtn = view.getByTestId('copilot-custom-speech-trigger');
    await fireEvent.click(micBtn);
    expect(onRecordingChange).toHaveBeenCalledWith(true);
    cleanup();

    // Standalone VoiceInput reflects controlled recording=true state
    const controlledMic = render(VoiceInput, {
      props: {
        speechConfig: {
          recording: true,
          onRecordingChange,
        },
      },
    });
    expect(controlledMic.getByTestId('copilot-custom-speech-trigger').getAttribute('aria-pressed')).toBe('true');
  });

  it('applies AG-UI STATE_DELTA (RFC 6902 JSON Patch) atomically with full rollback on failed test or prototype pollution', () => {
    const baseState = {
      $region: 'APAC',
      params: { status: 'paid', pageSize: 20 },
      metrics: ['m1', 'm2'],
    };

    const applied = applyAgUiStateDelta(baseState, [
      { op: 'test', path: '/$region', value: 'APAC' },
      { op: 'replace', path: '/$region', value: 'EMEA' },
      { op: 'add', path: '/params/minAmount', value: 500 },
      { op: 'add', path: '/metrics/-', value: 'm3' },
    ]);

    expect(applied.ok).toBe(true);
    expect(applied.state['metrics']).toEqual(['m1', 'm2', 'm3']);
    expect(applied.params).toEqual({
      region: 'EMEA',
      status: 'paid',
      pageSize: 20,
      minAmount: 500,
    });
    // Original state object remains strictly immutable
    expect(baseState.$region).toBe('APAC');

    // Failed RFC 6902 `test` op mid-batch rolls back earlier mutations atomically!
    const rolledBack = applyAgUiStateDelta(applied.state, [
      { op: 'replace', path: '/$region', value: 'CORRUPTED' },
      { op: 'test', path: '/params/pageSize', value: 999 },
    ]);
    expect(rolledBack.ok).toBe(false);
    expect(rolledBack.state['$region']).toBe('EMEA');
    expect(extractOpenUIParamsFromAgUiState(rolledBack.state)['region']).toBe('EMEA');

    // Unsafe __proto__ pointer is rejected atomically
    const protoBlocked = applyAgUiStateDelta(applied.state, [
      { op: 'add', path: '/__proto__/polluted', value: true },
    ]);
    expect(protoBlocked.ok).toBe(false);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });
});
