<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    metrics?: Snippet;
    profile: Snippet;
    tabs?: Snippet;
    projects?: Snippet;
    permissions?: Snippet;
    activity?: Snippet;
    footer?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    eyebrow,
    description,
    actions,
    metrics,
    profile,
    tabs,
    projects,
    permissions,
    activity,
    footer,
    pageId = 'advanced-profile',
    width = 'wide',
  }: Props = $props();
</script>

{#snippet primary()}
  <section class="svadmin-advanced-profile-template__main" aria-label="Profile overview">
    {@render profile()}
  </section>
  {#if projects}
    <section class="svadmin-advanced-profile-template__projects" aria-label="Projects">
      {@render projects()}
    </section>
  {/if}
  {#if permissions}
    <section class="svadmin-advanced-profile-template__permissions" aria-label="Permissions and roles">
      {@render permissions()}
    </section>
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(eyebrow ? { eyebrow } : {})}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(metrics ? { metrics } : {})}
  {...(tabs ? { toolbar: tabs } : {})}
  {primary}
  {...(activity ? { secondary: activity } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel="Advanced profile"
  secondaryLabel="Activity feed"
/>
