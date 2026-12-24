<script module lang="ts">
  export type FileTreeNodeType = 'file' | 'directory';

  export interface FileTreeNode {
    id: string;
    name: string;
    type: FileTreeNodeType;
    path?: string;
    children?: FileTreeNode[];
    disabled?: boolean;
    metadata?: string;
  }

  export interface FileTreeRenderContext {
    node: FileTreeNode;
    depth: number;
    selected: boolean;
    expanded: boolean;
  }
</script>

<script lang="ts">
  import { definedOptions, definedReactiveOptions } from '@svadmin/core/options';

  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { ChevronRight, File, Folder, FolderOpen } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { provideFileTreeContext } from './context.svelte.js';

  interface FlatNode {
    node: FileTreeNode;
    depth: number;
    parentId?: string;
  }

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'onselect' | 'ontoggle'> {
    nodes?: FileTreeNode[];
    label?: string;
    id?: string;
    selectedId?: string;
    expandedIds?: string[];
    expanded?: ReadonlySet<string>;
    defaultExpanded?: ReadonlySet<string>;
    selectedPath?: string;
    class?: string;
    node?: Snippet<[FileTreeRenderContext]>;
    children?: Snippet;
    onselect?: (node: FileTreeNode) => void;
    ontoggle?: (node: FileTreeNode, expanded: boolean) => void;
    onSelect?: (path: string) => void;
    onExpandedChange?: (expanded: Set<string>) => void;
  }

  let {
    nodes = [],
    label = 'Files',
    id,
    selectedId = $bindable(),
    expandedIds = $bindable<string[]>([]),
    expanded,
    defaultExpanded,
    selectedPath,
    class: className = '',
    node: nodeSnippet,
    children,
    onselect,
    ontoggle,
    onSelect,
    onExpandedChange,
    ...rest
  }: Props = $props();

  let focusedId = $state<string | undefined>();
  let internalExpanded = $state<Set<string> | undefined>();
  const generatedId = $props.id();
  const treeId = $derived(id ?? generatedId);
  const expandedSet = $derived(expanded ?? internalExpanded ?? (expandedIds.length ? new Set(expandedIds) : new Set(defaultExpanded ?? [])));
  const activeSelectedPath = $derived(selectedPath ?? selectedId);
  const flatNodes = $derived(flattenNodes(nodes, expandedSet));
  const activeFocusedId = $derived(flatNodes.some((entry) => entry.node.id === focusedId) ? focusedId : activeSelectedPath ?? flatNodes[0]?.node.id);

  function flattenNodes(source: FileTreeNode[], expanded: ReadonlySet<string>, depth = 1, parentId?: string): FlatNode[] {
    const flattened: FlatNode[] = [];
    for (const node of source) {
      flattened.push(definedOptions({ node, depth, parentId }));
      if (node.type === 'directory' && expanded.has(node.id) && node.children?.length) {
        flattened.push(...flattenNodes(node.children, expanded, depth + 1, node.id));
      }
    }
    return flattened;
  }

  function isDirectory(node: FileTreeNode): boolean {
    return node.type === 'directory';
  }

  function toggle(node: FileTreeNode, force?: boolean): void {
    if (!isDirectory(node) || node.disabled) return;
    const nextExpanded = force ?? !expandedSet.has(node.id);
    const next = new Set(expandedSet);
    if (nextExpanded) next.add(node.id); else next.delete(node.id);
    if (expanded === undefined) { internalExpanded = next; expandedIds = [...next]; }
    ontoggle?.(node, nextExpanded);
    onExpandedChange?.(next);
  }

  function select(node: FileTreeNode): void {
    if (node.disabled) return;
    focusedId = node.id;
    if (selectedPath === undefined) selectedId = node.id;
    onselect?.(node);
    onSelect?.(node.path ?? node.id);
  }

  function focusNode(nodeId: string): void {
    focusedId = nodeId;
    if (typeof document === 'undefined') return;
    queueMicrotask(() => document.getElementById(domId(nodeId))?.focus());
  }

  function domId(nodeId: string): string {
    return `${treeId}-node-${encodeURIComponent(nodeId)}`;
  }

  provideFileTreeContext(definedReactiveOptions({
    get selectedPath() { return activeSelectedPath; },
    get expandedPaths() { return expandedSet; },
    get onSelect() { return onSelect; },
    get onExpandedChange() { return onExpandedChange; },
    selectPath(path: string) { if (selectedPath === undefined) selectedId = path; onSelect?.(path); },
    togglePath(path: string) {
      const next = new Set(expandedSet);
      if (next.has(path)) next.delete(path); else next.add(path);
      if (expanded === undefined) { internalExpanded = next; expandedIds = [...next]; }
      onExpandedChange?.(next);
    },
  }));

  function handleKeydown(event: KeyboardEvent, entry: FlatNode, index: number): void {
    const { node } = entry;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = flatNodes[Math.min(index + 1, flatNodes.length - 1)];
      if (next) focusNode(next.node.id);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const previous = flatNodes[Math.max(index - 1, 0)];
      if (previous) focusNode(previous.node.id);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      if (flatNodes[0]) focusNode(flatNodes[0].node.id);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      const last = flatNodes.at(-1);
      if (last) focusNode(last.node.id);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (isDirectory(node) && !expandedSet.has(node.id)) toggle(node, true);
      else if (isDirectory(node)) {
        const child = flatNodes[index + 1];
        if (child?.parentId === node.id) focusNode(child.node.id);
      }
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (isDirectory(node) && expandedSet.has(node.id)) toggle(node, false);
      else if (entry.parentId) focusNode(entry.parentId);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(node);
      if (isDirectory(node)) toggle(node);
    }
  }
