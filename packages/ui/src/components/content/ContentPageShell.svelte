<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import type { Snippet } from 'svelte';
  import { contentPageRecipe as contentPage } from '../../recipes.js';
  import ContentPageHeader from './ContentPageHeader.svelte';

  interface Props {
    title?: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    toolbar?: Snippet;
    children: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
    /** @deprecated Accepted for compatibility; the product baseline is shared. */
    density?: 'compact' | 'comfortable';
    headingLevel?: 'h1' | 'h2';
    class?: string;
  }

  let {
    title,
    eyebrow,
    description,
    actions,
    toolbar,
    children,
    pageId = 'content',
    width = 'default',
    density = 'comfortable',
    headingLevel = 'h1',
    class: className = '',
  }: Props = $props();

  // 保留旧组件对非窄屏/宽屏输入的默认宽度回退。
  const resolvedWidth = $derived(width === 'narrow' || width === 'wide' ? width : 'default');
  const styles = $derived(contentPage({
    width: resolvedWidth,
  }));
</script>

<div
  data-svadmin-content-page={pageId}
  data-svadmin-content-page-width={resolvedWidth}
  data-density={density}
  class={styles.root + ' ' + className}
>
  {#if title}<ContentPageHeader {title} {density} {headingLevel} {...definedOptions({ "eyebrow": eyebrow })} {...definedOptions({ "description": description })} {...definedOptions({ "actions": actions })} />{/if}
  {#if toolbar}<div data-svadmin-content-toolbar>{@render toolbar()}</div>{/if}
  {@render children()}
</div>
