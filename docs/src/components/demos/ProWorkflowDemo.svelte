<script lang="ts">
  import '@svadmin/ui/app.theme.css';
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

<div class="sv-wf-card not-content" data-sv-demo="pro-workflow">
  <div class="sv-wf-top">
    <h4>{isZh ? 'Pro 工作流演练（LightFilter · CheckCardGroup · ProDescriptions · ProCardGroup）' : 'Pro Workflow Playground (Live @svadmin/ui/pro Runtime)'}</h4>
    <div class="sv-wf-controls">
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
      <p class="sv-wf-note">
        {isZh
          ? `ProCard 支持 24 栅格 colSpan (14 / 10) 与 gutter 间距协同排版。`
          : `ProCard supports responsive 24-column colSpan (14 / 10) and gutter composition.`}
      </p>
    </ProCard>
  </ProCardGroup>
</div>

<style>
  .sv-wf-card {
    margin: 1.25rem 0;
    padding: 1rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.625rem;
    background: var(--sl-color-bg-nav, var(--sl-color-bg));
    color: var(--sl-color-text);
    display: grid;
    gap: 0.875rem;
  }
  .sv-wf-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; }
  .sv-wf-top h4 { margin: 0; font-size: 0.95rem; font-weight: 600; }
  .sv-wf-controls { display: flex; gap: 0.375rem; }
  .sv-wf-note { margin: 0; font-size: 0.8125rem; color: var(--sl-color-gray-3, var(--sl-color-text)); }
</style>
