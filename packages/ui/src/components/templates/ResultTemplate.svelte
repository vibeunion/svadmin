<script module lang="ts">
  export interface ResultFailureReason {
    label: string;
    actionLabel?: string | undefined;
    onclick?: (() => void) | undefined;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { XCircle } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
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
    failureReasons?: Array<ResultFailureReason | string>;
    failureReasonsTitle?: string;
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
    failureReasons,
    failureReasonsTitle,
    primaryAction,
    secondaryAction,
    pageId = 'result',
    class: className = '',
  }: Props = $props();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resultStatus = $derived(status === 'failure' ? 'error' : status);
  const normalizedReasons = $derived<ResultFailureReason[]>(
    (failureReasons ?? []).map((item) => (typeof item === 'string' ? { label: item } : item)),
  );
  const resolvedReasonsTitle = $derived(
    failureReasonsTitle ?? (isZh ? '您提交的内容存在以下异常：' : 'The content you submitted has the following errors:'),
  );
</script>

<ContentPageShell {pageId} width="narrow" class={cn('svadmin-result-page', className)}>
  <Result status={resultStatus} {title} {...(subtitle ? { subtitle } : {})}>
    {#if details}
      {@render details()}
    {:else}
      {#if resultStatus === 'error' && normalizedReasons.length > 0}
        <div class="mt-4 w-full rounded-md border border-border bg-muted/40 p-4 text-start text-xs" data-svadmin-result-failure-reasons>
          <p class="mb-2.5 font-medium text-foreground">{resolvedReasonsTitle}</p>
          <ul class="space-y-2">
            {#each normalizedReasons as reason, idx (idx)}
              <li class="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                <span class="inline-flex items-center gap-2">
                  <XCircle class="h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
                  <span>{reason.label}</span>
                </span>
                {#if reason.actionLabel && reason.onclick}
                  <button
                    type="button"
                    class="text-xs font-medium text-primary hover:underline cursor-pointer"
                    onclick={reason.onclick}
                  >
                    {reason.actionLabel}
                  </button>
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      {/if}
      {#if detailItems?.length}
        <div class="mt-4 w-full text-start">
          <DescriptionList items={detailItems} columns={2} bordered />
        </div>
      {/if}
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
