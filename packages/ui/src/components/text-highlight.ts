export interface HighlightSegment {
  readonly text: string;
  readonly match: boolean;
}

/**
 * 将文本按查询关键词切分为普通片段与命中片段（大小写不敏感）。
 * 供组件通过 `{#each}` + `<mark>` 安全渲染，严禁拼接 HTML。
 */
export function splitHighlightSegments(text: string, query: string): HighlightSegment[] {
  const needle = query.trim();
  if (!needle || !text) {
    return text ? [{ text, match: false }] : [];
  }
  const lowerText = text.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const segments: HighlightSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const hit = lowerText.indexOf(lowerNeedle, cursor);
    if (hit === -1) {
      segments.push({ text: text.slice(cursor), match: false });
      break;
    }
    if (hit > cursor) {
      segments.push({ text: text.slice(cursor, hit), match: false });
    }
    segments.push({ text: text.slice(hit, hit + needle.length), match: true });
    cursor = hit + needle.length;
  }

  return segments;
}
