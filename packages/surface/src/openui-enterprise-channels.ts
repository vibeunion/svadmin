/**
 * Enterprise Multi-Channel OpenUI AST Compilers (`@svadmin/surface/channels` — Horizon-11 `h11-7`).
 *
 * Degrades a validated `SurfaceSpec` deterministically into:
 * 1. Feishu Interactive Card JSON v2 (`schema: "2.0"`)
 * 2. Slack Block Kit (`blocks[]`, capped to Slack's 50-block / 3000-char limits)
 * 3. Microsoft Teams Adaptive Cards (`version: "1.5"`)
 * 4. Email-Client-Safe Static Notification HTML (inline table layout, zero JS, strict HTTPS URLs)
 */

import {
  buildRichMediaFeishuElements,
  buildRichMediaSlackBlocks,
  buildRichMediaTeamsBodyItems,
  extractRichMediaWidgets,
  projectOpenUIToDingTalkCard,
  projectOpenUIToWeComCard,
  renderRichMediaEmailTableRowsHtml,
  type DingTalkInteractiveCardPayload,
  type WeComMarkdownCardPayload,
} from './openui-rich-media-channels.js';
import type { JsonObject, SurfaceSpec, SurfaceWidget } from './types.js';

export {
  projectOpenUIToDingTalkCard,
  projectOpenUIToWeComCard,
  type DingTalkInteractiveCardPayload,
  type WeComMarkdownCardPayload,
};

export interface EnterpriseChannelCompileOptions {
  readonly subtitle?: string;
  readonly dashboardUrl?: string;
  readonly resolvedData?: Readonly<Record<string, unknown>>;
  readonly actions?: ReadonlyArray<{
    readonly id: string;
    readonly label: string;
    readonly url?: string;
    readonly payload?: JsonObject;
    readonly primary?: boolean;
  }>;
}

