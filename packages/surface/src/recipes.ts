import type { SurfaceTone } from './design-contract.js';

// Finite semantic variants paired with Tailwind CSS v4 utilities; never accepts untrusted model class/style strings.
export function surfaceMetric({
  tone = 'neutral',
}: { tone?: SurfaceTone | undefined } = {}) {
  return {
    root: 'svadmin-surface-metric__root min-w-0',
    card: `svadmin-surface-metric__card svadmin-surface-tone--${tone}`,
    description: 'svadmin-surface-metric__description text-muted-foreground',
    state: `svadmin-surface-metric__state svadmin-surface-tone--${tone} [--svadmin-metric-state-border-width:3px] [--svadmin-metric-state-accent:var(--svadmin-surface-accent)]`,
  };
}

export function surfaceTable() {
  return {
    root: 'svadmin-surface-table__root min-w-0',
    header: 'svadmin-surface-table__header px-4',
    content: 'svadmin-surface-table__content px-4',
    head: 'svadmin-surface-table__head',
    cell: 'svadmin-surface-table__cell py-[var(--svadmin-surface-cell-padding,0.5rem)]',
    state: 'svadmin-surface-table__state text-muted-foreground',
  };
}
