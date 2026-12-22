import type {
  CopilotBranchedTurn,
} from './copilot-turn-types.js';
import type {
  WorkspaceArtifactKind,
  WorkspaceArtifactVersion,
} from './components/ArtifactWorkspace.svelte';

const SUPPORTED_CODE_LANGS = new Set(['tsx', 'svelte', 'ts', 'html', 'sql', 'json']);
const OPENUI_LANGS = new Set(['openui', 'openui-json', 'surface', 'surface-dsl', 'openui-surface']);

interface FenceOccurrence {
  readonly kind: WorkspaceArtifactKind;
  readonly titleKey: string;
  readonly title: string;
  readonly source: string;
  readonly lang: string;
}

function normalizeFenceLang(raw: string): string {
  return raw.trim().toLowerCase().replace(/^language-/u, '');
}

function parseFenceInfo(info: string): { readonly lang: string; readonly title?: string } {
  const trimmed = info.trim();
  if (!trimmed) return { lang: '' };
  const parts = trimmed.split(/\s+/u);
  const lang = normalizeFenceLang(parts[0] ?? '');
  const rest = trimmed.slice(parts[0]?.length ?? 0).trim();
  if (!rest) return { lang };
  const quoted = /(?:title|filename|file)=["']([^"']+)["']/iu.exec(rest) ?? /["']([^"']+)["']/u.exec(rest);
  const title = quoted?.[1]?.trim() ?? rest.replace(/^(?:title|filename|file)=/iu, '').trim();
  return title ? { lang, title } : { lang };
}

function findPrecedingHeading(text: string, fenceIndex: number): string | undefined {
  const before = text.slice(0, fenceIndex).split('\n');
  for (let i = before.length - 1; i >= 0; i -= 1) {
    const line = before[i]?.trim() ?? '';
    if (!line) continue;
    const heading = /^#{1,6}\s+(.+?)\s*#*$/u.exec(line);
    if (heading?.[1]) return heading[1].trim();
    const bold = /^\*\*(.+?)\*\*:?$/u.exec(line);
    if (bold?.[1]) return bold[1].trim();
    break;
  }
  return undefined;
}

function stripFencedBlocks(text: string): string {
  return text.replace(/```[\s\S]*?```/gu, '\n');
}

function extractOccurrencesFromText(text: string): readonly FenceOccurrence[] {
  const occurrences: FenceOccurrence[] = [];
  const fenceRe = /```([^\n`]*)\n([\s\S]*?)```/gu;
  const langCounters = new Map<string, number>();
  let match: RegExpExecArray | null;
  while ((match = fenceRe.exec(text)) !== null) {
    const info = parseFenceInfo(match[1] ?? '');
    const source = (match[2] ?? '').replace(/\n$/u, '');
    if (!source.trim()) continue;
    const lang = info.lang;
    const isOpenUI = OPENUI_LANGS.has(lang);
    const isHtml = lang === 'html';
    const isCode = SUPPORTED_CODE_LANGS.has(lang);
    if (!isOpenUI && !isHtml && !isCode) continue;
    const kind: WorkspaceArtifactKind = isOpenUI ? 'openui' : isHtml ? 'html' : 'code';
    const countKey = isOpenUI ? 'openui' : isHtml ? 'html' : `code:${lang}`;
    const ordinal = (langCounters.get(countKey) ?? 0) + 1;
    langCounters.set(countKey, ordinal);
    const heading = findPrecedingHeading(text, match.index);
    const defaultTitle = isOpenUI ? 'OpenUI Surface' : isHtml ? 'HTML Preview' : `${lang.toUpperCase()} Snippet ${ordinal}`;
    const title = info.title ?? heading ?? defaultTitle;
    const titleKey = info.title ?? (heading ? `${kind}:${heading}` : `${countKey}:${ordinal}`);
    occurrences.push({ kind, titleKey, title, source, lang });
  }

  // Standalone raw HTML documents outside fenced blocks become html previews too.
  const rawHtmlSource = stripFencedBlocks(text);
  const htmlRe = /(?:<!doctype\s+html[^>]*>\s*)?<html[\s\S]*?<\/html>/giu;
  let htmlMatch: RegExpExecArray | null;
  let htmlOrdinal = 0;
  while ((htmlMatch = htmlRe.exec(rawHtmlSource)) !== null) {
    const source = htmlMatch[0].trim();
    if (!source) continue;
    htmlOrdinal += 1;
    occurrences.push({
      kind: 'html',
      titleKey: `html:standalone:${htmlOrdinal}`,
      title: `HTML Preview ${htmlOrdinal}`,
      source,
      lang: 'html',
    });
  }
  return occurrences;
}

function extractFenceOccurrencesFromTurn(turn: CopilotBranchedTurn): readonly FenceOccurrence[] {
  const occ: FenceOccurrence[] = [];
  for (const branch of turn.branches) {
    const text = branch.displayMarkdown ?? branch.text ?? '';
    occ.push(...extractOccurrencesFromText(text));
    if (branch.openUIProgram && !occ.some((item) => item.kind === 'openui' && item.source === branch.openUIProgram)) {
      occ.push({
        kind: 'openui',
        titleKey: 'openui:program',
        title: 'OpenUI Surface',
        source: branch.openUIProgram,
        lang: 'openui',
      });
    }
  }
  return occ;
}

/** Extracts versioned code / OpenUI / standalone HTML artifacts across a Copilot turn array. */
export function extractStreamedArtifactsFromTurns(
  turns: readonly CopilotBranchedTurn[],
): WorkspaceArtifactVersion[] {
  const grouped = new Map<string, { title: string; kind: WorkspaceArtifactKind; versions: string[] }>();
  const orderedKeys: string[] = [];
  let order = 0;
  for (const turn of turns) {
    for (const occ of extractFenceOccurrencesFromTurn(turn)) {
      let group = grouped.get(occ.titleKey);
      if (!group) {
        group = { title: occ.title, kind: occ.kind, versions: [] };
        grouped.set(occ.titleKey, group);
        orderedKeys.push(occ.titleKey);
      }
      // Skip identical repeated source blocks so re-renders do not create duplicate versions.
      if (group.versions.at(-1) === occ.source) continue;
      group.versions.push(occ.source);
    }
  }

  const artifacts: WorkspaceArtifactVersion[] = [];
  for (const key of orderedKeys) {
    const group = grouped.get(key);
    if (!group) continue;
    const slug = key.toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '') || 'artifact';
    let previousSource: string | undefined;
    group.versions.forEach((source, idx) => {
      const version = idx + 1;
      order += 1;
      artifacts.push({
        id: `${slug}-v${version}`,
        version,
        title: group.title,
        kind: group.kind,
        source,
        ...(previousSource !== undefined ? { previousSource } : {}),
        createdAt: Date.now() + order,
      });
      previousSource = source;
    });
  }
  return artifacts;
}

