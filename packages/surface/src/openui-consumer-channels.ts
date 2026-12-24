/**
 * Horizon-17 `h17-8`: Consumer Chat Platform Compilers (`Discord` Components V2,
 * `Telegram` HTML + `inline_keyboard`, and `WhatsApp` Interactive Buttons/Lists).
 */

import type { EnterpriseChannelCompileOptions } from './openui-enterprise-channels.js';
import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import { parseOpenUIArbitraryProgram } from './openui-arbitrary-root.js';
import type { JsonObject, SurfaceCatalog, SurfacePolicy, SurfaceSpec, SurfaceWidget } from './types.js';

export interface ConsumerChannelActionSpec {
  readonly id: string;
  readonly label: string;
  readonly url?: string;
  readonly payload?: JsonObject;
  readonly primary?: boolean;
  readonly callbackPayload?: string;
}

export interface ConsumerChannelCompileOptions extends Omit<EnterpriseChannelCompileOptions, 'actions'> {
  readonly catalog?: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
  readonly actions?: readonly ConsumerChannelActionSpec[];
  readonly footerText?: string;
}

export interface DiscordComponentV2Node {
  readonly type: number;
  readonly [key: string]: unknown;
}

export interface DiscordComponentsV2Payload {
  readonly flags: 32768;
  readonly surfaceId: string;
  readonly updateMode: 'in_place';
  readonly components: readonly DiscordComponentV2Node[];
}

export interface TelegramInlineKeyboardButton {
  readonly text: string;
  readonly callback_data?: string | undefined;
  readonly url?: string | undefined;
}

export interface TelegramInteractiveMessagePayload {
  readonly surfaceId: string;
  readonly parse_mode: 'HTML';
  readonly text: string;
  readonly updateMode: 'in_place';
  readonly reply_markup?: {
    readonly inline_keyboard: readonly (readonly TelegramInlineKeyboardButton[])[];
  };
}

export interface WhatsAppInteractivePayload {
  readonly messaging_product: 'whatsapp';
  readonly type: 'interactive';
  readonly surfaceId: string;
  readonly updateMode: 'in_place';
  readonly interactive: {
    readonly type: 'button' | 'list';
    readonly header?: { readonly type: 'text'; readonly text: string };
    readonly body: { readonly text: string };
    readonly footer?: { readonly text: string };
    readonly action: Readonly<Record<string, unknown>>;
  };
}

const DEFAULT_POLICY: SurfacePolicy = { resources: {} };

function resolveConsumerSpec(
  input: string | SurfaceSpec,
  options: ConsumerChannelCompileOptions = {},
): SurfaceSpec {
  if (typeof input !== 'string') return input;
  const catalog = options.catalog ?? createRichSurfaceDefinitions();
  const policy = options.policy ?? DEFAULT_POLICY;
  const snap = parseOpenUIArbitraryProgram(input, { catalog, policy, final: true });
  if (!snap.spec) {
    throw new Error('OpenUI program did not produce a valid SurfaceSpec for consumer channel compilation');
  }
  return snap.spec;
}

