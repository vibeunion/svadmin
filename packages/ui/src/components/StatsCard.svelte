<script lang="ts">
  import { Skeleton } from './ui/skeleton/index.js';
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  type ColorVariant = 'primary' | 'success' | 'warning' | 'danger' | 'info';
  type StyleVariant = 'default' | 'outline' | 'filled';

  interface Props {
    label: string;
    value: string | number;
    icon?: import('svelte').Component<{ class?: string }>;
    trend?: { value: number; label?: string };
    loading?: boolean;
    color?: ColorVariant;
    variant?: StyleVariant;
    /** Optional footer snippet for additional content below the value */
    footer?: Snippet;
    class?: string;
  }

  let {
    label,
    value,
    icon: Icon,
    trend,
    loading = false,
    color = 'primary',
    variant = 'default',
    footer,
    class: className = '',
  }: Props = $props();

  const variantClasses: Record<StyleVariant, string> = {
    default: 'bg-card shadow-[var(--shadow-surface)] transition-shadow duration-200 hover:shadow-[var(--shadow-surface-hover)]',
    outline: 'border-2 border-border bg-transparent',
    filled: 'border-0 bg-muted/50 shadow-[var(--shadow-surface)]',
  };

  const iconToneClasses: Record<ColorVariant, string> = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-destructive/10 text-destructive',
    info: 'bg-info/10 text-info',
  };
</script>

<div
  class={cn('svadmin-stats-card flex items-start gap-4 rounded-lg p-5', variantClasses[variant], className)}
  data-color={color}
  data-variant={variant}
>
  {#if Icon}
    <div class={cn('svadmin-stats-card__icon flex size-12 shrink-0 items-center justify-center rounded-lg', iconToneClasses[color])}>
      <Icon class="svadmin-stats-card__icon-glyph size-6" />
    </div>
  {/if}
  <div class="svadmin-stats-card__body flex min-w-0 flex-1 flex-col">
    <p class="svadmin-stats-card__label m-0 text-sm text-muted-foreground">{label}</p>
    {#if loading}
      <Skeleton class="svadmin-stats-card__skeleton mt-1 h-7 w-20" />
    {:else}
      <div class="svadmin-stats-card__value-row flex flex-wrap items-baseline gap-2">
        <p class="svadmin-stats-card__value m-0 font-mono text-xl leading-7 text-foreground [overflow-wrap:anywhere]">{value}</p>
        {#if trend}
          <span
            class={cn(
              'svadmin-stats-card__trend inline-flex items-center gap-0.5 text-xs font-medium',
              trend.value >= 0 ? 'text-success' : 'text-destructive',
            )}
            data-positive={trend.value >= 0 ? 'true' : 'false'}
            aria-label="{trend.value >= 0 ? '上升' : '下降'} {Math.abs(trend.value)}%"
          >
            <span aria-hidden="true">{trend.value >= 0 ? '↑' : '↓'}</span>
            <span>{Math.abs(trend.value)}%</span>
            {#if trend.label}
              <span class="svadmin-stats-card__trend-label ms-0.5 text-muted-foreground">{trend.label}</span>
            {/if}
          </span>
        {/if}
      </div>
    {/if}
    {#if footer}
      <div class="svadmin-stats-card__footer mt-2">
        {@render footer()}
      </div>
    {/if}
  </div>
</div>
