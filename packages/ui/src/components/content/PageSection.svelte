<script lang="ts">
  import type { Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import SectionHeader from './SectionHeader.svelte';

  let { title, description, actions, children }: {
    title: string;
    description?: string;
    actions?: Snippet;
    children: Snippet;
  } = $props();
  const id = $props.id();
</script>

<section class="svadmin-page-section grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-[var(--svadmin-space-4)]" aria-labelledby={id} data-svadmin-page-section>
  <SectionHeader {id} {title} {...definedOptions({ description, actions })} />
  {@render children()}
</section>
