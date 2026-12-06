<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    profile: Snippet;
    activity?: Snippet;
    projects?: Snippet;
    footer?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    eyebrow,
    description,
    actions,
    profile,
    activity,
    projects,
    footer,
    pageId = 'basic-profile',
    width = 'default',
  }: Props = $props();
</script>

{#snippet primary()}
  <section class="svadmin-basic-profile-template__main" aria-label="Basic profile information">
    {@render profile()}
  </section>
  {#if projects}
    <section class="svadmin-basic-profile-template__projects" aria-label="Related projects">
      {@render projects()}
    </section>
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(eyebrow ? { eyebrow } : {})}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {primary}
  {...(activity ? { secondary: activity } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel="Profile"
  secondaryLabel="Recent activity"
/>
