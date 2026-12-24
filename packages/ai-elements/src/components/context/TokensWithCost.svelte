<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type TokensWithCostProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> & {
    tokens?: number;
    costText?: string;
    class?: string;
    children?: Snippet<[{ tokens: string; costText?: string }]>;
  };
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { cn, formatCompactNumber } from '../../utils.js';

  let { tokens, costText, class: className = '', children, ...rest }: TokensWithCostProps = $props();
  const formattedTokens = $derived(formatCompactNumber(tokens));
</script>

<span {...rest} class={cn('svadmin-ai-tokens-with-cost tabular-nums', className)} data-slot="tokens-with-cost">
  {#if children}
    {@render children(definedOptions({ tokens: formattedTokens, costText }))}
  {:else}
    {formattedTokens}
    {#if costText}<span class="svadmin-ai-tokens-with-cost__cost ml-2 text-muted-foreground">&bull; {costText}</span>{/if}
  {/if}
</span>
