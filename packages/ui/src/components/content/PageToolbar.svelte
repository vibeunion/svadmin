<script lang="ts">
  import type { Snippet } from 'svelte';
  import { productToolbarRecipe as productToolbar, type ProductToolbarClassNames } from '../../recipes.js';
  interface Props { leading?: Snippet; trailing?: Snippet; children?: Snippet; class?: string; classNames?: ProductToolbarClassNames; }
  let { leading, trailing, children, class: className = '', classNames }: Props = $props();
  const styles = $derived(productToolbar({ classNames }));
</script>
<div data-svadmin-table-toolbar class={styles.root + ' ' + className}>
  <div class={styles.leading}>
    {#if leading}{@render leading()}{/if}
    {#if children}{@render children()}{/if}
  </div>
  {#if trailing}<div class={styles.trailing}>{@render trailing()}</div>{/if}
</div>
