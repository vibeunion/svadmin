/**
 * `@svadmin/lite` 服务端富文本与 Markdown 安全渲染管线。
 *
 * 基于 `unified` 同步 AST 管线（`remark-parse` + `remark-gfm` + `remark-rehype` +
 * `rehype-raw` + `rehype-sanitize` + `rehype-harden` + `rehype-stringify`）构建平衡的
 * HAST 节点树，彻底消除正则解析导致的未闭合标签逃逸、嵌套 HTML XSS 与协议相对链接绕过。
 */
import type { Element, ElementContent, Root as HastRoot } from 'hast';
import type { Root as MdastRoot, RootContent as MdastRootContent } from 'mdast';
import { BlockPolicy, harden } from 'rehype-harden';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import {
  EXTERNAL_HTTP_HREF,
  MARKDOWN_SANITIZE_SCHEMA,
  RICH_HTML_SANITIZE_SCHEMA,
  TOC_DIRECTIVE,
  escapeHastTextNodes,
  escapeHtml,
  extractHastText,
  isElement,
  sanitizeMdastInlineHtml,
  slugifyHeading,
  tryConvertDefinitionParagraph,
  walkHastElements,
} from './rich-content-ast';
import { toSafeHref, toSafeText } from './security';

export { escapeHtml };

export interface MarkdownRenderOptions {
  /**
   * Trusted server-side highlighter. It receives the raw code and the fenced
   * language and must return ready-to-render HTML (for example from Shiki or
   * Prism running on the server). Returning `undefined` keeps the escaped
   * plain-text block. The result is inserted as-is, so never forward user input
   * into a highlighter that echoes unescaped markup.
   */
  highlight?: (code: string, language: string) => string | undefined;
  /** Extra class names applied to every fenced `<pre>`. */
  codeBlockClass?: string;
  /** Emit stable `id` attributes on headings (needed for anchors and the TOC). */
  headingIds?: boolean;
  /** Deepest heading level included in a generated `[toc]` (default 3). */
  tocLevels?: number;
  /**
   * Open absolute `http(s)` links in a new tab and harden them with
   * `rel="noopener noreferrer"`. Relative links are left untouched.
   */
  externalLinks?: boolean;
}

export interface FootnoteContext {
  /** Footnote label to 1-based number. */
  numbers: Map<string, number>;
  /** How many times each number has been referenced, for unique ids. */
  refs: Map<number, number>;
}

let configuredMarkdownOptions: MarkdownRenderOptions = {};

/**
 * Register app-wide Markdown rendering options (for example a server-side
 * highlighter). Returns the previous options so tests and hosts can restore them.
 */
export function configureMarkdownRenderer(options: MarkdownRenderOptions): MarkdownRenderOptions {
  const previous = configuredMarkdownOptions;
  configuredMarkdownOptions = { ...options };
  return previous;
}

function resolveOptions(options?: MarkdownRenderOptions): MarkdownRenderOptions {
  return options ? { ...configuredMarkdownOptions, ...options } : configuredMarkdownOptions;
}

interface MarkdownPipelineState {
  declaresToc: boolean;
  highlights: Map<string, string>;
  preservedHrefs: WeakMap<Element, string>;
  trustedCodeElements: Set<Element>;
}

/**
 * Render a Markdown document synchronously through the `unified` AST pipeline
 * (`remark-parse` -> `remark-gfm` -> `remark-rehype` -> `rehype-sanitize` -> `rehype-harden` -> `rehype-stringify`).
 */
