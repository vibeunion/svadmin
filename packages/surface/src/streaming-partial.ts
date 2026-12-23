/**
 * 单组件内部的半闭合流式字段/列/数据项渐进提取器（Intra-Widget Partial Prop Streaming）。
 *
 * 同时支持 JSON 对象风格参数（`ResourceTable("id", {"columns":[...`) 与标准位置参数 OpenUI Lang
 * 调用（`BarChart("c1", "Q4 Sales", [{"label":"Oct","value":120}, ...`），在整行尚未闭合 `)` 时
 * 安全提取已完整闭合的数组项，驱动组件半闭合渐进注水与尾部脉冲占位。
 */
import { DSL_FORBIDDEN_KEYS } from './dsl-lexer.js';
import type { JsonObject, JsonValue } from './types.js';

export type PartialStreamingWidgetType =
  | 'resource-table'
  | 'surface-form'
  | 'bar-chart'
  | 'line-chart'
  | 'area-chart'
  | 'pie-chart'
  | 'steps-progress'
  | 'carousel-deck';

export interface PartialStreamingWidgetSnapshot {
  readonly ref: string;
  readonly widgetId: string;
  readonly widgetType: PartialStreamingWidgetType;
  readonly title: string;
  /** 已完整闭合的列、字段、图表数据点、步骤或卡片对象列表。 */
  readonly items: readonly JsonObject[];
  /** 标记当前数组仍处于流式未闭合状态，通知 UI 在末尾渲染脉冲占位列/字段。 */
  readonly streamingIncomplete: true;
}

const FORBIDDEN_STREAM_PROPS = new Set(['href', 'html', 'innerHTML', 'src', 'url']);

const CALLEE_WIDGET_TYPES: Readonly<Record<string, PartialStreamingWidgetType>> = {
  ResourceTable: 'resource-table',
  Table: 'resource-table',
  SurfaceForm: 'surface-form',
  BarChart: 'bar-chart',
  LineChart: 'line-chart',
  AreaChart: 'area-chart',
  PieChart: 'pie-chart',
  StepsProgress: 'steps-progress',
  Carousel: 'carousel-deck',
  CarouselDeck: 'carousel-deck',
};

const ARRAY_KEYS_BY_TYPE: Readonly<Record<PartialStreamingWidgetType, readonly string[]>> = {
  'resource-table': ['columns', 'rows', 'data', 'items'],
  'surface-form': ['fields'],
  'bar-chart': ['data', 'items'],
  'line-chart': ['data', 'items'],
  'area-chart': ['data', 'items'],
  'pie-chart': ['data', 'items'],
  'steps-progress': ['steps', 'items'],
  'carousel-deck': ['items', 'slides'],
};

function containsUnsafeKey(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((entry) => containsUnsafeKey(entry));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (DSL_FORBIDDEN_KEYS.has(k) || FORBIDDEN_STREAM_PROPS.has(k) || k.startsWith('on')) {
      return true;
    }
    if (containsUnsafeKey(v)) return true;
  }
  return false;
}

function readJsonStringAt(text: string, startIndex: number): { readonly value: string; readonly end: number } | null {
  let idx = startIndex;
  while (idx < text.length && /\s/u.test(text.charAt(idx))) idx += 1;
  if (text.charAt(idx) !== '"') return null;
  let escaped = false;
  for (let i = idx + 1; i < text.length; i += 1) {
    const ch = text.charAt(i);
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      const slice = text.slice(idx, i + 1);
      try {
        const parsed = JSON.parse(slice) as unknown;
        if (typeof parsed === 'string') return { value: parsed, end: i + 1 };
      } catch {
        return null;
      }
      return null;
    }
  }
  return null;
}

function skipWhitespace(text: string, startIndex: number): number {
  let idx = startIndex;
  while (idx < text.length && /\s/u.test(text.charAt(idx))) idx += 1;
  return idx;
}

