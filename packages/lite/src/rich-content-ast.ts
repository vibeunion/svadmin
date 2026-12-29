/**
 * `@svadmin/lite` `unified` 富文本与 Markdown HAST/MDAST 共享清洗规则与树遍历辅助函数。
 */
import type { Element, ElementContent, Parents, Root as HastRoot, RootContent } from 'hast';
import type { PhrasingContent, RootContent as MdastRootContent } from 'mdast';
import { defaultSchema, type Options as SanitizeSchema } from 'rehype-sanitize';
import { toSafeHref } from './security';

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/gu, (character) => ESCAPES[character] ?? character);
}

export const TOC_DIRECTIVE = /^\[toc\]$/iu;
const DEFINITION_PREFIX = /^\s*:\s+([\s\S]+)$/u;
export const EXTERNAL_HTTP_HREF = /^https?:\/\//iu;
const COMPACT_CONTAINERS = new Set([
  'ul', 'ol', 'blockquote', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'dl', 'section', 'nav',
]);
const STRIPPED_DANGEROUS_TAGS = [
  'script', 'style', 'iframe', 'object', 'embed', 'template',
  'svg', 'math', 'noscript', 'textarea', 'title', 'xmp',
];

// 富文本 HTML 严格标签与属性白名单：禁止未闭合容器（如 div/span）与所有事件属性
export const RICH_HTML_SANITIZE_SCHEMA: SanitizeSchema = {
  ...defaultSchema,
  clobberPrefix: '',
  allowComments: false,
  allowDoctypes: false,
  strip: STRIPPED_DANGEROUS_TAGS,
  tagNames: [
    'a', 'b', 'strong', 'i', 'em', 'u', 's', 'p', 'br', 'hr',
    'ul', 'ol', 'li', 'blockquote', 'code', 'pre',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
    'input', 'sup', 'dl', 'dt', 'dd',
    'x-lite-anchorless', 'x-lite-srcless',
  ],
  attributes: {
    a: ['href', 'title'],
    img: ['src', 'alt', 'title'],
    th: ['align'],
    td: ['align'],
    input: [['type', 'checkbox'], 'checked', 'disabled'],
    'x-lite-anchorless': ['title'],
    'x-lite-srcless': ['alt', 'title'],
  },
  protocols: {
    href: ['http', 'https', 'mailto', 'tel', 'blob'],
    src: ['http', 'https', 'blob'],
  },
};

// Markdown HAST 白名单（包含目录占位符、脚注与代码块元数据属性）
export const MARKDOWN_SANITIZE_SCHEMA: SanitizeSchema = {
  ...RICH_HTML_SANITIZE_SCHEMA,
  tagNames: [
    ...(RICH_HTML_SANITIZE_SCHEMA.tagNames ?? []),
    'del', 'section', 'nav', 'lite-toc-placeholder',
  ],
  attributes: {
    ...RICH_HTML_SANITIZE_SCHEMA.attributes,
    a: ['href', 'title', 'id', 'dataFootnoteRef', 'dataFootnoteBackref', 'ariaLabel', 'className'],
    code: [['className', /^language-[\w-]+$/u], 'dataLiteHighlightId'],
    ul: [['className', 'contains-task-list', 'lite-task-list']],
    li: [['className', 'task-list-item', 'lite-task-item'], 'id', 'dataLevel'],
    section: ['dataFootnotes', ['className', 'footnotes', 'lite-footnotes']],
    h2: ['id', ['className', 'sr-only']],
    sup: [['className', 'lite-footnote-ref']],
  },
};

export function slugifyHeading(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/gu, '') || 'section'
  );
}

export function extractHastText(node: RootContent | ElementContent | HastRoot): string {
  if (node.type === 'text') return node.value;
  if ('children' in node && Array.isArray(node.children)) {
    return node.children.map((child) => extractHastText(child)).join('');
  }
  return '';
}

export function isElement(node: unknown): node is Element {
  return typeof node === 'object' && node !== null && (node as { type?: unknown }).type === 'element';
}

export function walkHastElements(
  parent: Parents,
  visitor: (node: Element, index: number, container: Parents) => void,
): void {
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (isElement(child)) {
      visitor(child, i, parent);
      if (parent.children[i] === child) {
        walkHastElements(child, visitor);
      } else {
        i -= 1;
      }
    }
  }
}