export function renderMarkdown(value: unknown, options?: MarkdownRenderOptions): string {
  const source = toSafeText(value).replace(/\r\n?/gu, '\n');
  if (source.trim() === '') return '';
  const renderOptions = resolveOptions(options);

  const state: MarkdownPipelineState = {
    declaresToc: false,
    highlights: new Map<string, string>(),
    preservedHrefs: new WeakMap<Element, string>(),
    trustedCodeElements: new Set<Element>(),
  };
  let highlightSeq = 0;

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm, { singleTilde: false })
    .use(() => (tree: MdastRoot) => {
      const nextChildren: MdastRootContent[] = [];
      for (const node of tree.children) {
        if (node.type === 'html') {
          // Markdown 模式不解析原始 HTML，转为纯文本段落以保持可见转义
          nextChildren.push({
            type: 'paragraph',
            children: [{ type: 'text', value: node.value }],
          });
          continue;
        }
        if (node.type === 'paragraph') {
          sanitizeMdastInlineHtml(node.children);
          if (
            node.children.length === 1 &&
            node.children[0]?.type === 'text' &&
            TOC_DIRECTIVE.test(node.children[0].value.trim())
          ) {
            state.declaresToc = true;
            nextChildren.push({
              type: 'paragraph',
              data: { hName: 'lite-toc-placeholder' },
              children: [],
            });
            continue;
          }
          const converted = tryConvertDefinitionParagraph(node.children);
          if (converted) {
            nextChildren.push(converted.node);
            if (converted.remainder && converted.remainder.length > 0) {
              nextChildren.push({ type: 'paragraph', children: converted.remainder });
            }
            continue;
          }
        } else if ('children' in node && Array.isArray(node.children)) {
          const walkMdast = (items: unknown[]): void => {
            for (let idx = 0; idx < items.length; idx += 1) {
              const item = items[idx] as { type?: string; value?: string; children?: unknown[] };
              if (item?.type === 'html') {
                items[idx] = { type: 'text', value: item.value ?? '' };
              } else if (Array.isArray(item?.children)) {
                walkMdast(item.children);
              }
            }
          };
          walkMdast(node.children);
        }

        if (node.type === 'code') {
          const language = (node.lang ?? '').trim();
          if (language && renderOptions.highlight) {
            const highlighted = renderOptions.highlight(node.value, language);
            if (highlighted !== undefined) {
              highlightSeq += 1;
              const token = `hl-${highlightSeq}`;
              state.highlights.set(token, highlighted);
              node.data = {
                ...node.data,
                hProperties: {
                  ...(node.data?.hProperties ?? {}),
                  dataLiteHighlightId: token,
                },
              };
            }
          }
        }
        nextChildren.push(node);
      }
      tree.children = nextChildren;
    })
    .use(remarkRehype, { clobberPrefix: '' })
    .use(() => (tree: HastRoot) => {
      walkHastElements(tree, (el) => {
        if (el.tagName === 'del') el.tagName = 's';
        if (el.tagName === 'a') {
          const rawHref = typeof el.properties?.['href'] === 'string' ? el.properties['href'] : undefined;
          const safeHref = rawHref !== undefined ? toSafeHref(rawHref) : undefined;
          if (!safeHref) {
            if (el.properties) delete el.properties['href'];
          } else {
            el.properties['href'] = safeHref;
          }
        } else if (el.tagName === 'img') {
          const rawSrc = typeof el.properties?.['src'] === 'string' ? el.properties['src'] : undefined;
          const safeSrc = rawSrc !== undefined ? toSafeHref(rawSrc) : undefined;
          if (!safeSrc) {
            if (el.properties) delete el.properties['src'];
          } else {
            el.properties['src'] = safeSrc;
          }
        }
      });
    })
    .use(rehypeSanitize, MARKDOWN_SANITIZE_SCHEMA)
    .use(() => (tree: HastRoot) => {
      // `rehypeSanitize` 会克隆节点，基于顺序或校验重新记录合法原始 href，避免 `https://a.test` 被补尾斜杠
      walkHastElements(tree, (el) => {
        if (el.tagName === 'a' && typeof el.properties?.['href'] === 'string') {
          const safe = toSafeHref(el.properties['href']);
          if (safe) {
            state.preservedHrefs.set(el, safe);
          } else {
            delete el.properties['href'];
          }
        }
      });
    })
    .use(harden, {
      allowedLinkPrefixes: ['*'],
      allowedImagePrefixes: ['*'],
      allowedProtocols: ['http:', 'https:', 'mailto:', 'tel:', 'blob:'],
      linkBlockPolicy: BlockPolicy.textOnly,
      imageBlockPolicy: BlockPolicy.remove,
    })
    .use(() => (tree: HastRoot) => {
      // 1. 规范化脚注编号（`fn-1`, `fnref-1`, `fnref-1-2`）与 `.lite-footnotes` 结构
      const labelToNumber = new Map<string, number>();
      walkHastElements(tree, (el) => {
        if (el.tagName === 'section' && el.properties?.['dataFootnotes'] !== undefined) {
          el.properties = { className: ['lite-footnotes'] };
          const ol = el.children.find((c): c is Element => isElement(c) && c.tagName === 'ol');
          let counter = 0;
          if (ol) {
            for (const item of ol.children) {
              if (!isElement(item) || item.tagName !== 'li') continue;
              const rawId = typeof item.properties?.['id'] === 'string' ? item.properties['id'] : '';
              const label = rawId.startsWith('fn-') ? rawId.slice(3) : rawId;
              counter += 1;
              if (label) labelToNumber.set(label, counter);
              item.properties = { id: `fn-${counter}` };

              // 解包单段落 <p> 并规范化回跳锚点
              const firstBlock = item.children.find((c): c is Element => isElement(c) && c.tagName === 'p');
              if (firstBlock) {
                item.children = firstBlock.children;
              }
              let backIdx = 0;
              walkHastElements(item, (inner) => {
                if (inner.tagName === 'a' && inner.properties?.['dataFootnoteBackref'] !== undefined) {
                  backIdx += 1;
                  const refId = backIdx === 1 ? `fnref-${counter}` : `fnref-${counter}-${backIdx}`;
                  inner.properties = {
                    href: `#${refId}`,
                    className: ['lite-footnote-backlink'],
                    ariaLabel: 'Back to reference',
                    _liteInternalAnchor: '1',
                  };
                  inner.children = [{ type: 'text', value: '↩' }];
                }
              });
            }
            el.children = [{ type: 'element', tagName: 'hr', properties: {}, children: [] }, ol];
          }
        }
      });

      // 2. 规范化正文中的脚注引用、任务列表、代码块、链接 target/rel 以及被 harden 降级的纯文本 span
      const headings: Array<{ level: number; id: string; children: ElementContent[] }> = [];
      const usedSlugs = new Map<string, number>();

      walkHastElements(tree, (el, index, container) => {
        // 被 `rehype-harden` textOnly 降级的无属性 `<span>` 解包回纯文本子节点
        if (
          el.tagName === 'span' &&
          Object.keys(el.properties ?? {}).length === 0
        ) {
          container.children.splice(index, 1, ...el.children);
          return;
        }

        // 任务列表类名与复选框属性顺序对齐
        if (el.tagName === 'ul') {
          const cls = el.properties?.['className'];
          if (Array.isArray(cls) && cls.includes('contains-task-list')) {
            el.properties['className'] = ['lite-task-list'];
          }
        } else if (el.tagName === 'li') {
          const cls = el.properties?.['className'];
          if (Array.isArray(cls) && cls.includes('task-list-item')) {
            el.properties['className'] = ['lite-task-item'];
          }
        } else if (el.tagName === 'input' && el.properties?.['type'] === 'checkbox') {
          const isChecked = Boolean(el.properties['checked']);
          el.properties = {
            type: 'checkbox',
            disabled: true,
            ...(isChecked ? { checked: true } : {}),
          };
        }

        // 标题锚点与目录收集
        if (/^h[1-6]$/u.test(el.tagName) && el.properties?.['id'] !== 'footnote-label') {
          const level = Number(el.tagName.slice(1));
          const base = slugifyHeading(extractHastText(el));
          const seen = (usedSlugs.get(base) ?? 0) + 1;
          usedSlugs.set(base, seen);
          const id = seen === 1 ? base : `${base}-${seen}`;
          headings.push({
            level,
            id,
            children: structuredClone(el.children),
          });
          if (renderOptions.headingIds || state.declaresToc) {
            el.properties = { ...el.properties, id };
          }
        }

        // 脚注上标引用
        if (el.tagName === 'sup') {
          const link = el.children.find((c): c is Element => isElement(c) && c.tagName === 'a');
          if (link && link.properties?.['dataFootnoteRef'] !== undefined) {
            const rawId = typeof link.properties['id'] === 'string' ? link.properties['id'] : '';
            const stripped = rawId.startsWith('fnref-') ? rawId.slice(6) : rawId;
            let matchedLabel = stripped;
            let refSuffix = '';
            if (!labelToNumber.has(matchedLabel)) {
              const dashMatch = /^(.*)-(\d+)$/u.exec(stripped);
              if (dashMatch?.[1] && labelToNumber.has(dashMatch[1])) {
                matchedLabel = dashMatch[1];
                refSuffix = `-${dashMatch[2]}`;
              }
            }
            const num = labelToNumber.get(matchedLabel);
            if (num !== undefined) {
              el.properties = { className: ['lite-footnote-ref'] };
              link.properties = {
                href: `#fn-${num}`,
                id: `fnref-${num}${refSuffix}`,
                _liteInternalAnchor: '1',
              };
              link.children = [{ type: 'text', value: String(num) }];
            }
          }
        }

        // 围栏代码块类名、末尾换行修剪与受信任服务端高亮注入
        if (el.tagName === 'pre') {
          if (renderOptions.codeBlockClass?.trim()) {
            el.properties = {
              ...el.properties,
              className: renderOptions.codeBlockClass.trim().split(/\s+/u),
            };
          }
          const codeEl = el.children.find((c): c is Element => isElement(c) && c.tagName === 'code');
          if (codeEl) {
            const hlToken =
              typeof codeEl.properties?.['dataLiteHighlightId'] === 'string'
                ? codeEl.properties['dataLiteHighlightId']
                : undefined;
            if (codeEl.properties) delete codeEl.properties['dataLiteHighlightId'];

            const highlightedHtml = hlToken ? state.highlights.get(hlToken) : undefined;
            if (highlightedHtml !== undefined) {
              codeEl.children = [{ type: 'raw', value: highlightedHtml } as unknown as ElementContent];
              state.trustedCodeElements.add(codeEl);
            } else if (codeEl.children.length === 1 && codeEl.children[0]?.type === 'text') {
              codeEl.children[0].value = codeEl.children[0].value.replace(/\n$/u, '');
            }
          }
        }

        // 链接属性最终化
        if (el.tagName === 'a') {
          if (el.properties?.['_liteInternalAnchor']) {
            delete el.properties['_liteInternalAnchor'];
            return;
          }
          const preserved = state.preservedHrefs.get(el);
          const currentHref =
            preserved ?? (typeof el.properties?.['href'] === 'string' ? el.properties['href'] : '');
          if (currentHref) {
            el.properties['href'] = currentHref;
            if (renderOptions.externalLinks && EXTERNAL_HTTP_HREF.test(currentHref)) {
              el.properties['target'] = '_blank';
              el.properties['rel'] = ['noopener', 'noreferrer'];
            } else {
              delete el.properties['target'];
              el.properties['rel'] = ['noreferrer'];
            }
          }
        }
      });

      // 3. 替换 `[toc]` 占位节点
      if (state.declaresToc) {
        const maxLevel = renderOptions.tocLevels ?? 3;
        const tocItems: ElementContent[] = headings
          .filter((h) => h.level <= maxLevel)
          .map((h) => ({
            type: 'element',
            tagName: 'li',
            properties: { dataLevel: String(h.level) },
            children: [
              {
                type: 'element',
                tagName: 'a',
                properties: { href: `#${h.id}` },
                children: h.children,
              },
            ],
          }));

        walkHastElements(tree, (el, index, container) => {
          if (el.tagName !== 'lite-toc-placeholder') return;
          if (tocItems.length === 0) {
            container.children.splice(index, 1);
            return;
          }
          el.tagName = 'nav';
          el.properties = {
            className: ['lite-toc'],
            ariaLabel: 'Table of contents',
          };
          el.children = [
            {
              type: 'element',
              tagName: 'ol',
              properties: { className: ['lite-toc__list'] },
              children: tocItems,
            },
          ];
        });
      }

      escapeHastTextNodes(tree, state.trustedCodeElements);
    })
    .use(rehypeStringify, {
      closeSelfClosing: true,
      characterReferences: { useNamedReferences: true },
      allowDangerousHtml: true,
    });

  return String(processor.processSync(source)).trim();
}

