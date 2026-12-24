<script lang="ts">
  import type { ProductPagePlan } from '@svadmin/core/product-pages';
  import { productPagePlans, productSurfaceRoutes } from './generated/pages';

  interface Props {
    route: string;
    params: Record<string, string | undefined>;
  }

  type SurfaceState = ProductPagePlan['states'][number];
  const stateByScenario: Record<string, SurfaceState | undefined> = {
    empty: 'empty',
    loading: 'loading',
    error: 'error',
    denied: 'forbidden',
  };

  let { route }: Props = $props();
  const page = $derived(productPagePlans.find(candidate => productSurfaceRoutes[route] === candidate.id));
  const requestedScenario = typeof location !== 'undefined'
    ? new URLSearchParams(location.search).get('scenario') ?? 'normal'
    : 'normal';
  const scenarioState = $derived.by(() => {
    const candidate = page;
    const state = stateByScenario[requestedScenario];
    return candidate && state !== undefined && candidate.states.includes(state) ? state : undefined;
  });
</script>

<svelte:head>
  <title>{page?.title ?? 'Product surface'}</title>
</svelte:head>

<div class="mx-auto max-w-[1180px] px-4 py-5 text-foreground sm:p-8">
  {#if page}
    <header class="mb-4.5 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
      <div>
        <p class="m-0 mb-2 text-xs font-bold tracking-[0.12em] uppercase text-muted-foreground">{page.kind}</p>
        <h1 class="m-0 mb-2 text-[clamp(28px,4vw,46px)] tracking-[-0.03em] text-foreground">{page.title}</h1>
        <p class="m-0 max-w-[700px] text-base leading-relaxed text-muted-foreground">{page.purpose}</p>
      </div>
      {#if page.primaryAction}
        <span class="rounded-full bg-primary/12 px-2.5 py-1.5 text-xs font-semibold text-primary">主操作：{page.primaryAction.label}</span>
      {/if}
    </header>

    <div class="mb-5 flex flex-wrap gap-2">
      {#each page.states as state (state)}
        <span class="rounded-full bg-muted px-2.5 py-1.5 text-xs font-semibold text-muted-foreground">{state}</span>
      {/each}
    </div>

    {#if scenarioState}
      <section
        class="grid min-h-[220px] justify-items-center gap-2 rounded-2xl border border-dashed border-border bg-muted/40 px-6 py-10 text-center"
        data-state={scenarioState}
      >
        {#if scenarioState === 'loading'}
          <span class="grid size-9 place-items-center rounded-full bg-primary/12 text-xl font-bold text-primary" aria-hidden="true">◌</span>
          <h2 class="m-0 text-lg text-foreground">正在加载工作台</h2>
          <p class="m-0 max-w-[520px] leading-relaxed text-muted-foreground">正在准备当前工作流需要的数据。</p>
        {:else if scenarioState === 'empty'}
          <span class="grid size-9 place-items-center rounded-full bg-primary/12 text-xl font-bold text-primary" aria-hidden="true">○</span>
          <h2 class="m-0 text-lg text-foreground">当前没有待处理数据</h2>
          <p class="m-0 max-w-[520px] leading-relaxed text-muted-foreground">工作流已经准备好；当业务数据进入后，这里会显示下一步操作。</p>
        {:else if scenarioState === 'error'}
          <span class="grid size-9 place-items-center rounded-full bg-destructive/15 text-xl font-bold text-destructive" aria-hidden="true">!</span>
          <h2 class="m-0 text-lg text-foreground">暂时无法加载工作台</h2>
          <p class="m-0 max-w-[520px] leading-relaxed text-muted-foreground">数据 provider 返回了错误，请稍后重试或联系管理员。</p>
        {:else if scenarioState === 'forbidden'}
          <span class="grid size-9 place-items-center rounded-full bg-warning/15 text-xl font-bold text-warning" aria-hidden="true">×</span>
          <h2 class="m-0 text-lg text-foreground">没有访问权限</h2>
          <p class="m-0 max-w-[520px] leading-relaxed text-muted-foreground">当前角色没有访问这个工作流的权限。</p>
        {/if}
      </section>
    {:else}
      <div class="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {#each page.sections as section (section.id)}
          <section class="min-h-[150px] rounded-2xl border border-border bg-card p-5.5 shadow-xs">
            <div class="flex items-center justify-between gap-3">
              <h2 class="m-0 text-lg text-foreground">{section.title}</h2>
              <span class="text-xs text-muted-foreground">区块</span>
            </div>
            <p class="mt-2 mb-0 leading-relaxed text-muted-foreground">此区块服务于当前工作流，并展示产品计划声明的资源。</p>
            {#if section.resourceIds.length}
              <div class="mt-4.5 flex flex-wrap gap-1.5">
                {#each section.resourceIds as resourceId (resourceId)}
                  <span class="rounded-full bg-primary/12 px-2.5 py-1.5 text-xs font-semibold text-primary">{resourceId}</span>
                {/each}
              </div>
            {:else}
              <p class="mt-3 mb-0 text-sm text-muted-foreground/80">此区块暂无数据资源，等待接入真实 provider。</p>
            {/if}
          </section>
        {/each}
      </div>

      <aside class="mt-4.5 flex flex-col gap-1 border-s-[3px] border-primary bg-primary/8 px-4.5 py-4 leading-normal text-foreground">
        <strong>动作仍是产品元数据</strong>
        <span class="text-sm text-muted-foreground">接入 defineCommand 或资源契约后，再启用真实提交、审批和写入。</span>
      </aside>
    {/if}
  {:else}
    <section class="min-h-[150px] rounded-2xl border border-border bg-card p-5.5 shadow-xs">
      <h1 class="m-0 mb-2 text-2xl text-foreground">未找到页面计划</h1>
      <p class="m-0 leading-relaxed text-muted-foreground">路径 {route} 尚未在产品计划中注册。</p>
    </section>
  {/if}
</div>
