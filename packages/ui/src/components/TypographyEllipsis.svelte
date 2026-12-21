<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onMount, tick } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { formatMiddleEllipsis, splitPreservedSuffix } from '../middle-ellipsis.js';
  import { cn } from '../utils.js';

  const i18n = useTranslation();

  interface Props {
    /** 折叠时保留的行数，对齐参考排版的 ellipsis.rows。 */
    rows?: number | undefined;
    /** 内容超出时显示“展开 / 收起”，对齐参考排版的 ellipsis.expandable。 */
    expandable?: boolean | undefined;
    expanded?: boolean | undefined;
    expandText?: string | undefined;
    collapseText?: string | undefined;
    /** 可选纯文本源（配合 `suffixCount` 执行零回流后缀保留中间省略）。 */
    text?: string | undefined;
    /** 中间省略时精确保留的末尾字符（码点）数量，例如文件扩展名或哈希尾号。 */
    suffixCount?: number | undefined;
    /** 可选确定性字符预算上限；未传时使用 CSS 双段零回流自适应截断。 */
    maxChars?: number | undefined;
    suffix?: string | undefined;
    tooltip?: string | undefined;
    /** 展开按钮的附加说明，例如“展开全部 12 条”。 */
    expandLabel?: string | undefined;
    class?: string | undefined;
    onExpand?: ((expanded: boolean) => void) | undefined;
    children?: Snippet | undefined;
  }

  let {
    rows = 1,
    expandable = false,
    expanded = $bindable(false),
    expandText,
    collapseText,
    text,
    suffixCount,
    maxChars,
    suffix,
    tooltip,
    expandLabel,
    class: className = '',
    onExpand,
    children,
  }: Props = $props();

  let contentEl = $state<HTMLElement | null>(null);
  let overflowing = $state(false);
  const useMiddleEllipsis = $derived(!expanded && typeof suffixCount === 'number' && suffixCount > 0 && Boolean(text));
  const staticMiddle = $derived(
    useMiddleEllipsis && text && typeof maxChars === 'number' && maxChars > 0
      ? formatMiddleEllipsis(text, maxChars, suffixCount ?? 0)
      : null,
  );
  const splitMiddle = $derived(
    useMiddleEllipsis && text && !staticMiddle
      ? splitPreservedSuffix(text, suffixCount ?? 0)
      : null,
  );

  function measure(): void {
    const element = contentEl;
    // 展开状态没有 clamp，无法量出真实溢出高度；保留上一次测量结果。
    if (!element || expanded) return;
    if (staticMiddle) {
      overflowing = staticMiddle.truncated;
      return;
    }
    if (splitMiddle) {
      const headEl = element.querySelector<HTMLElement>('[data-middle-ellipsis-head]');
      overflowing = headEl ? headEl.scrollWidth > headEl.clientWidth + 1 : false;
      return;
    }
    overflowing = element.scrollHeight > element.clientHeight + 1;
  }

  function toggle(): void {
    expanded = !expanded;
    onExpand?.(expanded);
  }

  $effect(() => {
    // rows 变化后需要重新裁剪，再按新的可视高度判断是否溢出。
    void rows;
    void expanded;
    void tick().then(measure);
  });

  onMount(() => {
    if (!contentEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(contentEl);
    return () => observer.disconnect();
  });
</script>

<div
  class={cn('svadmin-typography-ellipsis', className)}
  data-expanded={expanded}
  data-overflowing={overflowing}
  style:--svadmin-ellipsis-rows={rows}
>
  <div class="svadmin-typography-ellipsis__row">
    <div
      bind:this={contentEl}
      class="svadmin-typography-ellipsis__content"
      class:is-clamped={!expanded && !useMiddleEllipsis}
      class:is-middle-ellipsis={useMiddleEllipsis}
      data-middle-ellipsis={useMiddleEllipsis ? 'true' : undefined}
      title={tooltip}
    >
      {#if staticMiddle}
        <span data-middle-ellipsis-static>{staticMiddle.display}</span>
      {:else if splitMiddle}
        <span class="svadmin-typography-ellipsis__mid-head" data-middle-ellipsis-head>{splitMiddle.head}</span><span class="svadmin-typography-ellipsis__mid-tail" data-middle-ellipsis-tail>{splitMiddle.tail}</span>
      {:else if children}
        {@render children()}
      {:else if text}
        {text}
      {/if}
    </div>
    {#if suffix && !expanded}<span class="svadmin-typography-ellipsis__suffix text-muted-foreground">{suffix}</span>{/if}
  </div>
  {#if expandable && (overflowing || expanded)}
    <button
      type="button"
      class="svadmin-typography-ellipsis__toggle"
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

<style>
  .svadmin-typography-ellipsis { color: var(--foreground); font-size: var(--svadmin-text-body); line-height: 1.5715; }
  .svadmin-typography-ellipsis__row { display: flex; align-items: baseline; gap: var(--svadmin-space-1); min-width: 0; }
  .svadmin-typography-ellipsis__content { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
  .svadmin-typography-ellipsis__suffix { flex: 0 0 auto; white-space: nowrap; }
  .svadmin-typography-ellipsis__content.is-middle-ellipsis { display: inline-flex; max-width: 100%; align-items: baseline; min-width: 0; }
  .svadmin-typography-ellipsis__mid-head { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .svadmin-typography-ellipsis__mid-tail { flex: 0 0 auto; white-space: nowrap; }
  .svadmin-typography-ellipsis__content.is-clamped {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--svadmin-ellipsis-rows, 1);
    line-clamp: var(--svadmin-ellipsis-rows, 1);
    overflow: hidden;
  }
  .svadmin-typography-ellipsis__toggle {
    display: inline-flex;
    align-items: center;
    gap: var(--svadmin-space-1);
    margin-block-start: var(--svadmin-space-1);
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--primary);
    font: inherit;
    font-size: var(--svadmin-text-caption);
    cursor: pointer;
  }
  .svadmin-typography-ellipsis__toggle:hover { text-decoration: underline; }
  .svadmin-typography-ellipsis__toggle:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
    border-radius: var(--radius-sm);
  }
</style>
