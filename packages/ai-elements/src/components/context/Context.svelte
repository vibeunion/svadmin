<script lang="ts">
  import { definedOptions, definedReactiveOptions } from '@svadmin/core/options';

  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { BarChart3, ChevronDown, ChevronUp, CircleAlert } from '@lucide/svelte';
  import { cn, formatCompactNumber } from '../../utils.js';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'title'> {
    used?: number;
    limit?: number;
    usedTokens?: number;
    maxTokens?: number;
    usage?: import('./context-state.svelte.js').ContextUsage;
    modelId?: string;
    inputTokens?: number;
    outputTokens?: number;
    cachedTokens?: number;
    cost?: number;
    currency?: string;
    label?: string;
    open?: boolean;
    defaultOpen?: boolean;
    class?: string;
    children?: Snippet;
    onopenchange?: (open: boolean) => void;
    onOpenChange?: (open: boolean) => void;
  }

  let {
    used = 0,
    limit,
    usedTokens,
    maxTokens,
    usage,
    modelId,
    inputTokens,
    outputTokens,
    cachedTokens,
    cost,
    currency = '$',
    label = 'Context window',
    defaultOpen = false,
    open = $bindable(defaultOpen),
    class: className = '',
    children,
    onopenchange,
    onOpenChange,
    onpointerenter,
    onpointerleave,
    onfocusin,
    onfocusout,
    onkeydown,
    ...rest
  }: Props = $props();

  import { provideContextContext } from './context-state.svelte.js';

  const componentId = $props.id();
  const resolvedUsed = $derived(usedTokens ?? used);
  const resolvedLimit = $derived(maxTokens ?? limit);
  const resolvedInputTokens = $derived(usage?.inputTokens ?? inputTokens);
  const resolvedOutputTokens = $derived(usage?.outputTokens ?? outputTokens);
  const resolvedCachedTokens = $derived(usage?.cachedInputTokens ?? cachedTokens);
  const safeUsed = $derived(Math.max(0, Number.isFinite(resolvedUsed) ? resolvedUsed : 0));
  const safeLimit = $derived(resolvedLimit !== undefined && Number.isFinite(resolvedLimit) && resolvedLimit > 0 ? resolvedLimit : undefined);
  const ratio = $derived(safeLimit ? safeUsed / safeLimit : 0);
  const percent = $derived(Math.min(100, Math.round(ratio * 100)));
  const remaining = $derived(safeLimit ? Math.max(0, safeLimit - safeUsed) : undefined);
  const tone = $derived(percent >= 90 ? 'critical' : percent >= 75 ? 'warning' : 'normal');
  const hasBreakdown = $derived(resolvedInputTokens !== undefined || resolvedOutputTokens !== undefined || resolvedCachedTokens !== undefined || usage?.reasoningTokens !== undefined || cost !== undefined || children);
  let rootElement = $state<HTMLElement>();
  let pointerInside = $state(false);
  let focusInside = $state(false);

  function setOpen(nextOpen: boolean): void {
    if (open === nextOpen) return;
    open = nextOpen;
    onopenchange?.(nextOpen);
    if (onOpenChange !== onopenchange) onOpenChange?.(nextOpen);
  }

  provideContextContext(definedReactiveOptions({
    get usedTokens() { return safeUsed; },
    get maxTokens() { return safeLimit ?? 0; },
    get usage() {
      return usage ?? definedOptions({
        inputTokens: resolvedInputTokens,
        outputTokens: resolvedOutputTokens,
        cachedInputTokens: resolvedCachedTokens,
      });
    },
    get modelId() { return modelId; },
    get cost() { return cost; },
    get currency() { return currency; },
    get open() { return open; },
    setOpen,
  }));

  $effect(() => {
    if (!children || !open || typeof document === 'undefined') return;
    const dismiss = (event: PointerEvent) => { if (rootElement && !rootElement.contains(event.target as Node)) { pointerInside = false; focusInside = false; setOpen(false); } };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  });

  const formatTokens = formatCompactNumber;
</script>

