<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import ProDescriptions from '../ProDescriptions.svelte';
  import type { DescriptionItem } from '../content/DescriptionList.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';
  import ProjectCard, { type ProjectSummary } from '../content/ProjectCard.svelte';
  import { Badge } from '../ui/badge/index.js';
  import * as Card from '../ui/card/index.js';
  import type { UserInfoProfileData } from './UserInfoTemplate.svelte';
  import { toProDescriptionItems } from './template-form-helpers.js';

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    metrics?: Snippet;
    profile?: Snippet;
    tabs?: Snippet;
    projects?: Snippet;
    permissions?: Snippet;
    activity?: Snippet;
    footer?: Snippet;
    kpis?: Array<{ label: string; value: string | number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>;
    profileData?: UserInfoProfileData;
    sections?: Array<{ title?: string; items: DescriptionItem[]; columns?: 1 | 2 | 3 | 4 }>;
    projectItems?: ProjectSummary[];
    permissionItems?: Array<{ name: string; scope?: string; status?: string }>;
    activityItems?: TimelineItem[];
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
    kpis,
    profileData,
    sections,
    projectItems,
    permissionItems,
    activityItems,
    pageId = 'advanced-profile',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
  const hasSecondary = $derived(Boolean(activity || activityItems?.length));
</script>

{#snippet dataMetrics()}
  {#if kpis?.length}
    {#each kpis as kpi (kpi.label)}
      <MetricBlock
        label={kpi.label}
        value={kpi.value}
        {...(kpi.detail ? { detail: kpi.detail } : {})}
        {...(kpi.trend ? { trend: kpi.trend } : {})}
        {...(kpi.trendTone ? { trendTone: kpi.trendTone } : {})}
      />
    {/each}
  {/if}
{/snippet}

{#snippet dataActivity()}
  {#if activityItems?.length}
    <Card.Card>
      <Card.CardContent class="p-4">
        <AuditTimeline items={activityItems} />
      </Card.CardContent>
    </Card.Card>
  {/if}
{/snippet}

{#snippet primary()}
  <section class="svadmin-advanced-profile-template__main space-y-4" aria-label={isZh ? '资料概览' : 'Profile overview'}>
    {#if profile}
      {@render profile()}
    {:else}
      {#if profileData}
        <Card.Card>
          <Card.CardContent class="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 class="text-base font-semibold text-foreground">{profileData.name}</h2>
              {#if profileData.bio}<p class="mt-1 text-xs text-muted-foreground">{profileData.bio}</p>{/if}
            </div>
            {#if profileData.title}<Badge variant="secondary">{profileData.title}</Badge>{/if}
          </Card.CardContent>
        </Card.Card>
      {/if}
      {#if sections?.length}
        {#each sections as section, idx (section.title ?? idx)}
          <ProDescriptions
            {...(section.title ? { title: section.title } : {})}
            items={toProDescriptionItems(section.items)}
            columns={section.columns ?? 2}
            bordered
          />
        {/each}
      {/if}
    {/if}
  </section>
  {#if projects}
    <section class="svadmin-advanced-profile-template__projects" aria-label={isZh ? '项目列表' : 'Projects'}>
      {@render projects()}
    </section>
  {:else if projectItems?.length}
    <section class="svadmin-advanced-profile-template__projects" aria-label={isZh ? '项目列表' : 'Projects'}>
      <div class="grid gap-4 sm:grid-cols-2">
        {#each projectItems as project (project.id)}
          <ProjectCard {project} />
        {/each}
      </div>
    </section>
  {/if}
  {#if permissions}
    <section class="svadmin-advanced-profile-template__permissions" aria-label={isZh ? '权限与角色' : 'Permissions and roles'}>
      {@render permissions()}
    </section>
  {:else if permissionItems?.length}
    <section class="svadmin-advanced-profile-template__permissions" aria-label={isZh ? '权限与角色' : 'Permissions and roles'}>
      <Card.Card>
        <Card.CardContent class="divide-y divide-border p-4 text-xs">
          {#each permissionItems as perm (perm.name)}
            <div class="flex items-center justify-between py-2 first:pt-0 last:pb-0">
              <div>
                <p class="font-medium text-foreground">{perm.name}</p>
                {#if perm.scope}<p class="text-muted-foreground">{perm.scope}</p>{/if}
              </div>
              {#if perm.status}<Badge variant="secondary">{perm.status}</Badge>{/if}
            </div>
          {/each}
        </Card.CardContent>
      </Card.Card>
    </section>
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(eyebrow ? { eyebrow } : {})}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(hasMetrics ? { metrics: metrics ?? dataMetrics } : {})}
  {...(tabs ? { toolbar: tabs } : {})}
  {primary}
  {...(hasSecondary ? { secondary: activity ?? dataActivity } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '高级资料' : 'Advanced profile'}
  secondaryLabel={isZh ? '动态流' : 'Activity feed'}
/>
