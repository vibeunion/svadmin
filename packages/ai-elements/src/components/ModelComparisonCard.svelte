<script module lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  export type ModelComparisonStatus = 'complete' | 'streaming' | 'error';

  export interface ModelComparisonResult {
    id: string;
    model: string;
    provider?: string;
    response: string;
    latencyMs?: number;
    tokens?: number;
    score?: number;
    status?: ModelComparisonStatus;
    error?: string;
  }

  export type ModelComparisonCardProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'results'> & {
    title?: string;
    description?: string;
    results: readonly ModelComparisonResult[];
    winnerId?: string;
    selectLabel?: string;
    onSelect?: (result: ModelComparisonResult) => void;
    onselect?: (result: ModelComparisonResult) => void;
    class?: string;
  };
</script>

<script lang="ts">
  import { Check, CircleAlert, Trophy } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    title = 'Model comparison',
    description = 'Compare responses before choosing the result to continue with.',
    results,
    winnerId,
    selectLabel = 'Use this response',
    onSelect,
    onselect,
    class: className = '',
    ...rest
  }: ModelComparisonCardProps = $props();

  function select(result: ModelComparisonResult): void {
    onSelect?.(result);
    onselect?.(result);
  }
</script>

<section
  {...rest}
  class={cn(
    'svadmin-ai__surface svadmin-ai-model-comparison grid gap-4 rounded-lg border border-border bg-card p-3 text-foreground sm:p-4',
    className,
  )}
  data-slot="model-comparison-card"
  aria-label={title}
>
  <header class="svadmin-ai-model-comparison__header flex items-start justify-between gap-3">
    <div class="min-w-0">
      <h2 class="m-0 text-[15px] font-semibold text-foreground">{title}</h2>
      {#if description}
        <p class="mt-1 mb-0 max-w-[55ch] text-[13px] text-muted-foreground">{description}</p>
      {/if}
    </div>
    <span class="svadmin-ai-model-comparison__count shrink-0 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
      {results.length} models
    </span>
  </header>

  {#if results.length === 0}
    <p class="svadmin-ai-model-comparison__empty m-0 text-[13px] text-muted-foreground" role="status">
      No model responses yet.
    </p>
  {:else}
    <div class="svadmin-ai-model-comparison__grid grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
      {#each results as result (result.id)}
        {@const isWinner = winnerId === result.id}
        <article
          class={cn(
            'svadmin-ai-model-comparison__result flex min-w-0 flex-col gap-3 rounded-[4px] border bg-card p-3.5 transition-colors',
            isWinner
              ? 'svadmin-ai-model-comparison__result--winner border-primary ring-1 ring-primary/25'
              : 'border-border',
          )}
          data-model-id={result.id}
        >
          <header class="svadmin-ai-model-comparison__result-header flex items-start justify-between gap-3">
            <div class="svadmin-ai-model-comparison__model flex min-w-0 flex-1 items-center gap-1.5">
              {#if isWinner}
                <Trophy size={15} class="shrink-0 text-primary" aria-hidden="true" />
              {/if}
              <h3 class="m-0 truncate text-[15px] font-semibold text-foreground">{result.model}</h3>
              {#if result.provider}
                <span class="ms-auto shrink-0 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-xs text-muted-foreground">
                  {result.provider}
                </span>
              {/if}
            </div>
            {#if isWinner}
              <span class="svadmin-ai-model-comparison__winner inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-success">
                <Check size={13} aria-hidden="true" />Selected
              </span>
            {/if}
          </header>

          {#if result.status === 'error'}
            <div
              class="svadmin-ai-model-comparison__error m-0 flex min-h-20 items-start gap-1.5 text-[13px] leading-relaxed text-destructive"
              role="alert"
            >
              <CircleAlert size={15} class="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{result.error ?? 'This model did not return a response.'}</span>
            </div>
          {:else}
            <p
              class={cn(
                'svadmin-ai-model-comparison__response m-0 min-h-20 whitespace-pre-wrap text-[13px] leading-relaxed',
                result.status === 'streaming'
                  ? 'svadmin-ai-model-comparison__streaming text-muted-foreground'
                  : 'text-foreground',
              )}
            >
              {result.response || 'Waiting for response…'}
            </p>
          {/if}

          <footer class="svadmin-ai-model-comparison__footer mt-auto flex flex-col items-stretch justify-between gap-2 border-t border-border/70 pt-2.5 sm:flex-row sm:items-center">
            <div
              class="svadmin-ai-model-comparison__metrics flex flex-wrap gap-2 text-xs tabular-nums text-muted-foreground"
              aria-label="Response metrics"
            >
              {#if result.latencyMs !== undefined}<span>{result.latencyMs} ms</span>{/if}
              {#if result.tokens !== undefined}<span>{result.tokens} tokens</span>{/if}
              {#if result.score !== undefined}<span>Score {result.score}</span>{/if}
            </div>
            {#if result.status !== 'error'}
              <button
                type="button"
                class="w-full cursor-pointer rounded-[2px] border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto"
                onclick={() => select(result)}
              >
                {selectLabel}
              </button>
            {/if}
          </footer>
        </article>
      {/each}
    </div>
  {/if}
</section>
