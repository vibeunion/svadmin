<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Select from './ui/select/index.js';
  import * as PaginationUI from './ui/pagination/index.js';
  import { Input } from './ui/input/index.js';
  import type { AutoTablePaginationConfig } from './auto-table-types.js';

  let {
    disabled = false,
    total,
    pageSize,
    currentPage,
    totalPages,
    pages,
    config,
    onPageSizeChange,
    onGoToPage,
  }: {
    disabled?: boolean;
    total: number;
    pageSize: number;
    currentPage: number;
    totalPages: number;
    pages: readonly (number | '...')[];
    config?: AutoTablePaginationConfig | undefined;
    onPageSizeChange: (size: number) => void;
    onGoToPage: (page: number) => void;
  } = $props();

  const i18n = useTranslation();
  let jumpInput = $state('');

  const sizeOptions = $derived.by(() => {
    const raw = (config?.pageSizeOptions ?? [10, 20, 50, 100]).map((v) => Number(v)).filter((n) => Number.isSafeInteger(n) && n > 0);
    if (!raw.includes(pageSize) && Number.isSafeInteger(pageSize) && pageSize > 0) {
      return [...raw, pageSize].sort((a, b) => a - b);
    }
    return raw;
  });
  const showSizeChanger = $derived(config?.showSizeChanger !== false);
  const showQuickJumper = $derived(Boolean(config?.showQuickJumper));
  const simple = $derived(Boolean(config?.simple));
  const hideOnSinglePage = $derived(Boolean(config?.hideOnSinglePage));
  const rangeStart = $derived(total === 0 ? 0 : (currentPage - 1) * pageSize + 1);
  const rangeEnd = $derived(Math.min(total, currentPage * pageSize));
  const totalText = $derived.by(() => {
    if (config?.showTotal === false) return null;
    if (typeof config?.showTotal === 'function') return config.showTotal(total, [rangeStart, rangeEnd]);
    return i18n.t('common.total', { total });
  });
  const isCursorMode = $derived(config?.type === 'cursor');
  const canCursorPrev = $derived(Boolean(config?.hasPreviousCursor ?? currentPage > 1));
  const canCursorNext = $derived(Boolean(config?.nextCursor));
  const shouldRender = $derived(
    !disabled && (isCursorMode ? (canCursorPrev || canCursorNext || total > 0) : (totalPages > 0 && !(hideOnSinglePage && totalPages <= 1))),
  );

  function commitJump(): void {
    const parsed = Number(jumpInput);
    if (Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= totalPages) {
      onGoToPage(parsed);
    }
    jumpInput = '';
  }
</script>

{#if shouldRender}
  <div class="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 py-2 text-sm text-muted-foreground [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-t [.layout-clean-flat_&]:border-[var(--svadmin-border)] [.layout-clean-flat_&]:px-[0.15rem] [.layout-clean-flat_&]:pt-3 [.layout-clean-flat_&]:pb-[0.35rem]" data-svadmin-pagination data-pagination-mode={isCursorMode ? 'cursor' : 'offset'}>
    <div class="flex shrink-0 items-center gap-3">
      {#if !isCursorMode && totalText !== null}
        <span class="shrink-0 whitespace-nowrap tabular-nums leading-8" data-pagination-total>{totalText}</span>
      {/if}
      {#if showSizeChanger && !simple}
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
          {#each sizeOptions as opt (opt)}
            <option value={String(opt)}>{opt}</option>
          {/each}
        </Select.Root>
      {/if}
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <PaginationUI.Root>
        <PaginationUI.Content class="[.layout-clean-flat_&]:flex-wrap [.layout-clean-flat_&]:justify-center">
          {#if isCursorMode}
            <PaginationUI.Item>
              <PaginationUI.Previous
                data-cursor-prev
                onclick={() => { if (config?.onPreviousCursor) config.onPreviousCursor(); else onGoToPage(Math.max(1, currentPage - 1)); }}
                disabled={!canCursorPrev}
              />
            </PaginationUI.Item>
            <PaginationUI.Item>
              <PaginationUI.Next
                data-cursor-next
                onclick={() => { if (config?.onNextCursor) config.onNextCursor(); else onGoToPage(currentPage + 1); }}
                disabled={!canCursorNext}
              />
            </PaginationUI.Item>
          {:else}
            <PaginationUI.Item>
              <PaginationUI.Previous
                onclick={() => onGoToPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
              />
            </PaginationUI.Item>
            {#if simple}
              <PaginationUI.Item>
                <span class="px-2 text-xs tabular-nums" data-pagination-simple>
                  {currentPage} / {totalPages}
                </span>
              </PaginationUI.Item>
            {:else}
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
            {/if}
            <PaginationUI.Item>
              <PaginationUI.Next
                onclick={() => onGoToPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage >= totalPages}
              />
            </PaginationUI.Item>
          {/if}
        </PaginationUI.Content>
      </PaginationUI.Root>
      {#if !isCursorMode && showQuickJumper && !simple}
        <div class="flex items-center gap-1.5 text-xs">
          <Input
            type="number"
            min={1}
            max={totalPages}
            value={jumpInput}
            placeholder={String(currentPage)}
            aria-label={i18n.t('common.page', { current: currentPage, total: totalPages })}
            data-pagination-jumper
            class="h-8 w-16 px-2 text-xs tabular-nums"
            oninput={(e: Event) => { jumpInput = (e.currentTarget as HTMLInputElement).value; }}
            onkeydown={(e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); commitJump(); } }}
            onblur={commitJump}
          />
        </div>
      {/if}
    </div>
  </div>
{/if}
