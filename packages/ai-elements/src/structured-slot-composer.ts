/**
 * Structured Fill-in-the-Blank Inline Slot Capsule State Machine & Pluggable STT Controller.
 *
 * Implements an IME-safe, undo-capable inline prompt capsule composer covering 6 segment kinds
 * (`text`, `input`, `select`, `tag`, `resource`, `custom`) plus a controlled `CopilotSpeechConfig`
 * hook for external enterprise ASR / Whisper speech-to-text engines.
 */

import type { PromptSlotOption, PromptSlotSchema, PromptSlotValues } from './prompt-slots.js';

export type StructuredComposerSlotKind = 'text' | 'input' | 'select' | 'tag' | 'resource' | 'custom';

export interface StructuredTextSegment {
  readonly id: string;
  readonly kind: 'text';
  readonly text: string;
}

export interface StructuredCapsuleSegment {
  readonly id: string;
  readonly kind: Exclude<StructuredComposerSlotKind, 'text'>;
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly placeholder?: string;
  readonly options?: readonly PromptSlotOption[];
  readonly tags?: readonly string[];
  readonly required?: boolean;
}

export type StructuredSlotSegment = StructuredTextSegment | StructuredCapsuleSegment;

export interface FormattedSlotPromptResult {
  readonly displayPrompt: string;
  readonly structuredPrompt: string;
  readonly slotMap: Readonly<Record<string, string | readonly string[]>>;
  readonly missingRequiredKeys: readonly string[];
}

export interface CopilotSpeechConfig {
  /** Controlled recording flag driven by an external STT engine (e.g. Whisper / WebSocket ASR). */
  readonly recording?: boolean;
  readonly disabled?: boolean;
  readonly lang?: string;
  /** Invoked when the user clicks the mic button to start or stop external speech capture. */
  readonly onRecordingChange?: (nextRecording: boolean) => void;
  /** Optional direct transcript push callback. */
  readonly onTranscript?: (transcript: string) => void;
}

const RICH_INLINE_CAPSULE_RE =
  /\[([a-zA-Z_][a-zA-Z0-9_-]{0,31})(?::(input|select|tag|resource|custom))?(?:=([^\]\n]{0,128}))?\]/gu;

function inferCapsuleKind(
  key: string,
  explicitKind: string | undefined,
  schema: PromptSlotSchema | undefined,
): Exclude<StructuredComposerSlotKind, 'text'> {
  if (
    explicitKind === 'input' ||
    explicitKind === 'select' ||
    explicitKind === 'tag' ||
    explicitKind === 'resource' ||
    explicitKind === 'custom'
  ) {
    return explicitKind;
  }
  if (key === 'resource') return 'resource';
  if (schema?.kind === 'select' || (schema?.options && schema.options.length > 0)) return 'select';
  return 'input';
}

function parseInlineValueAndOptions(
  kind: Exclude<StructuredComposerSlotKind, 'text'>,
  rawPayload: string | undefined,
  schema: PromptSlotSchema | undefined,
  fallbackValue: string,
): {
  readonly value: string;
  readonly options?: readonly PromptSlotOption[];
  readonly tags?: readonly string[];
} {
  const trimmed = rawPayload?.trim() ?? '';
  if (kind === 'select') {
    if (trimmed.includes('|')) {
      const parts = trimmed.split('|').map((item) => item.trim()).filter(Boolean);
      const opts = parts.map((item) => ({ label: item, value: item }));
      return {
        value: parts[0] ?? fallbackValue,
        options: schema?.options && schema.options.length > 0 ? schema.options : opts,
      };
    }
    return {
      value: trimmed || fallbackValue,
      ...(schema?.options ? { options: schema.options } : {}),
    };
  }
  if (kind === 'tag') {
    const source = trimmed || fallbackValue;
    const tags = source
      ? source.split(',').map((t) => t.trim()).filter(Boolean)
      : [];
    return { value: tags.join(','), tags };
  }
  return {
    value: trimmed || fallbackValue,
    ...(schema?.options ? { options: schema.options } : {}),
  };
}

/**
 * Parses a prompt template string into alternating `text` and typed interactive slot capsule segments.
 */
