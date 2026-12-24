<script lang="ts">
  import { Button, Calendar, Statistic, Tag } from '@svadmin/ui/primitives';
  import { ProCard, ProSkeleton } from '@svadmin/ui/pro';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let calMode = $state<'month' | 'year'>('month');
  let selectedDate = $state('2026-12-06');
  let statTarget = $state(14820);
  let showSkeleton = $state(false);
</script>

<div
  class="not-content my-4 rounded-xl border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg-nav,var(--sl-color-bg))] p-4"
  data-sv-demo="data-display"
>
  <div>
    <h4 class="m-0 mb-3 text-[0.95rem] font-semibold">
      {isZh ? '数据展示与日历（@svadmin/ui 真实组件）' : 'Data Display & Calendar (Live @svadmin/ui Components)'}
    </h4>
  </div>

  <div class="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-3">
    <ProCard title={isZh ? 'Statistic 指标卡' : 'Statistic Card'}>
      {#snippet extra()}
        <Tag color="green">{statTarget > 20000 ? '+95%' : 'Baseline'}</Tag>
      {/snippet}
      <Statistic
        value={statTarget}
        groupSeparator
        trend={statTarget > 20000 ? 'up' : 'neutral'}
        trendLabel={isZh ? '较上周' : 'WoW'}
      />
      <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Button type="button" size="sm" variant={statTarget === 14820 ? 'default' : 'outline'} onclick={() => { statTarget = 14820; }}>14,820</Button>
        <Button type="button" size="sm" variant={statTarget === 28940 ? 'default' : 'outline'} onclick={() => { statTarget = 28940; }}>28,940</Button>
      </div>
    </ProCard>

    <ProCard title={isZh ? 'Calendar 月/年模式' : 'Calendar Month / Year'}>
      {#snippet extra()}
        <div class="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant={calMode === 'month' ? 'default' : 'outline'} onclick={() => { calMode = 'month'; }}>
            {isZh ? '月' : 'Month'}
          </Button>
          <Button type="button" size="sm" variant={calMode === 'year' ? 'default' : 'outline'} onclick={() => { calMode = 'year'; }}>
            {isZh ? '年' : 'Year'}
          </Button>
        </div>
      {/snippet}
      <Calendar bind:value={selectedDate} mode={calMode} panel />
      <div class="mt-2 text-xs text-[var(--sl-color-gray-3,var(--sl-color-text))]">{isZh ? '已选日期：' : 'Selected:'} {selectedDate || '—'}</div>
    </ProCard>

    <ProCard title={isZh ? 'ProSkeleton 结构占位切换' : 'ProSkeleton Loading Toggle'}>
      {#snippet extra()}
        <Button type="button" size="sm" variant="outline" onclick={() => { showSkeleton = !showSkeleton; }}>
          {showSkeleton ? (isZh ? '显示内容' : 'Show Content') : (isZh ? '显示骨架屏' : 'Show Skeleton')}
        </Button>
      {/snippet}
      <ProSkeleton loading={showSkeleton} type="list" rows={3}>
        <p class="mt-2 text-xs text-[var(--sl-color-gray-3,var(--sl-color-text))]">
          {isZh ? '已加载完整业务面板数据，可在加载期平滑切换为结构化骨架。' : 'Loaded panel body; toggle loading above to preview structured skeleton.'}
        </p>
      </ProSkeleton>
    </ProCard>
  </div>
</div>
