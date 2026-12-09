<script module lang="ts">
  export type SearchListMode = 'articles' | 'projects' | 'applications';

  export interface SearchListRequestParams {
    current: number;
    pageSize: number;
    keyword: string;
    tags: string[];
    mode: SearchListMode;
    [key: string]: unknown;
  }

  export interface SearchListRequestResult {
    data?: unknown[] | undefined;
    total?: number | undefined;
    articles?: ListItem[] | undefined;
    projects?: ProjectSummary[] | undefined;
    applications?: SearchListApplicationItem[] | undefined;
  }
</script>

<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Search } from '@lucide/svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import ItemList, { type ListItem } from '../ItemList.svelte';
  import ProjectCard, { type ProjectSummary } from '../content/ProjectCard.svelte';
  import TagSelect, { type TagSelectOption } from '../TagSelect.svelte';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import * as Card from '../ui/card/index.js';
  import { Badge } from '../ui/badge/index.js';

  export interface SearchListApplicationItem {
    id: string;
    name: string;
    description?: string;
    category?: string;
    activeUsers?: string;
    newUsers?: string;
    tags?: string[];
  }

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    filters?: Snippet;
    tabs?: Snippet;
    items?: Snippet;
    footer?: Snippet;
    mode?: SearchListMode;
    showModeTabs?: boolean;
    tagOptions?: readonly TagSelectOption[];
    selectedTags?: string[];
    tagLabel?: string;
    searchQuery?: string;
    searchPlaceholder?: string;
    listItems?: ListItem[];
    articles?: ListItem[];
    projects?: ProjectSummary[];
    applications?: SearchListApplicationItem[];
    request?: ((params: SearchListRequestParams) => Promise<SearchListRequestResult>) | undefined;
    params?: Record<string, unknown> | undefined;
    pagination?: { current?: number | undefined; pageSize?: number | undefined; total?: number | undefined } | false | undefined;
    onParamsChange?: ((params: SearchListRequestParams) => void) | undefined;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    filters,
    tabs,
    items,
    footer,
    mode = $bindable<SearchListMode>('articles'),
    showModeTabs = false,
    tagOptions,
    selectedTags = $bindable<string[]>([]),
    tagLabel,
    searchQuery = $bindable(''),
    searchPlaceholder,
    listItems,
    articles = [],
    projects = [],
    applications = [],
    request,
    params,
    pagination,
    onParamsChange,
    pageId = 'search-list',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const hasModeTabs = $derived(
    showModeTabs || articles.length > 0 || projects.length > 0 || applications.length > 0,
  );
  const resolvedSearchPlaceholder = $derived(
    searchPlaceholder ?? (isZh ? '请输入关键字搜索' : 'Search keywords…'),
  );

  let currentPage = $state(untrack(() => (typeof pagination === 'object' ? pagination.current : undefined) ?? 1));
  const pageSize = $derived((typeof pagination === 'object' ? pagination.pageSize : undefined) ?? 10);
  let serverArticles = $state<ListItem[] | undefined>(undefined);
  let serverProjects = $state<ProjectSummary[] | undefined>(undefined);
  let serverApplications = $state<SearchListApplicationItem[] | undefined>(undefined);
  let serverTotal = $state<number | undefined>(undefined);
  let requestLoading = $state(false);
  let requestError = $state<string | null>(null);

  const filterSig = $derived(JSON.stringify({ mode, searchQuery, selectedTags, params: params ?? null }));
  let lastFilterSig = untrack(() => filterSig);
  $effect.pre(() => {
    if (filterSig === lastFilterSig) return;
    lastFilterSig = filterSig;
    currentPage = 1;
    onParamsChange?.({
      current: 1,
      pageSize,
      keyword: searchQuery,
      tags: [...selectedTags],
      mode,
      ...(params ?? {}),
    });
  });

  const requestSig = $derived(JSON.stringify({ currentPage, pageSize, filterSig }));
  $effect(() => {
    void requestSig;
    const loader = request;
    if (!loader) {
      serverArticles = undefined;
      serverProjects = undefined;
      serverApplications = undefined;
      serverTotal = undefined;
      requestError = null;
      return;
    }
    let cancelled = false;
    requestLoading = true;
    requestError = null;
    void loader({
      current: currentPage,
      pageSize,
      keyword: searchQuery,
      tags: [...selectedTags],
      mode,
      ...(params ?? {}),
    })
      .then((res) => {
        if (cancelled) return;
        serverTotal = res.total;
        if (res.articles) serverArticles = res.articles;
        else if (mode === 'articles' && Array.isArray(res.data)) serverArticles = res.data as ListItem[];
        if (res.projects) serverProjects = res.projects;
        else if (mode === 'projects' && Array.isArray(res.data)) serverProjects = res.data as ProjectSummary[];
        if (res.applications) serverApplications = res.applications;
        else if (mode === 'applications' && Array.isArray(res.data)) serverApplications = res.data as SearchListApplicationItem[];
      })
      .catch((err) => {
        if (!cancelled) requestError = err instanceof Error ? err.message : (isZh ? '加载失败' : 'Failed to load');
      })
      .finally(() => {
        if (!cancelled) requestLoading = false;
      });
    return () => { cancelled = true; };
  });

  const normalizedQuery = $derived(searchQuery.trim().toLowerCase());
  const selectedTagSet = $derived(new Set(selectedTags));

  function matchesTagsAndQuery(tags: readonly string[] | undefined, hay: string): boolean {
    if (selectedTagSet.size > 0) {
      const itemTags = tags ?? [];
      if (!itemTags.some((tag) => selectedTagSet.has(tag))) return false;
    }
    if (normalizedQuery && !hay.toLowerCase().includes(normalizedQuery)) return false;
    return true;
  }

  const filteredArticles = $derived(
    request && serverArticles
      ? serverArticles
      : (listItems ?? articles).filter((item) =>
          matchesTagsAndQuery(item.tags, `${item.title} ${item.subTitle ?? ''} ${item.description ?? ''}`),
        ),
  );

  const filteredProjects = $derived(
    request && serverProjects
      ? serverProjects
      : projects.filter((project) =>
          matchesTagsAndQuery(project.tags, `${project.name} ${project.description ?? ''}`),
        ),
  );

  const filteredApplications = $derived(
    request && serverApplications
      ? serverApplications
      : applications.filter((app) =>
          matchesTagsAndQuery(
            app.tags ?? (app.category ? [app.category] : undefined),
            `${app.name} ${app.description ?? ''} ${app.category ?? ''}`,
          ),
        ),
  );

  const activeTotal = $derived(
    (typeof pagination === 'object' ? pagination.total : undefined)
    ?? serverTotal
    ?? (mode === 'projects' ? filteredProjects.length : mode === 'applications' ? filteredApplications.length : filteredArticles.length),
  );
  const totalPages = $derived(Math.max(1, Math.ceil(activeTotal / pageSize)));
  const showPagination = $derived(pagination !== false && (Boolean(request) || typeof pagination === 'object') && activeTotal > 0);

  function gotoPage(nextPage: number): void {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === currentPage) return;
    currentPage = clamped;
    onParamsChange?.({
      current: clamped,
      pageSize,
      keyword: searchQuery,
      tags: [...selectedTags],
      mode,
      ...(params ?? {}),
    });
  }
