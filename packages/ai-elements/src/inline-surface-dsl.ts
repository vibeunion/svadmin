/**
 * 对话消息中渐进式内联 `surface-dsl` 代码围栏分段解析器。
 *
 * 同时兼容已完成闭合的 ```surface-dsl ... ``` 块与流式传输中尚未闭合的前向片段，
 * 使 `ChatDialog` 能够在保持 `@svadmin/ai-elements` 与 `@svadmin/surface` 零硬依赖耦合的前提下，
 * 边流式输出 Markdown 解释文本、边在消息气泡内实时渲染生成式仪表盘画布。
 */

export type InlineSurfaceSegment =
  | { readonly kind: 'markdown'; readonly text: string }
  | { readonly kind: 'surface-dsl'; readonly dsl: string; readonly complete: boolean };

export function splitInlineSurfaceDslSegments(
  rawText: string,
  fenceTag = 'surface-dsl',
): readonly InlineSurfaceSegment[] {
  if (!rawText) return [];
  const openMarker = `\`\`\`${fenceTag}`;
  if (!rawText.includes(openMarker)) {
    return [{ kind: 'markdown', text: rawText }];
  }

  const segments: InlineSurfaceSegment[] = [];
  let cursor = 0;

  while (cursor < rawText.length) {
    const startIdx = rawText.indexOf(openMarker, cursor);
    if (startIdx === -1) {
      const tail = rawText.slice(cursor);
      if (tail.trim().length > 0) {
        segments.push({ kind: 'markdown', text: tail });
      }
      break;
    }

    if (startIdx > cursor) {
      const prose = rawText.slice(cursor, startIdx);
      if (prose.trim().length > 0) {
        segments.push({ kind: 'markdown', text: prose });
      }
    }

    const lineEnd = rawText.indexOf('\n', startIdx + openMarker.length);
    if (lineEnd === -1) {
      // 围栏头本身仍在流式吐字中，暂存为空未闭合 DSL 段
      segments.push({ kind: 'surface-dsl', dsl: '', complete: false });
      break;
    }

    const contentStart = lineEnd + 1;
    const closeIdx = findClosingFence(rawText, contentStart);
    if (closeIdx === -1) {
      segments.push({
        kind: 'surface-dsl',
        dsl: rawText.slice(contentStart),
        complete: false,
      });
      break;
    }

    segments.push({
      kind: 'surface-dsl',
      dsl: rawText.slice(contentStart, closeIdx).replace(/\r?\n$/u, ''),
      complete: true,
    });

    const afterCloseLine = rawText.indexOf('\n', closeIdx + 3);
    cursor = afterCloseLine === -1 ? rawText.length : afterCloseLine + 1;
  }

  return segments;
}

function findClosingFence(text: string, fromIndex: number): number {
  let pos = fromIndex;
  while (pos < text.length) {
    const idx = text.indexOf('```', pos);
    if (idx === -1) return -1;
    const atLineStart = idx === 0 || text[idx - 1] === '\n';
    if (atLineStart) return idx;
    pos = idx + 3;
  }
  return -1;
}
