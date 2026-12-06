<script lang="ts">
  import '@svadmin/ui/app.theme.css';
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

<div class="sv-demo-card not-content" data-sv-demo="data-display">
  <div class="sv-demo-header">
    <h4>{isZh ? '数据展示与日历（@svadmin/ui 真实组件）' : 'Data Display & Calendar (Live @svadmin/ui Components)'}</h4>
  </div>

  <div class="sv-demo-grid">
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
      <div class="sv-row sv-mt">
        <Button type="button" size="sm" variant={statTarget === 14820 ? 'default' : 'outline'} onclick={() => { statTarget = 14820; }}>14,820</Button>
        <Button type="button" size="sm" variant={statTarget === 28940 ? 'default' : 'outline'} onclick={() => { statTarget = 28940; }}>28,940</Button>
      </div>
    </ProCard>

    <ProCard title={isZh ? 'Calendar 月/年模式' : 'Calendar Month / Year'}>
      {#snippet extra()}
        <div class="sv-row">
          <Button type="button" size="sm" variant={calMode === 'month' ? 'default' : 'outline'} onclick={() => { calMode = 'month'; }}>
            {isZh ? '月' : 'Month'}
          </Button>
          <Button type="button" size="sm" variant={calMode === 'year' ? 'default' : 'outline'} onclick={() => { calMode = 'year'; }}>
            {isZh ? '年' : 'Year'}
          </Button>
        </div>
      {/snippet}
      <Calendar bind:value={selectedDate} mode={calMode} panel />
      <div class="sv-demo-readout">{isZh ? '已选日期：' : 'Selected:'} {selectedDate || '—'}</div>
    </ProCard>

    <ProCard title={isZh ? 'ProSkeleton 结构占位切换' : 'ProSkeleton Loading Toggle'}>
      {#snippet extra()}
        <Button type="button" size="sm" variant="outline" onclick={() => { showSkeleton = !showSkeleton; }}>
          {showSkeleton ? (isZh ? '显示内容' : 'Show Content') : (isZh ? '显示骨架屏' : 'Show Skeleton')}
        </Button>
      {/snippet}
      <ProSkeleton loading={showSkeleton} type="list" rows={3}>
        <p class="sv-demo-readout">
          {isZh ? '已加载完整业务面板数据，可在加载期平滑切换为结构化骨架。' : 'Loaded panel body; toggle loading above to preview structured skeleton.'}
        </p>
      </ProSkeleton>
    </ProCard>
  </div>
</div>

<style>
  .sv-demo-card {
    margin: 1rem 0;
    padding: 1rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.75rem;
    background: var(--sl-color-bg-nav, var(--sl-color-bg));
  }
  .sv-demo-header h4 { margin: 0 0 0.75rem; font-size: 0.95rem; font-weight: 600; }
  .sv-demo-grid { display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); }
  .sv-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; }
  .sv-mt { margin-top: 0.65rem; }
  .sv-demo-readout { margin-top: 0.5rem; font-size: 0.75rem; color: var(--sl-color-gray-3, var(--sl-color-text)); }
</style>
