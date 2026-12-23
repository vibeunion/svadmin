/**
 * Horizon-16 `h16-7`: Rich-media widget (`carousel-deck`, `code-block`, `markdown-block`,
 * `image-gallery`) extraction, lossless OpenUI Lang codegen, and multi-channel formatters
 * (Email HTML/Text, Feishu Card V2, Slack Block Kit, Teams Adaptive Cards, DingTalk, WeCom).
 */

import { createCompactOpenUISignatureManifest } from './openui-compact.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { JsonObject, SurfaceCatalog, SurfaceSpec, SurfaceWidget } from './types.js';

export interface ExtractedCarouselItem {
  readonly id?: string | undefined;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly badge?: string | undefined;
  readonly meta?: string | undefined;
  readonly actionLabel?: string | undefined;
}

export interface ExtractedCarouselWidget {
  readonly id: string;
  readonly title: string;
  readonly items: readonly ExtractedCarouselItem[];
}

export interface ExtractedCodeBlockWidget {
  readonly id: string;
  readonly title?: string | undefined;
  readonly filename?: string | undefined;
  readonly language: string;
  readonly code: string;
  readonly showLineNumbers: boolean;
}

export interface ExtractedMarkdownBlockWidget {
  readonly id: string;
  readonly title?: string | undefined;
  readonly content: string;
}

export interface ExtractedGalleryImage {
  readonly alt: string;
  readonly caption?: string | undefined;
  readonly aspectRatio?: string | undefined;
  readonly placeholderTone: string;
  readonly url?: string | undefined;
}

export interface ExtractedImageGalleryWidget {
  readonly id: string;
  readonly title?: string | undefined;
  readonly images: readonly ExtractedGalleryImage[];
}

export interface ExtractedRichMediaSummary {
  readonly carousels: readonly ExtractedCarouselWidget[];
  readonly codeBlocks: readonly ExtractedCodeBlockWidget[];
  readonly markdownBlocks: readonly ExtractedMarkdownBlockWidget[];
  readonly imageGalleries: readonly ExtractedImageGalleryWidget[];
}

export function extractRichMediaWidgets(spec: SurfaceSpec): ExtractedRichMediaSummary {
  const carousels: ExtractedCarouselWidget[] = [];
  const codeBlocks: ExtractedCodeBlockWidget[] = [];
  const markdownBlocks: ExtractedMarkdownBlockWidget[] = [];
  const imageGalleries: ExtractedImageGalleryWidget[] = [];

  for (const widget of spec.widgets) {
    const p: JsonObject = widget.props;
    if (widget.type === 'carousel-deck') {
      const title = typeof p['title'] === 'string' && p['title'].trim() ? p['title'] : widget.id;
      const rawItems = Array.isArray(p['items']) ? p['items'] : [];
      const items: ExtractedCarouselItem[] = rawItems
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && !Array.isArray(item)))
        .map((item) => ({
          ...(typeof item['id'] === 'string' ? { id: item['id'] } : {}),
          title: typeof item['title'] === 'string' ? item['title'] : 'Slide',
          ...(typeof item['subtitle'] === 'string' ? { subtitle: item['subtitle'] } : {}),
          ...(typeof item['badge'] === 'string' ? { badge: item['badge'] } : {}),
          ...(typeof item['meta'] === 'string' ? { meta: item['meta'] } : {}),
          ...(typeof item['actionLabel'] === 'string' ? { actionLabel: item['actionLabel'] } : {}),
        }));
      carousels.push({ id: widget.id, title, items });
    } else if (widget.type === 'code-block') {
      codeBlocks.push({
        id: widget.id,
        ...(typeof p['title'] === 'string' ? { title: p['title'] } : {}),
        ...(typeof p['filename'] === 'string' ? { filename: p['filename'] } : {}),
        language: typeof p['language'] === 'string' && p['language'].trim() ? p['language'].trim() : 'text',
        code: typeof p['code'] === 'string' ? p['code'] : '',
        showLineNumbers: p['showLineNumbers'] === true,
      });
    } else if (widget.type === 'markdown-block') {
      markdownBlocks.push({
        id: widget.id,
        ...(typeof p['title'] === 'string' ? { title: p['title'] } : {}),
        content: typeof p['content'] === 'string' ? p['content'] : '',
      });
    } else if (widget.type === 'image-gallery') {
      const rawImages = Array.isArray(p['images']) ? p['images'] : [];
      const images: ExtractedGalleryImage[] = rawImages
        .filter((img): img is Record<string, unknown> => Boolean(img && typeof img === 'object' && !Array.isArray(img)))
        .map((img) => {
          const candidateUrl =
            typeof img['url'] === 'string'
              ? img['url']
              : typeof img['src'] === 'string'
                ? img['src']
                : typeof img['image'] === 'string'
                  ? img['image']
                  : undefined;
          return {
            alt: typeof img['alt'] === 'string' ? img['alt'] : 'Image',
            ...(typeof img['caption'] === 'string' ? { caption: img['caption'] } : {}),
            ...(img['aspectRatio'] !== undefined ? { aspectRatio: String(img['aspectRatio']) } : {}),
            placeholderTone: typeof img['placeholderTone'] === 'string' ? img['placeholderTone'] : 'neutral',
            ...(candidateUrl ? { url: candidateUrl } : {}),
          };
        });
      imageGalleries.push({
        id: widget.id,
        ...(typeof p['title'] === 'string' ? { title: p['title'] } : {}),
        images,
      });
    }
  }

  return { carousels, codeBlocks, markdownBlocks, imageGalleries };
}

