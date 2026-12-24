<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export type ModelSelectorLogoGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & { class?: string; children?: Snippet };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  let { class: className = '', children, ...rest }: ModelSelectorLogoGroupProps = $props();
</script>

<div
  {...rest}
  class={cn(
    'svadmin-ai-model-selector-logo-group flex flex-none items-center [&_img]:box-content [&_img]:rounded-full [&_img]:bg-background [&_img]:p-px [&_img]:outline [&_img]:outline-1 [&_img]:outline-border dark:[&_img]:bg-card [&_img+img]:-ms-1',
    className,
  )}
  data-slot="model-selector-logo-group"
>
  {@render children?.()}
</div>
