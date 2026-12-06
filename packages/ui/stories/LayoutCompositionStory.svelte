<script lang="ts">
  import OverflowList from '../src/components/OverflowList.svelte';
  import Splitter from '../src/components/Splitter.svelte';
  import SplitterPanel from '../src/components/SplitterPanel.svelte';
  import Masonry from '../src/components/Masonry.svelte';
  import CheckCardGroup from '../src/components/CheckCardGroup.svelte';
  import StatisticCardGroup from '../src/components/StatisticCardGroup.svelte';
  import StatisticCard from '../src/components/StatisticCard.svelte';
  import MentionsInput from '../src/components/MentionsInput.svelte';
  import DynamicFormList from '../src/components/DynamicFormList.svelte';

  type StoryKind =
    | 'overflow-list'
    | 'splitter'
    | 'masonry'
    | 'pro-card-groups'
    | 'mentions-async'
    | 'dynamic-list-inline';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();

  const tags = ['Overview', 'Orders', 'Inventory', 'Billing', 'Webhooks', 'Audit', 'Security'];
  const tiles = [
    { id: 't1', title: 'Release Checklist', summary: 'Verify migrations, feature flags, and canary monitors.' },
    { id: 't2', title: 'Audit Retention', summary: '90-day immutable audit log archive enabled.' },
    { id: 't3', title: 'Edge Cache', summary: 'Regional POP invalidation webhook active.' },
    { id: 't4', title: 'Key Rotation', summary: 'Next signing key rotation scheduled in 14 days.' },
  ];

  let selectedPlan = $state<unknown>('growth');
  let mentionText = $state('Assign @');
  let formRows = $state([
    { key: 'timeout_ms', value: '5000' },
    { key: 'retries', value: '3' },
  ]);
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'overflow-list'}
    <OverflowList items={tags} maxVisible={4} collapseFrom="end">
      {#snippet item(entry)}
        <span class="inline-flex items-center rounded border border-border bg-card px-2 py-0.5 text-xs">{entry}</span>
      {/snippet}
    </OverflowList>
  {:else if kind === 'splitter'}
    <div class="h-48 rounded-lg border border-border overflow-hidden">
      <Splitter layout="horizontal">
        <SplitterPanel defaultSize={35} collapsible>
          <div class="p-3 text-xs text-muted-foreground">Navigation / Resource Tree</div>
        </SplitterPanel>
        <SplitterPanel defaultSize={65}>
          <div class="p-3 text-xs text-foreground">Workspace Detail Inspector</div>
        </SplitterPanel>
      </Splitter>
    </div>
  {:else if kind === 'masonry'}
    <Masonry items={tiles} columns={{ xs: 1, sm: 2, md: 3 }} gutter={12}>
      {#snippet item(entry)}
        <div class="rounded-lg border border-border bg-card p-3 space-y-1">
          <div class="text-sm font-semibold">{entry.title}</div>
          <p class="text-xs text-muted-foreground">{entry.summary}</p>
        </div>
      {/snippet}
    </Masonry>
  {:else if kind === 'pro-card-groups'}
    <div class="space-y-4">
      <CheckCardGroup
        bind:value={selectedPlan}
        columns={3}
        options={[
          { value: 'starter', title: 'Starter', description: 'Single workspace seat' },
          { value: 'growth', title: 'Growth', description: 'SSO + audit trail' },
          { value: 'enterprise', title: 'Enterprise', description: 'Dedicated cluster' },
        ]}
      />
      <StatisticCardGroup title="Cluster Telemetry" direction="row" divided>
        <StatisticCard title="Requests / s" value={14820} />
        <StatisticCard title="Error Budget" value={99.97} suffix="%" />
      </StatisticCardGroup>
    </div>
  {:else if kind === 'mentions-async'}
    <MentionsInput
      bind:value={mentionText}
      autoSize={{ minRows: 2, maxRows: 5 }}
      options={[
        { label: 'Alice', value: 'alice', description: 'Platform Owner' },
        { label: 'Bob', value: 'bob', description: 'SRE On-call' },
      ]}
    />
  {:else}
    <DynamicFormList
      label="Runtime Parameters"
      bind:items={formRows}
      draggable
      variant="inline"
      createItem={() => ({ key: 'new_param', value: '' })}
    >
      {#snippet children({ item })}
        <div class="flex items-center gap-2 text-xs">
          <span class="font-mono font-semibold">{item.key}</span>
          <span class="text-muted-foreground">= {item.value || 'unset'}</span>
        </div>
      {/snippet}
    </DynamicFormList>
  {/if}
</div>
