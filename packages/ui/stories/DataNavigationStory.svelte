<script lang="ts">
  import Calendar from '../src/components/Calendar.svelte';
  import Transfer from '../src/components/Transfer.svelte';
  import Statistic from '../src/components/Statistic.svelte';
  import Anchor from '../src/components/Anchor.svelte';
  import ChartContainer from '../src/components/content/ChartContainer.svelte';

  type StoryKind = 'calendar-modes' | 'transfer-paginated' | 'statistic-countup' | 'anchor-horizontal' | 'chart-container';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();
  let dateValue = $state('2026-12-06');
  let calMode = $state<'month' | 'year'>('month');
  let targetKeys = $state<(string | number)[]>(['r2']);
  const transferData = Array.from({ length: 12 }, (_, idx) => ({
    key: `r${idx + 1}`,
    title: `Permission ${idx + 1}`,
    description: idx % 2 === 0 ? 'read' : 'write',
  }));
  const chartData = [
    { quarter: 'Q1', revenue: 4200 },
    { quarter: 'Q2', revenue: 5100 },
    { quarter: 'Q3', revenue: 6400 },
  ];
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'calendar-modes'}
    <Calendar card bind:value={dateValue} bind:mode={calMode} />
  {:else if kind === 'transfer-paginated'}
    <Transfer dataSource={transferData} bind:targetKeys pagination={{ pageSize: 5 }} />
  {:else if kind === 'statistic-countup'}
    <Statistic title="Monthly Recurring Revenue" value={98420} precision={0} groupSeparator countUp />
  {:else if kind === 'anchor-horizontal'}
    <Anchor
      direction="horizontal"
      items={[
        { key: 'overview', href: '#overview', title: 'Overview' },
        { key: 'metrics', href: '#metrics', title: 'Metrics' },
        { key: 'audit', href: '#audit', title: 'Audit' },
      ]}
    />
  {:else}
    <ChartContainer title="Revenue Growth" data={chartData} exportFilename="revenue-story">
      <svg viewBox="0 0 120 40" class="h-24 w-full text-primary">
        <rect x="8" y="18" width="20" height="20" fill="currentColor" />
        <rect x="48" y="10" width="20" height="28" fill="currentColor" />
        <rect x="88" y="4" width="20" height="34" fill="currentColor" />
      </svg>
    </ChartContainer>
  {/if}
</div>
