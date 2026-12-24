<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import type { SchemaParameter } from './context.svelte.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'>, SchemaParameter {
    class?: string;
    children?: Snippet<[SchemaParameter]>;
  }
  let { name, type, required = false, description, location, class: className = '', children, ...rest }: Props = $props();
  const parameter = $derived(definedOptions({ name, type, required, description, location }));
</script>
<div {...rest} class={cn('svadmin-ai-schema-part__parameter grid gap-[.3rem] [padding:.65rem_.75rem_.65rem_2.5rem] [&>div]:flex [&>div]:flex-wrap [&>div]:items-center [&>div]:gap-[.4rem] [&_code]:text-xs [&_span]:py-[.08rem] [&_span]:px-[.35rem] [&_span]:border [&_span]:border-border [&_span]:rounded-sm [&_span]:text-muted-foreground [&_span]:text-[length:.65rem] [&_strong]:py-[.08rem] [&_strong]:px-[.35rem] [&_strong]:border [&_strong]:border-border [&_strong]:rounded-sm [&_strong]:text-muted-foreground [&_strong]:text-[length:.65rem] [&_strong]:border-[color-mix(in_srgb,_var(--destructive,_currentColor)_35%,_transparent)] [&_strong]:text-destructive [&_p]:m-0 [&_p]:text-muted-foreground [&_p]:text-[length:.72rem]', className)} data-slot="schema-display-parameter">{#if children}{@render children(parameter)}{:else}<div><code>{name}</code><span>{type}</span>{#if location}<span>{location}</span>{/if}{#if required}<strong>required</strong>{/if}</div>{#if description}<p>{description}</p>{/if}{/if}</div>
