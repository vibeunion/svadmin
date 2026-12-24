import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderSsoPoolReplicaFinOpsWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'sso-federation-card') {
    const connections = Array.isArray(p['connections']) ? p['connections'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="sso-federation-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawConn of connections) {
      if (!rawConn || typeof rawConn !== 'object') continue;
      const c = rawConn as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li><strong>${esc(String(c['providerName'] ?? ''))}</strong> [${esc(String(c['protocol'] ?? 'oidc'))}] ${esc(String(c['domain'] ?? ''))} (${esc(String(c['status'] ?? 'healthy'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'connection-pool-gauge') {
    const pools = Array.isArray(p['pools']) ? p['pools'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="connection-pool-gauge"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawPool of pools) {
      if (!rawPool || typeof rawPool !== 'object') continue;
      const pl = rawPool as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(pl['poolName'] ?? ''))} [${esc(String(pl['mode'] ?? 'transaction'))}]: ${esc(String(pl['activeConnections'] ?? 0))}/${esc(String(pl['maxConnections'] ?? 100))} (waiting ${esc(String(pl['waitingClients'] ?? 0))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'replication-topology-table') {
    const nodes = Array.isArray(p['nodes']) ? p['nodes'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="replication-topology-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawNode of nodes) {
      if (!rawNode || typeof rawNode !== 'object') continue;
      const n = rawNode as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(n['nodeName'] ?? ''))} (${esc(String(n['region'] ?? ''))} · ${esc(String(n['role'] ?? 'sync-replica'))}) — lag ${esc(String(n['replicationLagMs'] ?? 0))}ms [${esc(String(n['status'] ?? 'streaming'))}]</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'finops-anomaly-card') {
    const cur = typeof p['currency'] === 'string' && p['currency'] ? p['currency'] : '$';
    const anomalies = Array.isArray(p['anomalies']) ? p['anomalies'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="finops-anomaly-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawAnom of anomalies) {
      if (!rawAnom || typeof rawAnom !== 'object') continue;
      const a = rawAnom as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li><strong>${esc(String(a['service'] ?? ''))}</strong>: ${esc(cur)}${esc(String(a['actualSpend'] ?? 0))} vs ${esc(cur)}${esc(String(a['expectedSpend'] ?? 0))} (${esc(String(a['status'] ?? 'open'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
