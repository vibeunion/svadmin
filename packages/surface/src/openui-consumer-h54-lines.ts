/**
 * Multi-channel Markdown/HTML summary formatters for Horizon-54+ enterprise Surface widgets,
 * keeping `openui-consumer-late-lines.ts` comfortably below 800 lines.
 */

import { escapeNotificationHtml } from './openui-enterprise-channels.js';
import type { SummarizedWidgetChannelLine } from './openui-consumer-extra-lines.js';
import type { SurfaceWidget } from './types.js';

export function summarizeH54EnterpriseWidget(
  w: SurfaceWidget,
  title: string,
): SummarizedWidgetChannelLine | null {
  const p = w.props;

  if (w.type === 'vllm-speculative-decode-card') {
    const decoders = Array.isArray(p['decoders']) ? p['decoders'] : [];
    const parts = decoders
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['modelPair'] ?? '')} (accept ${String(it['acceptancePct'] ?? 0)}% · ${String(it['speedupRatio'] ?? 1)}x)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'envoy-outlier-circuit-card') {
    const clusters = Array.isArray(p['clusters']) ? p['clusters'] : [];
    const parts = clusters
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['clusterName'] ?? '')} (ejected ${String(it['ejectedPct'] ?? 0)}% · overflow ${String(it['overflowCount'] ?? 0)})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'cosign-rekor-attestation-card') {
    const artifacts = Array.isArray(p['artifacts']) ? p['artifacts'] : [];
    const parts = artifacts
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['artifactDigest'] ?? '')} (sigs ${String(it['verifiedSignatures'] ?? 0)} · rekor ${String(Boolean(it['rekorAnchored']))})`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  if (w.type === 'openfga-rebac-tuple-lag-card') {
    const stores = Array.isArray(p['stores']) ? p['stores'] : [];
    const parts = stores
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 5)
      .map(
        (it) =>
          `${String(it['storeModel'] ?? '')} (depth ${String(it['maxGraphDepth'] ?? 1)} · lag ${String(it['changelogLagMs'] ?? 0)}ms)`,
      )
      .join(' · ');
    return {
      markdown: `**${title}** — ${parts}`,
      html: `<b>${escapeNotificationHtml(title)}</b> — ${escapeNotificationHtml(parts)}`,
    };
  }

  return null;
}
