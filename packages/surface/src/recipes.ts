import type { SurfaceTone } from './design-contract.js';

const SURFACE_TONE_ACCENT: Record<SurfaceTone, string> = {
  neutral: '[--svadmin-surface-accent:var(--border)]',
  success: '[--svadmin-surface-accent:var(--success)]',
  warning: '[--svadmin-surface-accent:var(--warning)]',
  danger: '[--svadmin-surface-accent:var(--destructive)]',
  info: '[--svadmin-surface-accent:var(--info)]',
};

// Finite semantic variants paired with Tailwind CSS v4 utilities; never accepts untrusted model class/style strings.
export function surfaceMetric({
  tone = 'neutral',
}: { tone?: SurfaceTone | undefined } = {}) {
  const accent = SURFACE_TONE_ACCENT[tone];
  return {
    root: 'svadmin-surface-metric__root min-w-0',
    card: `svadmin-surface-metric__card svadmin-surface-tone--${tone} ${accent} border-s-[3px] border-solid border-s-[var(--svadmin-surface-accent)] p-[var(--svadmin-surface-padding,1.25rem)]`,
    description: 'svadmin-surface-metric__description text-muted-foreground',
    state: `svadmin-surface-metric__state svadmin-surface-tone--${tone} ${accent} [--svadmin-metric-state-border-width:3px] [--svadmin-metric-state-accent:var(--svadmin-surface-accent)]`,
  };
}

export function surfaceTable() {
  return {
    root: 'svadmin-surface-table__root min-w-0',
    header: 'svadmin-surface-table__header px-4',
    content: 'svadmin-surface-table__content px-4',
    head: 'svadmin-surface-table__head py-[var(--svadmin-surface-cell-padding,0.5rem)] text-[length:var(--svadmin-surface-cell-font,0.875rem)]',
    cell: 'svadmin-surface-table__cell py-[var(--svadmin-surface-cell-padding,0.5rem)] text-[length:var(--svadmin-surface-cell-font,0.875rem)]',
    state: 'svadmin-surface-table__state text-muted-foreground',
  };
}
