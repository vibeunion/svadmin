<script lang="ts">
  import { useCan, useList } from '@svadmin/core';
  import { Button, ContentPageShell, DataState, PageSection, ShowPage } from '@svadmin/ui';
  import { getDesign } from '../../design.svelte';
  import { followups } from './contracts';
  let { resourceName, id }: { resourceName: string; id?: string | number } = $props();
  const design = $derived(getDesign());
  const permission = useCan(() => ({ resource: 'followups', action: 'list' }));
  const records = useList(() => ({
    resource: followups,
    filters: [{ field: 'customerId', operator: 'eq', value: String(id) }],
    sorters: [{ field: 'date', order: 'desc' }],
    pagination: { current: 1, pageSize: 5 },
    queryOptions: { enabled: id !== undefined && permission.allowed },
  }));
</script>

<ContentPageShell pageId="customer-detail" width={design.width}>
  {#if id !== undefined}
    <ShowPage {resourceName} {id} layout={design.detailLayout}>
      <PageSection title="最近跟进">
        {#snippet actions()}<Button variant="ghost" href="#/followups">全部记录</Button>{/snippet}
        {#if permission.isLoading || records.isLoading}
          <DataState state="loading" />
        {:else if !permission.allowed}
          <DataState state="forbidden" />
        {:else if records.isError}
          <DataState state="error" retry={() => { void records.refetch(); }} />
        {:else if !records.data?.data.length}
          <DataState state="empty" title="暂无跟进记录" />
        {:else}
          <ol class="m-0 list-none p-0">
            {#each records.data.data as record (record.id)}
              <li class="border-b border-border py-4 wrap-anywhere">
                <p class="m-0 mb-1.5">{record.summary}</p>
                <span class="text-[0.8125rem] text-muted-foreground">{record.owner} · {record.date}</span>
              </li>
            {/each}
          </ol>
        {/if}
      </PageSection>
    </ShowPage>
  {:else}
    <DataState state="error" title="缺少客户编号" />
  {/if}
</ContentPageShell>
