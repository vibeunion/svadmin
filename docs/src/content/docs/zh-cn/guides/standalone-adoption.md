---
title: 无 Provider 轻量与渐进式接入
description: 在不引入 AdminProvider 与 DataProvider 的前提下，组合使用 @svadmin/ui、useRequest SWR 缓存与 DataState 无闪烁刷新原语
---

SVAdmin 原生支持渐进式按需采用。对于已经具备自定义 RPC 客户端、后端 SDK 或独立领域接口层的工作台应用，无需为了复用 Bento 仪表盘卡片、状态反馈、主题切换或表格导出而在根布局强行包裹 `AdminProvider` 或适配整套 `DataProvider`。

## 何时使用独立轻量原语 vs. `AdminProvider`

| 业务形态 | 推荐接入组合 | 是否需要 `AdminProvider` |
| --- | --- | --- |
| 多资源标准后台 CRUD 列表、契约表单、权限路由与审计协同 | `AdminProvider` + `defineResource` + `useList` / `useForm` | 需要 |
| 垂直业务工作台、自定义 RPC 汇总统计、Bento 首屏看板与存量项目渐进迁移 | `@svadmin/ui` + `useRequest` + `resolveDataState` + `toast` / `toCsv` / `setTheme` | **不需要** |

## 使用 `useRequest` + `DataState` 实现无闪烁看板统计

在对接自定义统计接口时，常见误区是直接将 `req.loading` 绑定到阻塞态 `<DataState state="loading" />`。一旦 `staleTime`（例如 `15~30s`）到期触发后台重拉，整个首屏看板就会闪回骨架屏，造成明显的视觉抖动。

`@svadmin/core` 的 `useRequest` 原生区分首次阻塞加载与保留旧值的后台静默刷新：

- `req.initialLoading`（`req.loading && req.data === undefined`）— 仅在首屏尚无任何数据时为 `true`，用于内容区渲染 `<DataState state="loading" />` 骨架屏。
- `req.refreshing`（`req.loading && req.data !== undefined`）— 后台刷新或切换参数期间保留上一份 `data` 持续渲染卡片，仅在标题栏右侧展示非阻塞的 `<DataState state="refreshing" />`。
- `resolveDataState(req, options?)` — 一键计算 `{ blocking, refreshing, state }`，自动涵盖 `403`（`'forbidden'`）与带筛选条件空态（`'filtered-empty'`）判定。

```svelte
<script lang="ts">
  import {
    invalidateRequestCache,
    resolveDataState,
    useRequest,
  } from '@svadmin/core';
  import { Button, DataState } from '@svadmin/ui';
  import { fetchWorkbenchSummary, submitOrderReview } from '$lib/api';

  let windowRange = $state<'today' | '7d' | '30d'>('today');
  let tenantId = $state('lab-west');

  const summaryReq = useRequest(
    (tenant: string, range: 'today' | '7d' | '30d') =>
      fetchWorkbenchSummary({ tenant, range }),
    {
      defaultParams: [tenantId, windowRange],
      // 动态 cacheKey 按租户与时间窗口隔离缓存，切换回已访问窗口秒级命中
      cacheKey: (tenant, range) => `workbench:summary:${tenant}:${range}`,
      staleTime: 20_000,
      refreshOnWindowFocus: true,
      refreshDeps: () => `${tenantId}:${windowRange}`,
      refreshDepsAction: () => {
        summaryReq.run(tenantId, windowRange);
      },
    },
  );

  const viewState = $derived(resolveDataState(summaryReq));

  async function handleReviewComplete(orderId: string) {
    await submitOrderReview(orderId);
    // 按前缀淘汰当前租户的所有统计窗口缓存，并自动通知挂载中的看板静默重拉
    invalidateRequestCache(`workbench:summary:${tenantId}:`, { prefix: true });
  }
</script>

<section class="space-y-4">
  <header class="flex items-center justify-between gap-3">
    <h2 class="text-base font-semibold">工作台概览</h2>
    <div class="flex items-center gap-3">
      {#if viewState.refreshing}
        <DataState state="refreshing" />
      {/if}
      <Button variant="outline" size="sm" onclick={() => summaryReq.refresh()}>
        刷新
      </Button>
    </div>
  </header>

  {#if viewState.blocking}
    <DataState
      state={viewState.blocking}
      retry={() => summaryReq.refresh()}
    />
  {:else if summaryReq.data}
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-lg border border-border bg-card p-4">
        <div class="text-xs text-muted-foreground">今日已处理</div>
        <div class="mt-1 text-2xl font-semibold">{summaryReq.data.processedCount}</div>
      </div>
      <div class="rounded-lg border border-border bg-card p-4">
        <div class="text-xs text-muted-foreground">待复核</div>
        <div class="mt-1 text-2xl font-semibold">{summaryReq.data.pendingCount}</div>
      </div>
      <div class="rounded-lg border border-border bg-card p-4">
        <div class="text-xs text-muted-foreground">直通率</div>
        <div class="mt-1 text-2xl font-semibold">{summaryReq.data.passRate}%</div>
      </div>
    </div>
  {/if}
</section>
```

## 零 `AdminProvider` 即可获得的核心能力

1. **跨组件并发请求去重**：多个卡片或头部徽标同时挂载并解析到相同 `cacheKey` 时，底层自动合并为单次网络请求并共享 `AbortController`。
2. **参数化作用域 `cacheKey`**：支持传入函数 `(...params) => string`，按租户、用户或筛选维度隔离缓存；切换至未缓存的新维度时默认保留旧值过渡（`keepPreviousData: true`），消除布局跳动。
3. **前缀与谓词级缓存失效广播**：写操作完成后调用 `invalidateRequestCache('workbench:summary:', { prefix: true })`（亦支持 `RegExp` 或谓词函数），即可在清除匹配缓存的同时触发所有当前挂载订阅者执行无闪烁后台重拉。
4. **SSR 请求级隔离**：在启用 SSR 的应用中，只需在根 `+layout.svelte` 调用一次 `provideRequestCache()`，即可确保并发服务端渲染请求之间互不共享缓存状态。

## 前后端协同性能优化建议

前端 `staleTime` 与并发去重能显著减少重复请求，但无法替代后端慢查询治理：

- **快慢接口物理拆分**：首屏 Bento 汇总接口应使用单次扫描 SQL 聚合（如 `COUNT(*) FILTER (WHERE ...)`），控制在 `< 30ms` 返回核心指标；样本质量分布、告警明细等重度统计应拆分为独立懒加载接口。
- **服务端并发单飞与异步续期**：对高频统计路由配合服务端单飞去重（Singleflight）与短窗口 `stale-while-revalidate` 读缓存切面，避免早高峰多人同时打开首页或缓存过期瞬间并发击穿数据库。
