<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { listText } from './list-i18n.js';
  import ListPagination from './ListPagination.svelte';

  interface Props {
    label: string;
    total: number;
    loadedCount?: number | undefined;
    page: number;
    totalPages: number;
    rangeStart?: number | undefined;
    rangeEnd?: number | undefined;
    pageSize?: number | undefined;
    pageSizeOptions?: readonly number[] | undefined;
    pageSizeLabel?: string | undefined;
    showSummary?: boolean | undefined;
    truncated?: boolean;
    maxRecords?: number | undefined;
    note?: string | undefined;
    sectionId?: string | undefined;
    onPageChange: (page: number) => void;
    onPageSizeChange?: ((pageSize: number) => void) | undefined;
    class?: string | undefined;
  }

  let {
    label,
    total,
    loadedCount = total,
    page,
    totalPages,
    rangeStart = 0,
    rangeEnd = 0,
    pageSize,
    pageSizeOptions,
    pageSizeLabel,
    showSummary = false,
    truncated = false,
    maxRecords = 1000,
    note = '',
    sectionId,
    onPageChange,
    onPageSizeChange,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
</script>

<div
  class={cn(
    'svadmin-list-footer flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border pt-3',
    className,
  )}
  data-svadmin-list-footer
  data-section={sectionId}
>
  <div class="svadmin-list-footer__status flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1.5 text-[13px] tabular-nums text-muted-foreground">
    <span>{listText(i18n, 'common.total', { total: loadedCount })}</span>
    {#if truncated}
      <span class="svadmin-list-footer__note text-foreground" data-svadmin-list-truncated>
        {listText(i18n, 'listFooter.truncated', { maxRecords })}
      </span>
    {:else if note}
      <span class="svadmin-list-footer__note text-foreground">{note}</span>
    {/if}
  </div>
  <ListPagination
    {label}
    {page}
    {totalPages}
    {total}
    {rangeStart}
    {rangeEnd}
    {pageSize}
    {pageSizeOptions}
    {pageSizeLabel}
    {onPageChange}
    {onPageSizeChange}
    showSummary={showSummary && totalPages > 1}
  />
</div>