function formatCodeWithLineNumbers(code: string, showLineNumbers: boolean): string {
  if (!showLineNumbers) return code;
  return code
    .split(/\r?\n/u)
    .map((line, idx) => `${String(idx + 1).padStart(2, ' ')} | ${line}`)
    .join('\n');
}

/**
 * Escapes all raw HTML first, then converts safe structural Markdown (fenced code, headings,
 * bullet lists, inline code, and bold spans) into inline-styled email HTML with zero script/XSS surface.
 */
export function renderSafeEmailMarkdownHtml(
  rawMarkdown: string,
  escHtml: (value: string) => string,
): string {
  const lines = rawMarkdown.split(/\r?\n/u);
  const blocks: string[] = [];
  let inFence = false;
  let fenceLines: string[] = [];

  const formatInline = (line: string): string => {
    const escaped = escHtml(line);
    return escaped
      .replace(/`([^`]+)`/gu, '<code style="padding:1px 4px;border-radius:3px;background:#e2e8f0;font-family:Menlo,Consolas,monospace;font-size:12px;">$1</code>')
      .replace(/\*\*([^*]+)\*\*/gu, '<strong>$1</strong>');
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      if (inFence) {
        blocks.push(
          `<pre style="margin:6px 0;padding:10px;border-radius:6px;background:#0f172a;color:#f8fafc;font-family:Menlo,Consolas,monospace;font-size:12px;line-height:17px;overflow-x:auto;"><code>${escHtml(fenceLines.join('\n'))}</code></pre>`,
        );
        fenceLines = [];
        inFence = false;
      } else {
        inFence = true;
      }
      continue;
    }
    if (inFence) {
      fenceLines.push(rawLine);
      continue;
    }
    if (!trimmed) continue;
    const headingMatch = /^(#{1,3})\s+(.+)$/u.exec(trimmed);
    if (headingMatch?.[1] && headingMatch[2]) {
      const size = headingMatch[1].length === 1 ? '16px' : headingMatch[1].length === 2 ? '15px' : '14px';
      blocks.push(
        `<div style="margin:6px 0 4px;font-family:Arial,Helvetica,sans-serif;font-size:${size};font-weight:700;color:#0f172a;">${formatInline(headingMatch[2])}</div>`,
      );
    } else if (/^[-*]\s+/u.test(trimmed)) {
      blocks.push(
        `<div style="margin:2px 0;padding-left:10px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:#334155;">&bull; ${formatInline(trimmed.replace(/^[-*]\s+/u, ''))}</div>`,
      );
    } else {
      blocks.push(
        `<div style="margin:4px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:#334155;">${formatInline(trimmed)}</div>`,
      );
    }
  }
  if (inFence && fenceLines.length > 0) {
    blocks.push(
      `<pre style="margin:6px 0;padding:10px;border-radius:6px;background:#0f172a;color:#f8fafc;font-family:Menlo,Consolas,monospace;font-size:12px;line-height:17px;"><code>${escHtml(fenceLines.join('\n'))}</code></pre>`,
    );
  }
  return blocks.join('');
}

export function renderRichMediaEmailTableRowsHtml(
  media: ExtractedRichMediaSummary,
  escHtml: (value: string) => string,
  resolveSafeUrl: (url: string | undefined) => string | null | undefined,
): string {
  const rows: string[] = [];

  for (const md of media.markdownBlocks.slice(0, 8)) {
    const titleHtml = md.title
      ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:700;color:#0f172a;padding-bottom:6px;">${escHtml(md.title)}</div>`
      : '';
    rows.push(
      `<tr><td style="padding:8px 24px;">${titleHtml}<div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:8px;background:#ffffff;">${renderSafeEmailMarkdownHtml(md.content, escHtml)}</div></td></tr>`,
    );
  }

  for (const cb of media.codeBlocks.slice(0, 8)) {
    const label = cb.filename ?? cb.title ?? cb.id;
    const formattedCode = formatCodeWithLineNumbers(cb.code, cb.showLineNumbers);
    rows.push(
      `<tr><td style="padding:8px 24px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #1e293b;border-radius:8px;overflow:hidden;background:#0f172a;"><tr><td style="padding:8px 12px;background:#1e293b;font-family:Menlo,Consolas,monospace;font-size:12px;color:#cbd5e1;">${escHtml(label)} <span style="color:#94a3b8;">(${escHtml(cb.language)})</span></td></tr><tr><td style="padding:12px;"><pre style="margin:0;white-space:pre-wrap;word-break:break-word;font-family:Menlo,Consolas,monospace;font-size:12px;line-height:18px;color:#f8fafc;"><code>${escHtml(formattedCode)}</code></pre></td></tr></table></td></tr>`,
    );
  }

  for (const deck of media.carousels.slice(0, 6)) {
    const cards = deck.items
      .slice(0, 8)
      .map((item) => {
        const badge = item.badge ? `<span style="display:inline-block;margin-right:6px;padding:1px 6px;border-radius:4px;background:#dbeafe;color:#1d4ed8;font-size:11px;font-weight:600;">${escHtml(item.badge)}</span>` : '';
        const sub = item.subtitle ? `<div style="font-size:12px;color:#475569;padding-top:3px;">${escHtml(item.subtitle)}</div>` : '';
        const meta = item.meta ? `<div style="font-size:11px;color:#64748b;padding-top:3px;">${escHtml(item.meta)}</div>` : '';
        return `<tr><td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-family:Arial,Helvetica,sans-serif;"><div>${badge}<strong style="font-size:13px;color:#0f172a;">${escHtml(item.title)}</strong></div>${sub}${meta}</td></tr>`;
      })
      .join('');
    rows.push(
      `<tr><td style="padding:10px 24px;"><div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;color:#0f172a;padding-bottom:6px;">${escHtml(deck.title)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;">${cards}</table></td></tr>`,
    );
  }

  for (const gal of media.imageGalleries.slice(0, 6)) {
    const titleHtml = gal.title
      ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;color:#0f172a;padding-bottom:6px;">${escHtml(gal.title)}</div>`
      : '';
    const cells = gal.images.slice(0, 8).map((img) => {
      const safe = resolveSafeUrl(img.url);
      const visual = safe
        ? `<img src="${escHtml(safe)}" alt="${escHtml(img.alt)}" width="260" style="display:block;width:100%;max-width:260px;height:auto;border-radius:6px;border:1px solid #e2e8f0;" />`
        : `<div style="padding:18px 12px;border-radius:6px;background:#e2e8f0;color:#334155;font-family:Arial,Helvetica,sans-serif;font-size:12px;text-align:center;">[${escHtml(img.alt)}]</div>`;
      const cap = img.caption
        ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#475569;padding-top:4px;">${escHtml(img.caption)}</div>`
        : '';
      return `<td width="50%" valign="top" style="padding:6px;">${visual}${cap}</td>`;
    });
    const pairedRows: string[] = [];
    for (let i = 0; i < cells.length; i += 2) {
      pairedRows.push(`<tr>${cells[i] ?? ''}${cells[i + 1] ?? '<td width="50%"></td>'}</tr>`);
    }
    rows.push(
      `<tr><td style="padding:10px 24px;">${titleHtml}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">${pairedRows.join('')}</table></td></tr>`,
    );
  }

  return rows.join('');
}

