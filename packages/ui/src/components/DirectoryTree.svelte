<script lang="ts">
  import { FileText, Folder, FolderOpen } from '@lucide/svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { Input } from './ui/input/index.js';
  import Tree, { type TreeNode } from './Tree.svelte';
  import type { TreeFieldNames } from './tree-utils.js';

  let {
    nodes = [],
    selectedKeys = $bindable<string[]>([]),
    expandedKeys = $bindable<string[] | undefined>(undefined),
    checkedKeys = $bindable<string[]>([]),
    searchValue = $bindable(''),
    defaultExpandedKeys,
    defaultExpandAll = false,
    multiple = false,
    checkable = false,
    searchable = false,
    showLine = false,
    blockNode = true,
    expandAction = 'click',
    fieldNames,
    class: className = '',
    onselect,
    oncheck,
    onexpand,
    ondoubleclick,
  }: {
    nodes?: TreeNode[];
    selectedKeys?: string[];
    expandedKeys?: string[];
    checkedKeys?: string[];
    searchValue?: string;
    defaultExpandedKeys?: string[];
    defaultExpandAll?: boolean;
    multiple?: boolean;
    checkable?: boolean;
    searchable?: boolean;
    showLine?: boolean;
    blockNode?: boolean;
    expandAction?: false | 'click' | 'doubleClick';
    fieldNames?: TreeFieldNames;
    class?: string;
    onselect?: (keys: string[], selectedNodes: TreeNode[]) => void;
    oncheck?: (keys: string[]) => void;
    onexpand?: (keys: string[]) => void;
    ondoubleclick?: (node: TreeNode) => void;
  } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const filterPlaceholder = $derived.by(() => {
    const override = config.localeMessages?.['directoryTree.filterPlaceholder'];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t('directoryTree.filterPlaceholder') : translateForLocale(activeLocale, 'directoryTree.filterPlaceholder');
    if (translated && translated !== 'directoryTree.filterPlaceholder') return translated;
    return normalizedTarget.startsWith('zh') ? '筛选文件…' : 'Filter files...';
  });
</script>

<div class={cn('svadmin-directory-tree space-y-2 rounded-md border border-border/60 bg-card p-2', className)} data-svadmin-component="DirectoryTree">
  {#if searchable}
    <Input bind:value={searchValue} size="sm" placeholder={filterPlaceholder} />
  {/if}
  <Tree
    {nodes}
    bind:selectedKeys
    bind:expandedKeys
    bind:checkedKeys
    {defaultExpandedKeys}
    {defaultExpandAll}
    {multiple}
    {checkable}
    {searchValue}
    {showLine}
    {blockNode}
    actionOnClick={expandAction === 'click' ? 'expand' : undefined}
    expandOnDoubleClick={expandAction === 'doubleClick'}
    {fieldNames}
    onselect={(keys, selectedNodes) => onselect?.(keys, selectedNodes)}
    oncheck={(keys) => oncheck?.(keys)}
    onexpand={(keys) => onexpand?.(keys)}
    {ondoubleclick}
  >
    {#snippet icon({ node, expanded })}
      {#if node.children && node.children.length > 0 && !node.isLeaf}
        {#if expanded}
          <FolderOpen class="h-4 w-4 text-primary" aria-hidden="true" />
        {:else}
          <Folder class="h-4 w-4 text-primary" aria-hidden="true" />
        {/if}
      {:else}
        <FileText class="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      {/if}
    {/snippet}
  </Tree>
</div>
