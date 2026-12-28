<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import ContentPageShell from '../content/ContentPageShell.svelte';
  import ContentPageHeader, { type ContentPageBreadcrumbItem, type ContentPageTabItem } from '../content/ContentPageHeader.svelte';
  import FooterToolbar from '../FooterToolbar.svelte';
  import { cn } from '../../utils.js';

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    breadcrumbs?: ContentPageBreadcrumbItem[] | undefined;
    backIcon?: boolean | undefined;
    onback?: (() => void) | undefined;
    onBack?: (() => void) | undefined;
    tabs?: ContentPageTabItem[] | undefined;
    activeTab?: string | undefined;
    ontabchange?: ((key: string) => void) | undefined;
    onTabChange?: ((key: string) => void) | undefined;
    ghost?: boolean | 'auto' | undefined;
    stickyFooter?: boolean | undefined;
    watermark?: boolean | { content?: string | string[]; opacity?: number; gap?: [number, number] } | undefined;
    actions?: Snippet;
    metrics?: Snippet;
    toolbar?: Snippet;
    primary?: Snippet;
    secondary?: Snippet;
    footer?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
    metricsLabel?: string;
    primaryLabel?: string;
    secondaryLabel?: string;
    class?: string;
  }

  let {
    title,
    eyebrow,
    description,
    breadcrumbs,
    backIcon,
    onback,
    onBack,
    tabs,
    activeTab = $bindable(),
    ontabchange,
    onTabChange,
    ghost = 'auto',
    stickyFooter = false,
    watermark = false,
    actions,
    metrics,
    toolbar,
    primary,
    secondary,
    footer,
    pageId = 'template',
    width = 'default',
    metricsLabel,
    primaryLabel,
    secondaryLabel,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedMetricsLabel = $derived(metricsLabel ?? (isZh ? '摘要指标' : 'Summary'));
  let internalActiveTab = $state(untrack(() => tabs?.[0]?.key));
  const resolvedActiveTab = $derived(activeTab ?? internalActiveTab);

  function handleTabChange(key: string): void {
    if (activeTab !== undefined) activeTab = key;
    else internalActiveTab = key;
    (onTabChange ?? ontabchange)?.(key);
  }
</script>

<div class="contents" data-ghost={String(ghost)}>
<ContentPageShell
  {pageId}
  {width}
  {watermark}
  class={cn('svadmin-template-page in-data-[svadmin-surface-style=carded]:gap-[var(--svadmin-space-4)]', ghost === false && 'rounded-lg border border-border bg-card p-4', className)}
>
  <ContentPageHeader
    {title}
    {...definedOptions({
      eyebrow,
      description,
      actions,
      breadcrumbs,
      backIcon,
      onback,
      onBack,
      tabs,
      activeTab: resolvedActiveTab,
      ontabchange: tabs && tabs.length > 0 ? handleTabChange : undefined,
    })}
  />
  {#if metrics}<section data-svadmin-template-cards class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-[var(--svadmin-space-4)] in-data-[svadmin-surface-style=carded]:[&>*]:rounded-[var(--svadmin-card-radius,var(--radius))] in-data-[svadmin-surface-style=carded]:[&>*]:border in-data-[svadmin-surface-style=carded]:[&>*]:border-border in-data-[svadmin-surface-style=carded]:[&>*]:bg-[var(--svadmin-card-bg,var(--card))] in-data-[svadmin-surface-style=carded]:[&>*]:p-[var(--svadmin-card-padding,var(--svadmin-space-4))]" aria-label={resolvedMetricsLabel}>{@render metrics()}</section>{/if}
  {#if toolbar}<div class="svadmin-template-page__toolbar flex flex-wrap items-center justify-between gap-[var(--svadmin-space-3)] border-y border-border py-[var(--svadmin-space-3)]">{@render toolbar()}</div>{/if}
  <div
    class={cn(
      'svadmin-template-page__body grid min-w-0 gap-[var(--svadmin-space-5)]',
      Boolean(secondary) && 'has-secondary grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] md:items-start min-[90rem]:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]',
    )}
  >
    <div data-svadmin-template-cards class="grid min-w-0 gap-[var(--svadmin-space-4)] [&>*]:min-w-0 in-data-[svadmin-surface-style=carded]:[&>*]:rounded-[var(--svadmin-card-radius,var(--radius))] in-data-[svadmin-surface-style=carded]:[&>*]:border in-data-[svadmin-surface-style=carded]:[&>*]:border-border in-data-[svadmin-surface-style=carded]:[&>*]:bg-[var(--svadmin-card-bg,var(--card))] in-data-[svadmin-surface-style=carded]:[&>*]:p-[var(--svadmin-card-padding,var(--svadmin-space-4))]" aria-label={primaryLabel}>{@render primary?.()}</div>
    {#if secondary}<aside data-svadmin-template-cards class="grid min-w-0 gap-[var(--svadmin-space-4)] [&>*]:min-w-0 max-md:order-2 in-data-[svadmin-surface-style=carded]:[&>*]:rounded-[var(--svadmin-card-radius,var(--radius))] in-data-[svadmin-surface-style=carded]:[&>*]:border in-data-[svadmin-surface-style=carded]:[&>*]:border-border in-data-[svadmin-surface-style=carded]:[&>*]:bg-[var(--svadmin-card-bg,var(--card))] in-data-[svadmin-surface-style=carded]:[&>*]:p-[var(--svadmin-card-padding,var(--svadmin-space-4))]" aria-label={secondaryLabel}>{@render secondary()}</aside>{/if}
  </div>
  {#if footer}
    {#if stickyFooter}
      <FooterToolbar>
        {@render footer()}
      </FooterToolbar>
    {:else}
      <footer class="svadmin-template-page__footer sticky bottom-0 z-[5] flex flex-wrap justify-end gap-[var(--svadmin-space-2)] border-t border-border bg-card/95 py-[var(--svadmin-space-3)]">{@render footer()}</footer>
    {/if}
  {/if}
</ContentPageShell>
</div>