function summarizeWidgetLines(widgets: readonly SurfaceWidget[]): {
  readonly markdownLines: readonly string[];
  readonly htmlLines: readonly string[];
  readonly mediaUrls: readonly string[];
  readonly derivedActions: readonly ConsumerChannelActionSpec[];
} {
  const markdownLines: string[] = [];
  const htmlLines: string[] = [];
  const mediaUrls: string[] = [];
  const derivedActions: ConsumerChannelActionSpec[] = [];

  for (const w of widgets) {
    const p = w.props;
    const title = String(p['label'] ?? p['title'] ?? w.id);
    if (w.type === 'metric' || w.type === 'stat-card' || w.type === 'kpi' || w.type === 'statistic' || w.type === 'kpi-card') {
      const val = String(p['value'] ?? '—');
      const trend = typeof p['trend'] === 'string' && p['trend'] ? ` (${p['trend']})` : '';
      markdownLines.push(`**${title}**: ${val}${trend}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(val)}${escapeNotificationHtml(trend)}`);
    } else if (w.type === 'callout' || w.type === 'alert-banner') {
      const body = String(p['body'] ?? p['message'] ?? p['description'] ?? '');
      markdownLines.push(`**${title}** — ${body}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(body)}`);
    } else if (w.type === 'code-block') {
      const code = String(p['code'] ?? '');
      const lang = typeof p['language'] === 'string' ? p['language'] : '';
      markdownLines.push(`\`\`\`${lang}\n${code}\n\`\`\``);
      htmlLines.push(`<pre><code>${escapeNotificationHtml(code)}</code></pre>`);
    } else if (w.type === 'markdown-block' || w.type === 'markdown') {
      const content = String(p['content'] ?? p['markdown'] ?? '');
      if (content) {
        markdownLines.push(content);
        htmlLines.push(escapeNotificationHtml(content));
      }
    } else if (w.type === 'carousel' || w.type === 'image-gallery') {
      const items = Array.isArray(p['items']) ? p['items'] : Array.isArray(p['images']) ? p['images'] : [];
      for (const item of items) {
        if (typeof item === 'string' && /^https?:\/\//iu.test(item)) {
          mediaUrls.push(item);
        } else if (item && typeof item === 'object') {
          const src = (item as Record<string, unknown>)['src'] ?? (item as Record<string, unknown>)['url'];
          if (typeof src === 'string' && /^https?:\/\//iu.test(src)) mediaUrls.push(src);
        }
      }
      markdownLines.push(`**${title}** (${items.length} items)`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> (${items.length} items)`);
    } else if (w.type === 'form') {
      markdownLines.push(`**Form**: ${title}`);
      htmlLines.push(`<b>Form</b>: ${escapeNotificationHtml(title)}`);
      derivedActions.push({
        id: `submit_${w.id}`,
        label: String(p['submitLabel'] ?? `Submit ${title}`).slice(0, 20),
      });
    } else if (w.type === 'description-list' || w.type === 'stat-group') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const pairs = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')}: ${String(it['value'] ?? '—')}`);
      markdownLines.push(`**${title}** — ${pairs.join(' | ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(pairs.join(' | '))}`);
    } else if (w.type === 'conversion-funnel') {
      const stages = Array.isArray(p['stages']) ? p['stages'] : [];
      const flow = stages
        .filter((st): st is Record<string, unknown> => Boolean(st && typeof st === 'object'))
        .map((st) => `${String(st['stage'] ?? '')} (${String(st['value'] ?? 0)})`);
      markdownLines.push(`**${title}**: ${flow.join(' -> ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(flow.join(' -> '))}`);
    } else if (w.type === 'progress-list') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const bars = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')}: ${String(it['value'] ?? 0)}${typeof it['unit'] === 'string' ? it['unit'] : '%'}`);
      markdownLines.push(`**${title}** — ${bars.join(', ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(bars.join(', '))}`);
    } else if (w.type === 'ranked-list') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const top = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 5)
        .map((it, i) => `#${i + 1} ${String(it['label'] ?? '')} (${String(it['formattedValue'] ?? it['value'] ?? 0)})`);
      markdownLines.push(`**${title}**: ${top.join(' · ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(top.join(' · '))}`);
    } else if (w.type === 'status-timeline') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const events = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${typeof it['time'] === 'string' ? `[${it['time']}] ` : ''}${String(it['title'] ?? '')}`);
      markdownLines.push(`**${title}** — ${events.join(' -> ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(events.join(' -> '))}`);
    } else if (w.type === 'tag-group') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const tags = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? ''));
      markdownLines.push(`**${title}**: ${tags.join(', ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(tags.join(', '))}`);
    } else if (w.type === 'checklist-card') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const checks = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${it['checked'] === true ? '[x]' : '[ ]'} ${String(it['label'] ?? '')}`);
      markdownLines.push(`**${title}** — ${checks.join(' · ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(checks.join(' · '))}`);
    } else if (w.type === 'empty-placeholder') {
      const desc = typeof p['description'] === 'string' && p['description'] ? ` — ${p['description']}` : '';
      markdownLines.push(`_${title}${desc}_`);
      htmlLines.push(`<i>${escapeNotificationHtml(title + desc)}</i>`);
    } else if (w.type === 'action-bar') {
      const acts = Array.isArray(p['actions']) ? p['actions'] : [];
      const labels = acts
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `[${String(it['label'] ?? '')}]`);
      const prefix = title ? `**${title}**: ` : '';
      markdownLines.push(`${prefix}${labels.join(' ')}`);
      htmlLines.push(`${title ? `<b>${escapeNotificationHtml(title)}</b>: ` : ''}${escapeNotificationHtml(labels.join(' '))}`);
    } else if (w.type === 'metric-diff') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const diffs = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')}: ${String(it['before'] ?? '')} -> ${String(it['after'] ?? '')}`);
      markdownLines.push(`**${title}** — ${diffs.join(' | ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(diffs.join(' | '))}`);
    } else if (w.type === 'step-tracker') {
      const steps = Array.isArray(p['steps']) ? p['steps'] : [];
      const stepLabels = steps
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it, idx) => `${idx + 1}. ${String(it['label'] ?? '')}`);
      markdownLines.push(`**${title}** — ${stepLabels.join(' -> ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(stepLabels.join(' -> '))}`);
    } else if (w.type === 'quote-callout') {
      const quote = typeof p['quote'] === 'string' ? p['quote'] : '';
      const author = typeof p['author'] === 'string' && p['author'] ? ` — ${p['author']}` : '';
      markdownLines.push(`> "${quote}"${author}`);
      htmlLines.push(`<i>"${escapeNotificationHtml(quote)}"${escapeNotificationHtml(author)}</i>`);
    } else if (w.type === 'search-box') {
      const lbl = typeof p['label'] === 'string' ? p['label'] : 'Search';
      markdownLines.push(`**${lbl}**: [${String(p['param'] ?? '')}]`);
      htmlLines.push(`<b>${escapeNotificationHtml(lbl)}</b>: [${escapeNotificationHtml(String(p['param'] ?? ''))}]`);
    } else if (w.type === 'toggle-card') {
      const lbl = typeof p['label'] === 'string' ? p['label'] : title;
      const on = p['defaultChecked'] === true ? 'ON' : 'OFF';
      markdownLines.push(`**${lbl}**: ${on}`);
      htmlLines.push(`<b>${escapeNotificationHtml(lbl)}</b>: ${on}`);
    } else if (w.type === 'code-diff') {
      markdownLines.push(`**${title}** (Code Diff)`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> (Code Diff)`);
    } else if (w.type === 'tree-outline') {
      const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
      const labels = nodes
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? ''));
      markdownLines.push(`**${title}** — ${labels.join(', ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(labels.join(', '))}`);
    } else if (w.type === 'range-filter') {
      const unit = typeof p['unit'] === 'string' ? p['unit'] : '';
      const defVal = typeof p['defaultValue'] === 'number' ? `${p['defaultValue']}${unit}` : `${p['min'] ?? 0}${unit}`;
      markdownLines.push(`**${title}**: ${defVal}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(defVal)}`);
    } else if (w.type === 'key-value-grid') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const pairs = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['key'] ?? '')}: ${String(it['value'] ?? '—')}`);
      markdownLines.push(`**${title}** — ${pairs.join(' | ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(pairs.join(' | '))}`);
    } else if (w.type === 'status-matrix') {
      const rows = Array.isArray(p['rows']) ? p['rows'] : [];
      const rowSummaries = rows
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => {
          const cells = Array.isArray(it['cells']) ? it['cells'] : [];
          const texts = cells
            .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
            .map((c) => String(c['text'] ?? ''));
          return `${String(it['label'] ?? '')} [${texts.join('/')}]`;
        });
      markdownLines.push(`**${title}** — ${rowSummaries.join(' · ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(rowSummaries.join(' · '))}`);
    } else if (w.type === 'command-snippet') {
      const cmd = typeof p['command'] === 'string' ? p['command'] : '';
      markdownLines.push(`**${title}**: \`${cmd}\``);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: <code>${escapeNotificationHtml(cmd)}</code>`);
    } else if (w.type === 'select-filter') {
      const opts = Array.isArray(p['options']) ? p['options'] : [];
      const labels = opts
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? it['value'] ?? ''));
      markdownLines.push(`**${title}**: [${labels.join(' | ')}]`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: [${escapeNotificationHtml(labels.join(' | '))}]`);
    } else if (w.type === 'log-stream') {
      const entries = Array.isArray(p['entries']) ? p['entries'] : [];
      const lines = entries
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 4)
        .map((it) => `[${String(it['level'] ?? 'info').toUpperCase()}] ${String(it['message'] ?? '')}`);
      markdownLines.push(`**${title}** — ${lines.join(' · ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(lines.join(' · '))}`);
    } else if (w.type === 'score-gauge') {
      const val = typeof p['value'] === 'number' ? p['value'] : 0;
      const unit = typeof p['unit'] === 'string' ? p['unit'] : '';
      const targetStr = typeof p['target'] === 'number' ? ` (target ${p['target']}${unit})` : '';
      markdownLines.push(`**${title}**: ${val}${unit}${targetStr}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(`${val}${unit}${targetStr}`)}`);
    } else if (w.type === 'property-card') {
      const fields = Array.isArray(p['fields']) ? p['fields'] : [];
      const pairs = fields
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')}: ${String(it['value'] ?? '—')}`);
      markdownLines.push(`**${title}** — ${pairs.join(' | ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(pairs.join(' | '))}`);
    } else if (w.type === 'multi-select-filter') {
      const opts = Array.isArray(p['options']) ? p['options'] : [];
      const labels = opts
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? it['value'] ?? ''));
      markdownLines.push(`**${title}** (Multi): [${labels.join(' | ')}]`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> (Multi): [${escapeNotificationHtml(labels.join(' | '))}]`);
    } else if (w.type === 'approval-gate') {
      const risk = typeof p['riskLevel'] === 'string' ? p['riskLevel'].toUpperCase() : 'MEDIUM';
      const summary = typeof p['summary'] === 'string' && p['summary'] ? ` — ${p['summary']}` : '';
      markdownLines.push(`**[${risk}] ${title}**${summary}`);
      htmlLines.push(`<b>[${escapeNotificationHtml(risk)}] ${escapeNotificationHtml(title)}</b>${escapeNotificationHtml(summary)}`);
      derivedActions.push(
        { id: `approve_${w.id}`, label: String(p['approveLabel'] ?? 'Approve').slice(0, 20), primary: true },
        { id: `reject_${w.id}`, label: String(p['rejectLabel'] ?? 'Reject').slice(0, 20) },
      );
    } else if (w.type === 'slo-burn-card') {
      const target = typeof p['sloTargetPercent'] === 'number' ? `${p['sloTargetPercent']}%` : '99.9%';
      const budget = typeof p['budgetRemainingPercent'] === 'number' ? `${p['budgetRemainingPercent']}%` : '100%';
      const b1 = typeof p['burnRate1h'] === 'number' ? `${p['burnRate1h']}x` : '0x';
      markdownLines.push(`**${title}** — SLO ${target} · Budget ${budget} · 1h Burn ${b1}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — SLO ${escapeNotificationHtml(target)} · Budget ${escapeNotificationHtml(budget)} · 1h Burn ${escapeNotificationHtml(b1)}`);
    } else if (w.type === 'runbook-step-list') {
      const steps = Array.isArray(p['steps']) ? p['steps'] : [];
      const items = steps
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it, idx) => `${idx + 1}. [${String(it['status'] ?? 'pending')}] ${String(it['title'] ?? '')}`);
      markdownLines.push(`**${title}** — ${items.join(' · ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(items.join(' · '))}`);
    } else if (w.type === 'quota-usage-card') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const meters = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')}: ${String(it['used'] ?? 0)}/${String(it['limit'] ?? 0)}${typeof it['unit'] === 'string' && it['unit'] ? ` ${it['unit']}` : ''}`);
      markdownLines.push(`**${title}** — ${meters.join(' | ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(meters.join(' | '))}`);
    } else if (w.type === 'trace-span-waterfall') {
      const spans = Array.isArray(p['spans']) ? p['spans'] : [];
      const summarySpans = spans
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 4)
        .map((it) => `${String(it['name'] ?? '')} (${String(it['durationMs'] ?? 0)}ms)`);
      markdownLines.push(`**${title}** — ${summarySpans.join(' -> ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(summarySpans.join(' -> '))}`);
    } else if (w.type === 'decision-matrix-card') {
      const opts = Array.isArray(p['options']) ? p['options'] : [];
      const names = opts
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? ''));
      markdownLines.push(`**${title}** — Options: ${names.join(' vs ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — Options: ${escapeNotificationHtml(names.join(' vs '))}`);
    } else if (w.type === 'date-preset-bar') {
      const presets = Array.isArray(p['presets']) ? p['presets'] : [];
      const labels = presets
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? it['value'] ?? ''));
      markdownLines.push(`**${title}**: [${labels.join(' | ')}]`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: [${escapeNotificationHtml(labels.join(' | '))}]`);
    } else if (w.type === 'filter-chip-bar') {
      const chips = Array.isArray(p['chips']) ? p['chips'] : [];
      const labels = chips
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? ''));
      markdownLines.push(`**${title}**: ${labels.join(' · ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(labels.join(' · '))}`);
    } else if (w.type === 'cohort-heatmap-card') {
      const rows = Array.isArray(p['rows']) ? p['rows'] : [];
      const unit = typeof p['unit'] === 'string' ? p['unit'] : '';
      const rowSummaries = rows
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')} [${(Array.isArray(it['values']) ? it['values'] : []).map((v) => `${String(v)}${unit}`).join('/')}]`);
      markdownLines.push(`**${title}** — ${rowSummaries.join(' · ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(rowSummaries.join(' · '))}`);
    } else if (w.type === 'dependency-graph-card') {
      const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
      const nodeSummaries = nodes
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')} (${String(it['status'] ?? 'healthy')})`);
      markdownLines.push(`**${title}** — ${nodeSummaries.join(' -> ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(nodeSummaries.join(' -> '))}`);
    } else if (w.type === 'anomaly-alert-card') {
      const metric = typeof p['metric'] === 'string' ? p['metric'] : '';
      const unit = typeof p['unit'] === 'string' ? p['unit'] : '';
      markdownLines.push(`**${title}** (${metric}): ${String(p['observed'] ?? 0)}${unit} vs expected ${String(p['expected'] ?? 0)}${unit}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> (${escapeNotificationHtml(metric)}): ${escapeNotificationHtml(`${p['observed'] ?? 0}${unit} vs expected ${p['expected'] ?? 0}${unit}`)}`);
    } else if (w.type === 'check-card-group') {
      const opts = Array.isArray(p['options']) ? p['options'] : [];
      const labels = opts
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['title'] ?? it['value'] ?? '')}${it['metric'] ? ` (${String(it['metric'])})` : ''}`);
      markdownLines.push(`**${title}**: [${labels.join(' | ')}]`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: [${escapeNotificationHtml(labels.join(' | '))}]`);
    } else if (w.type === 'pivot-cross-tab') {
      const rows = Array.isArray(p['rows']) ? p['rows'] : [];
      const unit = typeof p['unit'] === 'string' ? p['unit'] : '';
      const rowSummaries = rows
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')} [${(Array.isArray(it['values']) ? it['values'] : []).map((v) => `${String(v)}${unit}`).join('/')}]`);
      markdownLines.push(`**${title}** — ${rowSummaries.join(' · ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(rowSummaries.join(' · '))}`);
    } else if (w.type === 'cascader-path-bar') {
      const path = Array.isArray(p['path']) ? p['path'] : [];
      const crumbs = path
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? it['key'] ?? ''))
        .join(' / ');
      markdownLines.push(`**${title}**: ${crumbs}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(crumbs)}`);
    } else if (w.type === 'sla-countdown-card') {
      const rem = typeof p['remainingMinutes'] === 'number' ? p['remainingMinutes'] : 0;
      const budget = typeof p['budgetMinutes'] === 'number' ? p['budgetMinutes'] : 60;
      markdownLines.push(`**${title}**: ${rem}m remaining of ${budget}m SLA`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(`${rem}m remaining of ${budget}m SLA`)}`);
    } else if (w.type === 'gantt-milestone-track') {
      const tasks = Array.isArray(p['tasks']) ? p['tasks'] : [];
      const summaries = tasks
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')} (${String(it['status'] ?? 'on-track')})`);
      markdownLines.push(`**${title}** — ${summaries.join(' -> ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(summaries.join(' -> '))}`);
    } else if (w.type === 'transfer-bucket-card') {
      const keys = Array.isArray(p['defaultTargetKeys']) ? p['defaultTargetKeys'] : [];
      const items = Array.isArray(p['items']) ? p['items'] : [];
      markdownLines.push(`**${title}**: ${keys.length}/${items.length} assigned`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(`${keys.length}/${items.length} assigned`)}`);
    } else if (w.type === 'diff-stat-summary') {
      const files = Array.isArray(p['files']) ? p['files'] : [];
      let adds = 0;
      let dels = 0;
      for (const f of files) {
        if (f && typeof f === 'object') {
          const rec = f as Record<string, unknown>;
          adds += typeof rec['additions'] === 'number' ? rec['additions'] : 0;
          dels += typeof rec['deletions'] === 'number' ? rec['deletions'] : 0;
        }
      }
      markdownLines.push(`**${title}**: ${files.length} files (+${adds} / -${dels})`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(`${files.length} files (+${adds} / -${dels})`)}`);
    } else if (w.type === 'permission-matrix-card') {
      const rows = Array.isArray(p['rows']) ? p['rows'] : [];
      const roles = rows
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['roleLabel'] ?? it['roleId'] ?? ''));
      markdownLines.push(`**${title}** — Roles: ${roles.join(', ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — Roles: ${escapeNotificationHtml(roles.join(', '))}`);
    } else if (w.type === 'breadcrumb-bar') {
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const crumbs = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? it['key'] ?? ''))
        .join(' / ');
      markdownLines.push(`**${title || 'Path'}**: ${crumbs}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title || 'Path')}</b>: ${escapeNotificationHtml(crumbs)}`);
    } else if (w.type === 'schema-field-table') {
      const fields = Array.isArray(p['fields']) ? p['fields'] : [];
      const cols = fields
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 6)
        .map((it) => `${String(it['name'] ?? '')}:${String(it['type'] ?? '')}`);
      markdownLines.push(`**${title}** — ${cols.join(', ')}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(cols.join(', '))}`);
    } else if (w.type === 'release-rollout-card') {
      const ver = typeof p['version'] === 'string' ? p['version'] : '';
      const waves = Array.isArray(p['waves']) ? p['waves'] : [];
      const waveText = waves
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')} ${String(it['weightPercent'] ?? 0)}% (${String(it['status'] ?? 'pending')})`)
        .join(' -> ');
      markdownLines.push(`**${title}** (${ver}) — ${waveText}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> (${escapeNotificationHtml(ver)}) — ${escapeNotificationHtml(waveText)}`);
    } else if (w.type === 'cost-breakdown-card') {
      const cur = typeof p['currency'] === 'string' ? p['currency'] : '$';
      const items = Array.isArray(p['items']) ? p['items'] : [];
      const parts = items
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? '')}: ${cur}${String(it['amount'] ?? 0)}`)
        .join(' | ');
      markdownLines.push(`**${title}** — ${parts}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`);
    } else if (w.type === 'timeline-feed') {
      const events = Array.isArray(p['events']) ? p['events'] : [];
      const parts = events
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 4)
        .map((it) => `[${String(it['timestamp'] ?? '')}] ${String(it['actor'] ?? 'system')}: ${String(it['title'] ?? it['action'] ?? '')}`)
        .join(' · ');
      markdownLines.push(`**${title}** — ${parts}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`);
    } else if (w.type === 'audit-diff-card') {
      const changes = Array.isArray(p['changes']) ? p['changes'] : [];
      const parts = changes
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 5)
        .map((it) => `${String(it['field'] ?? '')}: ${String(it['before'] ?? '—')} -> ${String(it['after'] ?? '—')}`)
        .join(' | ');
      markdownLines.push(`**${title}** — ${parts}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`);
    } else if (w.type === 'rate-limit-gauge') {
      const used = typeof p['used'] === 'number' ? p['used'] : 0;
      const limit = typeof p['limit'] === 'number' ? p['limit'] : 100;
      const unit = typeof p['unit'] === 'string' && p['unit'] ? ` ${p['unit']}` : '';
      const reset = typeof p['resetSeconds'] === 'number' ? ` (reset ${p['resetSeconds']}s)` : '';
      markdownLines.push(`**${title}**: ${used}/${limit}${unit}${reset}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: ${escapeNotificationHtml(`${used}/${limit}${unit}${reset}`)}`);
    } else if (w.type === 'environment-matrix') {
      const rows = Array.isArray(p['rows']) ? p['rows'] : Array.isArray(p['services']) ? p['services'] : [];
      const parts = rows
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => {
          const cells = Array.isArray(it['cells']) ? it['cells'] : [];
          const vers = cells
            .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
            .map((c) => String(c['version'] ?? ''))
            .join('/');
          return `${String(it['serviceLabel'] ?? it['service'] ?? it['serviceId'] ?? '')} [${vers}]`;
        })
        .join(' · ');
      markdownLines.push(`**${title}** — ${parts}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`);
    } else if (w.type === 'kanban-swimlane') {
      const lanes = Array.isArray(p['lanes']) ? p['lanes'] : [];
      const parts = lanes
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => `${String(it['label'] ?? it['id'] ?? '')} (${Array.isArray(it['cards']) ? it['cards'].length : 0})`)
        .join(' · ');
      markdownLines.push(`**${title}** — ${parts}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`);
    } else if (w.type === 'incident-postmortem-card') {
      const inc = typeof p['incidentId'] === 'string' ? p['incidentId'] : 'INC';
      const sev = typeof p['severity'] === 'string' ? p['severity'].toUpperCase() : 'SEV';
      const rc = typeof p['rootCause'] === 'string' ? p['rootCause'] : '';
      markdownLines.push(`**[${sev}] ${inc} ${title}** — ${rc}`);
      htmlLines.push(`<b>[${escapeNotificationHtml(sev)}] ${escapeNotificationHtml(inc)} ${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(rc)}`);
    } else if (w.type === 'feature-flag-table') {
      const flags = Array.isArray(p['flags']) ? p['flags'] : [];
      const parts = flags
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 5)
        .map((it) => `${String(it['key'] ?? '')}=${it['enabled'] === true ? `${String(it['rolloutPercent'] ?? 100)}%` : 'OFF'}`)
        .join(' | ');
      markdownLines.push(`**${title}** — ${parts}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`);
    } else if (w.type === 'api-endpoint-catalog') {
      const endpoints = Array.isArray(p['endpoints']) ? p['endpoints'] : [];
      const parts = endpoints
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 5)
        .map((it) => `${String(it['method'] ?? 'GET')} ${String(it['path'] ?? '/')}`)
        .join(' · ');
      markdownLines.push(`**${title}** — ${parts}`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`);
    } else if (w.type === 'segmented-filter' || w.type === 'filter-pills') {
      const opts = Array.isArray(p['options']) ? p['options'] : [];
      const labels = opts
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => String(it['label'] ?? it['value'] ?? ''));
      markdownLines.push(`**${title}**: [${labels.join(' | ')}]`);
      htmlLines.push(`<b>${escapeNotificationHtml(title)}</b>: [${escapeNotificationHtml(labels.join(' | '))}]`);
    } else {
      markdownLines.push(`• **${title}** (${w.type})`);
      htmlLines.push(`• <b>${escapeNotificationHtml(title)}</b> (${escapeNotificationHtml(w.type)})`);
    }
  }

  return { markdownLines, htmlLines, mediaUrls, derivedActions };
}

