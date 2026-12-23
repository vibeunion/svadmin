/**
 * Horizon-13: Enterprise Notification / Report HTML Email Compiler for OpenUI Lang & `SurfaceSpec`.
 *
 * Emits responsive, table-based, inline-CSS HTML with zero `<script>` tags, zero inline `on*`
 * event attributes, strict URL sanitization, and a plain-text `textBody` fallback.
 */

import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import {
  extractRichMediaWidgets,
  renderRichMediaEmailTableRowsHtml,
  renderRichMediaPlainTextLines,
} from './openui-rich-media-channels.js';
import { sanitizeOpenUIUrl, type SanitizeOpenUIUrlOptions } from './openui-security-eval.js';
import { parseOpenUIArbitraryProgram } from './openui-arbitrary-root.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { JsonObject, SurfaceCatalog, SurfacePolicy, SurfaceSpec, SurfaceWidget } from './types.js';

export interface OpenUIEmailAction {
  readonly id?: string;
  readonly label: string;
  readonly url?: string;
  readonly primary?: boolean;
}

export interface OpenUIEmailCompileOptions {
  readonly catalog?: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
  readonly subject?: string;
  readonly subtitle?: string;
  readonly dashboardUrl?: string;
  readonly resolvedData?: Readonly<Record<string, unknown>>;
  readonly actions?: readonly OpenUIEmailAction[];
  readonly allowedOrigins?: readonly string[];
  readonly footer?: string;
}

export interface CompiledOpenUIEmail {
  readonly html: string;
  readonly textBody: string;
  readonly subject: string;
}

interface EmailMetric { readonly label: string; readonly value: string; readonly tone: string }
interface EmailCallout { readonly title: string; readonly body: string; readonly tone: string }
interface EmailTable {
  readonly title: string;
  readonly columns: readonly { readonly field: string; readonly label: string }[];
  readonly rows: readonly JsonObject[];
}

function resolveSpec(input: string | SurfaceSpec, options: OpenUIEmailCompileOptions): SurfaceSpec {
  if (typeof input !== 'string') return input;
  const catalog = options.catalog ?? createRichSurfaceDefinitions();
  const policy: SurfacePolicy = options.policy ?? { resources: {} };
  const snapshot = parseOpenUIArbitraryProgram(input, { catalog, policy, final: true });
  if (!snapshot.spec) throw new Error('OpenUI program did not produce a valid SurfaceSpec for email compilation');
  return snapshot.spec;
}

