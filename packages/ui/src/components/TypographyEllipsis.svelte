<script lang="ts">
  import type { Snippet } from 'svelte';
  import { tick } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { formatMiddleEllipsis, splitPreservedSuffix } from '../middle-ellipsis.js';
  import { cn } from '../utils.js';

  const i18n = useTranslation();

  interface Props {
    rows?: number | undefined;
    expandable?: boolean | undefined;
    expanded?: boolean | undefined;
    expandText?: string | undefined;
    collapseText?: string | undefined;
    cssEllipsis?: boolean | undefined;
    text?: string | undefined;
    suffixCount?: number | undefined;
    maxChars?: number | undefined;
    suffix?: string | undefined;
    tooltip?: string | undefined;
    expandLabel?: string | undefined;
    class?: string | undefined;
    onExpand?: ((expanded: boolean) => void) | undefined;
    onEllipsis?: ((overflowing: boolean) => void) | undefined;
    children?: Snippet | undefined;
  }

  let {
    rows = 1,
    expandable = false,
    expanded = $bindable(false),
    expandText,
    collapseText,
    cssEllipsis,
    text,
    suffixCount,
    maxChars,
    suffix,
    tooltip,
    expandLabel,
    class: className = '',
    onExpand,
    onEllipsis,
    children,
  }: Props = $props();

  let contentEl = $state<HTMLElement | null>(null);
  let overflowing = $state(false);
  const useMiddleEllipsis = $derived(
    !expanded && typeof suffixCount === 'number' && suffixCount > 0 && Boolean(text),
  );
  const staticMiddle = $derived(
    useMiddleEllipsis && text && typeof maxChars === 'number' && maxChars > 0
      ? formatMiddleEllipsis(text, maxChars, suffixCount ?? 0)
      : null,
  );
  const splitMiddle = $derived(
    useMiddleEllipsis && text && !staticMiddle ? splitPreservedSuffix(text, suffixCount ?? 0) : null,
  );
  const useZeroMeasureCssFastPath = $derived(
    !expandable && !onEllipsis && (cssEllipsis === true || (cssEllipsis !== false && !useMiddleEllipsis)),
  );
  const isClamped = $derived(!expanded && !useMiddleEllipsis);

  function measure(): void {
    if (useZeroMeasureCssFastPath) return;
    const element = contentEl;
    if (!element || expanded) return;
    const nextOverflow = staticMiddle
      ? staticMiddle.truncated
      : splitMiddle
        ? (() => {
            const headEl = element.querySelector<HTMLElement>('[data-middle-ellipsis-head]');
            return headEl ? headEl.scrollWidth > headEl.clientWidth + 1 : false;
          })()
        : element.scrollHeight > element.clientHeight + 1;
    if (nextOverflow !== overflowing) {
      overflowing = nextOverflow;
      onEllipsis?.(nextOverflow);
    }
  }

  function toggle(): void {
    expanded = !expanded;
    onExpand?.(expanded);
  }

  $effect(() => {
    if (useZeroMeasureCssFastPath) return;
    void rows;
    void expanded;
    void tick().then(measure);
  });

  $effect(() => {
    if (useZeroMeasureCssFastPath) return;
    const target = contentEl;
    if (!target || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(target);
    return () => observer.disconnect();
  });
</script>

<div
  class={cn('svadmin-typography-ellipsis text-sm leading-[1.5715] text-foreground', className)}
  data-expanded={expanded}
  data-overflowing={overflowing}
  data-css-ellipsis={useZeroMeasureCssFastPath ? 'true' : undefined}
  style:--svadmin-ellipsis-rows={rows}
>
  <div class="svadmin-typography-ellipsis__row flex min-w-0 items-baseline gap-1">
    <div
      bind:this={contentEl}
      class={cn(
        'svadmin-typography-ellipsis__content min-w-0 flex-1 wrap-anywhere',
        isClamped &&
          'is-clamped overflow-hidden [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:var(--svadmin-ellipsis-rows,1)] [line-clamp:var(--svadmin-ellipsis-rows,1)]',
        useMiddleEllipsis && 'is-middle-ellipsis inline-flex max-w-full min-w-0 items-baseline',
      )}
      data-middle-ellipsis={useMiddleEllipsis ? 'true' : undefined}
      title={tooltip}
    >
      {#if staticMiddle}
        <span data-middle-ellipsis-static>{staticMiddle.display}</span>
      {:else if splitMiddle}
        <span
          class="svadmin-typography-ellipsis__mid-head min-w-0 shrink truncate"
          data-middle-ellipsis-head
          >{splitMiddle.head}</span
        ><span
          class="svadmin-typography-ellipsis__mid-tail shrink-0 whitespace-nowrap"
          data-middle-ellipsis-tail
          >{splitMiddle.tail}</span
        >
      {:else if children}
        {@render children()}
      {:else if text}
        {text}
      {/if}
    </div>
    {#if suffix && !expanded}
      <span class="svadmin-typography-ellipsis__suffix shrink-0 whitespace-nowrap text-muted-foreground">
        {suffix}
      </span>
    {/if}
  </div>
  {#if expandable && (overflowing || expanded)}
    <button
      type="button"
      class="svadmin-typography-ellipsis__toggle mt-1 inline-flex items-center gap-1 rounded-[2px] border-0 bg-transparent p-0 text-xs text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none cursor-pointer"
      aria-expanded={expanded}
      aria-label={expandLabel}
      onclick={toggle}
    >
      {expanded
        ? (collapseText ?? i18n.t('common.showLess'))
        : (expandText ?? i18n.t('common.showMore'))}
    </button>
  {/if}
</div>
