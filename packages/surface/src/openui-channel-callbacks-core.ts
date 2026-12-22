/** Horizon-13: IM card callback payload parsing and platform patch card compilation helpers. */

import { createOpenUIActionInvocation, type OpenUIActionInvocation, type OpenUIActionTag } from './openui-compact.js';
import {
  projectOpenUIToFeishuCardV2,
  projectOpenUIToSlackBlockKit,
  projectOpenUIToTeamsAdaptiveCard,
  type EnterpriseChannelCompileOptions,
} from './openui-enterprise-channels.js';
import type { OpenUIChannelPlatform } from './openui-channel-callbacks.js';
import type { JsonObject, JsonValue, SurfaceSpec } from './types.js';

function normalizePlatform(raw: unknown): OpenUIChannelPlatform | null {
  if (typeof raw !== 'string') return null;
  const v = raw.trim().toLowerCase();
  if (v === 'lark' || v === 'feishu' || v === 'feishu-card') return 'lark';
  if (v === 'dingtalk' || v === 'ding' || v === 'dingding') return 'dingtalk';
  if (v === 'wecom' || v === 'wework' || v === 'wxwork' || v === 'qywx') return 'wecom';
  if (v === 'slack') return 'slack';
  if (v === 'teams' || v === 'msteams') return 'teams';
  return null;
}

function detectPlatformFromPayload(payload: unknown): OpenUIChannelPlatform {
  if (!payload || typeof payload !== 'object') return 'lark';
  const rec = payload as Record<string, unknown>;
  if (rec['type'] === 'block_actions' || Array.isArray(rec['actions'])) return 'slack';
  if (rec['type'] === 'invoke' || rec['channelId'] || rec['adaptiveCard'] || rec['msTeams']) return 'teams';
  if (rec['schema'] === '2.0' || rec['header'] || rec['open_message_id'] || rec['open_id']) return 'lark';
  if (rec['msgtype'] === 'template_card' || rec['template_card'] || rec['EventKey'] || rec['ToUserName']) return 'wecom';
  if (rec['msgtype'] === 'actionCard' || rec['card_type'] === 'actionCard' || rec['dingtalk']) return 'dingtalk';
  if (rec['actions'] && typeof rec['actions'] === 'object') return 'slack';
  return 'lark';
}

function isActionInvocation(value: unknown): value is OpenUIActionInvocation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return typeof rec['action'] === 'string' && Array.isArray(rec['args']);
}

function toInvocation(value: unknown): OpenUIActionInvocation | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const rec = value as Record<string, unknown>;
  if (rec['__openuiAction'] === true && typeof rec['action'] === 'string' && Array.isArray(rec['args'])) {
    return createOpenUIActionInvocation(rec['action'] as OpenUIActionTag, rec['args'] as JsonValue[]);
  }
  if (typeof rec['action'] === 'string' && Array.isArray(rec['args'])) {
    return createOpenUIActionInvocation(rec['action'] as OpenUIActionTag, rec['args'] as JsonValue[]);
  }
  return null;
}

function parseJsonMaybe(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
  try { return JSON.parse(trimmed) as unknown; } catch { return value; }
}

function findStepsDeep(value: unknown, depth = 0): readonly OpenUIActionInvocation[] | null {
  if (depth > 8 || !value || typeof value !== 'object') return null;
  const parsed = parseJsonMaybe(value);
  if (parsed !== value) return findStepsDeep(parsed, depth + 1);
  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = findStepsDeep(item, depth + 1);
      if (nested) return nested;
    }
    return null;
  }
  const rec = value as Record<string, unknown>;
  const seq = rec['__openuiActionSequence'];
  const rawSteps = Array.isArray(seq)
    ? seq
    : seq && typeof seq === 'object' && Array.isArray((seq as Record<string, unknown>)['steps'])
      ? (seq as Record<string, unknown>)['steps']
      : Array.isArray(rec['steps'])
        ? rec['steps']
        : Array.isArray(rec['actions']) && rec['actions'].every((a) => isActionInvocation(a) || toInvocation(a))
          ? rec['actions']
          : null;
  if (Array.isArray(rawSteps)) {
    const normalized = rawSteps.map((s) => toInvocation(s) ?? buildInvocationFromRecord(s)).filter((s): s is OpenUIActionInvocation => s !== null);
    if (normalized.length > 0) return normalized;
  }
  for (const key of ['action', 'value', 'callback', 'event', 'data', 'content', 'detail', 'params', 'formData']) {
    if (Object.hasOwn(rec, key)) {
      const nested = findStepsDeep(rec[key], depth + 1);
      if (nested) return nested;
    }
  }
  return null;
}