export function renderRichMediaPlainTextLines(media: ExtractedRichMediaSummary): string[] {
  const lines: string[] = [];
  for (const md of media.markdownBlocks) {
    if (md.title) lines.push(`[${md.title}]`);
    lines.push(md.content.replace(/<[^>]*>/gu, ''));
    lines.push('');
  }
  for (const cb of media.codeBlocks) {
    const head = cb.filename ?? cb.title ?? cb.id;
    lines.push(`${head} (${cb.language}):`);
    lines.push(formatCodeWithLineNumbers(cb.code, cb.showLineNumbers));
    lines.push('');
  }
  for (const deck of media.carousels) {
    lines.push(deck.title);
    for (const item of deck.items) {
      const parts = [item.badge ? `[${item.badge}]` : '', item.title, item.subtitle ?? '', item.meta ?? ''].filter(Boolean);
      lines.push(`- ${parts.join(' — ')}`);
    }
    lines.push('');
  }
  for (const gal of media.imageGalleries) {
    if (gal.title) lines.push(gal.title);
    for (const img of gal.images) {
      lines.push(`- [Image: ${img.alt}]${img.caption ? ` ${img.caption}` : ''}`);
    }
    lines.push('');
  }
  return lines;
}

export function buildRichMediaFeishuElements(
  media: ExtractedRichMediaSummary,
  resolveSafeUrl: (url: string | undefined) => string | undefined,
): Array<Record<string, unknown>> {
  const elements: Array<Record<string, unknown>> = [];
  for (const md of media.markdownBlocks) {
    elements.push({
      tag: 'markdown',
      content: `${md.title ? `**${md.title}**\n` : ''}${md.content}`,
    });
  }
  for (const cb of media.codeBlocks) {
    const label = cb.filename ?? cb.title;
    elements.push({
      tag: 'markdown',
      content: `${label ? `**${label}** (\`${cb.language}\`)\n` : ''}\`\`\`${cb.language}\n${cb.code}\n\`\`\``,
    });
  }
  for (const deck of media.carousels) {
    const itemLines = deck.items.map(
      (it) => `- ${it.badge ? `[${it.badge}] ` : ''}**${it.title}**${it.subtitle ? ` — ${it.subtitle}` : ''}${it.meta ? ` (${it.meta})` : ''}`,
    );
    elements.push({
      tag: 'markdown',
      content: `**${deck.title}**\n${itemLines.join('\n')}`,
    });
  }
  for (const gal of media.imageGalleries) {
    const lines = gal.images.map((img) => {
      const safe = resolveSafeUrl(img.url);
      const linkPart = safe ? ` ([View](${safe}))` : '';
      return `- **${img.alt}**${img.caption ? `: ${img.caption}` : ''}${linkPart}`;
    });
    elements.push({
      tag: 'markdown',
      content: `${gal.title ? `**${gal.title}**\n` : ''}${lines.join('\n')}`,
    });
  }
  return elements;
}

