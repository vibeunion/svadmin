<script module lang="ts">
  export type AIFileTreeSemanticSlot = 'root' | 'header' | 'row' | 'label' | 'badge';
  export type AIFileChangeStatus = 'added' | 'modified' | 'deleted';

  export interface AIFileTreeNode {
    readonly path: string;
    readonly name?: string;
    readonly kind?: 'file' | 'folder';
    readonly status?: AIFileChangeStatus;
    readonly additions?: number;
    readonly deletions?: number;
    readonly badge?: string;
    readonly disabled?: boolean;
    readonly children?: readonly AIFileTreeNode[];
  }

  export interface AIFileTreeProps {
    nodes?: readonly AIFileTreeNode[];
    paths?: readonly string[];
    title?: string;
    selectedPath?: string | undefined;
    expandedPaths?: string[] | undefined;
    defaultExpandAll?: boolean;
    onSelect?: (path: string, node: AIFileTreeNode) => void;
    onToggleExpand?: (path: string, expanded: boolean) => void;
    classNames?: Partial<Readonly<Record<AIFileTreeSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<AIFileTreeSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }

  interface MutableFolderNode {
    path: string;
    name: string;
    kind: 'file' | 'folder';
    childrenMap: Map<string, MutableFolderNode>;
  }

  /**
   * Builds a deterministic sorted folder-first tree from flat POSIX file paths.
   */
  export function buildAIFileTreeFromPaths(flatPaths: readonly string[]): readonly AIFileTreeNode[] {
    const rootMap = new Map<string, MutableFolderNode>();

    for (const rawPath of flatPaths) {
      const cleaned = rawPath.trim().replace(/^\/+|\/+$/gu, '');
      if (!cleaned) continue;
      const segments = cleaned.split('/').filter(Boolean);
      let currentMap = rootMap;
      let prefix = '';

      for (let i = 0; i < segments.length; i += 1) {
        const seg = segments[i];
        if (!seg) continue;
        const nextPath = prefix ? `${prefix}/${seg}` : seg;
        const isLast = i === segments.length - 1;
        let existing = currentMap.get(seg);
        if (!existing) {
          existing = {
            path: nextPath,
            name: seg,
            kind: isLast ? 'file' : 'folder',
            childrenMap: new Map(),
          };
          currentMap.set(seg, existing);
        } else if (!isLast) {
          existing.kind = 'folder';
        }
        currentMap = existing.childrenMap;
        prefix = nextPath;
      }
    }

    function freezeMap(map: Map<string, MutableFolderNode>): AIFileTreeNode[] {
      const list = [...map.values()].sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      return list.map((item) => {
        const children = freezeMap(item.childrenMap);
        return {
          path: item.path,
          name: item.name,
          kind: item.kind,
          ...(children.length > 0 ? { children } : {}),
        };
      });
    }

    return freezeMap(rootMap);
  }
</script>

