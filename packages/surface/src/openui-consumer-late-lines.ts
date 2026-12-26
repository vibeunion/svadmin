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

  if (w.type === 'egress-allowlist-audit-card') {
    const rules = Array.isArray(p['rules']) ? p['rules'] : [];
    const parts = rules
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['destinationPattern'] ?? '')} [${String(it['protocolPort'] ?? 'HTTPS:443')}] (SSRF blocked ${String(it['deniedSsrfAttempts'] ?? 0)} · ${String(it['verdict'] ?? 'enforced')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'feature-flag-blast-radius-card') {
    const flags = Array.isArray(p['flags']) ? p['flags'] : [];
    const parts = flags
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['flagKey'] ?? '')} (${String(it['exposedTenants'] ?? 0)}/${String(it['totalTenants'] ?? 1)} tenants · ${String(it['errorDeltaBps'] ?? 0)}bps · ${String(it['posture'] ?? 'contained')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'db-lock-contention-card') {
    const blockers = Array.isArray(p['blockers']) ? p['blockers'] : [];
    const parts = blockers
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `PID ${String(it['blockerPid'] ?? 0)} ${String(it['relationName'] ?? '')} [${String(it['lockMode'] ?? 'RowExclusive')}] (${String(it['blockedWaitersCount'] ?? 0)} waiters · ${String(it['maxWaitDurationMs'] ?? 0)}ms · ${String(it['severity'] ?? 'nominal')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'greenops-carbon-intensity-card') {
    const regions = Array.isArray(p['regions']) ? p['regions'] : [];
    const parts = regions
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['regionLabel'] ?? '')} (${String(it['gramsCo2PerKwh'] ?? 0)}gCO2/kWh · ${String(it['renewablePercent'] ?? 0)}% renewable · ${String(it['band'] ?? 'low-carbon')})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return null;
}
