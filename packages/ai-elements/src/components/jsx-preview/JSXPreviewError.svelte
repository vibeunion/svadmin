<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { AlertCircle } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useJSXPreviewContext } from './context.svelte.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    class?: string;
    children?: Snippet<[Error]>;
  };
  let { class: className = '', children, ...rest }: Props = $props();
  const preview = useJSXPreviewContext();
</script>

{#if preview.error}
  <div {...rest} class={cn('svadmin-ai-jsx-preview__error flex items-start gap-[.45rem] mt-2 py-[.6rem] px-[.7rem] border border-[color-mix(in_oklch,_var(--destructive,_currentColor)_45%,_transparent)] rounded-lg bg-[color-mix(in_oklch,_var(--destructive,_currentColor)_8%,_transparent)] text-destructive text-[length:.78rem]', className)} role="alert">
    {#if children}{@render children(preview.error)}{:else}<AlertCircle size={15} aria-hidden="true" /><span>{preview.error.message}</span>{/if}
  </div>
{/if}
