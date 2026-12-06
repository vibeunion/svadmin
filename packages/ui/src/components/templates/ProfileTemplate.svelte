<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    profile: Snippet;
    activity?: Snippet;
    projects?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let { title, description, actions, profile, activity, projects, pageId = 'profile', width = 'wide' }: Props = $props();
  const hasSecondary = $derived(Boolean(activity || projects));
</script>

{#snippet secondaryContent()}
  <div class="svadmin-template-stack">
    {#if activity}{@render activity()}{/if}
    {#if projects}{@render projects()}{/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  primary={profile}
  {...(hasSecondary ? { secondary: secondaryContent } : {})}
  {pageId}
  {width}
  primaryLabel="Profile"
  secondaryLabel="Activity"
/>

<style>
  .svadmin-template-stack { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>