function resolveBoundValue(widget: SurfaceWidget, resolvedData?: Readonly<Record<string, unknown>>): unknown {
  if (!resolvedData) return undefined;
  if (Object.hasOwn(resolvedData, widget.id)) return resolvedData[widget.id];
  const sid = widget.binding?.sourceId;
  if (!sid || !Object.hasOwn(resolvedData, sid)) return undefined;
  const srcVal = resolvedData[sid];
  const ptr = widget.binding?.pointer ?? '';
  if (!ptr) return srcVal;
  const key = ptr.replace(/^\//u, '');
  if (srcVal && typeof srcVal === 'object' && !Array.isArray(srcVal) && Object.hasOwn(srcVal, key)) {
    return (srcVal as Record<string, unknown>)[key];
  }
  return srcVal;
}

function toneOf(widget: SurfaceWidget): string {
  const p = widget.props;
  const appearance = p['appearance'] && typeof p['appearance'] === 'object' && !Array.isArray(p['appearance'])
    ? p['appearance'] as Record<string, unknown>
    : undefined;
  return typeof appearance?.['tone'] === 'string'
    ? appearance['tone']
    : typeof p['tone'] === 'string'
      ? p['tone']
      : 'neutral';
}

function extractEmailContent(spec: SurfaceSpec, resolvedData?: Readonly<Record<string, unknown>>) {
  const metrics: EmailMetric[] = [];
  const callouts: EmailCallout[] = [];
  const tables: EmailTable[] = [];
  for (const widget of spec.widgets) {
    const p = widget.props;
    const tone = toneOf(widget);
    if (widget.type === 'metric' || widget.type === 'stat-card' || widget.type === 'kpi') {
      const label = typeof p['label'] === 'string' ? p['label'] : typeof p['title'] === 'string' ? p['title'] : widget.id;
      const bound = resolveBoundValue(widget, resolvedData);
      metrics.push({ label, value: String(bound ?? p['value'] ?? '—'), tone });
    } else if (widget.type === 'callout' || widget.type === 'alert-banner' || widget.type === 'rich-markdown') {
      const title = typeof p['title'] === 'string' ? p['title'] : widget.id;
      const body = typeof p['message'] === 'string' ? p['message']
        : typeof p['markdown'] === 'string' ? p['markdown']
          : typeof p['description'] === 'string' ? p['description']
            : typeof p['body'] === 'string' ? p['body'] : '';
      callouts.push({ title, body, tone });
    } else if (widget.type === 'resource-table' || widget.type === 'inline-editable-table' || widget.type === 'data-table' || widget.type === 'table') {
      const title = typeof p['title'] === 'string' ? p['title'] : widget.id;
      const rawCols = Array.isArray(p['columns']) ? p['columns'] : [];
      const columns = rawCols
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object' && !Array.isArray(c)))
        .map((c) => ({
          field: typeof c['field'] === 'string' ? c['field'] : typeof c['key'] === 'string' ? c['key'] : 'id',
          label: typeof c['label'] === 'string' ? c['label'] : typeof c['title'] === 'string' ? c['title'] : 'Value',
        }));
      const bound = resolveBoundValue(widget, resolvedData) ?? p['rows'] ?? p['data'];
      const rows = Array.isArray(bound)
        ? bound.filter((r): r is JsonObject => Boolean(r && typeof r === 'object' && !Array.isArray(r))).slice(0, 20)
        : [];
      tables.push({ title, columns, rows });
    }
  }
  return { metrics, callouts, tables };
}

function safeHref(url: string | undefined, allowedOrigins: readonly string[] | undefined): string | null {
  if (!url) return null;
  const policy: SanitizeOpenUIUrlOptions = { allowRelative: false, allowMailto: true, ...(allowedOrigins ? { allowedOrigins } : {}) };
  const result = sanitizeOpenUIUrl(url, policy);
  return result.ok && result.url ? result.url : null;
}

function escHtml(text: string): string { return escapeNotificationHtml(text).replaceAll("=", "&#61;"); }

function plainText(text: string): string {
  return text.replace(/<script\b[\s\S]*?<\/script>/giu, "").replace(/<[^>]*>/gu, "").replace(/\son[a-z]+\s*=\s*[^\s]+/giu, "");
}

function toneColor(tone: string): string {
  if (tone === 'danger' || tone === 'error') return '#dc2626';
  if (tone === 'warning' || tone === 'warn') return '#d97706';
  if (tone === 'success' || tone === 'ok') return '#059669';
  if (tone === 'info') return '#2563eb';
  return '#64748b';
}

function buildHtml(spec: SurfaceSpec, options: OpenUIEmailCompileOptions, content: ReturnType<typeof extractEmailContent>): string {
  const title = escHtml(options.subject?.trim() || spec.title);
  const subtitle = options.subtitle?.trim() ? escHtml(options.subtitle.trim()) : '';
  const metricsHtml = content.metrics.length > 0
    ? `<tr><td style="padding:0 24px 8px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:8px 0;">${content.metrics
        .slice(0, 4)
        .map((m) => `<td width="25%" valign="top" style="padding:12px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;"><div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:16px;color:#64748b;">${escHtml(m.label)}</div><div style="font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:28px;font-weight:700;color:#0f172a;padding-top:4px;">${escHtml(m.value)}</div></td>`)
        .join('')}</table></td></tr>`
    : '';
  const calloutsHtml = content.callouts
    .slice(0, 12)
    .map((c) => `<tr><td style="padding:8px 24px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background:#f8fafc;"><tr><td width="4" style="width:4px;background:${toneColor(c.tone)};font-size:0;line-height:0;">&nbsp;</td><td style="padding:12px 14px;"><div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:700;color:#0f172a;">${escHtml(c.title)}</div>${c.body ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:#334155;padding-top:4px;">${escHtml(c.body)}</div>` : ''}</td></tr></table></td></tr>`)
    .join('');
  const tablesHtml = content.tables
    .slice(0, 8)
    .map((tbl) => {
      const headers = tbl.columns
        .map((c) => `<th align="left" style="padding:8px 10px;border-bottom:2px solid #cbd5e1;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:16px;color:#475569;">${escHtml(c.label)}</th>`)
        .join('');
      const rows = tbl.rows
        .map((r) => `<tr>${tbl.columns.map((c) => `<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:18px;color:#0f172a;">${escHtml(String(r[c.field] ?? '—'))}</td>`).join('')}</tr>`)
        .join('');
      const empty = rows ? '' : `<tr><td colspan="${Math.max(1, tbl.columns.length)}" style="padding:10px;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#64748b;">No records</td></tr>`;
      return `<tr><td style="padding:12px 24px 4px;"><div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:700;color:#0f172a;padding-bottom:8px;">${escHtml(tbl.title)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;"><thead><tr>${headers}</tr></thead><tbody>${rows}${empty}</tbody></table></td></tr>`;
    })
    .join('');
  const richMedia = extractRichMediaWidgets(spec);
  const richMediaHtml = renderRichMediaEmailTableRowsHtml(richMedia, escHtml, (url) =>
    safeHref(url, options.allowedOrigins),
  );
  const actionLinks: Array<{ label: string; url: string; primary: boolean }> = [];
  for (const act of options.actions ?? []) {
    const href = safeHref(act.url, options.allowedOrigins);
    if (href) actionLinks.push({ label: act.label, url: href, primary: Boolean(act.primary) });
  }
  const dash = safeHref(options.dashboardUrl, options.allowedOrigins);
  if (dash) actionLinks.push({ label: 'Open Dashboard', url: dash, primary: actionLinks.length === 0 });
  const actionsHtml = actionLinks.length > 0
    ? `<tr><td style="padding:16px 24px 4px;">${actionLinks.map((a) => `<a href="${escHtml(a.url)}" rel="noopener noreferrer" target="_blank" style="display:inline-block;margin:4px 8px 4px 0;padding:10px 16px;border-radius:6px;background:${a.primary ? '#2563eb' : '#f1f5f9'};color:${a.primary ? '#ffffff' : '#0f172a'};font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:18px;font-weight:600;text-decoration:none;">${escHtml(a.label)}</a>`).join('')}</td></tr>`
    : '';
  const footerHtml = `<tr><td style="padding:18px 24px 24px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:16px;color:#94a3b8;">${escHtml(options.footer ?? spec.title)}</td></tr>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background:#f1f5f9;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;border-collapse:collapse;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
<tr><td style="padding:24px 24px 12px;background:#ffffff;">
<div style="font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:28px;font-weight:700;color:#0f172a;">${title}</div>
${subtitle ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:#64748b;padding-top:6px;">${subtitle}</div>` : ''}
</td></tr>
${metricsHtml}
${calloutsHtml}
${tablesHtml}
${richMediaHtml}
${actionsHtml}
${footerHtml}
</table>
</td></tr>
</table>
</body>
</html>`;
}

function buildTextBody(spec: SurfaceSpec, options: OpenUIEmailCompileOptions, content: ReturnType<typeof extractEmailContent>): string {
  const lines: string[] = [plainText(options.subject?.trim() || spec.title)];
  if (options.subtitle?.trim()) lines.push(plainText(options.subtitle.trim()));
  lines.push('');
  for (const m of content.metrics.slice(0, 4)) lines.push(`${plainText(m.label)}: ${plainText(m.value)}`);
  if (content.metrics.length > 0) lines.push('');
  for (const c of content.callouts.slice(0, 12)) {
    lines.push(`[${c.title}]${c.body ? ` ${c.body}` : ''}`);
  }
  if (content.callouts.length > 0) lines.push('');
  for (const tbl of content.tables.slice(0, 8)) {
    lines.push(tbl.title);
    lines.push(tbl.columns.map((c) => c.label).join(' | '));
    for (const r of tbl.rows) lines.push(tbl.columns.map((c) => String(r[c.field] ?? '—')).join(' | '));
    lines.push('');
  }
  for (const line of renderRichMediaPlainTextLines(extractRichMediaWidgets(spec))) {
    lines.push(plainText(line));
  }
  for (const act of options.actions ?? []) {
    const href = safeHref(act.url, options.allowedOrigins);
    if (href) lines.push(`${act.label}: ${href}`);
  }
  const dash = safeHref(options.dashboardUrl, options.allowedOrigins);
  if (dash) lines.push(`Open Dashboard: ${dash}`);
  return lines.join('\n').trim();
}

/** Compiles an OpenUI Lang program or `SurfaceSpec` into an enterprise HTML email + plain-text fallback. */
export function compileOpenUIToEmailHtml(
  programOrSpec: string | SurfaceSpec,
  options: OpenUIEmailCompileOptions = {},
): CompiledOpenUIEmail {
  const spec = resolveSpec(programOrSpec, options);
  const content = extractEmailContent(spec, options.resolvedData);
  const subject = plainText(options.subject?.trim() || spec.title);
  return {
    html: buildHtml(spec, options, content),
    textBody: buildTextBody(spec, options, content),
    subject,
  };
}