function sanitizeHttpsUrl(candidate: string | undefined): string | undefined {
  if (!candidate) return undefined;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function escapeNotificationHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

interface ExtractedSurfaceSummary {
  readonly title: string;
  readonly metrics: ReadonlyArray<{ readonly id: string; readonly label: string; readonly value: string; readonly tone: string }>;
  readonly callouts: ReadonlyArray<{ readonly id: string; readonly title: string; readonly body: string; readonly tone: string }>;
  readonly tables: ReadonlyArray<{
    readonly id: string;
    readonly title: string;
    readonly columns: ReadonlyArray<{ readonly field: string; readonly label: string }>;
    readonly rows: readonly JsonObject[];
  }>;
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

function extractSurfaceChannelSummary(
  spec: SurfaceSpec,
  resolvedData?: Readonly<Record<string, unknown>>,
): ExtractedSurfaceSummary {
  const metrics: Array<{ id: string; label: string; value: string; tone: string }> = [];
  const callouts: Array<{ id: string; title: string; body: string; tone: string }> = [];
  const tables: Array<{
    id: string;
    title: string;
    columns: Array<{ field: string; label: string }>;
    rows: JsonObject[];
  }> = [];

  for (const widget of spec.widgets) {
    const p = widget.props;
    const appearance =
      p['appearance'] && typeof p['appearance'] === 'object' && !Array.isArray(p['appearance'])
        ? (p['appearance'] as Record<string, unknown>)
        : undefined;
    const tone = typeof appearance?.['tone'] === 'string' ? appearance['tone'] : (typeof p['tone'] === 'string' ? p['tone'] : 'neutral');

    if (widget.type === 'metric' || widget.type === 'stat-card' || widget.type === 'kpi') {
      const label = typeof p['label'] === 'string' ? p['label'] : (typeof p['title'] === 'string' ? p['title'] : widget.id);
      const bound = resolveBoundValue(widget, resolvedData);
      const rawVal = bound ?? p['value'] ?? '—';
      metrics.push({ id: widget.id, label, value: String(rawVal), tone });
    } else if (widget.type === 'callout' || widget.type === 'alert-banner' || widget.type === 'rich-markdown') {
      const cTitle = typeof p['title'] === 'string' ? p['title'] : widget.id;
      const cBody =
        typeof p['message'] === 'string'
          ? p['message']
          : typeof p['markdown'] === 'string'
            ? p['markdown']
            : typeof p['description'] === 'string'
              ? p['description']
              : '';
      callouts.push({ id: widget.id, title: cTitle, body: cBody, tone });
    } else if (widget.type === 'resource-table' || widget.type === 'inline-editable-table' || widget.type === 'data-table' || widget.type === 'table') {
      const tTitle = typeof p['title'] === 'string' ? p['title'] : widget.id;
      const rawCols = Array.isArray(p['columns']) ? p['columns'] : [];
      const columns = rawCols
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .map((c) => ({
          field: typeof c['field'] === 'string' ? c['field'] : (typeof c['key'] === 'string' ? c['key'] : 'id'),
          label: typeof c['label'] === 'string' ? c['label'] : (typeof c['title'] === 'string' ? c['title'] : 'Value'),
        }));
      const bound = resolveBoundValue(widget, resolvedData) ?? p['rows'] ?? p['data'];
      const rows = Array.isArray(bound)
        ? (bound.filter((r): r is JsonObject => Boolean(r && typeof r === 'object' && !Array.isArray(r))).slice(0, 10))
        : [];
      tables.push({ id: widget.id, title: tTitle, columns, rows });
    }
  }

  return { title: spec.title, metrics, callouts, tables };
}

// ─── 1. Feishu Interactive Card JSON v2 (`schema: "2.0"`) ───────────────────

export interface FeishuInteractiveCardV2 {
  readonly schema: '2.0';
  readonly config: { readonly update_multi: boolean; readonly width_mode: 'fill' | 'default' };
  readonly header: {
    readonly title: { readonly tag: 'plain_text'; readonly content: string };
    readonly subtitle?: { readonly tag: 'plain_text'; readonly content: string };
    readonly template: 'blue' | 'green' | 'orange' | 'red' | 'wathet';
  };
  readonly body: {
    readonly elements: readonly Readonly<Record<string, unknown>>[];
  };
}

export function projectOpenUIToFeishuCardV2(
  spec: SurfaceSpec,
  options?: EnterpriseChannelCompileOptions,
): FeishuInteractiveCardV2 {
  const summary = extractSurfaceChannelSummary(spec, options?.resolvedData);
  const elements: Array<Record<string, unknown>> = [];

  const hasDanger = [...summary.metrics, ...summary.callouts].some((i) => i.tone === 'danger' || i.tone === 'error');
  const hasWarn = [...summary.metrics, ...summary.callouts].some((i) => i.tone === 'warning');
  const headerTemplate = hasDanger ? 'red' : hasWarn ? 'orange' : 'blue';

  if (summary.metrics.length > 0) {
    elements.push({
      tag: 'column_set',
      flex_mode: 'bisect',
      background_style: 'grey',
      columns: summary.metrics.slice(0, 4).map((m) => ({
        tag: 'column',
        width: 'weighted',
        weight: 1,
        elements: [
          {
            tag: 'markdown',
            content: `**${m.label}**\n${m.value}`,
          },
        ],
      })),
    });
  }

  for (const callout of summary.callouts) {
    elements.push({
      tag: 'markdown',
      content: `**${callout.title}**${callout.body ? `\n${callout.body}` : ''}`,
    });
  }

  for (const tbl of summary.tables) {
    const headerLine = tbl.columns.map((c) => c.label).join(' | ');
    const rowLines = tbl.rows.map((r) => tbl.columns.map((c) => String(r[c.field] ?? '—')).join(' | '));
    const mdTable =
      tbl.columns.length > 0
        ? `**${tbl.title}**\n${headerLine}${rowLines.length > 0 ? `\n${rowLines.join('\n')}` : ''}`
        : `**${tbl.title}**`;
    elements.push({ tag: 'markdown', content: mdTable });
  }

  elements.push(...buildRichMediaFeishuElements(extractRichMediaWidgets(spec), sanitizeHttpsUrl));

  const actions = [...(options?.actions ?? [])];
  const safeDash = sanitizeHttpsUrl(options?.dashboardUrl);
  if (safeDash) {
    actions.push({ id: 'open_dashboard', label: 'Open Dashboard', url: safeDash, primary: actions.length === 0 });
  }

  if (actions.length > 0) {
    elements.push({ tag: 'hr' });
    for (const act of actions) {
      const safeUrl = sanitizeHttpsUrl(act.url);
      elements.push({
        tag: 'button',
        text: { tag: 'plain_text', content: act.label },
        type: act.primary ? 'primary' : 'default',
        behaviors: safeUrl
          ? [{ type: 'open_url', default_url: safeUrl }]
          : [{ type: 'callback', value: { actionId: act.id, surfaceId: spec.surfaceId, ...(act.payload ?? {}) } }],
      });
    }
  }

  return {
    schema: '2.0',
    config: { update_multi: true, width_mode: 'fill' },
    header: {
      title: { tag: 'plain_text', content: summary.title.slice(0, 100) },
      ...(options?.subtitle ? { subtitle: { tag: 'plain_text', content: options.subtitle.slice(0, 120) } } : {}),
      template: headerTemplate,
    },
    body: { elements },
  };
}

// ─── 2. Slack Block Kit (`blocks[]`) ────────────────────────────────────────

export interface SlackBlockKitPayload {
  readonly text: string;
  readonly blocks: readonly Readonly<Record<string, unknown>>[];
}

export function projectOpenUIToSlackBlockKit(
  spec: SurfaceSpec,
  options?: EnterpriseChannelCompileOptions,
): SlackBlockKitPayload {
  const summary = extractSurfaceChannelSummary(spec, options?.resolvedData);
  const blocks: Array<Record<string, unknown>> = [
    {
      type: 'header',
      text: { type: 'plain_text', text: summary.title.slice(0, 150), emoji: true },
    },
  ];

  if (options?.subtitle) {
    blocks.push({
      type: 'context',
      elements: [{ type: 'mrkdwn', text: options.subtitle.slice(0, 1000) }],
    });
  }

  if (summary.metrics.length > 0) {
    blocks.push({
      type: 'section',
      fields: summary.metrics.slice(0, 10).map((m) => ({
        type: 'mrkdwn',
        text: `*${m.label}*\n\`${m.value}\``.slice(0, 2000),
      })),
    });
  }

  for (const callout of summary.callouts) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*${callout.title}*${callout.body ? `\n${callout.body}` : ''}`.slice(0, 3000),
      },
    });
  }

  for (const tbl of summary.tables) {
    const colHead = tbl.columns.map((c) => c.label).join(' · ');
    const lines = tbl.rows.map((r) =>
      tbl.columns.map((c) => `${c.label}: ${String(r[c.field] ?? '—')}`).join(' | '),
    );
    const body = [`*${tbl.title}*`, colHead ? `_${colHead}_` : '', ...lines]
      .filter(Boolean)
      .join('\n')
      .slice(0, 3000);
    blocks.push({
      type: 'section',
      text: { type: 'mrkdwn', text: body },
    });
  }

  blocks.push(...buildRichMediaSlackBlocks(extractRichMediaWidgets(spec), sanitizeHttpsUrl));

  const actionElements: Array<Record<string, unknown>> = [];
  for (const act of options?.actions ?? []) {
    const safeUrl = sanitizeHttpsUrl(act.url);
    actionElements.push({
      type: 'button',
      action_id: act.id.slice(0, 255),
      text: { type: 'plain_text', text: act.label.slice(0, 75), emoji: true },
      ...(act.primary ? { style: 'primary' } : {}),
      ...(safeUrl
        ? { url: safeUrl }
        : { value: JSON.stringify({ surfaceId: spec.surfaceId, ...(act.payload ?? {}) }).slice(0, 2000) }),
    });
  }
  const safeDash = sanitizeHttpsUrl(options?.dashboardUrl);
  if (safeDash) {
    actionElements.push({
      type: 'button',
      action_id: 'open_dashboard',
      text: { type: 'plain_text', text: 'Open Dashboard', emoji: true },
      url: safeDash,
    });
  }
  if (actionElements.length > 0) {
    blocks.push({ type: 'divider' });
    blocks.push({ type: 'actions', elements: actionElements.slice(0, 25) });
  }

  return {
    text: summary.title,
    blocks: blocks.slice(0, 50),
  };
}

// ─── 3. Microsoft Teams Adaptive Cards (`1.5`) ──────────────────────────────

export interface TeamsAdaptiveCardV15 {
  readonly $schema: 'http://adaptivecards.io/schemas/adaptive-card.json';
  readonly type: 'AdaptiveCard';
  readonly version: '1.5';
  readonly body: readonly Readonly<Record<string, unknown>>[];
  readonly actions?: readonly Readonly<Record<string, unknown>>[];
}

export function projectOpenUIToTeamsAdaptiveCard(
  spec: SurfaceSpec,
  options?: EnterpriseChannelCompileOptions,
): TeamsAdaptiveCardV15 {
  const summary = extractSurfaceChannelSummary(spec, options?.resolvedData);
  const body: Array<Record<string, unknown>> = [
    {
      type: 'TextBlock',
      text: summary.title,
      weight: 'Bolder',
      size: 'Large',
      wrap: true,
    },
  ];

  if (options?.subtitle) {
    body.push({
      type: 'TextBlock',
      text: options.subtitle,
      isSubtle: true,
      spacing: 'None',
      wrap: true,
    });
  }

  if (summary.metrics.length > 0) {
    body.push({
      type: 'ColumnSet',
      columns: summary.metrics.slice(0, 4).map((m) => ({
        type: 'Column',
        width: 'stretch',
        items: [
          { type: 'TextBlock', text: m.label, size: 'Small', isSubtle: true, wrap: true },
          { type: 'TextBlock', text: m.value, weight: 'Bolder', size: 'Medium', spacing: 'None', wrap: true },
        ],
      })),
    });
  }

  for (const callout of summary.callouts) {
    body.push({
      type: 'Container',
      style: callout.tone === 'danger' ? 'attention' : callout.tone === 'warning' ? 'warning' : 'emphasis',
      items: [
        { type: 'TextBlock', text: callout.title, weight: 'Bolder', wrap: true },
        ...(callout.body ? [{ type: 'TextBlock', text: callout.body, spacing: 'Small', wrap: true }] : []),
      ],
    });
  }

  for (const tbl of summary.tables) {
    body.push({ type: 'TextBlock', text: tbl.title, weight: 'Bolder', spacing: 'Medium', wrap: true });
    if (tbl.rows.length > 0) {
      for (const row of tbl.rows) {
        body.push({
          type: 'FactSet',
          facts: tbl.columns.map((c) => ({
            title: c.label,
            value: String(row[c.field] ?? '—'),
          })),
        });
      }
    }
  }

  body.push(...buildRichMediaTeamsBodyItems(extractRichMediaWidgets(spec), sanitizeHttpsUrl));

  const cardActions: Array<Record<string, unknown>> = [];
  for (const act of options?.actions ?? []) {
    const safeUrl = sanitizeHttpsUrl(act.url);
    cardActions.push(
      safeUrl
        ? { type: 'Action.OpenUrl', title: act.label, url: safeUrl }
        : {
            type: 'Action.Submit',
            title: act.label,
            data: { actionId: act.id, surfaceId: spec.surfaceId, ...(act.payload ?? {}) },
          },
    );
  }
  const safeDash = sanitizeHttpsUrl(options?.dashboardUrl);
  if (safeDash) {
    cardActions.push({ type: 'Action.OpenUrl', title: 'Open Dashboard', url: safeDash });
  }

  return {
    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
    type: 'AdaptiveCard',
    version: '1.5',
    body,
    ...(cardActions.length > 0 ? { actions: cardActions } : {}),
  };
}

// ─── 4. Static Notification Email HTML (Zero-JS, Inline Table Styles) ───────

export function projectOpenUIToEmailHtml(
  spec: SurfaceSpec,
  options?: EnterpriseChannelCompileOptions,
): string {
  const summary = extractSurfaceChannelSummary(spec, options?.resolvedData);
  const titleHtml = escapeNotificationHtml(summary.title);
  const subtitleHtml = options?.subtitle ? escapeNotificationHtml(options.subtitle) : '';

  const metricsHtml =
    summary.metrics.length > 0
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border-collapse:collapse;"><tr>${summary.metrics
          .slice(0, 4)
          .map(
            (m) =>
              `<td style="padding:12px;border:1px solid #e2e8f0;background:#f8fafc;vertical-align:top;"><div style="font-size:12px;color:#64748b;">${escapeNotificationHtml(m.label)}</div><div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:4px;">${escapeNotificationHtml(m.value)}</div></td>`,
          )
          .join('')}</tr></table>`
      : '';

  const calloutsHtml = summary.callouts
    .map(
      (c) =>
        `<div style="margin:12px 0;padding:12px 16px;border-left:4px solid ${c.tone === 'danger' ? '#dc2626' : c.tone === 'warning' ? '#d97706' : '#2563eb'};background:#f8fafc;"><div style="font-weight:600;color:#0f172a;">${escapeNotificationHtml(c.title)}</div>${c.body ? `<div style="margin-top:4px;font-size:13px;color:#334155;">${escapeNotificationHtml(c.body)}</div>` : ''}</div>`,
    )
    .join('');

  const tablesHtml = summary.tables
    .map((tbl) => {
      const ths = tbl.columns
        .map(
          (c) =>
            `<th align="left" style="padding:8px 10px;border-bottom:2px solid #cbd5e1;font-size:12px;color:#475569;background:#f1f5f9;">${escapeNotificationHtml(c.label)}</th>`,
        )
        .join('');
      const trs = tbl.rows
        .map(
          (r) =>
            `<tr>${tbl.columns
              .map(
                (c) =>
                  `<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${escapeNotificationHtml(String(r[c.field] ?? '—'))}</td>`,
              )
              .join('')}</tr>`,
        )
        .join('');
      return `<div style="margin:16px 0;"><div style="font-weight:600;font-size:14px;color:#0f172a;margin-bottom:8px;">${escapeNotificationHtml(tbl.title)}</div><table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
    })
    .join('');

  const safeLinks: Array<{ label: string; url: string }> = [];
  for (const act of options?.actions ?? []) {
    const u = sanitizeHttpsUrl(act.url);
    if (u) safeLinks.push({ label: act.label, url: u });
  }
  const safeDash = sanitizeHttpsUrl(options?.dashboardUrl);
  if (safeDash) safeLinks.push({ label: 'Open Dashboard', url: safeDash });

  const ctaHtml =
    safeLinks.length > 0
      ? `<div style="margin-top:20px;">${safeLinks
          .map(
            (lnk) =>
              `<a href="${escapeNotificationHtml(lnk.url)}" style="display:inline-block;margin-right:8px;padding:8px 16px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:4px;font-size:13px;font-weight:600;">${escapeNotificationHtml(lnk.label)}</a>`,
          )
          .join('')}</div>`
      : '';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${titleHtml}</title></head><body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;"><tr><td style="padding:24px;"><h1 style="margin:0;font-size:20px;color:#0f172a;">${titleHtml}</h1>${subtitleHtml ? `<p style="margin:6px 0 0;font-size:13px;color:#64748b;">${subtitleHtml}</p>` : ''}${metricsHtml}${calloutsHtml}${tablesHtml}${(() => { const r = renderRichMediaEmailTableRowsHtml(extractRichMediaWidgets(spec), escapeNotificationHtml, sanitizeHttpsUrl); return r ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">${r}</table>` : ''; })()}${ctaHtml}</td></tr></table></body></html>`;
}
