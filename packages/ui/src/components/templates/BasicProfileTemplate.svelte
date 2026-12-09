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
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    profile?: Snippet;
    activity?: Snippet;
    projects?: Snippet;
    footer?: Snippet;
    profileData?: UserInfoProfileData;
    fields?: DescriptionItem[];
    projectItems?: ProjectSummary[];
    activityItems?: TimelineItem[];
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
    profileData,
    fields,
    projectItems,
    activityItems,
    pageId = 'basic-profile',
    width = 'default',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasSecondary = $derived(Boolean(activity || activityItems?.length));
</script>

{#snippet dataActivity()}
  {#if activityItems?.length}
    <AuditTimeline items={activityItems} />
  {/if}
{/snippet}

{#snippet primary()}
  <section class="svadmin-basic-profile-template__main space-y-4" aria-label={isZh ? '基础资料信息' : 'Basic profile information'}>
    {#if profile}
      {@render profile()}
    {:else}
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
            </div>
          </Card.CardContent>
        </Card.Card>
      {/if}
      {#if fields?.length}
        <DescriptionList items={fields} columns={2} bordered />
      {/if}
    {/if}
  </section>
  {#if projects}
    <section class="svadmin-basic-profile-template__projects" aria-label={isZh ? '关联项目' : 'Related projects'}>
      {@render projects()}
    </section>
  {:else if projectItems?.length}
    <section class="svadmin-basic-profile-template__projects" aria-label={isZh ? '关联项目' : 'Related projects'}>
      <div class="grid gap-4 sm:grid-cols-2">
        {#each projectItems as project (project.id)}
          <ProjectCard {project} />
        {/each}
      </div>
    </section>
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(eyebrow ? { eyebrow } : {})}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {primary}
  {...(hasSecondary ? { secondary: activity ?? dataActivity } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '个人资料' : 'Profile'}
  secondaryLabel={isZh ? '近期动态' : 'Recent activity'}
/>
