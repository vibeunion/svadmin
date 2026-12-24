<script lang="ts">
  import type { Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import ContentPageShell from './content/ContentPageShell.svelte';

  interface Props {
    title: string;
    description?: string;
    eyebrow?: string;
    actions?: Snippet;
    footer?: Snippet;
    children: Snippet;
    width?: 'narrow' | 'default' | 'wide';
    class?: string;
  }

  let {
    title,
    description,
    eyebrow,
    actions,
    footer,
    children,
    width = 'default',
    class: className = '',
  }: Props = $props();
</script>

<ContentPageShell
  {title}
  {...definedOptions({ description, eyebrow, actions })}
  {width}
  class={className}
>
  <div class="configuration-page__content grid gap-6">
    {@render children()}
  </div>
  {#if footer}
    <footer class="configuration-page__footer mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-border bg-background py-3 max-sm:justify-stretch max-sm:[&_button]:flex-1">
      {@render footer()}
    </footer>
  {/if}
</ContentPageShell>
