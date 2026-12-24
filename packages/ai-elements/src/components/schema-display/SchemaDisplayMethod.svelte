<script lang="ts">import type { Snippet } from 'svelte'; import type { HTMLAttributes } from 'svelte/elements'; import { cn } from '../../utils.js'; import { useSchemaDisplayContext } from './context.svelte.js'; interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> { class?: string; children?: Snippet; } let { class: className = '', children, ...rest }: Props = $props(); const schema = useSchemaDisplayContext('SchemaDisplayMethod');</script>

<span
  {...rest}
  class={cn(
    'svadmin-ai-schema-part__method inline-flex min-h-[1.4rem] items-center rounded-sm px-1.5 py-0.5 font-mono text-[0.68rem] font-semibold',
    `svadmin-ai-schema-part__method--${schema.method.toLowerCase()}`,
    schema.method.toLowerCase() === 'get'
      ? 'bg-success/15 text-success'
      : schema.method.toLowerCase() === 'post'
        ? 'bg-[var(--info,var(--primary))]/15 text-[var(--info,var(--primary))]'
        : schema.method.toLowerCase() === 'put' || schema.method.toLowerCase() === 'patch'
          ? 'bg-warning/15 text-warning'
          : schema.method.toLowerCase() === 'delete'
            ? 'bg-destructive/15 text-destructive'
            : 'bg-muted text-muted-foreground',
    className,
  )}
  data-slot="schema-display-method"
>{#if children}{@render children()}{:else}{schema.method}{/if}</span>