</script>

{#snippet toolbar()}
  <div class="svadmin-search-list-template__toolbar flex flex-1 flex-col gap-3 min-w-0">
    <div class="flex flex-wrap items-center justify-between gap-3">
      {#if tabs}
        {@render tabs()}
      {:else if hasModeTabs}
        <div class="inline-flex items-center rounded-md border border-border bg-muted/40 p-1" role="tablist" aria-label={isZh ? '搜索分类' : 'Search list modes'}>
          {#each [
            { id: 'articles', label: isZh ? '文章' : 'Articles' },
            { id: 'projects', label: isZh ? '项目' : 'Projects' },
            { id: 'applications', label: isZh ? '应用' : 'Applications' },
          ] as tab (tab.id)}
            <button
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              data-svadmin-search-list-mode={tab.id}
              onclick={() => { mode = tab.id as SearchListMode; }}
              class="rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer {mode === tab.id
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'}"
            >
              {tab.label}
            </button>
          {/each}
        </div>
      {/if}
      {#if filters}
        {@render filters()}
      {:else}
        <div class="relative w-full sm:w-64">
          <Search class="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input bind:value={searchQuery} placeholder={resolvedSearchPlaceholder} class="ps-8 h-8" aria-label={resolvedSearchPlaceholder} />
        </div>
      {/if}
    </div>
    {#if tagOptions?.length}
      <TagSelect options={tagOptions} bind:value={selectedTags} {...(tagLabel ? { label: tagLabel } : {})} />
    {/if}
  </div>
{/snippet}

{#snippet defaultItems()}
  <div aria-busy={requestLoading} data-svadmin-search-list-body>
    {#if requestError}
      <p role="alert" class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
        {requestError}
      </p>
    {:else if mode === 'projects' && hasModeTabs}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each filteredProjects as project (project.id)}
          <ProjectCard {project} />
        {/each}
      </div>
    {:else if mode === 'applications' && hasModeTabs}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each filteredApplications as app (app.id)}
          <Card.Card>
            <Card.CardContent class="space-y-3 p-4">
              <div class="flex items-start justify-between gap-2">
                <h3 class="text-sm font-semibold text-foreground">{app.name}</h3>
                {#if app.category}<Badge variant="secondary">{app.category}</Badge>{/if}
              </div>
              {#if app.description}
                <p class="text-xs text-muted-foreground">{app.description}</p>
              {/if}
              <div class="grid grid-cols-2 gap-2 border-t border-border pt-2 text-xs">
                <div>
                  <span class="text-muted-foreground">{isZh ? '活跃用户' : 'Active'}</span>
                  <div class="font-semibold text-foreground">{app.activeUsers ?? '—'}</div>
                </div>
                <div>
                  <span class="text-muted-foreground">{isZh ? '新增用户' : 'New'}</span>
                  <div class="font-semibold text-foreground">{app.newUsers ?? '—'}</div>
                </div>
              </div>
            </Card.CardContent>
          </Card.Card>
        {/each}
      </div>
    {:else}
      <ItemList items={filteredArticles} />
    {/if}
  </div>
{/snippet}

{#snippet defaultFooter()}
  {#if showPagination}
    <div class="flex items-center justify-between gap-3 pt-2 text-xs text-muted-foreground" data-svadmin-search-list-pagination>
      <span>{isZh ? `共 ${activeTotal} 条 · 第 ${currentPage} / ${totalPages} 页` : `${activeTotal} items · Page ${currentPage} of ${totalPages}`}</span>
      <div class="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={currentPage <= 1 || requestLoading} onclick={() => gotoPage(currentPage - 1)}>
          {isZh ? '上一页' : 'Previous'}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={currentPage >= totalPages || requestLoading} onclick={() => gotoPage(currentPage + 1)}>
          {isZh ? '下一页' : 'Next'}
        </Button>
      </div>
    </div>
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {toolbar}
  primary={items ?? defaultItems}
  {...(footer ? { footer } : showPagination ? { footer: defaultFooter } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '搜索结果' : 'Search results'}
/>