export function buildRichMediaSlackBlocks(
  media: ExtractedRichMediaSummary,
  resolveSafeUrl: (url: string | undefined) => string | undefined,
): Array<Record<string, unknown>> {
  const blocks: Array<Record<string, unknown>> = [];
  for (const md of media.markdownBlocks) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `${md.title ? `*${md.title}*\n` : ''}${md.content}`.slice(0, 3000),
      },
    });
  }
  for (const cb of media.codeBlocks) {
    const head = cb.filename ?? cb.title;
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `${head ? `*${head}* (\`${cb.language}\`)\n` : ''}\`\`\`\n${cb.code}\n\`\`\``.slice(0, 3000),
      },
    });
  }
  for (const deck of media.carousels) {
    const lines = deck.items.map(
      (it) => `• ${it.badge ? `\`${it.badge}\` ` : ''}*${it.title}*${it.subtitle ? ` — ${it.subtitle}` : ''}`,
    );
    blocks.push({
      type: 'section',
      text: { type: 'mrkdwn', text: `*${deck.title}*\n${lines.join('\n')}`.slice(0, 3000) },
    });
  }
  for (const gal of media.imageGalleries) {
    for (const img of gal.images.slice(0, 6)) {
      const safe = resolveSafeUrl(img.url);
      if (safe) {
        blocks.push({
          type: 'image',
          image_url: safe,
          alt_text: img.alt.slice(0, 2000),
          ...(img.caption || gal.title
            ? { title: { type: 'plain_text', text: (img.caption ?? gal.title ?? img.alt).slice(0, 2000), emoji: true } }
            : {}),
        });
      } else {
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*${gal.title ?? 'Gallery'}*: [${img.alt}]${img.caption ? ` — ${img.caption}` : ''}`.slice(0, 3000),
          },
        });
      }
    }
  }
  return blocks;
}

