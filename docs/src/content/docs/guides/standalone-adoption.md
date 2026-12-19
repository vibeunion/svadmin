---
title: Standalone & Incremental Adoption
description: Use @svadmin/ui components, useRequest SWR caching, and DataState refreshing indicators without adopting AdminProvider or DataProvider
---

SVAdmin supports incremental adoption. Applications that already have an existing typed RPC client, backend SDK, or domain API layer do not need to wrap their root tree in `AdminProvider` or build a `DataProvider` adapter just to render enterprise dashboards, Bento cards, exports, or themed layouts.

## When to Use Standalone Primitives vs. `AdminProvider`

| Workload | Recommended Entrypoint | Requires `AdminProvider`? |
| --- | --- | --- |
| Multi-resource CRUD tables, forms, RBAC routing, and audit/live orchestration | `AdminProvider` + `defineResource` + `useList` / `useForm` | Yes |
| Domain workbenches, custom RPC endpoints, summary Bento cards, and incremental migrations | `@svadmin/ui` + `useRequest` + `resolveDataState` + `toast` / `toCsv` / `setTheme` | **No** |

## Non-Flickering Dashboard Stats with `useRequest` & `DataState`

A common mistake when wiring custom summary endpoints is binding `req.loading` directly to `<DataState state="loading" />`. When a cached entry expires after `staleTime` (for example `15–30s`), flipping the entire view back to a blocking skeleton destroys visual continuity.

`@svadmin/core` separates blocking first-load states from background revalidation out of the box:

- `req.initialLoading` (`req.loading && req.data === undefined`) — Render `<DataState state="loading" />` in place of the content area.
- `req.refreshing` (`req.loading && req.data !== undefined`) — Keep existing cards mounted with their previous values and render `<DataState state="refreshing" />` in the section header.
- `resolveDataState(req, options?)` — Computes `{ blocking, refreshing, state }` including `403` (`'forbidden'`) and active-filter (`'filtered-empty'`) classification.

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
      // Dynamic cacheKey isolates entries per tenant and filter window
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
    // Evict all summary windows for this tenant and trigger silent background revalidation
    invalidateRequestCache(`workbench:summary:${tenantId}:`, { prefix: true });
  }
</script>

<section class="space-y-4">
  <header class="flex items-center justify-between gap-3">
    <h2 class="text-base font-semibold">Workbench Summary</h2>
    <div class="flex items-center gap-3">
      {#if viewState.refreshing}
        <DataState state="refreshing" />
      {/if}
      <Button variant="outline" size="sm" onclick={() => summaryReq.refresh()}>
        Refresh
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
        <div class="text-xs text-muted-foreground">Processed Today</div>
        <div class="mt-1 text-2xl font-semibold">{summaryReq.data.processedCount}</div>
      </div>
      <div class="rounded-lg border border-border bg-card p-4">
        <div class="text-xs text-muted-foreground">Pending Review</div>
        <div class="mt-1 text-2xl font-semibold">{summaryReq.data.pendingCount}</div>
      </div>
      <div class="rounded-lg border border-border bg-card p-4">
        <div class="text-xs text-muted-foreground">Pass Rate</div>
        <div class="mt-1 text-2xl font-semibold">{summaryReq.data.passRate}%</div>
      </div>
    </div>
  {/if}
</section>
```

## Key Capabilities Included Without `AdminProvider`

1. **In-Flight Request Deduplication**: Multiple components mounting concurrently with the same resolved `cacheKey` share a single network request and `AbortController`.
2. **Dynamic Scoped `cacheKey`**: Pass a function `(...params) => string` so switching filter tabs (`today` -> `7d` -> `today`) or tenants never leaks stale cross-scope data while retaining previous card values during transitions (`keepPreviousData: true` by default).
3. **Prefix & Predicate Cache Invalidation**: Call `invalidateRequestCache('workbench:summary:', { prefix: true })` (or pass a `RegExp` / predicate) after a write operation to evict matching SWR entries and trigger background revalidation on every mounted subscriber.
4. **SSR Request Isolation**: On SSR pages, call `provideRequestCache()` once in your root `+layout.svelte` so concurrent server renders never share `cacheKey` entries across users.

## Pairing Frontend SWR with Fast Backend Aggregations

Client-side `staleTime` and deduplication eliminate redundant browser requests, but cannot fix a slow endpoint on cold load:

- **Split fast home summaries from heavy analytics**: Keep home Bento endpoints focused on single-pass SQL aggregations (`COUNT(*) FILTER (WHERE ...)`) returning in `< 30ms`, and move deep quality distributions or audit breakdowns to dedicated lazy-loaded routes.
- **Protect cold misses on the server**: Pair read-heavy summary endpoints with server-side in-flight singleflight coalescing and short `stale-while-revalidate` windows so simultaneous morning logins execute at most one database aggregation query.
