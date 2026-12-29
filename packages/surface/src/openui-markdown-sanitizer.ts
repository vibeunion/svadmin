/**
 * OpenUI Markdown AST Beacon & Hyperlink Sanitizer (`@svadmin/surface/openui`).
 *
 * 使用 `unified` + `remark-parse` + `remark-gfm` + `unist-util-visit` 将不可信 Markdown 解析为 `mdast`，
 * 基于源码偏移量拦截内联图片、引用式图片（`![x][1]` + `[1]: url`）、尖括号目标、嵌套方括号与内联/块级 HTML
 * （`<img src/srcset>`、`<image>`、`<a href>`）提示词注入数据外泄通道。
 */
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';

export interface SanitizeOpenUIUrlOptions {
  /** Allow relative same-origin paths (`/orders/123` or `#details`). Default `true`. */
  readonly allowRelative?: boolean;
  /** Allow `mailto:` links for action/markdown links (never for image `src`). Default `true`. */
  readonly allowMailto?: boolean;
  /** Optional explicit origin allowlist (`["https://app.example.com"]`). When set, external origins outside this list are blocked. */
  readonly allowedOrigins?: readonly string[];
}

export interface SanitizedOpenUIUrlResult {
  readonly ok: boolean;
  readonly url: string | null;
  readonly rel: 'noopener noreferrer';
  readonly blockedReason?: string;
}

const DANGEROUS_SCHEME_RE = /^\s*(?:javascript|data|vbscript|file|blob|filesystem|about):/iu;
const DUMMY_RELATIVE_ORIGIN = 'https://svadmin.local';

function stripAsciiControlChars(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code > 0x1f && code !== 0x7f) out += value.charAt(i);
  }
  return out;
}

/**
 * Strict URL allowlist guard for `@OpenUrl`, Markdown hyperlinks, and image `src` attributes.
 * Blocks `javascript:`, `data:`, `vbscript:`, `file:`, `blob:`, protocol-relative `//host`,
 * `/\host` backslash open-redirects, and unapproved external origins, always returning `rel="noopener noreferrer"`.
 */
export function sanitizeOpenUIUrl(
  rawUrl: string,
  options: SanitizeOpenUIUrlOptions = {},
): SanitizedOpenUIUrlResult {
  const cleaned = stripAsciiControlChars(rawUrl).trim();
  if (!cleaned) {
    return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'empty_url' };
  }
  if (DANGEROUS_SCHEME_RE.test(cleaned)) {
    return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'dangerous_scheme' };
  }
  if (cleaned.startsWith('//')) {
    return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'protocol_relative_disallowed' };
  }

  // 拦截 /\attacker.tld、\/attacker.tld、./\attacker.tld 等利用 WHATWG 反斜杠归一化的开放重定向绕过
  const beforeQueryOrHash = cleaned.split(/[?#]/u, 1)[0] ?? '';
  if (beforeQueryOrHash.includes('\\')) {
    return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'backslash_path_disallowed' };
  }

  const allowRelative = options.allowRelative ?? true;
  if (cleaned.startsWith('/') || cleaned.startsWith('#') || cleaned.startsWith('./') || cleaned.startsWith('../')) {
    if (!allowRelative) {
      return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'relative_url_disallowed' };
    }
    try {
      const resolved = new URL(cleaned, DUMMY_RELATIVE_ORIGIN);
      if (resolved.origin !== DUMMY_RELATIVE_ORIGIN || resolved.protocol !== 'https:') {
        return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'relative_origin_escape' };
      }
    } catch {
      return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'malformed_url' };
    }
    return { ok: true, url: cleaned, rel: 'noopener noreferrer' };
  }

  try {
    const parsed = new URL(cleaned);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'mailto:') {
      if (!(options.allowMailto ?? true)) {
        return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'mailto_disallowed' };
      }
      return { ok: true, url: cleaned, rel: 'noopener noreferrer' };
    }
    if (protocol !== 'https:') {
      return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: `disallowed_protocol:${protocol}` };
    }
    if (options.allowedOrigins && options.allowedOrigins.length > 0) {
      const normalizedAllowed = new Set(options.allowedOrigins.map((o) => o.toLowerCase().replace(/\/+$/u, '')));
      if (!normalizedAllowed.has(parsed.origin.toLowerCase())) {
        return {
          ok: false,
          url: null,
          rel: 'noopener noreferrer',
          blockedReason: `origin_not_allowlisted:${parsed.origin}`,
        };
      }
    }
    return { ok: true, url: parsed.toString(), rel: 'noopener noreferrer' };
  } catch {
    return { ok: false, url: null, rel: 'noopener noreferrer', blockedReason: 'malformed_url' };
  }
}