<section
  {...rest}
  bind:this={rootElement}
  class={cn(
    'svadmin-ai-context grid gap-2.5 rounded-lg border border-border bg-card px-4 py-3.5 text-card-foreground',
    `svadmin-ai-context--${tone}`,
    children && 'svadmin-ai-context--compound p-0',
    className,
  )}
  aria-labelledby={children ? undefined : `${componentId}-title`}
  data-slot="context"
  onpointerenter={(event) => { onpointerenter?.(event); if (children && !event.defaultPrevented) { pointerInside = true; setOpen(true); } }}
  onpointerleave={(event) => { onpointerleave?.(event); if (children && !event.defaultPrevented) { pointerInside = false; if (!focusInside) setOpen(false); } }}
  onfocusin={(event) => { onfocusin?.(event); if (children && !event.defaultPrevented) { focusInside = true; setOpen(true); } }}
  onfocusout={(event) => { onfocusout?.(event); if (children && !event.defaultPrevented && !rootElement?.contains(event.relatedTarget as Node | null)) { focusInside = false; if (!pointerInside) setOpen(false); } }}
  onkeydown={(event) => { onkeydown?.(event); if (children && !event.defaultPrevented && event.key === 'Escape') { pointerInside = false; focusInside = false; setOpen(false); } }}
>
  {#if children}
    {@render children()}
  {:else}
  <header class="svadmin-ai-context__header flex items-center justify-between gap-3">
    <div class="svadmin-ai-context__title flex items-center gap-2"><span class="inline-flex text-primary" aria-hidden="true"><BarChart3 size={16} /></span><h3 id={`${componentId}-title`} class="m-0 text-[0.85rem] font-semibold">{label}</h3></div>
    {#if hasBreakdown}
      <button class="svadmin-ai-context__toggle inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[0.72rem] text-primary [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" aria-expanded={open} aria-controls={`${componentId}-details`} onclick={() => setOpen(!open)}>
        {open ? 'Hide details' : 'Details'} {#if open}<ChevronUp size={14} aria-hidden="true" />{:else}<ChevronDown size={14} aria-hidden="true" />{/if}
      </button>
    {/if}
  </header>

  <div class="svadmin-ai-context__summary flex items-center justify-between gap-3">
    <div class="svadmin-ai-context__numbers flex min-w-0 items-baseline gap-1"><strong class="text-base tabular-nums">{formatTokens(safeUsed)}</strong>{#if safeLimit}<span class="text-[0.72rem] text-muted-foreground"> / {formatTokens(safeLimit)} tokens</span>{:else}<span class="text-[0.72rem] text-muted-foreground"> tokens used</span>{/if}</div>
    <span class="svadmin-ai-context__percent text-xs tabular-nums text-muted-foreground" aria-label={`${percent}% of context used`}>{percent}%</span>
  </div>
  <div class="svadmin-ai-context__meter h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent} aria-valuetext={`${formatTokens(safeUsed)} of ${safeLimit ? formatTokens(safeLimit) : 'unknown'} tokens used`}>
    <span
      class={cn(
        'block h-full rounded-full transition-[width] duration-150 motion-reduce:transition-none',
        tone === 'critical' ? 'bg-destructive' : tone === 'warning' ? 'bg-warning' : 'bg-primary',
      )}
      style={`width: ${percent}%`}
    ></span>
  </div>
  {#if tone === 'critical'}<p class="svadmin-ai-context__warning m-0 flex items-center gap-1.5 text-xs text-destructive" role="status"><CircleAlert size={14} aria-hidden="true" /> Context is nearly full.</p>{/if}

  {#if open}
    <div id={`${componentId}-details`} class="svadmin-ai-context__details grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2 border-t border-border pt-2.5 [&_span]:text-[0.7rem] [&_span]:text-muted-foreground [&_strong]:text-[0.78rem] [&_strong]:tabular-nums">
      {#if remaining !== undefined}<div class="grid gap-0.5"><span>Remaining</span><strong>{formatTokens(remaining)}</strong></div>{/if}
      {#if resolvedInputTokens !== undefined}<div class="grid gap-0.5"><span>Input</span><strong>{formatTokens(resolvedInputTokens)}</strong></div>{/if}
      {#if resolvedOutputTokens !== undefined}<div class="grid gap-0.5"><span>Output</span><strong>{formatTokens(resolvedOutputTokens)}</strong></div>{/if}
      {#if usage?.reasoningTokens !== undefined}<div class="grid gap-0.5"><span>Reasoning</span><strong>{formatTokens(usage.reasoningTokens)}</strong></div>{/if}
      {#if resolvedCachedTokens !== undefined}<div class="grid gap-0.5"><span>Cached</span><strong>{formatTokens(resolvedCachedTokens)}</strong></div>{/if}
      {#if cost !== undefined}<div class="grid gap-0.5"><span>Estimated cost</span><strong>{currency}{cost.toFixed(4)}</strong></div>{/if}
    </div>
  {/if}
  {/if}
</section>
