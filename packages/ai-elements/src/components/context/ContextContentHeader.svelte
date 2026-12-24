<script lang="ts">
  import type { Snippet } from 'svelte'; import type { HTMLAttributes } from 'svelte/elements'; import { cn } from '../../utils.js'; import { formatContextTokens, useContextContext } from './context-state.svelte.js';
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props(); const context = useContextContext('ContextContentHeader');
  const percent = $derived(context.maxTokens > 0 ? Math.min(100, Math.max(0, context.usedTokens / context.maxTokens * 100)) : 0);
</script>
<div {...rest} class={cn('svadmin-ai-context-part__header grid gap-[.55rem] p-3 [&>div:first-child]:flex [&>div:first-child]:items-center [&>div:first-child]:justify-between [&>div:first-child]:gap-3 [&>div:first-child]:text-xs [&_code]:text-muted-foreground [&_code]:text-[length:.72rem]', className)} data-slot="context-content-header">
  {#if children}{@render children()}{:else}<div><span>{percent.toFixed(1)}%</span><code>{formatContextTokens(context.usedTokens)} / {formatContextTokens(context.maxTokens)}</code></div><div class="svadmin-ai-context-part__meter h-[.35rem] overflow-hidden rounded-full bg-muted [&_span]:block [&_span]:h-full [&_span]:bg-primary" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(percent)}><span style={`width: ${percent}%`}></span></div>{/if}
</div>
