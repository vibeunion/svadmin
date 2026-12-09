<script module lang="ts">
  export interface MultiDimensionBreakdownItem {
    label: string;
    value: string | number;
    percent?: number;
    badge?: string;
    detail?: string;
  }

  export interface MultiDimensionInsightItem {
    title: string;
    description?: string;
    badge?: string;
    tone?: 'default' | 'secondary' | 'outline' | 'destructive';
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import { Badge } from '../ui/badge/index.js';
  import * as Card from '../ui/card/index.js';
  import { Progress } from '../ui/progress/index.js';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    dimensions?: Snippet;
    metrics?: Snippet;
    chart?: Snippet;
    breakdown?: Snippet;
    insights?: Snippet;
    footer?: Snippet;
    kpis?: Array<{ label: string; value: string | number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>;
    dimensionItems?: MultiDimensionBreakdownItem[];
    insightItems?: MultiDimensionInsightItem[];
    dimensionLabels?: Array<{ key: string; label: string }>;
    activeDimension?: string;
    onDimensionChange?: (key: string) => void;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    dimensions,
    metrics,
    chart,
    breakdown,
    insights,
    footer,
    kpis,
    dimensionItems,
    insightItems,
    dimensionLabels,
    activeDimension = $bindable<string | undefined>(undefined),
    onDimensionChange,
    pageId = 'multi-dimension-analysis',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasToolbar = $derived(Boolean(dimensions || dimensionLabels?.length));
  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
  const hasInsights = $derived(Boolean(insights || insightItems?.length));
</script>

{#snippet dataDimensions()}
  {#if dimensionLabels?.length}
    <div class="flex flex-wrap items-center gap-2" role="tablist" aria-label={isZh ? '分析维度' : 'Analysis dimensions'}>
      {#each dimensionLabels as item (item.key)}
        {@const selected = (activeDimension ?? dimensionLabels[0]?.key) === item.key}
        <button
          type="button"
          role="tab"
          aria-selected={selected}
          onclick={() => {
            activeDimension = item.key;
            onDimensionChange?.(item.key);
          }}
          class="rounded-md border px-3 py-1 text-xs font-medium transition-colors cursor-pointer {selected
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-card text-muted-foreground hover:text-foreground'}"
        >
          {item.label}
        </button>
      {/each}
    </div>
  {/if}
{/snippet}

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

{#snippet dataInsights()}
  {#if insightItems?.length}
    <Card.Card>
      <Card.CardHeader class="pb-3">
        <Card.CardTitle class="text-sm font-semibold">{isZh ? '分析洞察' : 'Automated Insights'}</Card.CardTitle>
      </Card.CardHeader>
      <Card.CardContent class="space-y-2.5">
        {#each insightItems as insight (insight.title)}
          <div class="flex items-start justify-between gap-2 rounded-md border border-border/70 p-2.5 text-xs">
            <div class="space-y-1 min-w-0">
              <p class="font-medium text-foreground">{insight.title}</p>
              {#if insight.description}
                <p class="text-muted-foreground">{insight.description}</p>
              {/if}
            </div>
            {#if insight.badge}
              <Badge variant={insight.tone ?? 'secondary'}>{insight.badge}</Badge>
            {/if}
          </div>
        {/each}
      </Card.CardContent>
    </Card.Card>
  {/if}
{/snippet}

{#snippet primary()}
  {#if chart}
    {@render chart()}
  {/if}
  {#if breakdown}
    <section class="svadmin-multi-dimension__breakdown" aria-label={isZh ? '维度拆解' : 'Dimension breakdown'}>
      {@render breakdown()}
    </section>
  {:else if dimensionItems?.length}
    <section class="svadmin-multi-dimension__breakdown" aria-label={isZh ? '维度拆解' : 'Dimension breakdown'}>
      <Card.Card>
        <Card.CardContent class="space-y-4 p-5">
          {#each dimensionItems as item (item.label)}
            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2 text-sm">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="font-medium text-foreground truncate">{item.label}</span>
                  {#if item.badge}<Badge variant="outline">{item.badge}</Badge>{/if}
                </div>
                <span class="tabular-nums text-muted-foreground">{item.value}</span>
              </div>
              {#if item.percent !== undefined}
                <Progress value={item.percent} class="h-2" />
              {/if}
              {#if item.detail}
                <p class="text-xs text-muted-foreground">{item.detail}</p>
              {/if}
            </div>
          {/each}
        </Card.CardContent>
      </Card.Card>
    </section>
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(hasToolbar ? { toolbar: dimensions ?? dataDimensions } : {})}
  {...(hasMetrics ? { metrics: metrics ?? dataMetrics } : {})}
  primary={primary}
  {...(hasInsights ? { secondary: insights ?? dataInsights } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '多维分析' : 'Dimension analysis'}
  secondaryLabel={isZh ? '洞察建议' : 'Insights'}
/>

<style>
  .svadmin-multi-dimension__breakdown {
    display: grid;
    min-width: 0;
    gap: var(--svadmin-space-4);
  }
</style>
