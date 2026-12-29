<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { contentPageRecipe as contentPage, type ContentPageClassNames } from '../../recipes.js';
  import ContentPageHeader, { type ContentPageBreadcrumbItem, type ContentPageTabItem } from './ContentPageHeader.svelte';
  import Watermark from '../Watermark.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'class' | 'children'> {
    title?: string;
    eyebrow?: string;
    description?: string;
    breadcrumbs?: ContentPageBreadcrumbItem[];
    backIcon?: boolean;
    onback?: () => void;
    onBack?: () => void;
    tabs?: ContentPageTabItem[];
    activeTab?: string;
    ontabchange?: (key: string) => void;
    watermark?: boolean | { content?: string | string[]; opacity?: number; gap?: [number, number] };
    actions?: Snippet;
    toolbar?: Snippet;
    children: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide' | 'full';
    /** @deprecated Accepted for compatibility; the product baseline is shared. */
    density?: 'compact' | 'comfortable';
    headingLevel?: 'h1' | 'h2';
    class?: string;
    classNames?: ContentPageClassNames;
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
    activeTab,
    ontabchange,
    watermark = false,
    actions,
    toolbar,
    children,
    pageId = 'content',
    width = 'default',
    density = 'comfortable',
    headingLevel = 'h1',
    class: className = '',
    classNames,
    ...restProps
  }: Props = $props();

  // 保留旧组件对非已知宽度输入的默认宽度回退。
  const resolvedWidth = $derived(
    width === 'narrow' || width === 'wide' || width === 'full' ? width : 'default',
  );
  const styles = $derived(contentPage({
    width: resolvedWidth,
    classNames,
  }));
  const watermarkCfg = $derived(
    watermark === true ? {} : watermark && typeof watermark === 'object' ? watermark : null,
  );
</script>

{#snippet shellContent()}
  {#if title}<ContentPageHeader {title} {density} {headingLevel} {...definedOptions({ eyebrow, description, actions, breadcrumbs, backIcon, onback, onBack, tabs, activeTab, ontabchange })} />{/if}
  {#if toolbar}<div data-svadmin-content-toolbar>{@render toolbar()}</div>{/if}
  {@render children()}
{/snippet}

<div
  {...restProps}
  data-svadmin-content-page={pageId}
  data-svadmin-content-page-width={resolvedWidth}
  data-density={density}
  class={[styles.root, '[.layout-clean-flat_&]:[&_[data-svadmin-form-row]]:border-b [.layout-clean-flat_&]:[&_[data-svadmin-form-row]]:py-5 [.layout-clean-flat_&]:[&_[data-svadmin-form-row]:last-child]:border-b-0 [.layout-clean-flat_&]:[&_[data-slot=tabs-list]]:rounded-none [.layout-clean-flat_&]:[&_[data-slot=tabs-list]]:border-b [.layout-clean-flat_&]:[&_[data-slot=tabs-list]]:border-[var(--svadmin-content-border)] [.layout-clean-flat_&]:[&_[data-slot=tabs-list]]:bg-transparent [.layout-clean-flat_&]:[&_[data-slot=tabs-list]]:p-0 [.layout-clean-flat_&]:[&_[data-slot=tabs-trigger]]:min-h-10 [.layout-clean-flat_&]:[&_[data-slot=tabs-trigger]]:rounded-none [.layout-clean-flat_&[data-svadmin-content-page=error]_[data-slot=card]]:w-full [.layout-clean-flat_&[data-svadmin-content-page=error]_[data-slot=card]]:max-w-[32rem] [.layout-clean-flat_&[data-svadmin-content-page=auth-2fa]_[data-slot=card]]:w-full [.layout-clean-flat_&[data-svadmin-content-page=auth-2fa]_[data-slot=card]]:max-w-[32rem]', className].filter(Boolean).join(' ')}
>
  {#if watermarkCfg}
    <Watermark
      content={watermarkCfg.content ?? 'CONFIDENTIAL'}
      opacity={watermarkCfg.opacity ?? 0.12}
      gap={watermarkCfg.gap ?? [100, 100]}
    >
      {@render shellContent()}
    </Watermark>
  {:else}
    {@render shellContent()}
  {/if}
</div>
