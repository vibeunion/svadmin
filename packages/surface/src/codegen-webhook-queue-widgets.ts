import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderWebhookSecretQueueComplianceWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'webhook-delivery-table') {
    const deliveries = Array.isArray(p['deliveries']) ? p['deliveries'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="webhook-delivery-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawItem of deliveries) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const d = rawItem as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>[${esc(String(d['statusCode'] ?? 0))}] ${esc(String(d['eventType'] ?? ''))} -&gt; ${esc(String(d['endpoint'] ?? ''))}</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'secret-rotation-card') {
    const secrets = Array.isArray(p['secrets']) ? p['secrets'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="secret-rotation-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawSec of secrets) {
      if (!rawSec || typeof rawSec !== 'object') continue;
      const s = rawSec as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li><strong>${esc(String(s['name'] ?? ''))}</strong>: ${esc(String(s['ageDays'] ?? 0))}d/${esc(String(s['maxAgeDays'] ?? 90))}d (${esc(String(s['status'] ?? 'healthy'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'queue-backlog-card') {
    const queues = Array.isArray(p['queues']) ? p['queues'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="queue-backlog-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 font-mono text-xs">`,
    ];
    for (const rawQ of queues) {
      if (!rawQ || typeof rawQ !== 'object') continue;
      const q = rawQ as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>${esc(String(q['queueName'] ?? ''))}: lag=${esc(String(q['lagCount'] ?? 0))}</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  if (widget.type === 'compliance-control-table') {
    const controls = Array.isArray(p['controls']) ? p['controls'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="compliance-control-table"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ul class="flex flex-col gap-1 text-xs">`,
    ];
    for (const rawC of controls) {
      if (!rawC || typeof rawC !== 'object') continue;
      const c = rawC as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li>[${esc(String(c['framework'] ?? ''))}] ${esc(String(c['controlId'] ?? ''))} ${esc(String(c['title'] ?? ''))} (${esc(String(c['status'] ?? 'passing'))})</li>`,
      );
    }
    lines.push(`${innerIndent}  </ul></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