export function buildRichMediaTeamsBodyItems(
  media: ExtractedRichMediaSummary,
  resolveSafeUrl: (url: string | undefined) => string | undefined,
): Array<Record<string, unknown>> {
  const items: Array<Record<string, unknown>> = [];
  for (const md of media.markdownBlocks) {
    if (md.title) items.push({ type: 'TextBlock', text: md.title, weight: 'Bolder', wrap: true });
    items.push({ type: 'TextBlock', text: md.content, wrap: true });
  }
  for (const cb of media.codeBlocks) {
    const label = cb.filename ?? cb.title ?? cb.language;
    items.push({
      type: 'Container',
      style: 'emphasis',
      items: [
        { type: 'TextBlock', text: `${label} (${cb.language})`, weight: 'Bolder', size: 'Small', wrap: true },
        { type: 'TextBlock', text: cb.code, fontType: 'Monospace', wrap: true },
      ],
    });
  }
  for (const deck of media.carousels) {
    items.push({ type: 'TextBlock', text: deck.title, weight: 'Bolder', wrap: true });
    for (const slide of deck.items.slice(0, 8)) {
      items.push({
        type: 'Container',
        style: 'emphasis',
        items: [
          {
            type: 'TextBlock',
            text: `${slide.badge ? `[${slide.badge}] ` : ''}${slide.title}`,
            weight: 'Bolder',
            wrap: true,
          },
          ...(slide.subtitle ? [{ type: 'TextBlock', text: slide.subtitle, isSubtle: true, spacing: 'None', wrap: true }] : []),
        ],
      });
    }
  }
  for (const gal of media.imageGalleries) {
    if (gal.title) items.push({ type: 'TextBlock', text: gal.title, weight: 'Bolder', wrap: true });
    for (const img of gal.images.slice(0, 8)) {
      const safe = resolveSafeUrl(img.url);
      if (safe) {
        items.push({ type: 'Image', url: safe, altText: img.alt, size: 'Large' });
      }
      items.push({
        type: 'TextBlock',
        text: img.caption ? `${img.alt}: ${img.caption}` : img.alt,
        size: 'Small',
        isSubtle: true,
        wrap: true,
      });
    }
  }
  return items;
}

export interface DingTalkInteractiveCardPayload {
  readonly msgtype: 'actionCard';
  readonly actionCard: {
    readonly title: string;
    readonly text: string;
    readonly btnOrientation: '0' | '1';
    readonly btns?: ReadonlyArray<{ readonly title: string; readonly actionURL: string }>;
  };
}

export interface WeComMarkdownCardPayload {
  readonly msgtype: 'markdown';
  readonly markdown: {
    readonly content: string;
  };
}

function buildEnterpriseMarkdownDigest(spec: SurfaceSpec): string {
  const media = extractRichMediaWidgets(spec);
  const lines: string[] = [`### ${spec.title}`];
  for (const widget of spec.widgets) {
    const p = widget.props;
    if (widget.type === 'metric') {
      lines.push(`- **${String(p['label'] ?? p['title'] ?? widget.id)}**: ${String(p['value'] ?? '—')}`);
    } else if (widget.type === 'callout') {
      lines.push(`> **${String(p['title'] ?? widget.id)}**: ${String(p['body'] ?? '')}`);
    }
  }
  for (const md of media.markdownBlocks) {
    if (md.title) lines.push(`#### ${md.title}`);
    lines.push(md.content);
  }
  for (const cb of media.codeBlocks) {
    const head = cb.filename ?? cb.title;
    if (head) lines.push(`**${head}** (\`${cb.language}\`)`);
    lines.push(`\`\`\`${cb.language}\n${cb.code}\n\`\`\``);
  }
  for (const deck of media.carousels) {
    lines.push(`#### ${deck.title}`);
    for (const it of deck.items) {
      lines.push(`- ${it.badge ? `[${it.badge}] ` : ''}**${it.title}**${it.subtitle ? ` — ${it.subtitle}` : ''}`);
    }
  }
  for (const gal of media.imageGalleries) {
    if (gal.title) lines.push(`#### ${gal.title}`);
    for (const img of gal.images) {
      lines.push(`- [${img.alt}]${img.caption ? `: ${img.caption}` : ''}`);
    }
  }
  return lines.join('\n').slice(0, 4000);
}

