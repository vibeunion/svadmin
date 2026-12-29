<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { listText } from './list-i18n.js';

  const i18n = useTranslation();

  interface Props {
    /** Optional table heading. Omit it when the page already owns the heading. */
    title?: string | undefined;
    /** Optional record count rendered beside the heading. */
    count?: number | undefined;
    /** Accessible name for the table region. */
    caption: string;
    /** Keep the last column visible while the table scrolls horizontally. */
    stickyActions?: boolean;
    /** Toolbar content rendered opposite the heading. */
    toolbar?: Snippet | undefined;
    /** Optional footer content (e.g., ListPagination or CursorListFooter) rendered inside the shell below the table viewport. */
    footer?: Snippet | undefined;
    children: Snippet;
    class?: string | undefined;
  }

  let {
    title,
    count,
    caption,
    stickyActions = false,
    toolbar,
    footer,
    children,
    class: className = '',
  }: Props = $props();
</script>

<section
  class={cn(
    'svadmin-data-table-shell min-w-0 overflow-hidden rounded-md border border-border bg-card',
    stickyActions &&
      'svadmin-data-table-shell--sticky-actions [&>.svadmin-data-table-shell__viewport>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:sticky [&>.svadmin-data-table-shell__viewport>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:right-0 [&>.svadmin-data-table-shell__viewport>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:z-[2] [&>.svadmin-data-table-shell__viewport>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:bg-card [&>.svadmin-data-table-shell__viewport>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:shadow-[-1px_0_var(--border)] [&>.svadmin-data-table-shell__viewport>[data-slot=table-container]>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:sticky [&>.svadmin-data-table-shell__viewport>[data-slot=table-container]>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:right-0 [&>.svadmin-data-table-shell__viewport>[data-slot=table-container]>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:z-[2] [&>.svadmin-data-table-shell__viewport>[data-slot=table-container]>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:bg-card [&>.svadmin-data-table-shell__viewport>[data-slot=table-container]>table>:is(thead,tbody,tfoot)>tr>:is(th,td):last-child]:shadow-[-1px_0_var(--border)] [&>.svadmin-data-table-shell__viewport>table>thead>tr>th:last-child]:z-[3] [&>.svadmin-data-table-shell__viewport>table>thead>tr>th:last-child]:bg-muted [&>.svadmin-data-table-shell__viewport>[data-slot=table-container]>table>thead>tr>th:last-child]:z-[3] [&>.svadmin-data-table-shell__viewport>[data-slot=table-container]>table>thead>tr>th:last-child]:bg-muted',
    className,
  )}
  aria-label={caption}
  data-svadmin-data-table-shell
>
  {#if title || toolbar}
    <header
      class="svadmin-data-table-shell__header flex min-h-16 flex-wrap items-center justify-between gap-x-5 gap-y-3.5 border-b border-border bg-card px-5 py-3.5 max-sm:items-stretch"
      data-slot="data-table-shell-header"
    >
      {#if title}
        <div class="svadmin-data-table-shell__heading inline-flex min-w-0 items-baseline gap-2.5">
          <h2 class="svadmin-data-table-shell__title m-0 text-base leading-[1.35] font-bold text-foreground">{title}</h2>
          {#if count !== undefined}
            <span class="svadmin-data-table-shell__count text-[0.8125rem] tabular-nums text-muted-foreground" data-svadmin-data-table-count>{listText(i18n, 'common.total', { total: count })}</span>
          {/if}
        </div>
      {/if}
      {#if toolbar}
        <div class="svadmin-data-table-shell__toolbar flex flex-wrap items-center gap-2.5 max-sm:w-full" data-slot="data-table-shell-toolbar">{@render toolbar()}</div>
      {/if}
    </header>
  {/if}
  <div
    class="svadmin-data-table-shell__viewport overscroll-x-contain [-webkit-overflow-scrolling:touch] relative block w-full max-w-full min-w-0 overflow-x-auto [overscroll-behavior-inline:contain] [scrollbar-width:thin] [&_[data-slot=table-container]]:w-full [&_[data-slot=table-container]]:max-w-full [&_[data-slot=table-container]]:min-w-0 [&_[data-slot=table-container]]:overflow-visible [&>table>thead>tr>th]:sticky [&>table>thead>tr>th]:top-0 [&>table>thead>tr>th]:z-[1] [&>table>thead>tr>th]:border-b [&>table>thead>tr>th]:border-border [&>table>thead>tr>th]:bg-muted [&>[data-slot=table-container]>table>thead>tr>th]:sticky [&>[data-slot=table-container]>table>thead>tr>th]:top-0 [&>[data-slot=table-container]>table>thead>tr>th]:z-[1] [&>[data-slot=table-container]>table>thead>tr>th]:border-b [&>[data-slot=table-container]>table>thead>tr>th]:border-border [&>[data-slot=table-container]>table>thead>tr>th]:bg-muted"
    data-slot="data-table-shell-viewport"
  >
    {@render children()}
  </div>
  {#if footer}
    <footer
      class="svadmin-data-table-shell__footer border-t border-border bg-card px-5 py-3 [&>[data-svadmin-cursor-list-footer]]:border-t-0 [&>[data-svadmin-cursor-list-footer]]:pt-0"
      data-slot="data-table-shell-footer"
    >
      {@render footer()}
    </footer>
  {/if}
</section>
