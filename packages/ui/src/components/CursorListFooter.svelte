<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { listText } from './list-i18n.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    label: string;
    page: number;
    loadedCount: number;
    hasPrevious: boolean;
    hasNext: boolean;
    loading?: boolean | undefined;
    note?: string | undefined;
    sectionId?: string | undefined;
    onPrevious: () => void;
    onNext: () => void;
    class?: string | undefined;
  };

  let {
    label,
    page,
    loadedCount,
    hasPrevious,
    hasNext,
    loading = false,
    note = '',
    sectionId,
    onPrevious,
    onNext,
    class: className = '',
    ...restProps
  }: Props = $props();

  const i18n = useTranslation();
  const navBtnClass =
    'svadmin-cursor-list-footer__control inline-flex min-h-8 min-w-9 items-center justify-center rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2,var(--muted))] px-3 text-[13px] text-foreground transition-colors hover:enabled:bg-[var(--svadmin-fill-3,var(--accent))] hover:enabled:text-primary focus-visible:border-[var(--ring)] focus-visible:bg-card focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer';
</script>

<div
  {...restProps}
  class={cn(
    'svadmin-cursor-list-footer flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border pt-3',
    className,
  )}
  data-svadmin-cursor-list-footer
  data-section={sectionId}
>
  <div
    class="svadmin-cursor-list-footer__status flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1.5 text-[13px] tabular-nums text-muted-foreground"
    aria-live="polite"
  >
    <span>{listText(i18n, 'cursorListFooter.loaded', { count: loadedCount })}</span>
    {#if note}<span class="svadmin-cursor-list-footer__note text-foreground">{note}</span>{/if}
  </div>
  <div
    class="svadmin-cursor-list-footer__navigation flex items-center gap-2"
    role="navigation"
    aria-label={listText(i18n, 'cursorListFooter.navigation', { label })}
  >
    <button
      type="button"
      class={navBtnClass}
      disabled={loading || !hasPrevious}
      title={listText(i18n, hasPrevious ? 'cursorListFooter.previousAria' : 'cursorListFooter.firstPage', { label })}
      aria-label={listText(i18n, 'cursorListFooter.previousAria', { label })}
      onclick={onPrevious}
    >
      ← {listText(i18n, 'listPagination.previous')}
    </button>
    <span class="svadmin-cursor-list-footer__page min-w-16 text-center text-[13px] tabular-nums text-muted-foreground">
      {listText(i18n, 'cursorListFooter.page', { page })}
    </span>
    <button
      type="button"
      class={navBtnClass}
      disabled={loading || !hasNext}
      title={listText(i18n, hasNext ? 'cursorListFooter.nextAria' : 'cursorListFooter.nextUnavailable', { label })}
      aria-label={listText(i18n, 'cursorListFooter.nextAria', { label })}
      onclick={onNext}
    >
      {listText(i18n, 'listPagination.next')} →
    </button>
  </div>
</div>
