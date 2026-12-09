<script lang="ts">
  import type { Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import ItemList, {
    type ListItem,
    type ProListGridConfig,
    type ProListMetas,
    type ProListPaginationConfig,
    type ProListProps,
    type ProListRowSelection,
    type ProListToolbarConfig,
  } from '../ItemList.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    metrics?: Snippet;
    toolbar?: Snippet;
    items?: Snippet;
    footer?: Snippet;
    kpis?: Array<{ label: string; value: string | number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>;
    listItems?: ListItem[];
    rows?: ListItem[];
    metas?: ProListMetas;
    listToolbar?: ProListToolbarConfig;
    rowSelection?: ProListRowSelection;
    editable?: ProListProps['editable'];
    pagination?: boolean | ProListPaginationConfig;
    searchable?: boolean;
    bordered?: boolean;
    split?: boolean;
    grid?: boolean | ProListGridConfig;
    showActions?: 'hover' | 'always';
    onMetaAction?: ProListProps['onMetaAction'];
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    metrics,
    toolbar,
    items,
    footer,
    kpis,
    listItems,
    rows,
    metas,
    listToolbar,
    rowSelection,
    editable,
    pagination,
    searchable,
    bordered,
    split,
    grid,
    showActions,
    onMetaAction,
    pageId = 'basic-list',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedListItems = $derived(listItems ?? rows ?? []);
  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
</script>

{#snippet dataMetrics()}
  {#if kpis?.length}
    {#each kpis as kpi (kpi.label)}
      <MetricBlock
        label={kpi.label}
        value={kpi.value}
        {...(kpi.detail ? { detail: kpi.detail } : {})}
        {...(kpi.trend ? { trend: kpi.trend } : {})}
        {...(kpi.trendTone ? { trendTone: kpi.trendTone } : {})}
      />
    {/each}
  {/if}
{/snippet}

{#snippet dataItems()}
  <ItemList
    items={resolvedListItems}
    {...definedOptions({
      metas,
      toolbar: listToolbar,
      rowSelection,
      editable,
      pagination,
      searchable,
      bordered,
      split,
      grid,
      showActions,
      onMetaAction,
    })}
  />
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(hasMetrics ? { metrics: metrics ?? dataMetrics } : {})}
  {...(toolbar ? { toolbar } : {})}
  primary={items ?? dataItems}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '列表' : 'List'}
/>
