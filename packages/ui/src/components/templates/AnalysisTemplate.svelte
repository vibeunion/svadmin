<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import DescriptionList, { type DescriptionItem } from '../content/DescriptionList.svelte';
  import Progress from '../ui/progress/progress.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    filters?: Snippet;
    metrics?: Snippet;
    charts?: Snippet;
    records?: Snippet;
    footer?: Snippet;
    kpis?: Array<{ label: string; value: string | number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>;
    breakdownItems?: Array<{ label: string; value: string | number; percent?: number; detail?: string }>;
    recordItems?: DescriptionItem[];
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    filters,
    metrics,
    charts,
    records,
    footer,
    kpis,
    breakdownItems,
    recordItems,
    pageId = 'analysis',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
  const hasRecords = $derived(Boolean(records || recordItems?.length));
</script>

{#snippet dataMetrics()}
  {#if kpis?.length}
    {#each kpis as kpi (kpi.label)}
      <MetricBlock
        label={kpi.label}
        value={kpi.value}
        {...(kpi.detail ? { detail: kpi.detail } : {})}
        {...(kpi.trend ? { trend: kpi.trend } : {})}
        {...(kpi.trendTone ? { trendTone: kpi.trendTone } : {})}
      />
    {/each}
  {/if}
{/snippet}

{#snippet dataCharts()}
  <div class="space-y-4">
    {#if breakdownItems?.length}
      <div class="rounded-lg border border-border bg-card p-5 space-y-4">
        {#each breakdownItems as item (item.label)}
          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-sm">
              <span class="font-medium text-foreground">{item.label}</span>
              <span class="text-muted-foreground">{item.value}</span>
            </div>
            {#if item.percent !== undefined}
              <Progress value={item.percent} class="h-2" />
            {/if}
            {#if item.detail}
              <p class="text-xs text-muted-foreground">{item.detail}</p>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
{/snippet}

{#snippet dataRecords()}
  {#if recordItems?.length}
    <DescriptionList items={recordItems} columns={1} />
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(filters ? { toolbar: filters } : {})}
  {...(hasMetrics ? { metrics: metrics ?? dataMetrics } : {})}
  primary={charts ?? dataCharts}
  {...(hasRecords ? { secondary: records ?? dataRecords } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '分析视图' : 'Analysis'}
  secondaryLabel={isZh ? '关联记录' : 'Supporting records'}
/>