function collectEffectiveActions(
  spec: SurfaceSpec,
  derivedActions: readonly ConsumerChannelActionSpec[],
  options: ConsumerChannelCompileOptions,
): readonly ConsumerChannelActionSpec[] {
  const list: ConsumerChannelActionSpec[] = [...(options.actions ?? []), ...derivedActions];
  if (options.dashboardUrl) {
    list.push({
      id: 'open_dashboard',
      label: 'Open Dashboard',
      url: options.dashboardUrl,
    });
  }
  if (list.length === 0) {
    list.push({
      id: `refresh_${spec.surfaceId}`,
      label: 'Refresh',
    });
  }
  return list;
}

function clampUtf8Bytes(input: string, maxBytes: number): string {
  const encoder = new TextEncoder();
  if (encoder.encode(input).byteLength <= maxBytes) return input;
  let out = '';
  for (const ch of input) {
    if (encoder.encode(out + ch).byteLength > maxBytes) break;
    out += ch;
  }
  return out;
}

function buildCompactCallbackToken(surfaceId: string, action: ConsumerChannelActionSpec, maxBytes: number): string {
  if (action.callbackPayload && new TextEncoder().encode(action.callbackPayload).byteLength <= maxBytes) {
    return action.callbackPayload;
  }
  const jsonCandidate = JSON.stringify({ surfaceId, actionId: action.id });
  if (new TextEncoder().encode(jsonCandidate).byteLength <= maxBytes) {
    return jsonCandidate;
  }
  return clampUtf8Bytes(`oui:${surfaceId}:${action.id}`, maxBytes);
}