export function parseTemplateToSlotSegments(
  template: string,
  schemas: readonly PromptSlotSchema[] = [],
  slotValues: PromptSlotValues = {},
): readonly StructuredSlotSegment[] {
  if (!template) {
    return [{ id: 'seg-text-0', kind: 'text', text: '' }];
  }
  const schemaMap = new Map(schemas.map((s) => [s.key, s]));
  const segments: StructuredSlotSegment[] = [];
  let seq = 0;
  let lastIndex = 0;

  for (const match of template.matchAll(RICH_INLINE_CAPSULE_RE)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({
        id: `seg-text-${seq++}`,
        kind: 'text',
        text: template.slice(lastIndex, index),
      });
    }
    const key = match[1] ?? 'param';
    const explicitKind = match[2];
    const rawVal = match[3];
    const schema = schemaMap.get(key);
    const kind = inferCapsuleKind(key, explicitKind, schema);
    const fallback = slotValues[key]?.trim() ?? schema?.defaultValue ?? '';
    const parsed = parseInlineValueAndOptions(kind, rawVal, schema, fallback);

    segments.push({
      id: `seg-slot-${key}-${seq++}`,
      kind,
      key,
      label: schema?.label ?? key,
      value: parsed.value,
      ...(schema?.placeholder ? { placeholder: schema.placeholder } : {}),
      ...(parsed.options ? { options: parsed.options } : {}),
      ...(parsed.tags ? { tags: parsed.tags } : {}),
      ...(schema?.required ? { required: true } : {}),
    });
    lastIndex = index + match[0].length;
  }

  if (lastIndex < template.length || segments.length === 0) {
    segments.push({
      id: `seg-text-${seq}`,
      kind: 'text',
      text: template.slice(lastIndex),
    });
  } else if (segments.at(-1)?.kind !== 'text') {
    segments.push({
      id: `seg-text-${seq}`,
      kind: 'text',
      text: '',
    });
  }

  return normalizeAdjacentTextSegments(segments);
}

export function normalizeAdjacentTextSegments(
  input: readonly StructuredSlotSegment[],
): readonly StructuredSlotSegment[] {
  const out: StructuredSlotSegment[] = [];
  for (const seg of input) {
    const prev = out.at(-1);
    if (seg.kind === 'text' && prev?.kind === 'text') {
      out[out.length - 1] = {
        id: prev.id,
        kind: 'text',
        text: `${prev.text}${seg.text}`,
      };
    } else {
      out.push(seg);
    }
  }
  if (out.length === 0) {
    return [{ id: 'seg-text-0', kind: 'text', text: '' }];
  }
  if (out[0]?.kind !== 'text') {
    out.unshift({ id: 'seg-text-lead', kind: 'text', text: '' });
  }
  if (out.at(-1)?.kind !== 'text') {
    out.push({ id: 'seg-text-tail', kind: 'text', text: '' });
  }
  return out;
}

/**
 * Serializes all structured slot capsules and text segments into both human-readable
 * display text and deterministic structured prompt instructions.
 */
export function formatSlotPromptResult(
  segments: readonly StructuredSlotSegment[],
): FormattedSlotPromptResult {
  const slotMap: Record<string, string | readonly string[]> = {};
  const missingRequiredKeys: string[] = [];
  const displayParts: string[] = [];
  const headerTags: string[] = [];

  for (const seg of segments) {
    if (seg.kind === 'text') {
      displayParts.push(seg.text);
      continue;
    }
    const cleanVal = seg.value.trim();
    if (!cleanVal && seg.required && !missingRequiredKeys.includes(seg.key)) {
      missingRequiredKeys.push(seg.key);
    }
    if (seg.kind === 'tag') {
      const tags = seg.tags ?? (cleanVal ? cleanVal.split(',').map((t) => t.trim()).filter(Boolean) : []);
      slotMap[seg.key] = tags;
      displayParts.push(tags.length > 0 ? tags.join(', ') : `[${seg.label}]`);
      if (tags.length > 0) headerTags.push(`[${seg.label}: ${tags.join(', ')}]`);
      continue;
    }
    slotMap[seg.key] = cleanVal;
    if ((seg.kind === 'select' || seg.kind === 'resource') && seg.options && cleanVal) {
      const opt = seg.options.find((item) => item.value === cleanVal);
      displayParts.push(opt ? opt.label : cleanVal);
      headerTags.push(`[${seg.label}: ${opt ? `${opt.label} (${cleanVal})` : cleanVal}]`);
    } else {
      displayParts.push(cleanVal || `[${seg.label}]`);
      if (cleanVal) headerTags.push(`[${seg.label}: ${cleanVal}]`);
    }
  }

  const displayPrompt = displayParts.join('').replace(/\s+/gu, ' ').trim();
  const structuredPrompt =
    headerTags.length > 0 && displayPrompt
      ? `${headerTags.join(' ')}\n${displayPrompt}`
      : displayPrompt || headerTags.join(' ');

  return {
    displayPrompt,
    structuredPrompt,
    slotMap,
    missingRequiredKeys,
  };
}

export interface StructuredSlotComposerController {
  getSegments(): readonly StructuredSlotSegment[];
  isComposing(): boolean;
  canUndo(): boolean;
  canRedo(): boolean;
  beginComposition(): void;
  endComposition(): void;
  setSegments(next: readonly StructuredSlotSegment[]): void;
  updateTextSegment(segmentId: string, nextText: string): void;
  updateCapsuleValue(segmentId: string, nextValue: string): void;
  toggleCapsuleTag(segmentId: string, tag: string): void;
  insertCapsule(
    capsule: Omit<StructuredCapsuleSegment, 'id'>,
    target?: { readonly textSegmentId?: string; readonly cursorOffset?: number },
  ): string;
  removeCapsule(segmentId: string): void;
  handleBackspaceAtStartOfText(textSegmentId: string): boolean;
  undo(): boolean;
  redo(): boolean;
  formatResult(): FormattedSlotPromptResult;
}

const MAX_UNDO_HISTORY = 50;

