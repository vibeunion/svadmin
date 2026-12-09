<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import ProDescriptions from '../ProDescriptions.svelte';
  import type { DescriptionItem } from '../content/DescriptionList.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';
  import MemberList, { type MemberSummary } from '../content/MemberList.svelte';
  import * as Card from '../ui/card/index.js';
  import { toProDescriptionItems } from './template-form-helpers.js';

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    metrics?: Snippet;
    details?: Snippet;
    activity?: Snippet;
    related?: Snippet;
    footer?: Snippet;
    kpis?: Array<{ label: string; value: string | number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>;
    sections?: Array<{ title?: string; items: DescriptionItem[]; columns?: 1 | 2 | 3 | 4 }>;
    fields?: DescriptionItem[];
    activityItems?: TimelineItem[];
    relatedMembers?: MemberSummary[];
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    eyebrow,
    description,
    actions,
    metrics,
    details,
    activity,
    related,
    footer,
    kpis,
    sections,
    fields,
    activityItems,
    relatedMembers,
    pageId = 'advanced-detail',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
  const hasSecondary = $derived(
    Boolean(activity || related || activityItems?.length || relatedMembers?.length),
  );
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

{#snippet dataDetails()}
  <div class="svadmin-template-stack">
    {#if fields?.length}
      <ProDescriptions items={toProDescriptionItems(fields)} columns={2} bordered />
    {/if}
    {#if sections?.length}
      {#each sections as section, idx (section.title ?? idx)}
        <ProDescriptions
          {...(section.title ? { title: section.title } : {})}
          items={toProDescriptionItems(section.items)}
          columns={section.columns ?? 2}
          bordered
        />
      {/each}
    {/if}
  </div>
{/snippet}

{#snippet secondaryContent()}
  <div class="svadmin-template-stack">
    {#if activity}
      {@render activity()}
    {:else if activityItems?.length}
      <Card.Card>
        <Card.CardContent class="p-4">
          <AuditTimeline items={activityItems} />
        </Card.CardContent>
      </Card.Card>
    {/if}
    {#if related}
      {@render related()}
    {:else if relatedMembers?.length}
      <MemberList members={relatedMembers} />
    {/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(eyebrow ? { eyebrow } : {})}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(hasMetrics ? { metrics: metrics ?? dataMetrics } : {})}
  primary={details ?? dataDetails}
  {...(hasSecondary ? { secondary: secondaryContent } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '记录详情' : 'Record details'}
  secondaryLabel={isZh ? '动态与关联记录' : 'Activity and related records'}
/>

<style>
  .svadmin-template-stack { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>