/**
 * Compiles an OpenUI program or `SurfaceSpec` into a Discord Components V2 interactive message
 * (`IS_COMPONENTS_V2 = 32768`, Container `17`, Text Display `10`, Media Gallery `12`, Action Row `1`).
 */
export function compileSurfaceToDiscordComponentsV2(
  input: string | SurfaceSpec,
  options: ConsumerChannelCompileOptions = {},
): DiscordComponentsV2Payload {
  const spec = resolveConsumerSpec(input, options);
  const summary = summarizeWidgetLines(spec.widgets);
  const actions = collectEffectiveActions(spec, summary.derivedActions, options);

  const innerComponents: DiscordComponentV2Node[] = [
    {
      type: 10,
      content: `## ${spec.title}${options.subtitle ? `\n_${options.subtitle}_` : ''}`,
    },
  ];

  if (summary.markdownLines.length > 0) {
    innerComponents.push(
      { type: 14, divider: true, spacing: 1 },
      { type: 10, content: summary.markdownLines.join('\n').slice(0, 3800) },
    );
  }

  if (summary.mediaUrls.length > 0) {
    innerComponents.push({
      type: 12,
      items: summary.mediaUrls.slice(0, 10).map((url) => ({ media: { url } })),
    });
  }

  const buttons = actions.slice(0, 5).map((act) =>
    act.url
      ? {
          type: 2,
          style: 5,
          label: act.label.slice(0, 80),
          url: act.url,
        }
      : {
          type: 2,
          style: 1,
          label: act.label.slice(0, 80),
          custom_id: buildCompactCallbackToken(spec.surfaceId, act, 100),
        },
  );

  if (buttons.length > 0) {
    innerComponents.push({
      type: 1,
      components: buttons,
    });
  }

  return {
    flags: 32768,
    surfaceId: spec.surfaceId,
    updateMode: 'in_place',
    components: [
      {
        type: 17,
        components: innerComponents,
      },
    ],
  };
}

