<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import ProDescriptions from '../ProDescriptions.svelte';
  import type { DescriptionItem } from '../content/DescriptionList.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';
  import { toProDescriptionItems } from './template-form-helpers.js';

  export interface DetailSection {
    title?: string;
    items: DescriptionItem[];
    columns?: 1 | 2 | 3 | 4;
  }

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    steps?: Snippet;
    details?: Snippet;
    summary?: Snippet;
    comparison?: Snippet;
    history?: Snippet;
    footer?: Snippet;
    fields?: DescriptionItem[];
    sections?: DetailSection[];
    summaryItems?: DescriptionItem[];
    historyItems?: TimelineItem[];
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    eyebrow,
    description,
    actions,
    steps,
    details,
    summary,
    comparison,
    history,
    footer,
    fields,
    sections,
    summaryItems,
    historyItems,
    pageId = 'detail',
    width = 'default',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasSummary = $derived(Boolean(summary || summaryItems?.length));
</script>

{#snippet dataSummary()}
  {#if summaryItems?.length}
    <ProDescriptions items={toProDescriptionItems(summaryItems)} columns={1} bordered />
  {/if}
{/snippet}

{#snippet primary()}
  {#if details}
    {@render details()}
  {:else}
    {#if fields?.length}
      <ProDescriptions items={toProDescriptionItems(fields)} columns={2} bordered />
    {/if}
    {#if sections?.length}
      <div class="space-y-4">
        {#each sections as section, idx (section.title ?? idx)}
          <ProDescriptions
            {...(section.title ? { title: section.title } : {})}
            items={toProDescriptionItems(section.items)}
            columns={section.columns ?? 2}
            bordered
          />
        {/each}
      </div>
    {/if}
  {/if}
  {#if comparison}
    <section class="svadmin-basic-detail-template__history grid min-w-0 gap-[var(--svadmin-space-4)]" aria-label={isZh ? '参数对比' : 'Parameter comparison'}>
      {@render comparison()}
    </section>
  {/if}
  {#if history}
    <section class="svadmin-basic-detail-template__history grid min-w-0 gap-[var(--svadmin-space-4)]" aria-label={isZh ? '变更历史' : 'Adjustment history'}>
      {@render history()}
    </section>
  {:else if historyItems?.length}
    <section class="svadmin-basic-detail-template__history grid min-w-0 gap-[var(--svadmin-space-4)]" aria-label={isZh ? '变更历史' : 'Adjustment history'}>
      <AuditTimeline items={historyItems} />
    </section>
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(eyebrow ? { eyebrow } : {})}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(steps ? { toolbar: steps } : {})}
  primary={primary}
  {...(hasSummary ? { secondary: summary ?? dataSummary } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '记录详情' : 'Record details'}
  secondaryLabel={isZh ? '摘要' : 'Summary'}
/>
