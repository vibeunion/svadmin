<script module lang="ts">
  export type TaskStatus = 'queued' | 'running' | 'complete' | 'failed' | 'cancelled';
  export interface TaskStep {
    id: string;
    title?: string;
    status?: 'pending' | 'running' | 'complete' | 'failed';
    detail?: string;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check, CircleAlert, Clock3, LoaderCircle, Play, RotateCcw, Square } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { provideTaskContext } from './context.svelte.js';

  interface Props {
    id?: string;
    title?: string;
    description?: string;
    status?: TaskStatus;
    progress?: number;
    steps?: TaskStep[];
    open?: boolean;
    disabled?: boolean;
    class?: string;
    children?: Snippet;
    oncancel?: () => void | Promise<void>;
    onretry?: () => void | Promise<void>;
    onresume?: () => void | Promise<void>;
  }

  let {
    id,
    title,
    description,
    status = 'queued',
    progress,
    steps = [],
    open = $bindable(false),
    disabled = false,
    class: className = '',
    children,
    oncancel,
    onretry,
    onresume,
  }: Props = $props();

  const componentId = $props.id();
  const titleId = $derived(id ? `${id}-title` : `${componentId}-title`);
  provideTaskContext({ get open() { return open; }, setOpen(nextOpen) { open = nextOpen; } });
  let busy = $state(false);
  const normalizedProgress = $derived(typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : undefined);
  const statusLabel = $derived.by(() => {
    switch (status) {
      case 'running': return 'Running';
      case 'complete': return 'Complete';
      case 'failed': return 'Failed';
      case 'cancelled': return 'Cancelled';
      default: return 'Queued';
    }
  });

  async function invoke(action?: () => void | Promise<void>) {
    if (!action || disabled || busy) return;
    busy = true;
    try {
      await action();
    } finally {
      busy = false;
    }
  }
</script>

<article id={id} class={cn('svadmin-ai-task grid gap-3 rounded-lg border border-border bg-card px-4 py-3.5 text-card-foreground', `svadmin-ai-task--${status}`, className)} aria-labelledby={children ? undefined : titleId} data-slot="task">
  {#if children}
    {@render children()}
  {:else}
  <header class="svadmin-ai-task__header flex items-start justify-between gap-4 max-[36rem]:flex-col">
    <div class="svadmin-ai-task__summary flex min-w-0 items-start gap-2.5">
      <span
        class={cn(
          'svadmin-ai-task__status inline-flex size-7 flex-none items-center justify-center rounded-full',
          status === 'running'
            ? 'bg-primary/15 text-primary'
            : status === 'complete'
              ? 'bg-success/15 text-success'
              : status === 'failed'
                ? 'bg-destructive/15 text-destructive'
                : 'bg-muted text-muted-foreground',
        )}
        aria-hidden="true"
      >
        {#if status === 'running'}<LoaderCircle class="svadmin-ai-task__spin animate-spin motion-reduce:animate-none" size={16} />
        {:else if status === 'complete'}<Check size={16} />
        {:else if status === 'failed'}<CircleAlert size={16} />
        {:else if status === 'cancelled'}<Square size={14} />
        {:else}<Clock3 size={16} />{/if}
      </span>
      <div class="svadmin-ai-task__copy min-w-0">
        <h3 id={titleId} class="mt-0.5 mb-0 text-[0.88rem] font-semibold">{title ?? 'Task'}</h3>
        {#if description}<p class="mt-1 mb-0 text-[0.78rem] leading-[1.4] text-muted-foreground">{description}</p>{/if}
      </div>
    </div>
    <div class="svadmin-ai-task__controls flex flex-none flex-col items-end gap-1 max-[36rem]:w-full max-[36rem]:flex-row max-[36rem]:items-center max-[36rem]:justify-between">
      <span class="svadmin-ai-task__label text-[0.72rem] whitespace-nowrap text-muted-foreground">{statusLabel}</span>
      {#if steps.length > 0 || children}
        <button class="svadmin-ai-task__toggle cursor-pointer border-0 bg-transparent p-0 text-[0.72rem] text-primary [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" aria-expanded={open} onclick={() => { open = !open; }}>
          {open ? 'Hide details' : 'Show details'}
        </button>
      {/if}
    </div>
  </header>

  {#if normalizedProgress !== undefined}
    <div class="svadmin-ai-task__progress h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={normalizedProgress} aria-label={`${title ?? 'Task'} progress`}>
      <span class="block h-full rounded-full bg-primary transition-[width] duration-150 motion-reduce:transition-none" style={`width: ${normalizedProgress}%`}></span>
    </div>
  {/if}

  {#if open}
    <div class="svadmin-ai-task__details grid gap-2.5 border-t border-border pt-3">
      {#if steps.length > 0}
        <ol class="svadmin-ai-task__steps m-0 grid list-none gap-1.5 p-0">
          {#each steps as step, index (step.id)}
            {@const stepStatus = step.status ?? 'pending'}
            <li class={cn('svadmin-ai-task__step flex items-start gap-2 text-[0.78rem] text-muted-foreground', `svadmin-ai-task__step--${stepStatus}`)}>
              <span
                class={cn(
                  'svadmin-ai-task__step-marker inline-flex size-5 flex-none items-center justify-center rounded-full border text-[0.68rem]',
                  stepStatus === 'complete'
                    ? 'border-success text-success'
                    : stepStatus === 'running'
                      ? 'border-primary text-primary'
                      : stepStatus === 'failed'
                        ? 'border-destructive text-destructive'
                        : 'border-border',
                )}
                aria-hidden="true"
              >{#if stepStatus === 'complete'}<Check size={12} />{:else if stepStatus === 'running'}<LoaderCircle class="svadmin-ai-task__spin animate-spin motion-reduce:animate-none" size={12} />{:else if stepStatus === 'failed'}<CircleAlert size={12} />{:else}{index + 1}{/if}</span>
              <span class="grid gap-0.5"><strong class="font-medium text-foreground">{step.title}</strong>{#if step.detail}<small class="text-[0.72rem] leading-[1.4]">{step.detail}</small>{/if}</span>
            </li>
          {/each}
        </ol>
      {/if}
    </div>
  {/if}

  {#if status === 'running' && oncancel || status === 'failed' && onretry || status === 'cancelled' && onresume}
    <footer class="svadmin-ai-task__actions flex justify-end gap-2">
      {#if status === 'running' && oncancel}<button type="button" class="svadmin-ai-task__button svadmin-ai-task__button--ghost inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 py-1.5 text-[0.78rem] text-foreground [font:inherit] enabled:hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" disabled={disabled || busy} onclick={() => invoke(oncancel)}><Square size={14} aria-hidden="true" /> Cancel</button>{/if}
      {#if status === 'failed' && onretry}<button type="button" class="svadmin-ai-task__button inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-transparent bg-primary px-2.5 py-1.5 text-[0.78rem] text-primary-foreground [font:inherit] enabled:hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" disabled={disabled || busy} onclick={() => invoke(onretry)}><RotateCcw size={14} aria-hidden="true" /> {busy ? 'Retrying…' : 'Retry'}</button>{/if}
      {#if status === 'cancelled' && onresume}<button type="button" class="svadmin-ai-task__button inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-transparent bg-primary px-2.5 py-1.5 text-[0.78rem] text-primary-foreground [font:inherit] enabled:hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" disabled={disabled || busy} onclick={() => invoke(onresume)}><Play size={14} aria-hidden="true" /> Resume</button>{/if}
    </footer>
  {/if}
  {/if}
</article>
