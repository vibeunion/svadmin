<script module lang="ts">
  export type TestResultStatus = 'passed' | 'failed' | 'skipped' | 'todo' | 'running';

  export interface TestResultItem {
    id: string;
    name: string;
    status: TestResultStatus;
    durationMs?: number;
    file?: string;
    suite?: string;
    message?: string;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check, CircleDashed, CircleHelp, Clock3, X } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import TestResultsDuration from './TestResultsDuration.svelte';
  import TestResultsHeader from './TestResultsHeader.svelte';
  import TestResultsProgress from './TestResultsProgress.svelte';
  import TestResultsSummary from './TestResultsSummary.svelte';
  interface Props {
    results?: TestResultItem[];
    summary?: import('./context.svelte.js').TestResultsSummaryData;
    title?: string;
    filter?: TestResultStatus | 'all';
    open?: boolean;
    class?: string;
    children?: Snippet;
    onselect?: (result: TestResultItem) => void;
  }

  let {
    results = [],
    summary,
    title = 'Test results',
    filter = $bindable<TestResultStatus | 'all'>('all'),
    open = $bindable(true),
    class: className = '',
    children,
    onselect,
  }: Props = $props();

  import { provideTestResultsContext } from './context.svelte.js';

  const counts = $derived({
    passed: results.filter((result) => result.status === 'passed').length,
    failed: results.filter((result) => result.status === 'failed').length,
    skipped: results.filter((result) => result.status === 'skipped').length,
    todo: results.filter((result) => result.status === 'todo').length,
    running: results.filter((result) => result.status === 'running').length,
  });
  const visibleResults = $derived(filter === 'all' ? results : results.filter((result) => result.status === filter));
  const passed = $derived(counts.passed === results.length && results.length > 0);
  const resolvedSummary = $derived(summary ?? { passed: counts.passed, failed: counts.failed, skipped: counts.skipped, total: results.length, duration: results.reduce((total, result) => total + (result.durationMs ?? 0), 0) });
  provideTestResultsContext({ get summary() { return resolvedSummary; } });

  function statusLabel(status: TestResultStatus): string {
    return status === 'todo' ? 'To do' : status.charAt(0).toUpperCase() + status.slice(1);
  }

  function formatDuration(value?: number): string {
    if (value === undefined || !Number.isFinite(value)) return '';
    return value < 1000 ? `${Math.round(value)} ms` : `${(value / 1000).toFixed(2)} s`;
  }
</script>