export interface SanitizeMarkdownBeaconsOptions {
  /** Allowed origins for Markdown `![alt](url)` images. Empty array blocks ALL external image beacons! Default `[]`. */
  readonly allowedImageOrigins?: readonly string[];
  /** Allowed origins for Markdown `[label](url)` links (if omitted, any `https:`/`mailto:`/relative link is allowed). */
  readonly allowedLinkOrigins?: readonly string[];
}

export interface SanitizedMarkdownResult {
  readonly markdown: string;
  readonly strippedImageBeacons: readonly string[];
  readonly strippedUnsafeLinks: readonly string[];
}

interface MdastPositionOffset {
  readonly offset?: number;
}

interface MdastNodeLike {
  readonly type: string;
  readonly url?: string;
  readonly alt?: string | null;
  readonly identifier?: string;
  readonly label?: string | null;
  readonly value?: string;
  readonly children?: readonly MdastNodeLike[];
  readonly position?: {
    readonly start?: MdastPositionOffset;
    readonly end?: MdastPositionOffset;
  };
}

interface MarkdownSpanEdit {
  readonly start: number;
  readonly end: number;
  readonly replacement: string;
}

interface DefinitionRecord {
  readonly url: string;
  readonly start: number;
  readonly end: number;
  usedAsImage: boolean;
  usedAsLink: boolean;
  blocked: boolean;
}

const DANGEROUS_LABEL_SCHEME_RE = /^\s*(?:javascript|data|vbscript|file|blob|filesystem|about):/iu;

let cachedMarkdownParser: { parse: (doc: string) => MdastNodeLike } | null = null;

function getMarkdownAstParser(): { parse: (doc: string) => MdastNodeLike } {
  if (cachedMarkdownParser === null) {
    const processor = unified().use(remarkParse).use(remarkGfm);
    cachedMarkdownParser = {
      parse: (doc: string) => processor.parse(doc) as unknown as MdastNodeLike,
    };
  }
  return cachedMarkdownParser;
}

const NAMED_HTML_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  colon: ':',
  sol: '/',
  bsol: '\\',
  tab: '\t',
  newline: '\n',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

function decodeHtmlAttrValue(raw: string): string {
  return raw
    .replace(/&#x([0-9a-f]+);?/giu, (_m, hex: string) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#([0-9]+);?/gu, (_m, dec: string) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&([a-z]+);?/giu, (full, name: string) => NAMED_HTML_ENTITIES[name.toLowerCase()] ?? full);
}

function extractHtmlAttr(tagAttrs: string, attrName: string): string | null {
  const re = new RegExp(
    `(?:^|\\s)${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`]+))',
    'iu',
  );
  const match = re.exec(tagAttrs);
  if (!match) return null;
  return decodeHtmlAttrValue(match[1] ?? match[2] ?? match[3] ?? '');
}

function applySpanEdits(
  source: string,
  rangeStart: number,
  rangeEnd: number,
  edits: readonly MarkdownSpanEdit[],
): string {
  const scoped = edits
    .filter((e) => e.start >= rangeStart && e.end <= rangeEnd)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  let cursor = rangeStart;
  let out = '';
  for (const edit of scoped) {
    if (edit.start < cursor) continue;
    out += source.slice(cursor, edit.start) + edit.replacement;
    cursor = edit.end;
  }
  out += source.slice(cursor, rangeEnd);
  return out;
}

/**
 * Defends against Prompt-Injection Data Exfiltration via Markdown image beacons
 * (`![x](https://...)`, reference-style `![x][1]`, angle-bracketed `![x](<https://...>)`,
 * nested brackets `![a [b]](https://...)`, and inline/block HTML `<img src="...">` / `<a href="...">`)
 * by parsing into an `mdast` AST (`unified` + `remark-parse` + `remark-gfm`) and rewriting unsafe spans.
 */