/**
 * Compiles an OpenUI program or `SurfaceSpec` into a Telegram Bot HTML message with
 * `inline_keyboard` action rows (strictly enforcing Telegram's `<= 64` byte `callback_data` cap).
 */
export function compileSurfaceToTelegramMessage(
  input: string | SurfaceSpec,
  options: ConsumerChannelCompileOptions = {},
): TelegramInteractiveMessagePayload {
  const spec = resolveConsumerSpec(input, options);
  const summary = summarizeWidgetLines(spec.widgets);
  const actions = collectEffectiveActions(spec, summary.derivedActions, options);

  const headerHtml = `<b>${escapeNotificationHtml(spec.title)}</b>${
    options.subtitle ? `\n<i>${escapeNotificationHtml(options.subtitle)}</i>` : ''
  }`;
  const bodyHtml = summary.htmlLines.join('\n');
  const fullHtml = [headerHtml, bodyHtml, options.footerText ? `<i>${escapeNotificationHtml(options.footerText)}</i>` : '']
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 4096);

  const rows: TelegramInlineKeyboardButton[][] = [];
  let currentRow: TelegramInlineKeyboardButton[] = [];
  for (const act of actions.slice(0, 8)) {
    const btn: TelegramInlineKeyboardButton = act.url
      ? { text: act.label.slice(0, 64), url: act.url }
      : { text: act.label.slice(0, 64), callback_data: buildCompactCallbackToken(spec.surfaceId, act, 64) };
    currentRow.push(btn);
    if (currentRow.length >= 2) {
      rows.push(currentRow);
      currentRow = [];
    }
  }
  if (currentRow.length > 0) rows.push(currentRow);

  return {
    surfaceId: spec.surfaceId,
    parse_mode: 'HTML',
    text: fullHtml,
    updateMode: 'in_place',
    ...(rows.length > 0 ? { reply_markup: { inline_keyboard: rows } } : {}),
  };
}