{#if children}
<section class={cn('svadmin-ai-test-results svadmin-ai-test-results--compound overflow-hidden rounded-lg border border-border bg-card text-card-foreground', className)} data-slot="test-results">{@render children()}</section>
{:else if summary && !results.length}
<section class={cn('svadmin-ai-test-results svadmin-ai-test-results--compound overflow-hidden rounded-lg border border-border bg-card text-card-foreground', className)} data-slot="test-results">
  <TestResultsHeader><TestResultsSummary /><TestResultsDuration /></TestResultsHeader>
  <div class="svadmin-ai-test-results__summary-only p-3"><TestResultsProgress /></div>
</section>
{:else}
<details class={cn('svadmin-ai-test-results rounded-lg border border-border bg-card text-card-foreground', passed && 'svadmin-ai-test-results--passed', className)} {open} ontoggle={(event) => { open = (event.currentTarget as HTMLDetailsElement).open; }}>
  <summary class="svadmin-ai-test-results__summary flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
    <span class="svadmin-ai-test-results__heading inline-flex min-w-0 items-center gap-2 text-[0.82rem]"><span class={cn('svadmin-ai-test-results__marker size-2 rounded-full', passed ? 'bg-success' : 'bg-warning')} aria-hidden="true"></span><strong>{title}</strong><span class="svadmin-ai__muted text-muted-foreground">{results.length} tests</span></span>
    <span class="svadmin-ai-test-results__counts inline-flex items-center gap-2 text-xs tabular-nums" aria-label={`${counts.passed} passed, ${counts.failed} failed, ${counts.skipped} skipped`}>
      <span class="svadmin-ai-test-results__count svadmin-ai-test-results__count--passed text-success before:mr-1 before:inline-block before:size-1.5 before:rounded-full before:bg-current before:align-[0.05em] before:content-['']">{counts.passed}</span>
      <span class="svadmin-ai-test-results__count svadmin-ai-test-results__count--failed text-destructive before:mr-1 before:inline-block before:size-1.5 before:rounded-full before:bg-current before:align-[0.05em] before:content-['']">{counts.failed}</span>
      <span class="svadmin-ai-test-results__count svadmin-ai-test-results__count--skipped text-muted-foreground before:mr-1 before:inline-block before:size-1.5 before:rounded-full before:bg-current before:align-[0.05em] before:content-['']">{counts.skipped}</span>
    </span>
  </summary>

  <div class="svadmin-ai-test-results__content border-t border-border p-2.5">
    <div class="svadmin-ai-test-results__toolbar mb-2 flex items-center justify-between gap-2.5">
      <label class="w-[min(12rem,55%)]">
        <span class="svadmin-ai__sr-only sr-only">Filter test results</span>
        <select class="svadmin-ai__select min-h-8 w-full rounded-md border border-input bg-background px-2 py-1 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" bind:value={filter}>
          <option value="all">All tests</option>
          <option value="passed">Passed</option>
          <option value="failed">Failed</option>
          <option value="running">Running</option>
          <option value="skipped">Skipped</option>
          <option value="todo">To do</option>
        </select>
      </label>
      <span class="svadmin-ai-test-results__summary-status text-xs text-muted-foreground" role="status" aria-live="polite">{counts.failed ? `${counts.failed} failing` : passed ? 'All passed' : 'Results available'}</span>
    </div>
    <ul class="svadmin-ai-test-results__list m-0 grid list-none gap-1 p-0" aria-label="Tests">
      {#each visibleResults as result (result.id)}
        <li class={cn('svadmin-ai-test-results__item rounded-md hover:bg-muted', `svadmin-ai-test-results__item--${result.status}`)}>
          <button class="flex w-full cursor-pointer items-center gap-2 rounded-[inherit] border-0 bg-transparent p-2 text-left text-inherit [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" onclick={() => onselect?.(result)}>
            <span class={cn('svadmin-ai-test-results__icon inline-flex flex-none', result.status === 'passed' ? 'text-success' : result.status === 'failed' ? 'text-destructive' : result.status === 'running' ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true">
              {#if result.status === 'passed'}<Check size={14} />{:else if result.status === 'failed'}<X size={14} />{:else if result.status === 'running'}<CircleDashed size={14} />{:else if result.status === 'todo'}<CircleHelp size={14} />{:else}<Clock3 size={14} />{/if}
            </span>
            <span class="svadmin-ai-test-results__copy grid min-w-0 flex-1 gap-0.5"><strong class="truncate text-[0.78rem]">{result.name}</strong>{#if result.suite || result.file}<small class="truncate text-[0.7rem] text-muted-foreground">{result.suite ?? result.file}</small>{/if}{#if result.message}<small class="svadmin-ai-test-results__message truncate text-[0.7rem] text-destructive">{result.message}</small>{/if}</span>
            <span class="svadmin-ai-test-results__meta grid flex-none justify-items-end text-[0.68rem] text-muted-foreground"><span>{statusLabel(result.status)}</span>{#if result.durationMs !== undefined}<time class="tabular-nums">{formatDuration(result.durationMs)}</time>{/if}</span>
          </button>
        </li>
      {:else}
        <li class="svadmin-ai-test-results__empty p-3 text-center text-[0.78rem] text-muted-foreground">No tests match this filter.</li>
      {/each}
    </ul>
  </div>
</details>
{/if}
