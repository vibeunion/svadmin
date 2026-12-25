<script lang="ts">
  import { Skeleton } from './ui/skeleton/index.js';
  import { cn } from '../utils.js';
  import type { Snippet } from 'svelte';

  export type MetricTone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

  export interface MetricStripItem {
    id?: string;
    label: string;
    value: string | number;
    tone?: MetricTone;
    badge?: {
      text: string;
      tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
    };
    icon?: import('svelte').Component<{ class?: string }>;
    href?: string;
    onActivate?: () => void;
    trend?: {
      value: number;
      label?: string;
    };
    loading?: boolean;
    class?: string;
  }

  interface Props {
    items?: MetricStripItem[];
    columns?: 2 | 3 | 4 | 5 | 6 | 'auto';
    ariaLabel?: string;
    class?: string;
    children?: Snippet;
  }

  let {
    items = [],
    columns = 'auto',
    ariaLabel = 'Metrics overview',
    class: className = '',
    children,
  }: Props = $props();

  const columnsGridClass: Record<NonNullable<Props['columns']>, string> = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
    5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
    6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
    auto: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
  };

  const valueToneClass: Record<MetricTone, string> = {
    default: 'text-foreground',
    primary: 'text-primary',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-destructive',
    info: 'text-info',
  };

  const badgeToneClass: Record<'default' | 'success' | 'warning' | 'danger' | 'info', string> = {
    default: 'border-border bg-muted text-muted-foreground',
    success: 'border-success/20 bg-success/10 text-success',
    warning: 'border-warning/20 bg-warning/10 text-warning',
    danger: 'border-destructive/20 bg-destructive/10 text-destructive',
    info: 'border-info/20 bg-info/10 text-info',
  };
</script>

<div
  role="region"
  aria-label={ariaLabel}
  data-slot="metric-strip"
  data-columns={columns}
  class={cn(
    'svadmin-metric-strip grid gap-px overflow-hidden rounded-lg border border-border bg-border shadow-surface',
    columnsGridClass[columns],
    className,
  )}
>
  {#if children}
    {@render children()}
  {:else}
    {#each items as item, index (item.id || index)}
      {@const hasActivation = Boolean(item.onActivate)}
      {@const isInteractive = Boolean(item.href) || hasActivation}
      {@const tone = item.tone || 'default'}
      <svelte:element
        this={hasActivation ? 'button' : item.href ? 'a' : 'div'}
        type={hasActivation ? 'button' : undefined}
        href={hasActivation ? undefined : item.href}
        onclick={item.onActivate}
        role={hasActivation ? 'button' : item.href ? 'link' : undefined}
        data-interactive={isInteractive ? 'true' : undefined}
        data-tone={tone}
        class={cn(
          'svadmin-metric-item flex min-w-0 flex-col justify-between gap-1 bg-card p-3.5 text-start text-foreground no-underline transition-colors duration-150',
          isInteractive && 'cursor-pointer hover:bg-muted/40',
          item.class,
        )}
      >
        <div class="svadmin-metric-heading flex items-center justify-between gap-2">
          <span class="svadmin-metric-label truncate text-xs font-semibold text-muted-foreground">{item.label}</span>
          {#if item.icon}
            <span class="svadmin-metric-icon shrink-0 text-muted-foreground/70 [&_svg]:size-3.5">
              <item.icon />
            </span>
          {/if}
        </div>

        {#if item.loading}
          <div class="svadmin-metric-loading">
            <Skeleton class="svadmin-metric-skeleton h-6 w-16" />
          </div>
        {:else}
          <div class="svadmin-metric-value-row flex items-baseline justify-between gap-2">
            <strong
              class={cn(
                'svadmin-metric-value text-xl font-bold tracking-normal tabular-nums',
                valueToneClass[tone],
              )}
            >
              {item.value}
            </strong>

            {#if item.badge}
              {@const bTone = item.badge.tone || 'default'}
              <span
                data-tone={bTone}
                class={cn(
                  'svadmin-metric-badge inline-flex items-center rounded-full border px-1.5 py-0.5 text-sv-caption font-semibold',
                  badgeToneClass[bTone],
                )}
              >
                {item.badge.text}
              </span>
            {:else if item.trend}
              {@const isUp = item.trend.value >= 0}
              <span
                data-direction={isUp ? 'up' : 'down'}
                class={cn(
                  'svadmin-metric-trend inline-flex items-center gap-0.5 text-xs font-medium tabular-nums',
                  isUp ? 'text-success' : 'text-destructive',
                )}
                aria-label="{isUp ? '上升' : '下降'} {Math.abs(item.trend.value)}%"
              >
                <span aria-hidden="true">{isUp ? '↑' : '↓'}</span>
                <span>{Math.abs(item.trend.value)}%</span>
                {#if item.trend.label}
                  <span class="svadmin-metric-trend-label ms-0.5 text-muted-foreground">{item.trend.label}</span>
                {/if}
              </span>
            {/if}
          </div>
        {/if}
      </svelte:element>
    {/each}
  {/if}
</div>
