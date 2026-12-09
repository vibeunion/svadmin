<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Mail, MapPin } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import ProjectCard, { type ProjectSummary } from '../content/ProjectCard.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';
  import MemberList, { type MemberSummary } from '../content/MemberList.svelte';
  import { Avatar } from '../ui/avatar/index.js';
  import { Badge } from '../ui/badge/index.js';
  import * as Card from '../ui/card/index.js';

  export interface UserInfoProfileData {
    name: string;
    title?: string;
    avatar?: string;
    bio?: string;
    email?: string;
    location?: string;
    tags?: string[];
  }

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    header?: Snippet;
    projects?: Snippet;
    news?: Snippet;
    team?: Snippet;
    footer?: Snippet;
    profile?: UserInfoProfileData;
    projectItems?: ProjectSummary[];
    newsItems?: TimelineItem[];
    teamMembers?: MemberSummary[];
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    header,
    projects,
    news,
    team,
    footer,
    profile,
    projectItems,
    newsItems,
    teamMembers,
    pageId = 'user-info',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasHeader = $derived(Boolean(header || profile));
  const hasProjects = $derived(Boolean(projects || projectItems?.length));
  const hasNews = $derived(Boolean(news || newsItems?.length));
  const hasTeam = $derived(Boolean(team || teamMembers?.length));
  const hasAside = $derived(Boolean(hasNews || hasTeam));
</script>

{#snippet content()}
  <div class="svadmin-user-info-template">
    {#if hasHeader}
      <section class="svadmin-user-info-template__header" aria-label={isZh ? '个人资料头部' : 'Profile header'}>
        {#if header}
          {@render header()}
        {:else if profile}
          <Card.Card>
            <Card.CardContent class="flex flex-wrap items-center gap-4 p-5">
              <Avatar src={profile.avatar} alt={profile.name} fallback={profile.name.slice(0, 2).toUpperCase()} size="lg" />
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="text-base font-semibold text-foreground">{profile.name}</h2>
                  {#if profile.title}<Badge variant="secondary">{profile.title}</Badge>{/if}
                </div>
                {#if profile.bio}<p class="text-sm text-muted-foreground">{profile.bio}</p>{/if}
                {#if profile.email || profile.location}
                  <div class="flex flex-wrap items-center gap-4 pt-0.5 text-xs text-muted-foreground">
                    {#if profile.email}
                      <span class="inline-flex items-center gap-1"><Mail class="h-3.5 w-3.5" aria-hidden="true" />{profile.email}</span>
                    {/if}
                    {#if profile.location}
                      <span class="inline-flex items-center gap-1"><MapPin class="h-3.5 w-3.5" aria-hidden="true" />{profile.location}</span>
                    {/if}
                  </div>
                {/if}
                {#if profile.tags?.length}
                  <div class="flex flex-wrap gap-1.5 pt-1">
                    {#each profile.tags as tag (tag)}
                      <Badge variant="outline">{tag}</Badge>
                    {/each}
                  </div>
                {/if}
              </div>
            </Card.CardContent>
          </Card.Card>
        {/if}
      </section>
    {/if}
    <div class="svadmin-user-info-template__body" class:has-aside={hasAside}>
      {#if hasProjects}
        <section class="svadmin-user-info-template__projects" aria-label={isZh ? '参与项目' : 'Projects'}>
          {#if projects}
            {@render projects()}
          {:else if projectItems?.length}
            <div class="grid gap-4 sm:grid-cols-2">
              {#each projectItems as project (project.id)}
                <ProjectCard {project} />
              {/each}
            </div>
          {/if}
        </section>
      {/if}
      {#if hasAside}
        <aside class="svadmin-user-info-template__aside">
          {#if news}
            {@render news()}
          {:else if newsItems?.length}
            <AuditTimeline items={newsItems} />
          {/if}
          {#if team}
            {@render team()}
          {:else if teamMembers?.length}
            <MemberList members={teamMembers} />
          {/if}
        </aside>
      {/if}
    </div>
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  primary={content}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '用户信息' : 'User information'}
/>

<style>
  .svadmin-user-info-template { display: grid; gap: var(--svadmin-space-5); min-width: 0; }
  .svadmin-user-info-template__header { min-width: 0; }
  .svadmin-user-info-template__body { display: grid; gap: var(--svadmin-space-5); min-width: 0; }
  .svadmin-user-info-template__body.has-aside { grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem); align-items: start; }
  .svadmin-user-info-template__projects,
  .svadmin-user-info-template__aside { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
  @media (max-width: 48rem) {
    .svadmin-user-info-template__body.has-aside { grid-template-columns: minmax(0, 1fr); }
  }
</style>
