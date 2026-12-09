<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import ProjectCard, { type ProjectSummary } from '../content/ProjectCard.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';
  import { Button } from '../ui/button/index.js';
  import { Badge } from '../ui/badge/index.js';

  export interface TemplateKpiItem {
    label: string;
    value: string | number;
    detail?: string;
    trend?: string;
    trendTone?: MetricTrendTone;
  }

  interface Props {
    title: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    metrics?: Snippet;
    primary?: Snippet;
    secondary?: Snippet;
    contentPercentage?: Snippet;
    media?: Snippet;
    shortcuts?: Snippet;
    announcements?: Snippet;
    docs?: Snippet;
    footer?: Snippet;
    kpis?: TemplateKpiItem[];
    projects?: ProjectSummary[];
    activities?: TimelineItem[];
    shortcutItems?: Array<{ label: string; href?: string; onClick?: () => void }>;
    announcementItems?: Array<{ id?: string; title: string; tag?: string; href?: string; onClick?: () => void }>;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    eyebrow,
    description,
    actions,
    metrics,
    primary,
    secondary,
    contentPercentage,
    media,
    shortcuts,
    announcements,
    docs,
    footer,
    kpis,
    projects,
    activities,
    shortcutItems,
    announcementItems,
    pageId = 'workplace',
    width = 'default',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
  const hasShortcuts = $derived(Boolean(shortcuts || shortcutItems?.length));
  const hasAnnouncements = $derived(Boolean(announcements || announcementItems?.length));
  const hasContext = $derived(
    Boolean(secondary || contentPercentage || media || hasShortcuts || hasAnnouncements || docs),
  );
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

{#snippet dataPrimary()}
  <div class="svadmin-workplace-template__primary">
    {#if projects?.length}
      <div class="grid gap-4 sm:grid-cols-2">
        {#each projects as project (project.id)}
          <ProjectCard {project} />
        {/each}
      </div>
    {/if}
    {#if activities?.length}
      <AuditTimeline items={activities} />
    {/if}
  </div>
{/snippet}

{#snippet context()}
  <div class="svadmin-workplace-template__context">
    {#if secondary}{@render secondary()}{/if}
    {#if contentPercentage}{@render contentPercentage()}{/if}
    {#if media}{@render media()}{/if}
    {#if shortcuts}
      {@render shortcuts()}
    {:else if shortcutItems?.length}
      <div class="space-y-2">
        <h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{isZh ? '快捷入口' : 'Shortcuts'}</h3>
        <div class="flex flex-wrap gap-2">
          {#each shortcutItems as shortcut (shortcut.label)}
            {#if shortcut.href}
              <Button variant="outline" size="sm" href={shortcut.href}>{shortcut.label}</Button>
            {:else}
              <Button variant="outline" size="sm" onclick={() => shortcut.onClick?.()}>{shortcut.label}</Button>
            {/if}
          {/each}
        </div>
      </div>
    {/if}
    {#if announcements}
      {@render announcements()}
    {:else if announcementItems?.length}
      <div class="space-y-2">
        <h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{isZh ? '公告通知' : 'Announcements'}</h3>
        <ul class="space-y-2">
          {#each announcementItems as notice, idx (notice.id ?? `${notice.title}-${idx}`)}
            <li class="flex items-center justify-between gap-2 text-sm">
              <span class="truncate text-foreground">{notice.title}</span>
              {#if notice.tag}<Badge variant="secondary">{notice.tag}</Badge>{/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}
    {#if docs}{@render docs()}{/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(eyebrow ? { eyebrow } : {})}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(hasMetrics ? { metrics: metrics ?? dataMetrics } : {})}
  primary={primary ?? dataPrimary}
  {...(hasContext ? { secondary: context } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '工作区' : 'Work area'}
  secondaryLabel={isZh ? '上下文' : 'Context'}
/>

<style>
  .svadmin-workplace-template__primary,
  .svadmin-workplace-template__context { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>