export function escapeHastTextNodes(parent: Parents, skipRawInsideElement?: Set<Element>): void {
  if (isElement(parent) && skipRawInsideElement?.has(parent)) return;
  if (isElement(parent) && COMPACT_CONTAINERS.has(parent.tagName)) {
    parent.children = parent.children.filter(
      (child) => !(child.type === 'text' && /^\n+$/u.test(child.value)),
    );
  }
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (!child) continue;
    if (child.type === 'text') {
      (parent.children as unknown[])[i] = { type: 'raw', value: escapeHtml(child.value) };
    } else if (isElement(child)) {
      escapeHastTextNodes(child, skipRawInsideElement);
    }
  }
}

function splitPhrasingByNewline(nodes: readonly PhrasingContent[]): PhrasingContent[][] {
  const lines: PhrasingContent[][] = [[]];
  for (const node of nodes) {
    if (node.type === 'text' && node.value.includes('\n')) {
      const segments = node.value.split('\n');
      segments.forEach((seg, idx) => {
        if (idx > 0) lines.push([]);
        if (seg.length > 0) {
          lines[lines.length - 1]?.push({ type: 'text', value: seg });
        }
      });
    } else {
      lines[lines.length - 1]?.push(node);
    }
  }
  return lines;
}

function extractMdastText(nodes: readonly PhrasingContent[]): string {
  return nodes
    .map((n) => {
      if (n.type === 'text' || n.type === 'inlineCode') return n.value;
      if ('children' in n && Array.isArray(n.children)) {
        return extractMdastText(n.children as PhrasingContent[]);
      }
      return '';
    })
    .join('');
}

export interface DefinitionParagraphConversion {
  readonly node: MdastRootContent;
  readonly remainder: PhrasingContent[] | null;
}

export function tryConvertDefinitionParagraph(children: readonly PhrasingContent[]): DefinitionParagraphConversion | null {
  const lines = splitPhrasingByNewline(children);
  if (lines.length < 2) return null;
  const dlChildren: MdastRootContent[] = [];
  let cursor = 0;

  for (; cursor + 1 < lines.length; cursor += 2) {
    const termNodes = lines[cursor] ?? [];
    const defNodes = lines[cursor + 1] ?? [];
    const termText = extractMdastText(termNodes).trim();
    const firstDef = defNodes[0];
    if (!termText || !firstDef || firstDef.type !== 'text') break;
    const prefixMatch = DEFINITION_PREFIX.exec(firstDef.value);
    if (!prefixMatch?.[1] && firstDef.value.trim() !== ':') break;

    const restFirstText = firstDef.value.replace(/^\s*:\s+/u, '');
    const normalizedDefNodes: PhrasingContent[] = [
      ...(restFirstText.length > 0 ? [{ type: 'text' as const, value: restFirstText }] : []),
      ...defNodes.slice(1),
    ];
    if (normalizedDefNodes.length === 0) break;

    dlChildren.push(
      {
        type: 'paragraph',
        data: { hName: 'dt' },
        children: [...termNodes],
      },
      {
        type: 'paragraph',
        data: { hName: 'dd' },
        children: normalizedDefNodes,
      },
    );
  }

  if (dlChildren.length === 0) return null;
  let remainder: PhrasingContent[] | null = null;
  if (cursor < lines.length) {
    remainder = [];
    for (let i = cursor; i < lines.length; i += 1) {
      if (i > cursor) remainder.push({ type: 'text', value: '\n' });
      remainder.push(...(lines[i] ?? []));
    }
  }
  return {
    node: {
      type: 'blockquote',
      data: { hName: 'dl' },
      children: dlChildren as never,
    },
    remainder,
  };
}

export function sanitizeMdastInlineHtml(nodes: PhrasingContent[]): void {
  for (let i = 0; i < nodes.length; i += 1) {
    const child = nodes[i];
    if (!child) continue;
    if (child.type === 'html') {
      nodes[i] = { type: 'text', value: child.value };
    } else if (child.type === 'link' || child.type === 'image') {
      if ('children' in child && Array.isArray(child.children)) {
        sanitizeMdastInlineHtml(child.children as PhrasingContent[]);
      }
      if (!toSafeHref(child.url)) {
        child.url = 'javascript:void(0)';
      }
    } else if ('children' in child && Array.isArray(child.children)) {
      sanitizeMdastInlineHtml(child.children as PhrasingContent[]);
    }
  }
}