export function projectOpenUIToDingTalkCard(
  spec: SurfaceSpec,
  options?: { readonly dashboardUrl?: string; readonly actions?: ReadonlyArray<{ readonly label: string; readonly url?: string }> },
): DingTalkInteractiveCardPayload {
  const btns: Array<{ title: string; actionURL: string }> = [];
  for (const act of options?.actions ?? []) {
    if (act.url && /^https?:\/\//iu.test(act.url)) {
      btns.push({ title: act.label, actionURL: act.url });
    }
  }
  if (options?.dashboardUrl && /^https?:\/\//iu.test(options.dashboardUrl)) {
    btns.push({ title: 'Open Dashboard', actionURL: options.dashboardUrl });
  }
  return {
    msgtype: 'actionCard',
    actionCard: {
      title: spec.title.slice(0, 100),
      text: buildEnterpriseMarkdownDigest(spec),
      btnOrientation: '1',
      ...(btns.length > 0 ? { btns } : {}),
    },
  };
}

export function projectOpenUIToWeComCard(spec: SurfaceSpec): WeComMarkdownCardPayload {
  return {
    msgtype: 'markdown',
    markdown: {
      content: buildEnterpriseMarkdownDigest(spec),
    },
  };
}

/**
 * Deterministically formats a validated `SurfaceSpec` (including `carousel-deck`, `code-block`,
 * `markdown-block`, and `image-gallery`) back into canonical OpenUI Lang source statements.
 */
export function formatSurfaceSpecToOpenUIProgram(
  spec: SurfaceSpec,
  options: { readonly catalog?: SurfaceCatalog } = {},
): string {
  const catalog = options.catalog ?? createRichSurfaceDefinitions();
  const sigByType = new Map(
    createCompactOpenUISignatureManifest(catalog).map((s) => [s.widgetType, s.openUiName]),
  );
  const lines: string[] = [];
  const sourceVars: string[] = [];
  spec.dataSources.forEach((ds, idx) => {
    const v = `src_${idx + 1}`;
    sourceVars.push(v);
    lines.push(`${v} = Source(${JSON.stringify(ds)})`);
  });
  const widgetVars: string[] = [];
  spec.widgets.forEach((widget: SurfaceWidget, idx) => {
    const v = `w_${idx + 1}`;
    widgetVars.push(v);
    const ctor =
      sigByType.get(widget.type) ??
      (widget.type === 'carousel-deck'
        ? 'Carousel'
        : widget.type
            .split(/[^A-Za-z0-9]+/u)
            .filter(Boolean)
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(''));
    const args: string[] = [JSON.stringify(widget.id), JSON.stringify(widget.props)];
    const span = widget.placement?.columnSpan;
    if (widget.binding) {
      const bindToken = widget.binding.pointer
        ? `${widget.binding.sourceId}:${widget.binding.pointer}`
        : widget.binding.sourceId;
      args.push(JSON.stringify(bindToken));
    } else if (span !== undefined) {
      args.push('null');
    }
    if (span !== undefined) {
      args.push(String(span));
    }
    lines.push(`${v} = ${ctor}(${args.join(', ')})`);
  });
  const gapSuffix = spec.layout.gap ? `, ${JSON.stringify(spec.layout.gap)}` : '';
  lines.push(
    `root = Surface(${JSON.stringify(spec.surfaceId)}, ${JSON.stringify(spec.title)}, [${sourceVars.join(', ')}], [${widgetVars.join(', ')}]${gapSuffix})`,
  );
  return lines.join('\n');
}
