/**
 * Extracted multi-channel Markdown/HTML summary formatters for Horizon-44+ enterprise Surface widgets,
 * keeping `openui-consumer-extra-lines.ts` comfortably below 800 lines.
 */

import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeLateEnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'cost-anomaly-attribution-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const drivers = Array.isArray(p['drivers']) ? p['drivers'] : [];
    const parts = drivers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['dimensionLabel'] ?? '')}: ${cur}${String(it['observedDailyUsd'] ?? 0)}/${cur}${String(it['baselineDailyUsd'] ?? 0)} (${String(it['sigmaZScore'] ?? 0)}σ · ${String(it['severity'] ?? 'normal')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'zero-trust-device-posture-card') {
    const cohorts = Array.isArray(p['cohorts']) ? p['cohorts'] : [];
    const parts = cohorts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['cohortLabel'] ?? '')} (mTLS ${String(it['mtlsBoundCount'] ?? 0)}/${String(it['totalEndpoints'] ?? 0)} · ${String(it['verdict'] ?? 'trusted')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'api-deprecation-sunset-card') {
    const endpoints = Array.isArray(p['endpoints']) ? p['endpoints'] : [];
    const parts = endpoints
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['endpointRoute'] ?? '')} -> ${String(it['replacementRoute'] ?? '')} (${String(it['daysUntilSunset'] ?? 0)}d · ${String(it['urgency'] ?? 'planned')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cdc-replication-slot-card') {
    const slots = Array.isArray(p['slots']) ? p['slots'] : [];
    const parts = slots
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['slotName'] ?? '')} (WAL ${String(it['retainedWalMb'] ?? 0)}/${String(it['maxSafeWalMb'] ?? 0)}MB · ${String(it['health'] ?? 'healthy')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return null;
}