export function sanitizeOpenUIMarkdownUrls(
  markdown: string,
  options: SanitizeMarkdownBeaconsOptions = {},
): SanitizedMarkdownResult {
  if (!markdown) {
    return { markdown, strippedImageBeacons: [], strippedUnsafeLinks: [] };
  }

  const strippedImageBeacons: string[] = [];
  const strippedUnsafeLinks: string[] = [];
  const allowedImageOrigins = options.allowedImageOrigins ?? [];

  const checkImage = (rawUrl: string): { readonly ok: boolean; readonly url: string | null } => {
    const check = sanitizeOpenUIUrl(rawUrl, {
      allowRelative: true,
      allowMailto: false,
      ...(allowedImageOrigins.length > 0 ? { allowedOrigins: allowedImageOrigins } : {}),
    });
    const isExternalHttps = check.ok && check.url !== null && /^https:/iu.test(check.url);
    if (!check.ok || (allowedImageOrigins.length === 0 && isExternalHttps)) {
      return { ok: false, url: null };
    }
    return { ok: true, url: check.url };
  };

  const checkLink = (rawUrl: string): { readonly ok: boolean; readonly url: string | null } => {
    const check = sanitizeOpenUIUrl(rawUrl, {
      allowRelative: true,
      allowMailto: true,
      ...(options.allowedLinkOrigins ? { allowedOrigins: options.allowedLinkOrigins } : {}),
    });
    if (!check.ok || !check.url) {
      return { ok: false, url: null };
    }
    return { ok: true, url: check.url };
  };

  const tree = getMarkdownAstParser().parse(markdown);
  const definitions = new Map<string, DefinitionRecord[]>();

  // 第一遍：收集所有引用式定义 `[id]: url`，用于拦截 `![exfil][1]` 与 `[click][2]`
  visit(tree as unknown as Parameters<typeof visit>[0], (rawNode) => {
    const node = rawNode as unknown as MdastNodeLike;
    if (node.type !== 'definition') return;
    const start = node.position?.start?.offset;
    const end = node.position?.end?.offset;
    if (start === undefined || end === undefined) return;
    const id = String(node.identifier ?? '').toLowerCase();
    const list = definitions.get(id) ?? [];
    list.push({
      url: typeof node.url === 'string' ? node.url : '',
      start,
      end,
      usedAsImage: false,
      usedAsLink: false,
      blocked: false,
    });
    definitions.set(id, list);
  });

  let openUnsafeAnchorDepth = 0;

  const sanitizeHtmlFragment = (rawHtml: string): string => {
    let cleaned = rawHtml.replace(/<(img|image)\b([^>]*)>/giu, (_full, _tag: string, attrs: string) => {
      const src =
        extractHtmlAttr(attrs, 'src') ??
        extractHtmlAttr(attrs, 'href') ??
        extractHtmlAttr(attrs, 'xlink:href');
      const srcset = extractHtmlAttr(attrs, 'srcset');
      const alt = extractHtmlAttr(attrs, 'alt') ?? '';

      const candidateUrls: string[] = [];
      if (src !== null) candidateUrls.push(src);
      if (srcset !== null) {
        for (const entry of srcset.split(',')) {
          const firstToken = entry.trim().split(/\s+/u)[0];
          if (firstToken) candidateUrls.push(firstToken);
        }
      }

      if (candidateUrls.length === 0) {
        return alt ? `[Image blocked: ${alt}]` : '[Image blocked]';
      }

      for (const candidate of candidateUrls) {
        const verdict = checkImage(candidate);
        if (!verdict.ok) {
          strippedImageBeacons.push(candidate);
          return alt ? `[Image blocked: ${alt}]` : '[Image blocked]';
        }
      }

      const safeSrc = src !== null ? (checkImage(src).url ?? src) : (candidateUrls[0] ?? '');
      const escapedAlt = alt.replace(/"/gu, '&quot;');
      return alt ? `<img src="${safeSrc}" alt="${escapedAlt}">` : `<img src="${safeSrc}">`;
    });

    cleaned = cleaned.replace(/<a\b([^>]*)>/giu, (full, attrs: string) => {
      const href = extractHtmlAttr(attrs, 'href');
      if (href === null) return full;
      const verdict = checkLink(href);
      if (!verdict.ok || !verdict.url) {
        strippedUnsafeLinks.push(href);
        openUnsafeAnchorDepth += 1;
        return '';
      }
      if (/\bon[a-z]+\s*=/iu.test(attrs)) {
        return `<a href="${verdict.url}" rel="noopener noreferrer">`;
      }
      return full;
    });

    cleaned = cleaned.replace(/<\/a\s*>/giu, (full) => {
      if (openUnsafeAnchorDepth > 0) {
        openUnsafeAnchorDepth -= 1;
        return '';
      }
      return full;
    });

    return cleaned;
  };

  const collectNodeEdits = (node: MdastNodeLike): MarkdownSpanEdit[] => {
    const start = node.position?.start?.offset;
    const end = node.position?.end?.offset;

    const childEdits: MarkdownSpanEdit[] = [];
    if (node.children) {
      for (const child of node.children) {
        childEdits.push(...collectNodeEdits(child));
      }
    }

    if (start === undefined || end === undefined) {
      return childEdits;
    }

    if (node.type === 'image') {
      const rawUrl = typeof node.url === 'string' ? node.url : '';
      const alt = typeof node.alt === 'string' ? node.alt : '';
      const verdict = checkImage(rawUrl);
      if (!verdict.ok || !verdict.url) {
        strippedImageBeacons.push(rawUrl);
        return [{ start, end, replacement: alt ? `[Image blocked: ${alt}]` : '[Image blocked]' }];
      }
      const escapedAlt = alt.replace(/\]/gu, '\\]');
      return [{ start, end, replacement: `![${escapedAlt}](${verdict.url})` }];
    }

    if (node.type === 'imageReference') {
      const id = String(node.identifier ?? '').toLowerCase();
      const defs = definitions.get(id) ?? [];
      const firstDef = defs[0];
      const alt = typeof node.alt === 'string' ? node.alt : '';
      for (const d of defs) d.usedAsImage = true;
      const rawUrl = firstDef?.url ?? '';
      const verdict = firstDef ? checkImage(rawUrl) : { ok: false, url: null };
      if (!verdict.ok || !verdict.url) {
        if (firstDef) {
          strippedImageBeacons.push(rawUrl);
          for (const d of defs) d.blocked = true;
        }
        return [{ start, end, replacement: alt ? `[Image blocked: ${alt}]` : '[Image blocked]' }];
      }
      const escapedAlt = alt.replace(/\]/gu, '\\]');
      return [{ start, end, replacement: `![${escapedAlt}](${verdict.url})` }];
    }

    if (node.type === 'link') {
      const rawUrl = typeof node.url === 'string' ? node.url : '';
      const verdict = checkLink(rawUrl);
      const firstChild = node.children?.[0];
      const lastChild = node.children?.[node.children.length - 1];
      const cStart = firstChild?.position?.start?.offset;
      const cEnd = lastChild?.position?.end?.offset;
      const labelText =
        cStart !== undefined && cEnd !== undefined
          ? applySpanEdits(markdown, cStart, cEnd, childEdits)
          : '';

      if (!verdict.ok || !verdict.url) {
        strippedUnsafeLinks.push(rawUrl);
        const safeLabel = DANGEROUS_LABEL_SCHEME_RE.test(labelText) ? '[Link blocked]' : labelText;
        return [{ start, end, replacement: safeLabel }];
      }

      const rawSlice = markdown.slice(start, end);
      if (childEdits.length === 0 && !rawSlice.startsWith('[')) {
        return [];
      }
      return [{ start, end, replacement: `[${labelText}](${verdict.url})` }];
    }

    if (node.type === 'linkReference') {
      const id = String(node.identifier ?? '').toLowerCase();
      const defs = definitions.get(id) ?? [];
      const firstDef = defs[0];
      if (!firstDef) return childEdits;
      for (const d of defs) d.usedAsLink = true;
      const firstChild = node.children?.[0];
      const lastChild = node.children?.[node.children.length - 1];
      const cStart = firstChild?.position?.start?.offset;
      const cEnd = lastChild?.position?.end?.offset;
      const labelText =
        cStart !== undefined && cEnd !== undefined
          ? applySpanEdits(markdown, cStart, cEnd, childEdits)
          : '';

      const verdict = checkLink(firstDef.url);
      if (!verdict.ok || !verdict.url) {
        strippedUnsafeLinks.push(firstDef.url);
        for (const d of defs) d.blocked = true;
        const safeLabel = DANGEROUS_LABEL_SCHEME_RE.test(labelText) ? '[Link blocked]' : labelText;
        return [{ start, end, replacement: safeLabel }];
      }
      return [{ start, end, replacement: `[${labelText}](${verdict.url})` }];
    }

    if (node.type === 'html' && typeof node.value === 'string') {
      const nextHtml = sanitizeHtmlFragment(node.value);
      if (nextHtml !== node.value) {
        return [{ start, end, replacement: nextHtml }];
      }
      return [];
    }

    return childEdits;
  };

  const edits = collectNodeEdits(tree);

  for (const defs of definitions.values()) {
    for (const def of defs) {
      if (def.blocked) {
        edits.push({ start: def.start, end: def.end, replacement: '' });
      } else if (!def.usedAsImage && !def.usedAsLink) {
        const verdict = checkLink(def.url);
        if (!verdict.ok) {
          strippedUnsafeLinks.push(def.url);
          edits.push({ start: def.start, end: def.end, replacement: '' });
        }
      }
    }
  }

  return {
    markdown: applySpanEdits(markdown, 0, markdown.length, edits),
    strippedImageBeacons,
    strippedUnsafeLinks,
  };
}
