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
  class={cn('svadmin-template-page', ghost === false && 'rounded-lg border border-border bg-card p-4', className)}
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
  {#if metrics}<section class="svadmin-template-page__metrics" aria-label={resolvedMetricsLabel}>{@render metrics()}</section>{/if}
  {#if toolbar}<div class="svadmin-template-page__toolbar">{@render toolbar()}</div>{/if}
  <div class="svadmin-template-page__body" class:has-secondary={Boolean(secondary)}>
    <div class="svadmin-template-page__primary" aria-label={primaryLabel}>{@render primary?.()}</div>
    {#if secondary}<aside class="svadmin-template-page__secondary" aria-label={secondaryLabel}>{@render secondary()}</aside>{/if}
  </div>
  {#if footer}
    {#if stickyFooter}
      <FooterToolbar>
        {@render footer()}
      </FooterToolbar>
    {:else}
      <footer class="svadmin-template-page__footer">{@render footer()}</footer>
    {/if}
  {/if}
</ContentPageShell>
</div>

<style>
  .svadmin-template-page__metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    gap: var(--svadmin-space-4);
  }
  .svadmin-template-page__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--svadmin-space-3);
    padding-block: var(--svadmin-space-3);
    border-block: 1px solid var(--border);
  }
  .svadmin-template-page__body {
    display: grid;
    min-width: 0;
    gap: var(--svadmin-space-5);
  }
  .svadmin-template-page__body.has-secondary {
    grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem);
    align-items: start;
  }
  .svadmin-template-page__primary,
  .svadmin-template-page__secondary {
    display: grid;
    min-width: 0;
    gap: var(--svadmin-space-4);
  }
  @media (min-width: 90rem) {
    .svadmin-template-page__body.has-secondary {
      grid-template-columns: minmax(0, 1fr) minmax(20rem, 26rem);
    }
  }
  .svadmin-template-page__footer {
    position: sticky;
    inset-block-end: 0;
    z-index: 5;
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--svadmin-space-2);
    padding-block: var(--svadmin-space-3);
    border-block-start: 1px solid var(--border);
    background: color-mix(in srgb, var(--card) 96%, var(--background));
  }
  @media (max-width: 48rem) {
    .svadmin-template-page__body.has-secondary {
      grid-template-columns: minmax(0, 1fr);
    }
    .svadmin-template-page__secondary {
      order: 2;
    }
  }
</style>
