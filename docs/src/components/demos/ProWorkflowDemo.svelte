<script lang="ts">
  import { Button, Tag } from '@svadmin/ui/primitives';
  import {
    CheckCardGroup,
    LightFilter,
    ProCard,
    ProCardGroup,
    ProDescriptions,
    type CheckCardOption,
    type LightFilterItem,
    type ProDescriptionItem,
  } from '@svadmin/ui/pro';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let filterValues = $state<Record<string, unknown>>({});
  let selectedTier = $state<unknown>('growth');
  let descColumns = $state<1 | 2 | 3>(2);

  const filterItems = $derived<LightFilterItem[]>([
    { key: 'keyword', label: isZh ? '关键词' : 'Keyword', type: 'input', placeholder: isZh ? '过滤模块名…' : 'Filter modules…' },
    {
      key: 'region',
      label: isZh ? '区域' : 'Region',
      type: 'select',
      options: [
        { label: 'APAC', value: 'apac' },
        { label: 'EU-West', value: 'eu' },
      ],
    },
  ]);

  const tierOptions = $derived<CheckCardOption[]>([
    { value: 'starter', title: 'Starter', description: isZh ? '标准单节点实例' : 'Single region node' },
    { value: 'growth', title: 'Growth', description: isZh ? '多活高可用集群' : 'Multi-AZ active cluster' },
    { value: 'enterprise', title: 'Enterprise', description: isZh ? '独立审计与隔离域' : 'Isolated audit tenant' },
  ]);

  const metrics = $derived([
    { key: 'tier', label: isZh ? '方案档位' : 'Active Tier', value: String(selectedTier ?? 'growth'), type: 'tag' as const, tone: 'primary' as const },
    { key: 'keyword', label: isZh ? '筛选关键词' : 'Filter Keyword', value: String(filterValues.keyword || (isZh ? '全部' : 'All')) },
    { key: 'region', label: isZh ? '部署区域' : 'Region', value: String(filterValues.region || 'global'), type: 'badge' as const, tone: 'success' as const },
  ] satisfies ProDescriptionItem[]);
</script>

<div
  class="not-content my-5 grid gap-3.5 rounded-[10px] border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg-nav,var(--sl-color-bg))] p-4 text-[var(--sl-color-text)]"
  data-sv-demo="pro-workflow"
>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h4 class="m-0 text-[0.95rem] font-semibold">
      {isZh ? 'Pro 工作流演练（LightFilter · CheckCardGroup · ProDescriptions · ProCardGroup）' : 'Pro Workflow Playground (Live @svadmin/ui/pro Runtime)'}
    </h4>
    <div class="flex gap-1.5">
      {#each ([1, 2, 3] as const) as cols (cols)}
        <Button
          type="button"
          size="sm"
          variant={descColumns === cols ? 'default' : 'outline'}
          onclick={() => { descColumns = cols; }}
        >
          {cols} {isZh ? '列' : 'col'}
        </Button>
      {/each}
    </div>
  </div>

  <LightFilter items={filterItems} values={filterValues} onchange={(next: Record<string, unknown>) => { filterValues = next; }} />

  <CheckCardGroup options={tierOptions} bind:value={selectedTier} columns={3} />

  <ProCardGroup gutter={12} direction="row" ghost>
    <ProCard colSpan={14} title={isZh ? '配置汇总' : 'Summary'}>
      {#snippet extra()}<Tag color="green">{isZh ? '实时同步' : 'Synced'}</Tag>{/snippet}
      <ProDescriptions items={metrics} columns={descColumns} bordered />
    </ProCard>
    <ProCard colSpan={10} title={isZh ? '24 栅格分栏卡' : '24-Grid ProCard'}>
      <p class="m-0 text-[0.8125rem] text-[var(--sl-color-gray-3,var(--sl-color-text))]">
        {isZh
          ? `ProCard 支持 24 栅格 colSpan (14 / 10) 与 gutter 间距协同排版。`
          : `ProCard supports responsive 24-column colSpan (14 / 10) and gutter composition.`}
      </p>
    </ProCard>
  </ProCardGroup>
</div>
