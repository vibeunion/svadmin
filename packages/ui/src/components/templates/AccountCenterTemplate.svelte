<script module lang="ts">
  export interface AccountCenterProfile {
    name: string;
    role?: string;
    signature?: string;
    avatar?: string;
    email?: string;
    department?: string;
    location?: string;
    teams?: Array<{ id: string; name: string; badge?: string }>;
  }

  export interface AccountCenterArticle {
    id: string;
    title: string;
    summary?: string;
    tags?: string[];
    updatedAt?: string;
    likes?: number;
    stars?: number;
    comments?: number;
    href?: string;
  }

  export interface AccountCenterApplication {
    id: string;
    name: string;
    description?: string;
    activeUsers?: string;
    newUsers?: string;
    category?: string;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { MapPin, Building2, Mail, Plus, X, FileText, AppWindow, FolderKanban, Heart, Star, MessageSquare } from '@lucide/svelte';
  import ContentPageShell from '../content/ContentPageShell.svelte';
  import ContentPageHeader from '../content/ContentPageHeader.svelte';
  import ProjectCard, { type ProjectSummary } from '../content/ProjectCard.svelte';
  import { Avatar } from '../ui/avatar/index.js';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import * as Card from '../ui/card/index.js';

  interface Props {
    title?: string;
    description?: string;
    profile: AccountCenterProfile;
    tags?: string[];
    articles?: AccountCenterArticle[];
    applications?: AccountCenterApplication[];
    projects?: ProjectSummary[];
    activeTab?: 'articles' | 'applications' | 'projects';
    onTagsChange?: (tags: string[]) => void;
    onArticleAction?: (action: 'like' | 'star' | 'comment', article: AccountCenterArticle) => void;
    actions?: Snippet;
    articlesSlot?: Snippet;
    applicationsSlot?: Snippet;
    projectsSlot?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    profile,
    tags = $bindable<string[]>([]),
    articles = [],
    applications = [],
    projects = [],
    activeTab = $bindable<'articles' | 'applications' | 'projects'>('articles'),
    onTagsChange,
    onArticleAction,
    actions,
    articlesSlot,
    applicationsSlot,
    projectsSlot,
    pageId = 'account-center',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedTitle = $derived(title ?? (isZh ? '个人中心' : 'Account Center'));

  let addingTag = $state(false);
  let draftTag = $state('');
  let likedArticleIds = $state<Record<string, boolean>>({});
  let starredArticleIds = $state<Record<string, boolean>>({});
  let extraCommentsByArticle = $state<Record<string, number>>({});

  function toggleArticleLike(article: AccountCenterArticle): void {
    likedArticleIds = { ...likedArticleIds, [article.id]: !likedArticleIds[article.id] };
    onArticleAction?.('like', article);
  }

  function toggleArticleStar(article: AccountCenterArticle): void {
    starredArticleIds = { ...starredArticleIds, [article.id]: !starredArticleIds[article.id] };
    onArticleAction?.('star', article);
  }

  function triggerArticleComment(article: AccountCenterArticle): void {
    extraCommentsByArticle = {
      ...extraCommentsByArticle,
      [article.id]: (extraCommentsByArticle[article.id] ?? 0) + 1,
    };
    onArticleAction?.('comment', article);
  }

  function commitTag(): void {
    const trimmed = draftTag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      const next = [...tags, trimmed];
      tags = next;
      onTagsChange?.(next);
    }
    draftTag = '';
    addingTag = false;
  }

  function removeTag(target: string): void {
    const next = tags.filter((tag) => tag !== target);
    tags = next;
    onTagsChange?.(next);
  }

  const initials = $derived(
    profile.name
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'U',
  );
</script>

<ContentPageShell {pageId} {width} class="svadmin-account-center">
  <ContentPageHeader title={resolvedTitle} {...(description ? { description } : {})} {...(actions ? { actions } : {})} />

  <div class="grid gap-5 lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)] lg:items-start" data-svadmin-component="AccountCenterTemplate">
    <aside class="space-y-4">
      <Card.Card>
        <Card.CardContent class="space-y-5 p-5">
          <div class="flex flex-col items-center text-center gap-3">
            <Avatar src={profile.avatar} alt={profile.name} fallback={initials} size="lg" />
            <div>
              <h2 class="text-base font-semibold text-foreground">{profile.name}</h2>
              {#if profile.signature}
                <p class="mt-1 text-xs text-muted-foreground">{profile.signature}</p>
              {/if}
            </div>
          </div>

          <div class="space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
            {#if profile.role}
              <div class="flex items-center gap-2"><Building2 class="h-3.5 w-3.5 shrink-0" /><span>{profile.role}</span></div>
            {/if}
            {#if profile.department}
              <div class="flex items-center gap-2"><FolderKanban class="h-3.5 w-3.5 shrink-0" /><span>{profile.department}</span></div>
            {/if}
            {#if profile.location}
              <div class="flex items-center gap-2"><MapPin class="h-3.5 w-3.5 shrink-0" /><span>{profile.location}</span></div>
            {/if}
            {#if profile.email}
              <div class="flex items-center gap-2"><Mail class="h-3.5 w-3.5 shrink-0" /><span class="truncate">{profile.email}</span></div>
            {/if}
          </div>

          <div class="space-y-2 border-t border-border pt-4">
            <div class="text-xs font-medium text-foreground">{isZh ? '个人标签' : 'Tags'}</div>
            <div class="flex flex-wrap items-center gap-1.5" data-svadmin-account-tags>
              {#each tags as tag (tag)}
                <Badge variant="secondary" class="inline-flex items-center gap-1 pe-1">
                  <span>{tag}</span>
                  <button
                    type="button"
                    aria-label={isZh ? `移除 ${tag}` : `Remove ${tag}`}
                    onclick={() => removeTag(tag)}
                    class="rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                  >
                    <X class="h-3 w-3" aria-hidden="true" />
                  </button>
                </Badge>
              {/each}
              {#if addingTag}
                <form
                  class="inline-flex items-center gap-1"
                  onsubmit={(e) => { e.preventDefault(); commitTag(); }}
                >
                  <Input
                    bind:value={draftTag}
                    aria-label={isZh ? '新增标签' : 'New tag'}
                    placeholder={isZh ? '输入标签' : 'Tag name'}
                    class="h-7 w-24 text-xs"
                    onblur={commitTag}
                    onkeydown={(e) => { if (e.key === 'Escape') { draftTag = ''; addingTag = false; } }}
                  />
                </form>
              {:else}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  class="h-6 px-2 text-xs border-dashed"
                  data-svadmin-account-add-tag
                  onclick={() => { addingTag = true; }}
                >
                  <Plus class="me-1 h-3 w-3" aria-hidden="true" />
                  {isZh ? '添加标签' : 'Add tag'}
                </Button>
              {/if}
            </div>
          </div>

          {#if profile.teams?.length}
            <div class="space-y-2 border-t border-border pt-4">
              <div class="text-xs font-medium text-foreground">{isZh ? '所属团队' : 'Teams'}</div>
              <div class="grid grid-cols-2 gap-2">
                {#each profile.teams as team (team.id)}
                  <div class="flex items-center gap-2 rounded-md border border-border/70 bg-muted/30 px-2.5 py-1.5 text-xs">
                    <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary font-semibold">
                      {team.badge ?? team.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span class="truncate text-foreground">{team.name}</span>
                  </div>
                {/each}
              </div>
            </div>
          {/if}
        </Card.CardContent>
      </Card.Card>
    </aside>

    <section class="min-w-0 rounded-lg border border-border bg-card">
      <div class="flex flex-wrap items-center gap-1 border-b border-border px-4 pt-2" role="tablist" aria-label={isZh ? '个人内容视图' : 'Account content tabs'}>
        {#each [
          { key: 'articles', label: isZh ? '文章' : 'Articles', count: articles.length, Icon: FileText },
          { key: 'applications', label: isZh ? '应用' : 'Applications', count: applications.length, Icon: AppWindow },
          { key: 'projects', label: isZh ? '项目' : 'Projects', count: projects.length, Icon: FolderKanban },
        ] as tab (tab.key)}
          {@const selected = activeTab === tab.key}
          <button
            type="button"
            role="tab"
            aria-selected={selected}
            data-svadmin-account-tab={tab.key}
            onclick={() => { activeTab = tab.key as 'articles' | 'applications' | 'projects'; }}
            class="inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer {selected
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'}"
          >
            <tab.Icon class="h-4 w-4" aria-hidden="true" />
            <span>{tab.label}</span>
            <span class="text-xs text-muted-foreground">({tab.count})</span>
          </button>
        {/each}
      </div>

      <div class="p-4">
        {#if activeTab === 'articles'}
          {#if articlesSlot}
            {@render articlesSlot()}
          {:else if articles.length === 0}
            <p class="py-8 text-center text-sm text-muted-foreground">{isZh ? '暂无文章' : 'No articles yet.'}</p>
          {:else}
            <div class="divide-y divide-border">
              {#each articles as article (article.id)}
                <article class="space-y-2 py-4 first:pt-1 last:pb-1">
                  <div class="flex items-start justify-between gap-2">
                    <h3 class="text-sm font-semibold text-foreground">
                      {#if article.href}
                        <a href={article.href} class="hover:text-primary hover:underline">{article.title}</a>
                      {:else}
                        {article.title}
                      {/if}
                    </h3>
                    {#if article.updatedAt}
                      <span class="shrink-0 text-xs text-muted-foreground">{article.updatedAt}</span>
                    {/if}
                  </div>
                  {#if article.tags?.length}
                    <div class="flex flex-wrap gap-1.5">
                      {#each article.tags as tag (tag)}
                        <Badge variant="outline">{tag}</Badge>
                      {/each}
                    </div>
                  {/if}
                  {#if article.summary}
                    <p class="text-sm text-muted-foreground">{article.summary}</p>
                  {/if}
                  {#if article.likes !== undefined || article.stars !== undefined || article.comments !== undefined}
                    {@const liked = Boolean(likedArticleIds[article.id])}
                    {@const starred = Boolean(starredArticleIds[article.id])}
                    {@const likeCount = (article.likes ?? 0) + (liked ? 1 : 0)}
                    {@const starCount = (article.stars ?? Math.round((article.likes ?? 0) / 3)) + (starred ? 1 : 0)}
                    {@const commentCount = (article.comments ?? 0) + (extraCommentsByArticle[article.id] ?? 0)}
                    <div class="flex items-center gap-4 text-xs text-muted-foreground">
                      <button
                        type="button"
                        class="inline-flex items-center gap-1 cursor-pointer transition-colors {liked ? 'text-primary font-medium' : 'hover:text-foreground'}"
                        aria-pressed={liked}
                        onclick={() => toggleArticleLike(article)}
                      >
                        <Heart class="h-3.5 w-3.5" />{likeCount}
                      </button>
                      <button
                        type="button"
                        class="inline-flex items-center gap-1 cursor-pointer transition-colors {starred ? 'text-primary font-medium' : 'hover:text-foreground'}"
                        aria-pressed={starred}
                        onclick={() => toggleArticleStar(article)}
                      >
                        <Star class="h-3.5 w-3.5" />{starCount}
                      </button>
                      <button
                        type="button"
                        class="inline-flex items-center gap-1 cursor-pointer transition-colors hover:text-foreground"
                        onclick={() => triggerArticleComment(article)}
                      >
                        <MessageSquare class="h-3.5 w-3.5" />{commentCount}
                      </button>
                    </div>
                  {/if}
                </article>
              {/each}
            </div>
          {/if}
        {:else if activeTab === 'applications'}
          {#if applicationsSlot}
            {@render applicationsSlot()}
          {:else if applications.length === 0}
            <p class="py-8 text-center text-sm text-muted-foreground">{isZh ? '暂无应用' : 'No applications yet.'}</p>
          {:else}
            <div class="grid gap-3 sm:grid-cols-2">
              {#each applications as app (app.id)}
                <Card.Card>
                  <Card.CardContent class="space-y-3 p-4">
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <h3 class="text-sm font-semibold text-foreground">{app.name}</h3>
                        {#if app.category}
                          <span class="text-xs text-muted-foreground">{app.category}</span>
                        {/if}
                      </div>
                      <Badge variant="secondary">{isZh ? '运行中' : 'Active'}</Badge>
                    </div>
                    {#if app.description}
                      <p class="text-xs text-muted-foreground">{app.description}</p>
                    {/if}
                    <div class="grid grid-cols-2 gap-2 border-t border-border pt-2 text-xs">
                      <div>
                        <span class="text-muted-foreground">{isZh ? '活跃用户' : 'Active users'}</span>
                        <div class="font-semibold text-foreground">{app.activeUsers ?? '—'}</div>
                      </div>
                      <div>
                        <span class="text-muted-foreground">{isZh ? '新增用户' : 'New users'}</span>
                        <div class="font-semibold text-foreground">{app.newUsers ?? '—'}</div>
                      </div>
                    </div>
                  </Card.CardContent>
                </Card.Card>
              {/each}
            </div>
          {/if}
        {:else}
          {#if projectsSlot}
            {@render projectsSlot()}
          {:else if projects.length === 0}
            <p class="py-8 text-center text-sm text-muted-foreground">{isZh ? '暂无项目' : 'No projects yet.'}</p>
          {:else}
            <div class="grid gap-3 sm:grid-cols-2">
              {#each projects as project (project.id)}
                <ProjectCard {project} />
              {/each}
            </div>
          {/if}
        {/if}
      </div>
    </section>
  </div>
</ContentPageShell>
