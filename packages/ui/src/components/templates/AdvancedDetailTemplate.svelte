<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    metrics?: Snippet;
    details: Snippet;
    activity?: Snippet;
    related?: Snippet;
    footer?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let { title, eyebrow, description, actions, metrics, details, activity, related, footer, pageId = 'advanced-detail', width = 'wide' }: Props = $props();
  const hasSecondary = $derived(Boolean(activity || related));
</script>

{#snippet secondaryContent()}
  <div class="svadmin-template-stack">
    {#if activity}{@render activity()}{/if}
    {#if related}{@render related()}{/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(eyebrow ? { eyebrow } : {})}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(metrics ? { metrics } : {})}
  primary={details}
  {...(hasSecondary ? { secondary: secondaryContent } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel="Record details"
  secondaryLabel="Activity and related records"
/>

<style>
  .svadmin-template-stack { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>