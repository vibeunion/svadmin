<script module lang="ts">
  export type PlanStepStatus = 'pending' | 'active' | 'complete' | 'error' | 'skipped';
  export interface PlanStep {
    id: string;
    title: string;
    description?: string;
    status?: PlanStepStatus;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check, CircleAlert, CircleDot, ListChecks, Minus } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { providePlanContext } from './context.svelte.js';

  interface Props {
    steps?: PlanStep[];
    title?: string;
    description?: string;
    isStreaming?: boolean;
    open?: boolean;
    class?: string;
    children?: Snippet;
    onstepclick?: (step: PlanStep, index: number) => void;
  }

  let {
    steps,
    title = 'Plan',
    description,
    isStreaming = false,
    open = $bindable(true),
    class: className = '',
    children,
    onstepclick,
  }: Props = $props();

  const componentId = $props.id();
  const resolvedSteps = $derived(steps ?? []);
  const completedCount = $derived(resolvedSteps.filter((step) => step.status === 'complete').length);
  const progress = $derived(resolvedSteps.length ? Math.round((completedCount / resolvedSteps.length) * 100) : 0);
  providePlanContext({
    get isStreaming() { return isStreaming; },
    get open() { return open; },
    setOpen(nextOpen) { open = nextOpen; },
  });

  function stepStatus(step: PlanStep): PlanStepStatus {
    return step.status ?? 'pending';
  }
</script>

<section class={cn('svadmin-ai-plan grid gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground', className)} aria-labelledby={children ? undefined : `${componentId}-title`} data-slot="plan">
  {#if children}
    {@render children()}
  {:else}
  <header class="svadmin-ai-plan__header flex items-center justify-between gap-4">
    <div class="svadmin-ai-plan__title-wrap flex min-w-0 items-center gap-2.5">
      <span class="svadmin-ai-plan__icon inline-flex text-primary" aria-hidden="true"><ListChecks size={16} /></span>
      <div>
        <h3 id={`${componentId}-title`} class="m-0 text-[0.95rem] font-semibold">{title}</h3>
        {#if description}<p class="mt-0.5 mb-0 text-[0.8rem] text-muted-foreground">{description}</p>{/if}
      </div>
    </div>
    <div class="svadmin-ai-plan__header-actions flex items-center gap-2.5">
      <span class="svadmin-ai-plan__progress text-xs tabular-nums text-muted-foreground" aria-label={`${completedCount} of ${resolvedSteps.length} steps complete`}>{completedCount}/{resolvedSteps.length}</span>
      <button class="svadmin-ai-plan__toggle cursor-pointer border-0 bg-transparent text-xs text-primary [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" aria-expanded={open} aria-controls={`${componentId}-steps`} onclick={() => { open = !open; }}>
        {open ? 'Hide' : 'Show'} steps
      </button>
    </div>
  </header>

  <div class="svadmin-ai-plan__meter h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress} aria-label="Plan completion">
    <span class="block h-full rounded-full bg-primary transition-[width] duration-150 motion-reduce:transition-none" style={`width: ${progress}%`}></span>
  </div>

  {#if open}
    <ol id={`${componentId}-steps`} class="svadmin-ai-plan__steps m-0 grid list-none gap-0.5 p-0">
      {#each resolvedSteps as step, index (step.id)}
        {@const status = stepStatus(step)}
        {@const markerStatusCls = status === 'active' ? 'border-primary text-primary' : status === 'complete' ? 'border-success text-success' : status === 'error' ? 'border-destructive text-destructive' : 'border-border text-muted-foreground'}
        <li class={cn("svadmin-ai-plan__step relative not-last:after:absolute not-last:after:top-[1.85rem] not-last:after:-bottom-0.5 not-last:after:left-[0.82rem] not-last:after:w-px not-last:after:bg-border not-last:after:content-['']", `svadmin-ai-plan__step--${status}`, status === 'skipped' && 'text-muted-foreground')}>
          {#if onstepclick}
            <button type="button" class="svadmin-ai-plan__step-button relative z-10 flex w-full cursor-pointer items-start gap-2.5 border-0 bg-transparent px-1 py-2 text-left text-inherit [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-current={status === 'active' ? 'step' : undefined} onclick={() => onstepclick?.(step, index)}>
              <span class={cn('svadmin-ai-plan__marker inline-flex size-[1.65rem] flex-none items-center justify-center rounded-full border bg-background text-[0.72rem]', markerStatusCls)} aria-hidden="true">
                {#if status === 'complete'}<Check size={13} />{:else if status === 'error'}<CircleAlert size={13} />{:else if status === 'skipped'}<Minus size={13} />{:else if status === 'active'}<CircleDot size={13} />{:else}<span>{index + 1}</span>{/if}
              </span>
              <span class="svadmin-ai-plan__step-copy grid min-w-0 gap-0.5 pt-0.5"><strong class="text-[0.82rem] font-semibold">{step.title}</strong>{#if step.description}<small class="text-xs leading-[1.4] text-muted-foreground">{step.description}</small>{/if}</span>
            </button>
          {:else}
            <div class="svadmin-ai-plan__step-button relative z-10 flex w-full cursor-default items-start gap-2.5 px-1 py-2 text-left" aria-current={status === 'active' ? 'step' : undefined}>
              <span class={cn('svadmin-ai-plan__marker inline-flex size-[1.65rem] flex-none items-center justify-center rounded-full border bg-background text-[0.72rem]', markerStatusCls)} aria-hidden="true">
                {#if status === 'complete'}<Check size={13} />{:else if status === 'error'}<CircleAlert size={13} />{:else if status === 'skipped'}<Minus size={13} />{:else if status === 'active'}<CircleDot size={13} />{:else}<span>{index + 1}</span>{/if}
              </span>
              <span class="svadmin-ai-plan__step-copy grid min-w-0 gap-0.5 pt-0.5"><strong class="text-[0.82rem] font-semibold">{step.title}</strong>{#if step.description}<small class="text-xs leading-[1.4] text-muted-foreground">{step.description}</small>{/if}</span>
            </div>
          {/if}
        </li>
      {:else}
        <li class="svadmin-ai-plan__empty py-3 text-[0.8rem] text-muted-foreground">No plan steps yet.</li>
      {/each}
    </ol>
  {/if}

  {/if}
</section>
