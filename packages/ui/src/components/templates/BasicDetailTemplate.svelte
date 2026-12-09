<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import DescriptionList, { type DescriptionItem } from '../content/DescriptionList.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';

  export interface DetailSection {
    title?: string;
    items: DescriptionItem[];
    columns?: number;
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

  const hasSummary = $derived(Boolean(summary || summaryItems?.length));
</script>

{#snippet dataSummary()}
  {#if summaryItems?.length}
    <DescriptionList items={summaryItems} columns={1} />
  {/if}
{/snippet}

{#snippet primary()}
  {#if details}
    {@render details()}
  {:else}
    {#if fields?.length}
      <DescriptionList items={fields} columns={2} bordered />
    {/if}
    {#if sections?.length}
      <div class="space-y-4">
        {#each sections as section, idx (section.title ?? idx)}
          <DescriptionList
            {...(section.title ? { title: section.title } : {})}
            items={section.items}
            columns={section.columns ?? 2}
            bordered
          />
        {/each}
      </div>
    {/if}
  {/if}
  {#if comparison}
    <section class="svadmin-basic-detail-template__history" aria-label="Parameter comparison">
      {@render comparison()}
    </section>
  {/if}
  {#if history}
    <section class="svadmin-basic-detail-template__history" aria-label="Adjustment history">
      {@render history()}
    </section>
  {:else if historyItems?.length}
    <section class="svadmin-basic-detail-template__history" aria-label="Adjustment history">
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
  primaryLabel="Record details"
  secondaryLabel="Summary"
/>

<style>
  .svadmin-basic-detail-template__history { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>
