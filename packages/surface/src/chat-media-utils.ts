/**
 * Safe URL validation and zero-innerHTML Markdown block parsing helpers for chat media widgets.
 */

export interface MarkdownInlineSegment {
  readonly kind: 'text' | 'code' | 'strong';
  readonly text: string;
}

export type MarkdownSafeBlock =
  | { readonly kind: 'heading'; readonly level: number; readonly segments: readonly MarkdownInlineSegment[] }
  | { readonly kind: 'paragraph'; readonly segments: readonly MarkdownInlineSegment[] }
  | { readonly kind: 'list'; readonly ordered: boolean; readonly items: readonly (readonly MarkdownInlineSegment[])[] }
  | { readonly kind: 'code'; readonly code: string; readonly language?: string };

const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[A-Za-z0-9+/=\s]{16,2097152}$/iu;

export function isSafeImageMediaUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2_097_152) return false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x22 || code === 0x27) return false;
  }
  if (trimmed.startsWith('data:')) return SAFE_DATA_IMAGE_RE.test(trimmed);
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function resolveSafeGalleryUrl(item: Record<string, unknown>): string | null {
  const candidates = [item['url'], item['src'], item['image']];
  for (const candidate of candidates) {
    if (isSafeImageMediaUrl(candidate)) return candidate.trim();
  }
  return null;
}

function splitInline(raw: string): MarkdownInlineSegment[] {
  const segments: MarkdownInlineSegment[] = [];
  const codeSplit = raw.split(/(`[^`]+`)/u);
  for (const part of codeSplit) {
    if (!part) continue;
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      segments.push({ kind: 'code', text: part.slice(1, -1) });
      continue;
    }
    const boldSplit = part.split(/(\*\*[^*]+\*\*)/u);
    for (const inner of boldSplit) {
      if (!inner) continue;
      if (inner.startsWith('**') && inner.endsWith('**') && inner.length >= 4) {
        segments.push({ kind: 'strong', text: inner.slice(2, -2) });
      } else {
        segments.push({ kind: 'text', text: inner });
      }
    }
  }
  return segments;
}

function isTableDivider(line: string): boolean {
  return /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/u.test(line);
}

export function parseSafeMarkdownBlocks(content: string): MarkdownSafeBlock[] {
  const lines = content.replace(/\r\n?/gu, '\n').split('\n');
  const blocks: MarkdownSafeBlock[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();
    if (!trimmed) {
      index += 1;
      continue;
    }
    const fenceMatch = /^```\s*([A-Za-z0-9_+-]{0,32})\s*$/u.exec(trimmed);
    if (fenceMatch) {
      const language = fenceMatch[1] || undefined;
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^```\s*$/u.test((lines[index] ?? '').trim())) {
        codeLines.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ kind: 'code', code: codeLines.join('\n'), ...(language ? { language } : {}) });
      continue;
    }
    const headingMatch = /^(#{1,6})\s+(.+)$/u.exec(trimmed);
    if (headingMatch?.[1] && headingMatch[2]) {
      blocks.push({
        kind: 'heading',
        level: Math.min(6, headingMatch[1].length),
        segments: splitInline(headingMatch[2].trim()),
      });
      index += 1;
      continue;
    }
    const listMatch = /^([-*+]|\d+[.)])\s+(.+)$/u.exec(trimmed);
    if (listMatch?.[1] && listMatch[2]) {
      const ordered = /^\d/u.test(listMatch[1]);
      const items: MarkdownInlineSegment[][] = [];
      while (index < lines.length) {
        const nextMatch = /^([-*+]|\d+[.)])\s+(.+)$/u.exec((lines[index] ?? '').trim());
        if (!nextMatch?.[1] || !nextMatch[2] || /^\d/u.test(nextMatch[1]) !== ordered) break;
        items.push(splitInline(nextMatch[2].trim()));
        index += 1;
      }
      blocks.push({ kind: 'list', ordered, items });
      continue;
    }
    if (trimmed.startsWith('|') && isTableDivider(lines[index + 1] ?? '')) {
      const tableLines: string[] = [trimmed];
      index += 2;
      while (index < lines.length && (lines[index] ?? '').trim().startsWith('|')) {
        tableLines.push((lines[index] ?? '').trim());
        index += 1;
      }
      for (const row of tableLines) {
        blocks.push({ kind: 'paragraph', segments: splitInline(row) });
      }
      continue;
    }
    const paragraphLines: string[] = [trimmed];
    index += 1;
    while (index < lines.length) {
      const next = (lines[index] ?? '').trim();
      if (!next || /^(#{1,6})\s+/u.test(next) || /^([-*+]|\d+[.)])\s+/u.test(next) || next.startsWith('```')) break;
      paragraphLines.push(next);
      index += 1;
    }
    blocks.push({ kind: 'paragraph', segments: splitInline(paragraphLines.join(' ')) });
  }
  return blocks;
}
