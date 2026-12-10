<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ArrowLeft } from '@lucide/svelte';
  import { contentHeaderRecipe as contentHeader, type ContentHeaderClassNames } from '../../recipes.js';

  export type ContentPageBreadcrumbItem = string | { label: string; href?: string | undefined };
  export interface ContentPageTabItem {
    key: string;
    label: string;
    disabled?: boolean | undefined;
  }

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    breadcrumbs?: ContentPageBreadcrumbItem[];
    backIcon?: boolean;
    onback?: () => void;
    onBack?: () => void;
    tabs?: ContentPageTabItem[];
    activeTab?: string;
    ontabchange?: (key: string) => void;
    actions?: Snippet;
    /** @deprecated Accepted for compatibility; the product baseline is shared. */
    density?: 'compact' | 'comfortable';
    headingLevel?: 'h1' | 'h2';
    class?: string;
    classNames?: ContentHeaderClassNames;
  }
  let {
    title,
    eyebrow,
    description,
    breadcrumbs = [],
    backIcon = false,
    onback,
    onBack,
    tabs = [],
    activeTab,
    ontabchange,
    actions,
    density = 'comfortable',
    headingLevel = 'h1',
    class: className = '',
    classNames,
  }: Props = $props();
  const i18n = useTranslation();
  const styles = $derived(contentHeader({ classNames }));
  const currentTabKey = $derived(activeTab ?? tabs[0]?.key);
</script>

<header
  class={styles.root + ' ' + className}
  data-svadmin-page-header
  data-svadmin-content-header
  data-density={density}
>
  {#if breadcrumbs.length > 0}
    <nav aria-label="Breadcrumb" class="{styles.breadcrumbs} svadmin-page-header__breadcrumbs">
      {#each breadcrumbs as crumb, index (typeof crumb === 'string' ? `${crumb}-${index}` : (crumb.href ?? `${crumb.label}-${index}`))}
        {@const crumbLabel = typeof crumb === 'string' ? crumb : crumb.label}
        {@const crumbHref = typeof crumb === 'string' ? undefined : crumb.href}
        {#if index > 0}<span aria-hidden="true">/</span>{/if}
        {#if crumbHref}
          <a href={crumbHref} class="transition-colors hover:text-primary">{crumbLabel}</a>
        {:else}
          <span class={index === breadcrumbs.length - 1 ? styles.currentCrumb : ''}>{crumbLabel}</span>
        {/if}
      {/each}
    </nav>
  {/if}
  <div class={styles.row}>
    <div class={styles.heading}>
      {#if eyebrow}<p class="{styles.eyebrow} svadmin-page-header__eyebrow">{eyebrow}</p>{/if}
      {#if backIcon || onback || onBack}
        <div class="flex items-center gap-2">
          <button
            type="button"
            aria-label={i18n.t('common.back')}
            class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
            onclick={() => (onBack ?? onback)?.()}
          >
            <ArrowLeft class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <svelte:element this={headingLevel} class={styles.title}>{title}</svelte:element>
        </div>
      {:else}
        <svelte:element this={headingLevel} class={styles.title}>{title}</svelte:element>
      {/if}
      {#if description}<p class={styles.description}>{description}</p>{/if}
    </div>
    {#if actions}<div class={styles.actions}>{@render actions()}</div>{/if}
  </div>
  {#if tabs.length > 0}
    <div role="tablist" class="mt-2 flex items-center gap-4 border-t border-border/60 pt-2">
      {#each tabs as tab (tab.key)}
        {@const active = currentTabKey === tab.key}
        <button
          type="button"
          role="tab"
          aria-selected={active}
          disabled={tab.disabled}
          class="pb-1.5 text-xs font-medium transition-colors border-b-2 {active ? 'border-primary text-primary font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'} disabled:opacity-40 disabled:cursor-not-allowed"
          onclick={() => { if (!tab.disabled) ontabchange?.(tab.key); }}
        >
          {tab.label}
        </button>
      {/each}
    </div>
  {/if}
</header>