<script lang="ts">
  import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen } from '@lucide/svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  interface FlattenedTreeRow {
    readonly node: AIFileTreeNode;
    readonly name: string;
    readonly depth: number;
    readonly isFolder: boolean;
    readonly isExpanded: boolean;
    readonly parentPath: string | null;
  }

  let {
    nodes,
    paths,
    title,
    selectedPath = $bindable<string | undefined>(undefined),
    expandedPaths = $bindable<string[] | undefined>(undefined),
    defaultExpandAll = true,
    onSelect,
    onToggleExpand,
    classNames,
    styles,
    class: className = '',
    style,
  }: AIFileTreeProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AIFileTreeSemanticSlot>(aiContext, 'AIFileTree', classNames, styles),
  );

  const treeNodes = $derived.by<readonly AIFileTreeNode[]>(() => {
    if (nodes && nodes.length > 0) return nodes;
    if (paths && paths.length > 0) return buildAIFileTreeFromPaths(paths);
    return [];
  });

  function collectAllFolderPaths(list: readonly AIFileTreeNode[]): string[] {
    const out: string[] = [];
    for (const n of list) {
      const isFolder = n.kind === 'folder' || Boolean(n.children && n.children.length > 0);
      if (isFolder) {
        out.push(n.path);
        if (n.children) out.push(...collectAllFolderPaths(n.children));
      }
    }
    return out;
  }

  let internalExpanded = $state<string[]>([]);
  let seededDefault = $state(false);

  $effect(() => {
    if (!seededDefault && expandedPaths === undefined && defaultExpandAll && treeNodes.length > 0) {
      internalExpanded = collectAllFolderPaths(treeNodes);
      seededDefault = true;
    }
  });

  const activeExpandedSet = $derived(new Set(expandedPaths ?? internalExpanded));

  function setExpandedSet(nextSet: Set<string>, toggledPath: string, nowExpanded: boolean): void {
    const arr = [...nextSet];
    if (expandedPaths !== undefined) {
      expandedPaths = arr;
    } else {
      internalExpanded = arr;
    }
    onToggleExpand?.(toggledPath, nowExpanded);
  }

  function toggleFolder(path: string): void {
    const next = new Set(activeExpandedSet);
    const willExpand = !next.has(path);
    if (willExpand) next.add(path);
    else next.delete(path);
    setExpandedSet(next, path, willExpand);
  }

  const visibleRows = $derived.by<readonly FlattenedTreeRow[]>(() => {
    const rows: FlattenedTreeRow[] = [];
    function walk(list: readonly AIFileTreeNode[], depth: number, parentPath: string | null): void {
      for (const n of list) {
        const isFolder = n.kind === 'folder' || Boolean(n.children && n.children.length > 0);
        const isExpanded = isFolder && activeExpandedSet.has(n.path);
        const baseName = n.name ?? (n.path.split('/').filter(Boolean).pop() ?? n.path);
        rows.push({
          node: n,
          name: baseName,
          depth,
          isFolder,
          isExpanded,
          parentPath,
        });
        if (isFolder && isExpanded && n.children) {
          walk(n.children, depth + 1, n.path);
        }
      }
    }
    walk(treeNodes, 0, null);
    return rows;
  });

  let focusedIndex = $state(0);

  function activateRow(row: FlattenedTreeRow, idx: number): void {
    if (row.node.disabled) return;
    focusedIndex = idx;
    if (row.isFolder) {
      toggleFolder(row.node.path);
    } else {
      selectedPath = row.node.path;
      onSelect?.(row.node.path, row.node);
    }
  }

  function handleTreeKeyDown(event: KeyboardEvent): void {
    const count = visibleRows.length;
    if (count === 0) return;
    const currentIdx = Math.min(count - 1, Math.max(0, focusedIndex));
    const currentRow = visibleRows[currentIdx];
    if (!currentRow) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusedIndex = Math.min(count - 1, currentIdx + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusedIndex = Math.max(0, currentIdx - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusedIndex = 0;
    } else if (event.key === 'End') {
      event.preventDefault();
      focusedIndex = count - 1;
    } else if (event.key === 'ArrowRight') {
      if (currentRow.isFolder && !currentRow.isExpanded) {
        event.preventDefault();
        toggleFolder(currentRow.node.path);
      } else if (currentRow.isFolder && currentRow.isExpanded && currentIdx + 1 < count) {
        event.preventDefault();
        focusedIndex = currentIdx + 1;
      }
    } else if (event.key === 'ArrowLeft') {
      if (currentRow.isFolder && currentRow.isExpanded) {
        event.preventDefault();
        toggleFolder(currentRow.node.path);
      } else if (currentRow.parentPath) {
        const parentIdx = visibleRows.findIndex((r) => r.node.path === currentRow.parentPath);
        if (parentIdx >= 0) {
          event.preventDefault();
          focusedIndex = parentIdx;
        }
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activateRow(currentRow, currentIdx);
    }
  }

  function statusBadgeMeta(status: AIFileChangeStatus | undefined): { code: string; cls: string } | null {
    if (status === 'added') return { code: 'A', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' };
    if (status === 'modified') return { code: 'M', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' };
    if (status === 'deleted') return { code: 'D', cls: 'bg-destructive/15 text-destructive line-through' };
    return null;
  }
</script>

<div
  class={cn(
    'flex w-full flex-col overflow-hidden rounded-md border border-border bg-card text-foreground',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  dir={aiContext.dir}
  data-svadmin-component="AIFileTree"
  data-slot="ai-file-tree-root"
  data-testid="ai-file-tree"
>
  {#if title}
    <div
      class={cn(
        'flex items-center justify-between border-b border-border bg-[var(--svadmin-fill-1)] px-3 py-1.5 text-xs font-medium text-muted-foreground',
        semantic.classes['header'],
      )}
      style={semantic.styles['header']}
      data-slot="ai-file-tree-header"
    >
      <span class="truncate">{title}</span>
    </div>
  {/if}

  <div
    role="tree"
    tabindex="0"
    aria-label={title ?? (aiContext.locale === 'zh-CN' ? '工作区文件树' : 'Workspace file tree')}
    class="flex flex-col py-1 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
    onkeydown={handleTreeKeyDown}
  >
    {#each visibleRows as row, idx (row.node.path)}
      {@const isSelected = !row.isFolder && selectedPath === row.node.path}
      {@const isFocused = idx === focusedIndex}
      {@const statusMeta = statusBadgeMeta(row.node.status)}
      <button
        type="button"
        role="treeitem"
        tabindex={isFocused ? 0 : -1}
        aria-expanded={row.isFolder ? row.isExpanded : undefined}
        aria-selected={isSelected}
        disabled={row.node.disabled}
        class={cn(
          'flex h-7 w-full items-center justify-between gap-2 pe-2.5 text-start text-xs transition-colors',
          isSelected
            ? 'bg-primary/12 font-medium text-primary'
            : isFocused
              ? 'bg-[var(--svadmin-fill-2)] text-foreground'
              : 'text-foreground hover:bg-[var(--svadmin-fill-2)]',
          row.node.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          semantic.classes['row'],
        )}
        style={[`padding-inline-start: ${row.depth * 14 + 8}px`, semantic.styles['row']].filter(Boolean).join('; ')}
        data-slot="ai-file-tree-row"
        data-path={row.node.path}
        data-kind={row.isFolder ? 'folder' : 'file'}
        data-testid="ai-file-tree-node-{row.node.path}"
        onclick={() => activateRow(row, idx)}
      >
        <span class="flex min-w-0 flex-1 items-center gap-1.5">
          {#if row.isFolder}
            {#if row.isExpanded}
              <ChevronDown class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <FolderOpen class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            {:else}
              <ChevronRight class="size-3.5 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
              <Folder class="size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            {/if}
          {:else}
            <span class="inline-block w-3.5 shrink-0" aria-hidden="true"></span>
            <FileCode2 class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          {/if}
          <span
            class={cn(
              'truncate font-mono text-[12px]',
              row.node.status === 'deleted' && 'line-through opacity-75',
              semantic.classes['label'],
            )}
            style={semantic.styles['label']}
            data-slot="ai-file-tree-label"
          >
            {row.name}
          </span>
        </span>

        <span class="flex shrink-0 items-center gap-1 tabular-nums">
          {#if typeof row.node.additions === 'number' && row.node.additions > 0}
            <span class="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              +{row.node.additions}
            </span>
          {/if}
          {#if typeof row.node.deletions === 'number' && row.node.deletions > 0}
            <span class="text-[11px] font-medium text-destructive">
              -{row.node.deletions}
            </span>
          {/if}
          {#if row.node.badge}
            <span class="rounded-[2px] bg-[var(--svadmin-fill-2)] px-1 py-0.5 text-[10px] text-muted-foreground">
              {row.node.badge}
            </span>
          {/if}
          {#if statusMeta}
            <span
              class={cn(
                'inline-flex h-4 min-w-4 items-center justify-center rounded-[2px] px-1 text-[10px] font-semibold',
                statusMeta.cls,
                semantic.classes['badge'],
              )}
              style={semantic.styles['badge']}
              data-slot="ai-file-tree-badge"
            >
              {statusMeta.code}
            </span>
          {/if}
        </span>
      </button>
    {/each}
  </div>
</div>
