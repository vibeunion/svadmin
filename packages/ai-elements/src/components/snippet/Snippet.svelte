<script module lang="ts">
  import type { Snippet as RenderSnippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type SnippetProps = Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    code: string;
    class?: string;
    children?: RenderSnippet;
  };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import { provideSnippetContext } from './context.svelte.js';

  let { code, class: className = '', children, ...rest }: SnippetProps = $props();

  provideSnippetContext({
    get code() { return code; },
  });
</script>

<div
  {...rest}
  class={cn('svadmin-ai min-w-0 svadmin-ai-snippet flex w-full min-w-0 min-h-10 items-center overflow-hidden border border-[var(--input,_var(--border,_currentColor))] rounded-lg bg-[var(--background,_transparent)] text-foreground font-mono', className)}
  data-slot="snippet"
  role="group"
>
  {@render children?.()}
</div>