function buildInvocationFromRecord(raw: unknown): OpenUIActionInvocation | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const prompt = typeof rec['prompt'] === 'string' && rec['prompt'].trim() ? rec['prompt'].trim() : null;
  const actionRaw = typeof rec['action'] === 'string' ? rec['action'].trim() : '';
  const explicit = toInvocation(raw);
  if (explicit) return explicit;
  if (actionRaw.startsWith('@')) {
    const args = Array.isArray(rec['args']) ? rec['args'] as JsonValue[] : prompt ? [prompt] : [];
    return createOpenUIActionInvocation(actionRaw as OpenUIActionTag, args);
  }
  if (prompt && (rec['type'] === 'continue_conversation' || actionRaw === 'continue_conversation' || rec['continue_conversation'] === true)) {
    const ctx = rec['context'] ?? rec['formValues'] ?? rec['data'];
    const args: JsonValue[] = [prompt];
    if (ctx && typeof ctx === 'object' && !Array.isArray(ctx)) args.push(ctx as JsonValue);
    return createOpenUIActionInvocation('@ToAssistant', args);
  }
  if (prompt && actionRaw !== '') {
    return createOpenUIActionInvocation('@ToAssistant', [prompt]);
  }
  const paramName = typeof rec['param'] === 'string' ? rec['param'] : typeof rec['paramName'] === 'string' ? rec['paramName'] : null;
  if (paramName && Object.hasOwn(rec, 'value') && (rec['value'] === null || ['string', 'number', 'boolean'].includes(typeof rec['value']))) {
    return createOpenUIActionInvocation('@Set', [`$${paramName.replace(/^\$/u, '')}`, rec['value'] as JsonValue]);
  }
  const actionId = typeof rec['actionId'] === 'string' ? rec['actionId'].trim()
    : typeof rec['action_id'] === 'string' ? rec['action_id'].trim()
      : typeof rec['EventKey'] === 'string' ? rec['EventKey'].trim()
        : typeof rec['eventKey'] === 'string' ? rec['eventKey'].trim()
          : typeof rec['key'] === 'string' ? rec['key'].trim()
            : '';
  if (actionId) {
    const payload: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(rec)) {
      if (k === 'actionId' || k === 'action_id' || k === 'EventKey' || k === 'eventKey' || k === 'key') continue;
      if (v === undefined) continue;
      if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        payload[k] = v;
      } else {
        try { payload[k] = JSON.parse(JSON.stringify(v)) as JsonValue; } catch { /* skip non-JSON */ }
      }
    }
    return createOpenUIActionInvocation('@Run', [actionId, payload as JsonObject]);
  }
  return null;
}

function extractInvocations(payload: unknown): readonly OpenUIActionInvocation[] {
  const steps = findStepsDeep(payload);
  if (steps && steps.length > 0) return steps;
  // Slack: actions[0].value or action.value; Teams: value object; Lark: action.value / event.action
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const rec = payload as Record<string, unknown>;
    const candidates: unknown[] = [
      rec['steps'],
      rec['action'],
      rec['event'],
      rec['callback'],
      rec['value'],
      rec['data'],
    ];
    if (Array.isArray(rec['actions'])) {
      for (const a of rec['actions']) {
        if (a && typeof a === 'object') {
          const ar = a as Record<string, unknown>;
          candidates.push(ar['value'], ar);
        }
      }
    }
    for (const cand of candidates) {
      const parsed = parseJsonMaybe(cand);
      const single = toInvocation(parsed) ?? buildInvocationFromRecord(parsed);
      if (single) return [single];
      if (Array.isArray(parsed)) {
        const list = parsed.map((s) => toInvocation(s) ?? buildInvocationFromRecord(s)).filter((s): s is OpenUIActionInvocation => s !== null);
        if (list.length > 0) return list;
      }
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const nested = findStepsDeep(parsed);
        if (nested && nested.length > 0) return nested;
        const recInv = buildInvocationFromRecord(parsed);
        if (recInv) return [recInv];
      }
    }
  }
  return [];
}

