<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { ChevronRight, Folder, FolderOpen } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useFileTreeContext } from './context.svelte.js';
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> { path: string; name: string; class?: string; children?: Snippet; }
  let { path, name, class: className = '', children, ...rest }: Props = $props();
  const tree = useFileTreeContext('FileTreeFolder');
  const expanded = $derived(tree.expandedPaths.has(path));
  const selected = $derived(tree.selectedPath === path);
</script>

<div {...rest} class={cn('svadmin-ai-file-tree-part__folder min-w-0', className)} role="treeitem" aria-expanded={expanded} aria-selected={selected} data-slot="file-tree-folder">
  <div class={cn('svadmin-ai-file-tree-part__row flex min-w-0 items-center gap-1 rounded-md px-1 py-0.5', selected && 'svadmin-ai-file-tree-part__row--selected bg-accent')}>
    <button type="button" class="svadmin-ai-file-tree-part__toggle inline-flex h-7 w-5 cursor-pointer items-center justify-center border-0 bg-transparent text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label={expanded ? `Collapse ${name}` : `Expand ${name}`} aria-expanded={expanded} onclick={() => tree.togglePath(path)}><ChevronRight class={cn('transition-transform duration-100 motion-reduce:transition-none', expanded && 'svadmin-ai-file-tree-part__chevron--open rotate-90')} size={15} aria-hidden="true" /></button>
    <button type="button" class="svadmin-ai-file-tree-part__select flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 border-0 bg-transparent text-left text-[0.78rem] text-inherit [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onclick={() => tree.selectPath(path)}><span class="svadmin-ai-file-tree-part__icon" aria-hidden="true">{#if expanded}<FolderOpen size={15} />{:else}<Folder size={15} />{/if}</span><span class="svadmin-ai-file-tree-part__name">{name}</span></button>
  </div>
  {#if expanded}<div class="svadmin-ai-file-tree-part__children ml-4 border-l border-border pl-1.5">{@render children?.()}</div>{/if}
</div>
