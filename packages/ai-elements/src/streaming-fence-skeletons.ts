/**
 * Streaming Unclosed Custom Code-Fence -> Semantic Skeleton Mapper.
 *
 * Intercepts trailing unclosed fenced blocks (`mermaid`, `surface`, `openui`, `chart`,
 * `echarts`, `vega-lite`, `table`, `csv`, `json-schema`, or custom app languages) during
 * live LLM token streaming so `<Response>` / `<CopilotPanel>` can render stable,
 * zero-layout-shift semantic skeleton cards instead of flashing half-typed DSL/diagram source.
 */

export type StreamingSkeletonKind =
  | 'diagram'
  | 'surface'
  | 'chart'
  | 'table'
  | 'schema'
  | 'code';

export interface PendingStreamingFence {
  readonly language: string;
  readonly infoString: string;
  readonly skeletonKind: StreamingSkeletonKind;
  readonly bufferedLines: number;
  readonly byteLength: number;
  readonly rawBody?: string;
  readonly previewTitle?: string;
}

export interface StreamingFenceExtractionResult {
  /** Committed Markdown prefix safe to render without flashing raw unclosed custom DSL. */
  readonly committedMarkdown: string;
  /** Active unclosed trailing fence metadata, or `null` once closed or when no fence is open. */
  readonly pendingFence: PendingStreamingFence | null;
}

export interface StreamingFenceSkeletonOptions {
  /** Custom fence language -> skeletonKind overrides (case-insensitive language keys). */
  readonly fenceSkeletonMap?: Readonly<Record<string, StreamingSkeletonKind>>;
  /**
   * When false, ordinary programming code fences (e.g. `ts`, `python`) remain in
   * `committedMarkdown` for live token-by-token code highlighting while structured
   * visual/DSL fences (`diagram`, `surface`, `chart`, `table`, `schema`) extract to skeletons.
   * Defaults to `false`.
   */
  readonly interceptPlainCodeFences?: boolean;
  /** Attach `rawBody` of the pending fence when incremental DSL statement parsing is needed. */
  readonly includeRawBody?: boolean;
}

export const DEFAULT_FENCE_SKELETON_MAP: Readonly<Record<string, StreamingSkeletonKind>> = Object.freeze({
  mermaid: 'diagram',
  plantuml: 'diagram',
  graphviz: 'diagram',
  dot: 'diagram',
  d2: 'diagram',
  surface: 'surface',
  'svadmin-surface': 'surface',
  openui: 'surface',
  'openui-lang': 'surface',
  chart: 'chart',
  echarts: 'chart',
  'vega-lite': 'chart',
  plotly: 'chart',
  table: 'table',
  csv: 'table',
  tsv: 'table',
  'json-schema': 'schema',
  typebox: 'schema',
});

const FENCE_LINE_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/u;

function inferPreviewTitle(language: string, bodyLines: readonly string[]): string | undefined {
  for (const raw of bodyLines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const surfaceMatch = /Surface\(\s*"[^"]*"\s*,\s*"([^"]+)"/u.exec(trimmed);
    if (surfaceMatch?.[1]) return surfaceMatch[1];
    const jsonTitle = /"title"\s*:\s*"([^"]+)"/u.exec(trimmed);
    if (jsonTitle?.[1]) return jsonTitle[1];
    const mermaidTitle = /^title\s+(.+)$/iu.exec(trimmed);
    if (mermaidTitle?.[1]) return mermaidTitle[1].trim();
  }
  return language ? language.toUpperCase() : undefined;
}

export function extractStreamingFenceSkeletons(
  markdown: string,
  options: StreamingFenceSkeletonOptions = {},
): StreamingFenceExtractionResult {
  if (!markdown) return { committedMarkdown: '', pendingFence: null };

  const lines = markdown.split(/\r?\n/u);
  let openMarkerChar: string | null = null;
  let openMarkerLen = 0;
  let openLineIdx = -1;
  let openInfo = '';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const m = FENCE_LINE_RE.exec(line);
    if (!m?.[1]) continue;
    const fenceRun = m[1];
    const firstChar = fenceRun[0] ?? '`';
    const rest = (m[2] ?? '').trim();
    if (openMarkerChar === null) {
      // Backtick opening fence info strings cannot contain backticks per CommonMark
      if (firstChar === '`' && rest.includes('`')) continue;
      openMarkerChar = firstChar;
      openMarkerLen = fenceRun.length;
      openLineIdx = i;
      openInfo = rest;
    } else if (fenceRun[0] === openMarkerChar && fenceRun.length >= openMarkerLen && rest === '') {
      openMarkerChar = null;
      openMarkerLen = 0;
      openLineIdx = -1;
      openInfo = '';
    }
  }

  if (openMarkerChar === null || openLineIdx < 0) {
    return { committedMarkdown: markdown, pendingFence: null };
  }

  const language = (openInfo.split(/\s+/u)[0] ?? '').toLowerCase();
  const customKind = language ? options.fenceSkeletonMap?.[language] : undefined;
  const builtinKind = language ? DEFAULT_FENCE_SKELETON_MAP[language] : undefined;
  const skeletonKind: StreamingSkeletonKind = customKind ?? builtinKind ?? 'code';

  if (skeletonKind === 'code' && !options.interceptPlainCodeFences) {
    return { committedMarkdown: markdown, pendingFence: null };
  }

  const prefixLines = lines.slice(0, openLineIdx);
  const bodyLines = lines.slice(openLineIdx + 1);
  const bodyText = bodyLines.join('\n');
  const previewTitle = inferPreviewTitle(language, bodyLines);

  return {
    committedMarkdown: prefixLines.join('\n'),
    pendingFence: {
      language,
      infoString: openInfo,
      skeletonKind,
      bufferedLines: bodyLines.length,
      byteLength: bodyText.length,
      ...(options.includeRawBody ? { rawBody: bodyText } : {}),
      ...(previewTitle !== undefined ? { previewTitle } : {}),
    },
  };
}