function extractSurfaceId(payload: unknown, fallback?: string): string {
  if (fallback) return fallback;
  const stack: unknown[] = [payload];
  let guard = 0;
  while (stack.length > 0 && guard < 64) {
    guard += 1;
    const cur = parseJsonMaybe(stack.pop());
    if (!cur || typeof cur !== 'object') continue;
    if (Array.isArray(cur)) { stack.push(...cur); continue; }
    const rec = cur as Record<string, unknown>;
    if (typeof rec['surfaceId'] === 'string' && rec['surfaceId'].trim()) return rec['surfaceId'].trim();
    if (typeof rec['surface_id'] === 'string' && rec['surface_id'].trim()) return rec['surface_id'].trim();
    for (const v of Object.values(rec)) stack.push(v);
  }
  return 'surface_card';
}

function buildDingTalkCard(spec: SurfaceSpec, options: EnterpriseChannelCompileOptions = {}): Record<string, unknown> {
  const lines: string[] = [];
  for (const w of spec.widgets) {
    const p = w.props;
    if (w.type === 'metric' || w.type === 'stat-card' || w.type === 'kpi') {
      lines.push(`### ${String(p['label'] ?? p['title'] ?? w.id)}\n${String(p['value'] ?? '—')}`);
    } else if (w.type === 'callout' || w.type === 'alert-banner') {
      lines.push(`**${String(p['title'] ?? w.id)}**\n${String(p['body'] ?? p['message'] ?? '')}`);
    } else if (typeof p['title'] === 'string') {
      lines.push(`**${p['title']}**`);
    }
  }
  return {
    msgtype: 'actionCard',
    card_type: 'actionCard',
    updateMode: 'in_place',
    actionCard: {
      title: spec.title,
      text: lines.join('\n\n') || spec.title,
      ...(options.subtitle ? { subtitle: options.subtitle } : {}),
      btnOrientation: '0',
      ...(options.dashboardUrl ? { singleTitle: 'Open Dashboard', singleURL: options.dashboardUrl } : {}),
    },
  };
}

function buildWeComTemplateCard(spec: SurfaceSpec, options: EnterpriseChannelCompileOptions = {}): Record<string, unknown> {
  const summaryLines: string[] = [];
  const kv: Array<{ keyname: string; value: string }> = [];
  for (const w of spec.widgets) {
    const p = w.props;
    if (w.type === 'metric' || w.type === 'stat-card' || w.type === 'kpi') {
      kv.push({ keyname: String(p['label'] ?? p['title'] ?? w.id), value: String(p['value'] ?? '—') });
    } else if (w.type === 'callout' || w.type === 'alert-banner') {
      summaryLines.push(`${String(p['title'] ?? w.id)}: ${String(p['body'] ?? p['message'] ?? '')}`);
    }
  }
  return {
    msgtype: 'template_card',
    updateMode: 'in_place',
    template_card: {
      card_type: kv.length > 0 ? 'text_notice' : 'button_interaction',
      main_title: {
        title: spec.title,
        desc: options.subtitle ?? summaryLines[0] ?? '',
      },
      ...(summaryLines.length > 0 ? { sub_title_text: summaryLines.join('\n') } : {}),
      ...(kv.length > 0 ? { horizontal_content_list: kv.slice(0, 6) } : {}),
      ...(options.dashboardUrl
        ? { card_action: { type: 1, url: options.dashboardUrl } }
        : { card_action: { type: 0 } }),
    },
  };
}

function compilePlatformCard(
  platform: OpenUIChannelPlatform,
  spec: SurfaceSpec,
  options: EnterpriseChannelCompileOptions = {},
): unknown {
  if (platform === 'lark') return projectOpenUIToFeishuCardV2(spec, options);
  if (platform === 'slack') return projectOpenUIToSlackBlockKit(spec, options);
  if (platform === 'teams') return projectOpenUIToTeamsAdaptiveCard(spec, options);
  if (platform === 'dingtalk') return buildDingTalkCard(spec, options);
  return buildWeComTemplateCard(spec, options);
}

export { normalizePlatform, detectPlatformFromPayload, extractInvocations, extractSurfaceId, compilePlatformCard };
