<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';
  import DescriptionList, { type DescriptionItem } from '../content/DescriptionList.svelte';
  import StatusBadge, { type Status } from '../content/StatusBadge.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    metrics?: Snippet;
    alerts?: Snippet;
    activity?: Snippet;
    chart?: Snippet;
    chat?: Snippet;
    status?: Snippet;
    quickOperations?: Snippet;
    information?: Snippet;
    kpis?: Array<{ label: string; value: string | number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>;
    alertItems?: Array<{ id?: string; title: string; description?: string; tone?: Status; time?: string }>;
    activityItems?: TimelineItem[];
    statusItems?: DescriptionItem[];
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    metrics,
    alerts,
    activity,
    chart,
    chat,
    status,
    quickOperations,
    information,
    kpis,
    alertItems,
    activityItems,
    statusItems,
    pageId = 'monitor',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
  const hasAlerts = $derived(Boolean(alerts || alertItems?.length));
  const hasActivity = $derived(Boolean(activity || activityItems?.length));
  const hasStatus = $derived(Boolean(status || statusItems?.length));
  const hasContext = $derived(Boolean(chat || hasActivity || hasStatus || quickOperations || information));
  const hasPrimary = $derived(Boolean(chart || hasAlerts));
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

{#snippet primaryContent()}
  <div class="svadmin-monitor-template__primary">
    {#if chart}{@render chart()}{/if}
    {#if alerts}
      {@render alerts()}
    {:else if alertItems?.length}
      <div class="divide-y divide-border rounded-lg border border-border bg-card">
        {#each alertItems as item, idx (item.id ?? `${item.title}-${idx}`)}
          <div class="flex items-start justify-between gap-3 p-4">
            <div class="space-y-1 min-w-0">
              <div class="text-sm font-medium text-foreground">{item.title}</div>
              {#if item.description}
                <p class="text-xs text-muted-foreground">{item.description}</p>
              {/if}
            </div>
            <div class="flex shrink-0 items-center gap-2">
              {#if item.tone}<StatusBadge status={item.tone} label={item.tone} />{/if}
              {#if item.time}<span class="text-xs text-muted-foreground">{item.time}</span>{/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
{/snippet}

{#snippet context()}
  <div class="svadmin-monitor-template__context">
    {#if chat}{@render chat()}{/if}
    {#if activity}
      {@render activity()}
    {:else if activityItems?.length}
      <AuditTimeline items={activityItems} />
    {/if}
    {#if status}
      {@render status()}
    {:else if statusItems?.length}
      <DescriptionList items={statusItems} columns={1} />
    {/if}
    {#if quickOperations}{@render quickOperations()}{/if}
    {#if information}{@render information()}{/if}
  </div>
{/snippet}

{#snippet emptyMetrics()}{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(hasMetrics ? { metrics: metrics ?? dataMetrics } : { metrics: emptyMetrics })}
  primary={hasPrimary ? primaryContent : fallback}
  {...(hasContext ? { secondary: context } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '实时监控' : 'Live monitor'}
  secondaryLabel={isZh ? '近期动态' : 'Recent activity'}
/>

{#snippet fallback()}
  <p class="svadmin-monitor-template__empty">{isZh ? '暂无实时监控内容。' : 'No live monitor content.'}</p>
{/snippet}

<style>
  .svadmin-monitor-template__primary,
  .svadmin-monitor-template__context { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
  .svadmin-monitor-template__empty { margin: 0; padding: var(--svadmin-space-5); border: 1px dashed var(--border); border-radius: var(--radius-md); color: var(--muted-foreground); text-align: center; }
</style>
