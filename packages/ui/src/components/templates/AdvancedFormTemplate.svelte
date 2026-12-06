<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    form: Snippet;
    summary?: Snippet;
    activity?: Snippet;
    footer?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let { title, description, actions, form, summary, activity, footer, pageId = 'advanced-form', width = 'wide' }: Props = $props();
  const hasSecondary = $derived(Boolean(summary || activity));
</script>

{#snippet secondaryContent()}
  <div class="svadmin-template-stack">
    {#if summary}{@render summary()}{/if}
    {#if activity}{@render activity()}{/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  primary={form}
  {...(hasSecondary ? { secondary: secondaryContent } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel="Form"
  secondaryLabel="Summary"
/>

<style>
  .svadmin-template-stack { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>