function findFirstArrayBracket(text: string, startIndex: number): number {
  let inString = false;
  let escaped = false;
  for (let i = startIndex; i < text.length; i += 1) {
    const ch = text.charAt(i);
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '[') {
      return i;
    } else if (ch === ')') {
      return -1;
    }
  }
  return -1;
}

function extractClosedJsonValues(arrayBodyPrefix: string): JsonValue[] {
  const results: JsonValue[] = [];
  let inString = false;
  let escaped = false;
  let start = -1;
  const stack: string[] = [];

  for (let i = 0; i < arrayBodyPrefix.length; i += 1) {
    const ch = arrayBodyPrefix.charAt(i);
    if (start < 0) {
      if (ch === '"') {
        start = i;
        inString = true;
        continue;
      }
      if (ch === '{' || ch === '[') {
        start = i;
        stack.push(ch === '{' ? '}' : ']');
        continue;
      }
      if (ch === ']') break;
      continue;
    }
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      if (stack.length === 0) {
        const slice = arrayBodyPrefix.slice(start, i + 1);
        start = -1;
        try {
          results.push(JSON.parse(slice) as JsonValue);
        } catch {
          // ignore malformed string token
        }
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === '{') {
      stack.push('}');
      continue;
    }
    if (ch === '[') {
      stack.push(']');
      continue;
    }
    if (ch === '}' || ch === ']') {
      const expected = stack[stack.length - 1];
      if (expected === ch) {
        stack.pop();
      }
      if (stack.length === 0 && start >= 0) {
        const slice = arrayBodyPrefix.slice(start, i + 1);
        start = -1;
        try {
          results.push(JSON.parse(slice) as JsonValue);
        } catch {
          // ignore malformed or still-incomplete container
        }
      }
    }
  }
  return results;
}

function toJsonObjectItem(value: JsonValue): JsonObject | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if (containsUnsafeKey(value)) return null;
    return value as JsonObject;
  }
  if (Array.isArray(value)) {
    const numeric = typeof value[1] === 'number' ? value[1] : Number(value[1]);
    return {
      label: String(value[0] ?? ''),
      ...(Number.isFinite(numeric) ? { value: numeric } : {}),
    };
  }
  return null;
}

function extractTitleFromObjectProps(propsPrefix: string): string | null {
  const titleMatch = /"title"\s*:\s*"([^"\\]{0,120})"/u.exec(propsPrefix);
  return titleMatch?.[1] ?? null;
}

/**
 * 从当前尚未换行闭合的 `surface-dsl` / OpenUI Lang 行缓冲区中安全提取半闭合组件快照。
 */
