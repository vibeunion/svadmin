<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useSnippetContext } from './context.svelte.js';

  type Props = Omit<HTMLInputAttributes, 'class' | 'readonly' | 'value'> & { class?: string };
  let { class: className = '', ariaLabel = 'Code snippet', ...rest }: Props & { ariaLabel?: string } = $props();
  const context = useSnippetContext('SnippetInput');
</script>

<input
  {...rest}
  class={cn('svadmin-ai-snippet-input min-w-0 flex-1 self-stretch border-0 outline-none bg-transparent text-foreground [font:inherit] text-[length:0.8125rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[-2px]', className)}
  data-slot="snippet-input"
  aria-label={ariaLabel}
  readonly
  value={context.code}
/>