const FOOTNOTE_INLINE_REF = /\[\^([^\]\s]+)\]/gu;

/**
 * Render an inline Markdown run without outer `<p>` wrapping.
 */
export function renderInlineMarkdown(
  source: string,
  footnotes?: FootnoteContext,
  externalLinks?: boolean,
): string {
  if (!source) return '';

  // 若调用方显式传入 FootnoteContext，按上下文映射行内脚注编号
  const tokens = new Map<string, string>();
  let prepared = source;
  if (footnotes && footnotes.numbers.size > 0) {
    let seq = 0;
    prepared = source.replace(FOOTNOTE_INLINE_REF, (full, label: string) => {
      const number = footnotes.numbers.get(label);
      if (number === undefined) return full;
      const seen = (footnotes.refs.get(number) ?? 0) + 1;
      footnotes.refs.set(number, seen);
      const id = seen === 1 ? `fnref-${number}` : `fnref-${number}-${seen}`;
      seq += 1;
      const key = `LITEFNTOKEN${seq}END`;
      tokens.set(
        key,
        `<sup class="lite-footnote-ref"><a href="#fn-${number}" id="${id}">${number}</a></sup>`,
      );
      return key;
    });
  }

  let html = renderMarkdown(prepared, { ...(externalLinks !== undefined ? { externalLinks } : {}) });
  if (html.startsWith('<p>') && html.endsWith('</p>') && !html.slice(3, -4).includes('<p>')) {
    html = html.slice(3, -4);
  }
  for (const [key, markup] of tokens) {
    html = html.replace(key, markup);
  }
  return html;
}