</script>

<section {...rest} class={cn('svadmin-ai-file-tree overflow-hidden rounded-lg border border-border bg-card text-card-foreground', className)} role={children && nodes.length === 0 ? 'tree' : undefined} data-slot="file-tree">
  <div class="svadmin-ai-file-tree__header flex items-center justify-between gap-3 border-b border-border px-3 py-2.5">
    <h3 class="m-0 text-[0.82rem] font-semibold">{label}</h3>
    <span class="text-[0.7rem] text-muted-foreground">{flatNodes.length} visible</span>
  </div>
  <div class="svadmin-ai-file-tree__tree grid max-h-[30rem] overflow-auto p-1.5" role={children && nodes.length === 0 ? undefined : 'tree'} aria-label={children && nodes.length === 0 ? undefined : label}>
    {#if children && nodes.length === 0}
      {@render children()}
    {:else}
    {#each flatNodes as entry, index (entry.node.id)}
      {@const itemExpanded = isDirectory(entry.node) ? expandedSet.has(entry.node.id) : undefined}
      {@const itemSelected = activeSelectedPath === entry.node.id || activeSelectedPath === entry.node.path}
      <button
        id={domId(entry.node.id)}
        type="button"
        role="treeitem"
        class={cn(
          'svadmin-ai-file-tree__item flex w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md border-0 py-1.5 pr-2 pl-[calc(0.5rem+var(--tree-depth)*1rem)] text-left [font:inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
          itemSelected ? 'svadmin-ai-file-tree__item--selected bg-accent text-accent-foreground' : 'bg-transparent text-inherit enabled:hover:bg-muted',
        )}
        style={`--tree-depth: ${entry.depth - 1}`}
        aria-level={entry.depth}
        aria-expanded={itemExpanded}
        aria-selected={itemSelected}
        aria-disabled={entry.node.disabled}
        tabindex={activeFocusedId === entry.node.id ? 0 : -1}
        disabled={entry.node.disabled}
        onclick={() => select(entry.node)}
        ondblclick={() => toggle(entry.node)}
        onfocus={() => { focusedId = entry.node.id; }}
        onkeydown={(event) => handleKeydown(event, entry, index)}
      >
        <span class={cn('svadmin-ai-file-tree__chevron inline-flex w-3.5 flex-none transition-transform duration-100 motion-reduce:transition-none', itemExpanded && 'svadmin-ai-file-tree__chevron--open rotate-90')} aria-hidden="true">
          {#if isDirectory(entry.node)}<ChevronRight size={14} />{/if}
        </span>
        <span class="svadmin-ai-file-tree__icon inline-flex flex-none text-muted-foreground" aria-hidden="true">
          {#if isDirectory(entry.node)}{#if itemExpanded}<FolderOpen size={15} />{:else}<Folder size={15} />{/if}{:else}<File size={15} />{/if}
        </span>
        {#if nodeSnippet}
          {@render nodeSnippet({ node: entry.node, depth: entry.depth, selected: itemSelected, expanded: itemExpanded ?? false })}
        {:else}
          <span class="svadmin-ai-file-tree__name min-w-0 flex-1 truncate text-[0.78rem]">{entry.node.name}</span>
          {#if entry.node.metadata}<span class="svadmin-ai-file-tree__metadata flex-none text-[0.68rem] text-muted-foreground">{entry.node.metadata}</span>{/if}
        {/if}
      </button>
    {:else}
      <p class="svadmin-ai-file-tree__empty m-0 p-3 text-center text-[0.78rem] text-muted-foreground">No files available.</p>
    {/each}
    {/if}
  </div>
</section>
