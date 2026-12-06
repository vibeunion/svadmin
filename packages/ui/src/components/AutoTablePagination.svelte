<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Select from './ui/select/index.js';
  import * as PaginationUI from './ui/pagination/index.js';

  let {
    total,
    pageSize,
    currentPage,
    totalPages,
    pages,
    onPageSizeChange,
    onGoToPage,
  }: {
    total: number;
    pageSize: number;
    currentPage: number;
    totalPages: number;
    pages: readonly (number | '...')[];
    onPageSizeChange: (size: number) => void;
    onGoToPage: (page: number) => void;
  } = $props();

  const i18n = useTranslation();
</script>

{#if totalPages > 0}
  <div class="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 py-2 text-sm text-muted-foreground">
    <div class="flex shrink-0 items-center gap-3">
      <span class="shrink-0 whitespace-nowrap tabular-nums leading-8">{i18n.t('common.total', { total })}</span>
      <Select.Root
        aria-label={i18n.t('common.perPage')}
        class="h-8 w-[78px] py-0 leading-tight shrink-0 tabular-nums"
        value={String(pageSize)}
        onchange={(e: Event) => {
          if (!(e.currentTarget instanceof HTMLSelectElement)) return;
          const size = Number(e.currentTarget.value);
          if (Number.isSafeInteger(size) && size > 0) onPageSizeChange(size);
        }}
      >
        <option value="10">10</option>
        <option value="20">20</option>
        <option value="50">50</option>
        <option value="100">100</option>
      </Select.Root>
    </div>
    <PaginationUI.Root>
      <PaginationUI.Content>
        <PaginationUI.Item>
          <PaginationUI.Previous
            onclick={() => onGoToPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
          />
        </PaginationUI.Item>
        {#each pages as page, _i (_i)}
          <PaginationUI.Item>
            {#if page === '...'}
              <PaginationUI.Ellipsis />
            {:else}
              <PaginationUI.Link
                class="tabular-nums"
                isActive={page === currentPage}
                onclick={() => { if (typeof page === 'number') onGoToPage(page); }}
              >
                {page}
              </PaginationUI.Link>
            {/if}
          </PaginationUI.Item>
        {/each}
        <PaginationUI.Item>
          <PaginationUI.Next
            onclick={() => onGoToPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
          />
        </PaginationUI.Item>
      </PaginationUI.Content>
    </PaginationUI.Root>
  </div>
{/if}
