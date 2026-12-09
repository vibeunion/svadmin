<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import DescriptionList, { type DescriptionItem } from '../content/DescriptionList.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';
  import ProjectCard, { type ProjectSummary } from '../content/ProjectCard.svelte';
  import { Avatar } from '../ui/avatar/index.js';
  import { Badge } from '../ui/badge/index.js';
  import * as Card from '../ui/card/index.js';
  import type { UserInfoProfileData } from './UserInfoTemplate.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    profile?: Snippet;
    activity?: Snippet;
    projects?: Snippet;
    profileData?: UserInfoProfileData;
    summaryItems?: DescriptionItem[];
    activityItems?: TimelineItem[];
    projectItems?: ProjectSummary[];
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    profile,
    activity,
    projects,
    profileData,
    summaryItems,
    activityItems,
    projectItems,
    pageId = 'profile',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasSecondary = $derived(Boolean(activity || projects || activityItems?.length || projectItems?.length));
</script>

{#snippet dataProfile()}
  <div class="svadmin-template-stack">
    {#if profileData}
      <Card.Card>
        <Card.CardContent class="flex flex-wrap items-center gap-4 p-5">
          <Avatar src={profileData.avatar} alt={profileData.name} fallback={profileData.name.slice(0, 2).toUpperCase()} size="lg" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-base font-semibold text-foreground">{profileData.name}</h2>
              {#if profileData.title}<Badge variant="secondary">{profileData.title}</Badge>{/if}
            </div>
            {#if profileData.bio}<p class="text-sm text-muted-foreground">{profileData.bio}</p>{/if}
            {#if profileData.tags?.length}
              <div class="flex flex-wrap gap-1.5 pt-1">
                {#each profileData.tags as tag (tag)}
                  <Badge variant="outline">{tag}</Badge>
                {/each}
              </div>
            {/if}
          </div>
        </Card.CardContent>
      </Card.Card>
    {/if}
    {#if summaryItems?.length}
      <DescriptionList items={summaryItems} columns={2} bordered />
    {/if}
  </div>
{/snippet}

{#snippet secondaryContent()}
  <div class="svadmin-template-stack">
    {#if activity}
      {@render activity()}
    {:else if activityItems?.length}
      <AuditTimeline items={activityItems} />
    {/if}
    {#if projects}
      {@render projects()}
    {:else if projectItems?.length}
      <div class="grid gap-3">
        {#each projectItems as project (project.id)}
          <ProjectCard {project} />
        {/each}
      </div>
    {/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  primary={profile ?? dataProfile}
  {...(hasSecondary ? { secondary: secondaryContent } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '个人资料' : 'Profile'}
  secondaryLabel={isZh ? '近期动态' : 'Activity'}
/>

<style>
  .svadmin-template-stack { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>