/**
 * Creates a pure, IME-safe, undo-stack-equipped state machine for inline slot capsule editing.
 */
export function createStructuredSlotComposerController(
  initialSegments: readonly StructuredSlotSegment[] = [{ id: 'seg-text-0', kind: 'text', text: '' }],
): StructuredSlotComposerController {
  let segments = normalizeAdjacentTextSegments(initialSegments);
  let composing = false;
  let idCounter = segments.length + 1;
  const undoStack: Array<readonly StructuredSlotSegment[]> = [];
  const redoStack: Array<readonly StructuredSlotSegment[]> = [];

  function pushUndoSnapshot(): void {
    if (composing) return;
    undoStack.push(segments);
    if (undoStack.length > MAX_UNDO_HISTORY) undoStack.shift();
    redoStack.length = 0;
  }

  return {
    getSegments: () => segments,
    isComposing: () => composing,
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    beginComposition() {
      // Snapshot pre-composition baseline once so the finalized CJK phrase is undoable atomically.
      undoStack.push(segments);
      if (undoStack.length > MAX_UNDO_HISTORY) undoStack.shift();
      redoStack.length = 0;
      composing = true;
    },
    endComposition() {
      composing = false;
    },
    setSegments(next) {
      pushUndoSnapshot();
      segments = normalizeAdjacentTextSegments(next);
    },
    updateTextSegment(segmentId, nextText) {
      const current = segments.find((s) => s.id === segmentId);
      if (current?.kind === 'text' && current.text === nextText) return;
      pushUndoSnapshot();
      segments = segments.map((seg) =>
        seg.id === segmentId && seg.kind === 'text' ? { ...seg, text: nextText } : seg,
      );
    },
    updateCapsuleValue(segmentId, nextValue) {
      pushUndoSnapshot();
      segments = segments.map((seg) => {
        if (seg.id !== segmentId || seg.kind === 'text') return seg;
        if (seg.kind === 'tag') {
          const tags = nextValue.split(',').map((t) => t.trim()).filter(Boolean);
          return { ...seg, value: tags.join(','), tags };
        }
        return { ...seg, value: nextValue };
      });
    },
    toggleCapsuleTag(segmentId, tag) {
      const clean = tag.trim();
      if (!clean) return;
      pushUndoSnapshot();
      segments = segments.map((seg) => {
        if (seg.id !== segmentId || seg.kind !== 'tag') return seg;
        const cur = seg.tags ?? (seg.value ? seg.value.split(',').map((t) => t.trim()).filter(Boolean) : []);
        const nextTags = cur.includes(clean) ? cur.filter((t) => t !== clean) : [...cur, clean];
        return { ...seg, tags: nextTags, value: nextTags.join(',') };
      });
    },
    insertCapsule(capsule, target) {
      pushUndoSnapshot();
      const newId = `seg-slot-${capsule.key}-${++idCounter}`;
      const newSeg: StructuredCapsuleSegment = { ...capsule, id: newId };
      const targetSegId =
        target?.textSegmentId ??
        [...segments].reverse().find((s) => s.kind === 'text')?.id;
      const next: StructuredSlotSegment[] = [];
      let inserted = false;

      for (const seg of segments) {
        if (!inserted && seg.kind === 'text' && seg.id === targetSegId) {
          const offset = Math.max(0, Math.min(seg.text.length, target?.cursorOffset ?? seg.text.length));
          const before = seg.text.slice(0, offset);
          const after = seg.text.slice(offset);
          next.push(
            { id: `seg-text-${++idCounter}`, kind: 'text', text: before },
            newSeg,
            { id: `seg-text-${++idCounter}`, kind: 'text', text: after },
          );
          inserted = true;
        } else {
          next.push(seg);
        }
      }
      if (!inserted) {
        next.push(newSeg, { id: `seg-text-${++idCounter}`, kind: 'text', text: '' });
      }
      segments = normalizeAdjacentTextSegments(next);
      return newId;
    },
    removeCapsule(segmentId) {
      if (composing) return;
      pushUndoSnapshot();
      segments = normalizeAdjacentTextSegments(
        segments.filter((seg) => !(seg.id === segmentId && seg.kind !== 'text')),
      );
    },
    handleBackspaceAtStartOfText(textSegmentId) {
      if (composing) return false;
      const idx = segments.findIndex((s) => s.id === textSegmentId);
      if (idx <= 0) return false;
      const prev = segments[idx - 1];
      if (!prev || prev.kind === 'text') return false;
      pushUndoSnapshot();
      segments = normalizeAdjacentTextSegments(segments.filter((s) => s.id !== prev.id));
      return true;
    },
    undo() {
      if (composing || undoStack.length === 0) return false;
      const prev = undoStack.pop();
      if (!prev) return false;
      redoStack.push(segments);
      segments = prev;
      return true;
    },
    redo() {
      if (composing || redoStack.length === 0) return false;
      const next = redoStack.pop();
      if (!next) return false;
      undoStack.push(segments);
      segments = next;
      return true;
    },
    formatResult() {
      return formatSlotPromptResult(segments);
    },
  };
}
