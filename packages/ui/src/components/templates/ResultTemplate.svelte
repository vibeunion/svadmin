<script lang="ts">
  import type { Snippet } from 'svelte';
  import ContentPageShell from '../content/ContentPageShell.svelte';
  import DescriptionList, { type DescriptionItem } from '../content/DescriptionList.svelte';
  import Result from '../Result.svelte';
  import { Button } from '../ui/button/index.js';
  import { cn } from '../../utils.js';

  type ResultStatus = 'success' | 'failure' | '403' | '404' | '500' | 'info' | 'warning';

  interface Props {
    status: ResultStatus;
    title: string;
    subtitle?: string;
    actions?: Snippet;
    details?: Snippet;
    detailItems?: DescriptionItem[];
    primaryAction?: { label: string; onclick: () => void };
    secondaryAction?: { label: string; onclick: () => void };
    pageId?: string;
    class?: string;
  }

  let {
    status,
    title,
    subtitle,
    actions,
    details,
    detailItems,
    primaryAction,
    secondaryAction,
    pageId = 'result',
    class: className = '',
  }: Props = $props();
  const resultStatus = $derived(status === 'failure' ? 'error' : status);
</script>

<ContentPageShell {pageId} width="narrow" class={cn('svadmin-result-page', className)}>
  <Result status={resultStatus} {title} {...(subtitle ? { subtitle } : {})}>
    {#if details}
      {@render details()}
    {:else if detailItems?.length}
      <div class="mt-4 w-full text-start">
        <DescriptionList items={detailItems} columns={2} bordered />
      </div>
    {/if}
  </Result>
  {#if actions}
    <div class="svadmin-result-page__actions">{@render actions()}</div>
  {:else if primaryAction || secondaryAction}
    <div class="svadmin-result-page__actions">
      {#if primaryAction}
        <Button type="button" onclick={primaryAction.onclick}>{primaryAction.label}</Button>
      {/if}
      {#if secondaryAction}
        <Button type="button" variant="outline" onclick={secondaryAction.onclick}>{secondaryAction.label}</Button>
      {/if}
    </div>
  {/if}
</ContentPageShell>

<style>
  :global(.svadmin-result-page) { display: grid; place-items: center; padding-block: var(--svadmin-space-6); }
  .svadmin-result-page__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--svadmin-space-2);
    margin-block-start: var(--svadmin-space-4);
  }
</style>
