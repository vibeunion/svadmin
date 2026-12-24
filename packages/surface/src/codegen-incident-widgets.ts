import type { JsonObject, SurfaceWidget } from './types.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
}

export function renderIncidentGovernanceWidgetMarkup(
  widget: SurfaceWidget,
  innerIndent: string,
  title: string,
): string[] | null {
  const p: JsonObject = widget.props;
  if (widget.type === 'multi-select-filter') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'filters';
    const opts = Array.isArray(p['options']) ? p['options'] : [];
    const lines = [
      `${innerIndent}  <div data-surface-widget="multi-select-filter" class="flex flex-col gap-2 rounded-[4px] border border-border bg-card px-3.5 py-3 text-xs"><span class="font-semibold">${esc(title)}</span><div class="flex flex-wrap gap-1.5">`,
    ];
    for (const rawOpt of opts) {
      if (!rawOpt || typeof rawOpt !== 'object') continue;
      const opt = rawOpt as Record<string, unknown>;
      const val = String(opt['value'] ?? '');
      lines.push(
        `${innerIndent}    <Button type="button" variant="outline" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(val)}; }}>${esc(String(opt['label'] ?? val))}</Button>`,
      );
    }
    lines.push(`${innerIndent}  </div></div>`);
    return lines;
  }
  if (widget.type === 'approval-gate') {
    const paramKey = typeof p['param'] === 'string' ? p['param'].replace(/^\$/u, '') : 'decision';
    const approveVal = typeof p['approveValue'] === 'string' ? p['approveValue'] : 'approved';
    const rejectVal = typeof p['rejectValue'] === 'string' ? p['rejectValue'] : 'rejected';
    const summary = typeof p['summary'] === 'string' ? `<p class="text-xs text-muted-foreground">${esc(p['summary'])}</p>` : '';
    return [
      `${innerIndent}  <Card.Root data-surface-widget="approval-gate"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content>${summary}<div class="mt-2 flex justify-end gap-2"><Button type="button" variant="outline" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(rejectVal)}; }}>${esc(String(p['rejectLabel'] ?? 'Reject'))}</Button><Button type="button" onclick={() => { params[${JSON.stringify(paramKey)}] = ${JSON.stringify(approveVal)}; }}>${esc(String(p['approveLabel'] ?? 'Approve'))}</Button></div></Card.Content></Card.Root>`,
    ];
  }
  if (widget.type === 'slo-burn-card') {
    const target = typeof p['sloTargetPercent'] === 'number' ? p['sloTargetPercent'] : 99.9;
    const budget = typeof p['budgetRemainingPercent'] === 'number' ? p['budgetRemainingPercent'] : 100;
    const b1 = typeof p['burnRate1h'] === 'number' ? p['burnRate1h'] : 0;
    const b6 = typeof p['burnRate6h'] === 'number' ? p['burnRate6h'] : 0;
    return [
      `${innerIndent}  <Card.Root data-surface-widget="slo-burn-card"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><div class="flex items-center justify-between text-xs"><span>SLO ${esc(`${target}%`)} · Budget ${esc(`${budget}%`)}</span><strong class="font-mono tabular-nums">${esc(`${b1}x / ${b6}x`)}</strong></div></Card.Content></Card.Root>`,
    ];
  }
  if (widget.type === 'runbook-step-list') {
    const steps = Array.isArray(p['steps']) ? p['steps'] : [];
    const lines = [
      `${innerIndent}  <Card.Root data-surface-widget="runbook-step-list"><Card.Header><Card.Title>${esc(title)}</Card.Title></Card.Header><Card.Content><ol class="flex flex-col gap-1.5">`,
    ];
    for (const rawStep of steps) {
      if (!rawStep || typeof rawStep !== 'object') continue;
      const st = rawStep as Record<string, unknown>;
      lines.push(
        `${innerIndent}    <li class="text-xs">[${esc(String(st['status'] ?? 'pending'))}] ${esc(String(st['title'] ?? ''))}</li>`,
      );
    }
    lines.push(`${innerIndent}  </ol></Card.Content></Card.Root>`);
    return lines;
  }
  return null;
}
