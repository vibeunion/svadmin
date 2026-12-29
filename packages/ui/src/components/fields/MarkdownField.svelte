<script module lang="ts">
  import { unified } from 'unified';
  import remarkParse from 'remark-parse';
  import remarkGfm from 'remark-gfm';
  import remarkRehype from 'remark-rehype';
  import rehypeSanitize from 'rehype-sanitize';
  import rehypeStringify from 'rehype-stringify';

  interface HastTextNode {
    type: 'text';
    value: string;
  }

  interface HastRawNode {
    type: 'raw';
    value?: string;
  }

  interface HastElementNode {
    type: 'element';
    tagName: string;
    properties: Record<string, string | boolean>;
    children: HastNode[];
  }

  interface HastParentNode {
    type: string;
    children?: HastNode[];
  }

  type HastNode = HastTextNode | HastRawNode | HastElementNode | HastParentNode;

  const HTML_VOID_TAGS = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
  ]);
  const HTML_TAG_TOKEN_RE =
    /<!--[\s\S]*?-->|<\/([a-zA-Z][a-zA-Z0-9-]*)>|<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s/>"=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/gu;
  const HTML_ATTR_RE = /([^\s/>"=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gu;
  const FORBIDDEN_PROP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  /** 将 Markdown 中内嵌的原始 HTML 片段转为 HAST 节点，随后统一交由 `rehype-sanitize` 白名单净化。 */
  function parseHtmlFragmentToHast(html: string): HastNode[] {
    const root: { children: HastNode[] } = { children: [] };
    const stack: Array<{ tagName?: string; children: HastNode[] }> = [root];
    let lastIndex = 0;
    HTML_TAG_TOKEN_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = HTML_TAG_TOKEN_RE.exec(html)) !== null) {
      if (match.index > lastIndex) {
        stack[stack.length - 1]?.children.push({
          type: 'text',
          value: html.slice(lastIndex, match.index),
        });
      }
      lastIndex = HTML_TAG_TOKEN_RE.lastIndex;
      if (match[0].startsWith('<!--')) continue;
      const closeTag = match[1]?.toLowerCase();
      if (closeTag) {
        for (let i = stack.length - 1; i > 0; i -= 1) {
          if (stack[i]?.tagName === closeTag) {
            stack.length = i;
            break;
          }
        }
        continue;
      }
      const openTag = match[2]?.toLowerCase() ?? '';
      const attrRaw = match[3] ?? '';
      const selfClose = match[4] === '/' || HTML_VOID_TAGS.has(openTag);
      const properties: Record<string, string | boolean> = {};
      HTML_ATTR_RE.lastIndex = 0;
      let attrMatch: RegExpExecArray | null;
      while ((attrMatch = HTML_ATTR_RE.exec(attrRaw)) !== null) {
        const key = (attrMatch[1] ?? '').toLowerCase();
        if (!key || FORBIDDEN_PROP_KEYS.has(key)) continue;
        const val = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4];
        properties[key] = val !== undefined ? val : true;
      }
      const el: HastElementNode = {
        type: 'element',
        tagName: openTag,
        properties,
        children: [],
      };
      stack[stack.length - 1]?.children.push(el);
      if (!selfClose) stack.push(el);
    }
    if (lastIndex < html.length) {
      stack[stack.length - 1]?.children.push({
        type: 'text',
        value: html.slice(lastIndex),
      });
    }
    return root.children;
  }

  function expandRawNodesForSanitize(node: HastNode): void {
    if (!('children' in node) || !Array.isArray(node.children)) return;
    if (node.children.some((child) => child.type === 'raw')) {
      const nextChildren: HastNode[] = [];
      let rawBuffer = '';
      const flushBuffer = (): void => {
        if (rawBuffer.length > 0) {
          nextChildren.push(...parseHtmlFragmentToHast(rawBuffer));
          rawBuffer = '';
        }
      };
      for (const child of node.children) {
        if (child.type === 'raw') {
          rawBuffer += (child as HastRawNode).value ?? '';
        } else if (child.type === 'text' && rawBuffer.length > 0) {
          rawBuffer += ((child as HastTextNode).value ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;');
        } else {
          flushBuffer();
          expandRawNodesForSanitize(child);
          nextChildren.push(child);
        }
      }
      flushBuffer();
      node.children = nextChildren;
    }
    for (const child of node.children) {
      expandRawNodesForSanitize(child);
    }
  }

  const markdownProcessor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(() => (tree: unknown) => {
      if (tree && typeof tree === 'object') {
        expandRawNodesForSanitize(tree as HastNode);
      }
    })
    .use(rehypeSanitize)
    .use(rehypeStringify);

  export function renderSanitizedMarkdownHtml(markdown: string): string {
    if (!markdown) return '';
    return String(markdownProcessor.processSync(markdown));
  }
</script>

<script lang="ts">
/* eslint-disable svelte/no-at-html-tags */
  import { onMount } from 'svelte';

  interface Props {
    value?: string | null | undefined;
    class?: string;
  }

  let { value, class: className = '' }: Props = $props();

  interface DomPurifyLike {
    sanitize(source: string | Node, config?: Record<string, unknown>): string;
  }
  interface DomPurifyModule {
    default?: DomPurifyLike;
    sanitize?: DomPurifyLike['sanitize'];
  }

  function isDomPurifyModule(candidate: unknown): candidate is DomPurifyModule {
    return typeof candidate === 'object' && candidate !== null;
  }

  let DOMPurify: DomPurifyLike | null = $state(null);

  onMount(() => {
    let cancelled = false;
    import('isomorphic-dompurify')
      .then((pkg) => {
        if (!cancelled && isDomPurifyModule(pkg)) {
          const loaded: DomPurifyLike | undefined =
            pkg.default && typeof pkg.default.sanitize === 'function'
              ? pkg.default
              : typeof pkg.sanitize === 'function'
                ? { sanitize: pkg.sanitize }
                : undefined;
          if (loaded) {
            DOMPurify = loaded;
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  });

  const sanitizedHtml = $derived.by(() => {
    if (!value) return '';
    const rendered = renderSanitizedMarkdownHtml(String(value));
    if (DOMPurify && typeof DOMPurify.sanitize === 'function') {
      return DOMPurify.sanitize(rendered, { USE_PROFILES: { html: true } });
    }
    return rendered;
  });
</script>

{#if !value}
  <span class="text-muted-foreground">—</span>
{:else}
  <div class="text-foreground prose prose-sm max-w-none leading-relaxed [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.875em] [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_a]:text-primary {className}">{@html sanitizedHtml}</div>
{/if}