export function extractPartialStreamingWidget(
  pendingLineBuffer: string,
): PartialStreamingWidgetSnapshot | null {
  const trimmed = pendingLineBuffer.trim();
  if (!trimmed) return null;

  const headerMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([A-Z][A-Za-z0-9]*)\s*\(/u.exec(trimmed);
  if (!headerMatch) return null;
  const ref = headerMatch[1];
  const callee = headerMatch[2];
  if (!ref || !callee) return null;
  const widgetType = CALLEE_WIDGET_TYPES[callee];
  if (!widgetType) return null;

  const callBody = trimmed.slice(headerMatch[0].length);
  if (/\b(?:__proto__|prototype|constructor|innerHTML|href|src|url)\b/u.test(callBody)) {
    return null;
  }

  const firstString = readJsonStringAt(callBody, 0);
  if (!firstString) return null;
  let cursor = skipWhitespace(callBody, firstString.end);
  let widgetId = firstString.value;
  let title = firstString.value;
  let arraySearchStart = cursor;
  let propsPrefix: string | null = null;
  let propsOffset = 0;

  if (callBody.charAt(cursor) === ',') {
    cursor = skipWhitespace(callBody, cursor + 1);
    if (callBody.charAt(cursor) === '{') {
      // JSON-object-style props bag: ResourceTable("id", {"title":...,"columns":[...]})
      propsOffset = cursor;
      propsPrefix = callBody.slice(cursor);
    } else {
      const secondString = readJsonStringAt(callBody, cursor);
      if (secondString) {
        let afterSecond = skipWhitespace(callBody, secondString.end);
        if (callBody.charAt(afterSecond) === ',') {
          afterSecond = skipWhitespace(callBody, afterSecond + 1);
        }
        title = secondString.value;
        const bracketIdx = callBody.charAt(afterSecond) === '['
          ? afterSecond
          : findFirstArrayBracket(callBody, afterSecond);
        if (bracketIdx < 0) return null;
        arraySearchStart = bracketIdx + 1;
      } else if (callBody.charAt(cursor) === '[' || callBody.charAt(cursor) === '{') {
        // BarChart("Q4 Sales", [ ... ]) without explicit widget id.
        const looksLikeId = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/u.test(firstString.value)
          && !/^[A-Z]/u.test(firstString.value)
          && !firstString.value.includes(' ');
        widgetId = looksLikeId ? firstString.value : ref;
        title = firstString.value;
        arraySearchStart = cursor + 1;
      }
    }
  } else if (callBody.charAt(cursor) === '[') {
    const looksLikeId = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/u.test(firstString.value)
      && !/^[A-Z]/u.test(firstString.value)
      && !firstString.value.includes(' ');
    widgetId = looksLikeId ? firstString.value : ref;
    title = firstString.value;
    arraySearchStart = cursor + 1;
  }

  if (propsPrefix !== null) {
    title = extractTitleFromObjectProps(propsPrefix) ?? widgetId;
    const keys = ARRAY_KEYS_BY_TYPE[widgetType];
    let bestIndex = -1;
    let bestLength = 0;
    for (const key of keys) {
      const re = new RegExp(`"${key}"\\s*:\\s*\\[`, 'u');
      const match = re.exec(propsPrefix);
      if (match && (bestIndex < 0 || match.index < bestIndex)) {
        bestIndex = match.index;
        bestLength = match[0].length;
      }
    }
    if (bestIndex >= 0) {
      arraySearchStart = propsOffset + bestIndex + bestLength;
    } else {
      const bracketIndex = findFirstArrayBracket(propsPrefix, 0);
      if (bracketIndex < 0) return null;
      arraySearchStart = propsOffset + bracketIndex + 1;
    }
  }

  if (arraySearchStart < 0 || arraySearchStart >= callBody.length) return null;
  const arrayBodyPrefix = callBody.slice(arraySearchStart);
  const closedValues = extractClosedJsonValues(arrayBodyPrefix);
  if (closedValues.length === 0) return null;

  const items: JsonObject[] = [];
  for (const value of closedValues) {
    const item = toJsonObjectItem(value);
    if (item) items.push(item);
  }
  if (items.length === 0) return null;

  if (widgetType === 'resource-table') {
    const validCols = items.filter(
      (item) => typeof item['field'] === 'string' && item['field'].length > 0 && typeof item['label'] === 'string',
    );
    if (validCols.length > 0) {
      return {
        ref,
        widgetId,
        widgetType,
        title,
        items: validCols,
        streamingIncomplete: true,
      };
    }
    // Positional table rows without column descriptors still stream row data progressively.
    return {
      ref,
      widgetId,
      widgetType,
      title,
      items,
      streamingIncomplete: true,
    };
  }

  if (widgetType === 'surface-form') {
    const validFields = items.filter(
      (item) => typeof item['name'] === 'string' && item['name'].length > 0 && typeof item['label'] === 'string',
    );
    if (validFields.length === 0) return null;
    return {
      ref,
      widgetId,
      widgetType,
      title,
      items: validFields,
      streamingIncomplete: true,
    };
  }

  return {
    ref,
    widgetId,
    widgetType,
    title,
    items,
    streamingIncomplete: true,
  };
}
