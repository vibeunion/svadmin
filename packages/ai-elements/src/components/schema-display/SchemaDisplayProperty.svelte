<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { ChevronRight } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import type { SchemaProperty } from './context.svelte.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'>, SchemaProperty {
    depth?: number;
    class?: string;
    children?: Snippet<[SchemaProperty, number]>;
  }
  let { name, type, required = false, description, properties, items, depth = 0, class: className = '', children, ...rest }: Props = $props();
  const property = $derived(definedOptions({ name, type, required, description, properties, items }));
</script>

{#snippet tree(node: SchemaProperty, level: number)}
  {@const nested = Boolean(node.properties?.length || node.items)}
  {#if nested}<details open={level < 2} class="svadmin-ai-schema-part__property-node group/prop"><summary class="grid cursor-pointer list-none grid-cols-[1rem_auto_auto_auto_minmax(0,1fr)] items-center gap-1.5 py-2.5 pr-3 pl-[calc(0.75rem+var(--schema-level)*1rem)] text-xs [&::-webkit-details-marker]:hidden" style={`--schema-level: ${level}`}><ChevronRight class="transition-transform duration-150 group-open/prop:rotate-90" size={13} aria-hidden="true" /><code class="text-xs">{node.name}</code><span class="rounded-sm border border-border px-1 py-0.5 text-[0.64rem] text-muted-foreground">{node.type}</span>{#if node.required}<strong class="text-[0.64rem] text-destructive">required</strong>{/if}</summary>{#if node.description}<p class="m-0 pr-3 pb-2 pl-[calc(1.75rem+var(--schema-level)*1rem)] text-[0.7rem] text-muted-foreground" style={`--schema-level: ${level}`}>{node.description}</p>{/if}<div class="border-t border-border">{#each node.properties ?? [] as child (child.name)}{@render tree(child, level + 1)}{/each}{#if node.items}{@render tree({ ...node.items, name: `${node.name}[]` }, level + 1)}{/if}</div></details>{:else}<div class="svadmin-ai-schema-part__property-leaf grid grid-cols-[1rem_auto_auto_auto_minmax(0,1fr)] items-center gap-1.5 py-2.5 pr-3 pl-[calc(0.75rem+var(--schema-level)*1rem)] text-xs" style={`--schema-level: ${level}`}><span aria-hidden="true"></span><code class="text-xs">{node.name}</code><span class="rounded-sm border border-border px-1 py-0.5 text-[0.64rem] text-muted-foreground">{node.type}</span>{#if node.required}<strong class="text-[0.64rem] text-destructive">required</strong>{/if}{#if node.description}<p class="col-start-2 col-end-[-1] m-0 p-0 text-[0.7rem] text-muted-foreground">{node.description}</p>{/if}</div>{/if}
{/snippet}
<div {...rest} class={cn('svadmin-ai-schema-part__property', className)} data-slot="schema-display-property">{#if children}{@render children(property, depth)}{:else}{@render tree(property, depth)}{/if}</div>
