/**
 * Inline Prompt `[slot]` Token Parser & Web Speech TTS Helper (`@svadmin/ai-elements`).
 *
 * Supports embedding structured fill-in slot tokens directly inside composer text
 * (e.g. `"Analyze [resource] anomalies over [window=7d]"`), extracting interactive
 * inline slot chips, and reading assistant responses aloud via Web Speech Synthesis.
 */

import type { PromptSlotSchema, PromptSlotValues } from './prompt-slots.js';

export interface ExtractedInlineSlotChip {
  readonly key: string;
  readonly inlineValue?: string;
  readonly resolvedValue: string;
  readonly label: string;
  readonly rawToken: string;
}

const INLINE_SLOT_RE = /\[([a-zA-Z_][a-zA-Z0-9_-]{0,31})(?:=([^\]\n]{0,64}))?\]/gu;

export function extractInlineSlotChips(
  draftText: string,
  schemas: readonly PromptSlotSchema[] = [],
  slotValues: PromptSlotValues = {},
): readonly ExtractedInlineSlotChip[] {
  if (!draftText.includes('[')) return [];
  const schemaByKey = new Map(schemas.map((s) => [s.key, s]));
  const seen = new Set<string>();
  const chips: ExtractedInlineSlotChip[] = [];

  for (const match of draftText.matchAll(INLINE_SLOT_RE)) {
    const key = match[1];
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const inlineVal = match[2]?.trim();
    const fallbackVal = slotValues[key]?.trim() ?? schemaByKey.get(key)?.defaultValue ?? '';
    chips.push({
      key,
      ...(inlineVal !== undefined && inlineVal.length > 0 ? { inlineValue: inlineVal } : {}),
      resolvedValue: inlineVal && inlineVal.length > 0 ? inlineVal : fallbackVal,
      label: schemaByKey.get(key)?.label ?? key,
      rawToken: match[0],
    });
  }
  return chips;
}

export function insertInlineSlotToken(draftText: string, slotKey: string, initialValue?: string): string {
  const token = initialValue && initialValue.trim()
    ? `[${slotKey}=${initialValue.trim()}]`
    : `[${slotKey}]`;
  const trimmed = draftText.trimEnd();
  if (!trimmed) return `${token} `;
  return `${trimmed} ${token} `;
}

export function updateInlineSlotTokenValue(
  draftText: string,
  slotKey: string,
  nextValue: string,
): string {
  const cleanVal = nextValue.trim();
  const targetRe = new RegExp(`\\[${slotKey}(?:=[^\\]\\n]{0,64})?\\]`, 'gu');
  const replacement = cleanVal ? `[${slotKey}=${cleanVal}]` : `[${slotKey}]`;
  if (targetRe.test(draftText)) {
    return draftText.replace(targetRe, replacement);
  }
  return insertInlineSlotToken(draftText, slotKey, cleanVal);
}

export function expandInlineSlotTokens(
  draftText: string,
  slotValues: PromptSlotValues = {},
): string {
  if (!draftText.includes('[')) return draftText;
  return draftText.replace(INLINE_SLOT_RE, (full, key: string, inlineVal?: string) => {
    const chosen = inlineVal?.trim() || slotValues[key]?.trim();
    return chosen ? chosen : full;
  });
}

export function isWebSpeechTtsSupported(): boolean {
  return (
    typeof globalThis !== 'undefined' &&
    'speechSynthesis' in globalThis &&
    typeof globalThis.SpeechSynthesisUtterance === 'function'
  );
}

export function speakWithWebSpeech(
  text: string,
  options: { readonly lang?: string; readonly onEnd?: () => void } = {},
): boolean {
  if (!isWebSpeechTtsSupported() || !text.trim()) return false;
  try {
    globalThis.speechSynthesis.cancel();
    const plain = text
      .replace(/```[\s\S]*?```/gu, ' ')
      .replace(/[#*_`~>]/gu, ' ')
      .replace(/\s+/gu, ' ')
      .trim();
    if (!plain) return false;
    const utterance = new globalThis.SpeechSynthesisUtterance(plain);
    if (options.lang) utterance.lang = options.lang;
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => options.onEnd?.();
    globalThis.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onEnd?.();
    return false;
  }
}

export function stopWebSpeech(): void {
  if (!isWebSpeechTtsSupported()) return;
  try {
    globalThis.speechSynthesis.cancel();
  } catch {
    // ignore speech cancel errors
  }
}
