<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export type ModelSelectorShortcutProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> & { class?: string; children?: Snippet };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  let { class: className = '', children, ...rest }: ModelSelectorShortcutProps = $props();
</script>

<span {...rest} class={cn('svadmin-ai-model-selector-shortcut ms-auto text-muted-foreground text-xs tracking-normal', className)} data-slot="model-selector-shortcut">
  {@render children?.()}
</span>