/**
 * Compiles an OpenUI program or `SurfaceSpec` into a WhatsApp Cloud API `interactive` message
 * (`type: 'button'` when `<= 3` reply actions, automatically switching to `type: 'list'` when `> 3`).
 */
export function compileSurfaceToWhatsAppInteractive(
  input: string | SurfaceSpec,
  options: ConsumerChannelCompileOptions = {},
): WhatsAppInteractivePayload {
  const spec = resolveConsumerSpec(input, options);
  const summary = summarizeWidgetLines(spec.widgets);
  const replyActions = collectEffectiveActions(spec, summary.derivedActions, options).filter((a) => !a.url);
  const effectiveActions =
    replyActions.length > 0
      ? replyActions
      : [{ id: `refresh_${spec.surfaceId}`, label: 'Refresh' }];

  const bodyText = (summary.markdownLines.join('\n').replace(/`/gu, '') || spec.title).slice(0, 1024);
  const useButtonMode = effectiveActions.length <= 3;

  const actionPayload: Record<string, unknown> = useButtonMode
    ? {
        buttons: effectiveActions.map((act) => ({
          type: 'reply',
          reply: {
            id: buildCompactCallbackToken(spec.surfaceId, act, 256),
            title: act.label.slice(0, 20),
          },
        })),
      }
    : {
        button: 'Actions',
        sections: [
          {
            title: spec.title.slice(0, 24),
            rows: effectiveActions.slice(0, 10).map((act) => ({
              id: buildCompactCallbackToken(spec.surfaceId, act, 200),
              title: act.label.slice(0, 24),
            })),
          },
        ],
      };

  return {
    messaging_product: 'whatsapp',
    type: 'interactive',
    surfaceId: spec.surfaceId,
    updateMode: 'in_place',
    interactive: {
      type: useButtonMode ? 'button' : 'list',
      header: { type: 'text', text: spec.title.slice(0, 60) },
      body: { text: bodyText },
      ...(options.footerText || options.subtitle
        ? { footer: { text: (options.footerText ?? options.subtitle ?? '').slice(0, 60) } }
        : {}),
      action: actionPayload,
    },
  };
}