/**
 * Sanitize untrusted rich-text HTML using an HTML5 balanced tree parser (`rehype-raw`),
 * strict tag/attribute schema (`rehype-sanitize`), and URL protocol hardening (`rehype-harden`).
 */
export function sanitizeRichTextHtml(value: unknown): string {
  const source = toSafeText(value);
  if (source.trim() === '') return '';

  const preservedHrefs = new WeakMap<Element, string>();
  const originalCheckboxDisabled: boolean[] = [];

  const processor = unified()
    .use(function parseRawFragment() {
      this.Parser = (doc: string): HastRoot => ({
        type: 'root',
        children: [{ type: 'raw', value: doc }],
      });
    })
    .use(rehypeRaw)
    .use(() => (tree: HastRoot) => {
      walkHastElements(tree, (el, index, container) => {
        // 仅允许 `<input type="checkbox">`，删除其余类型的表单输入控件
        if (el.tagName === 'input') {
          const inputType =
            typeof el.properties?.['type'] === 'string' ? el.properties['type'].toLowerCase() : '';
          if (inputType !== 'checkbox') {
            container.children.splice(index, 1);
            return;
          }
          originalCheckboxDisabled.push(Boolean(el.properties?.['disabled']));
        }
        if (el.tagName === 'a') {
          const rawHref = typeof el.properties?.['href'] === 'string' ? el.properties['href'] : undefined;
          const safeHref = rawHref !== undefined ? toSafeHref(rawHref) : undefined;
          if (!safeHref) {
            if (el.properties) delete el.properties['href'];
            el.tagName = 'x-lite-anchorless';
          } else {
            el.properties['href'] = safeHref;
          }
        } else if (el.tagName === 'img') {
          const rawSrc = typeof el.properties?.['src'] === 'string' ? el.properties['src'] : undefined;
          const safeSrc = rawSrc !== undefined ? toSafeHref(rawSrc) : undefined;
          if (!safeSrc) {
            if (el.properties) delete el.properties['src'];
            el.tagName = 'x-lite-srcless';
          } else {
            el.properties['src'] = safeSrc;
          }
        }
      });
    })
    .use(rehypeSanitize, RICH_HTML_SANITIZE_SCHEMA)
    .use(() => (tree: HastRoot) => {
      walkHastElements(tree, (el) => {
        if (el.tagName === 'a' && typeof el.properties?.['href'] === 'string') {
          const safe = toSafeHref(el.properties['href']);
          if (safe) preservedHrefs.set(el, safe);
        }
      });
    })
    .use(harden, {
      allowedLinkPrefixes: ['*'],
      allowedImagePrefixes: ['*'],
      allowedProtocols: ['http:', 'https:', 'mailto:', 'tel:', 'blob:'],
      linkBlockPolicy: BlockPolicy.textOnly,
      imageBlockPolicy: BlockPolicy.textOnly,
    })
    .use(() => (tree: HastRoot) => {
      let checkboxCursor = 0;
      walkHastElements(tree, (el) => {
        if (el.tagName === 'x-lite-anchorless') {
          el.tagName = 'a';
        } else if (el.tagName === 'x-lite-srcless') {
          el.tagName = 'img';
        } else if (el.tagName === 'a') {
          const preserved = preservedHrefs.get(el);
          if (preserved) el.properties['href'] = preserved;
          delete el.properties['target'];
          if (typeof el.properties?.['href'] === 'string' && el.properties['href'].length > 0) {
            el.properties['rel'] = ['noopener', 'noreferrer'];
          } else {
            delete el.properties['rel'];
          }
        } else if (el.tagName === 'input') {
          const isChecked = Boolean(el.properties?.['checked']);
          const isDisabled = originalCheckboxDisabled[checkboxCursor] ?? false;
          checkboxCursor += 1;
          el.properties = {
            type: 'checkbox',
            ...(isChecked ? { checked: true } : {}),
            ...(isDisabled ? { disabled: true } : {}),
          };
        }
      });
      escapeHastTextNodes(tree);
    })
    .use(rehypeStringify, {
      closeSelfClosing: true,
      characterReferences: { useNamedReferences: true },
      allowDangerousHtml: true,
    });

  return String(processor.processSync(source)).trim();
}

/** Pick the renderer for a field: rich HTML values pass through the allowlist. */
export function renderRichContent(value: unknown, options?: MarkdownRenderOptions): string {
  const text = toSafeText(value);
  if (text.trim() === '') return '';
  return /<\/?[a-zA-Z][a-zA-Z0-9-]*[\s/>]/u.test(text)
    ? sanitizeRichTextHtml(text)
    : renderMarkdown(text, options);
}