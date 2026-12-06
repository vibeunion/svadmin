<script lang="ts">
  import PageContainer from '../src/components/PageContainer.svelte';
  import ProDescriptions, { type ProDescriptionItem } from '../src/components/ProDescriptions.svelte';
  import ProCard from '../src/components/ProCard.svelte';
  import Statistic from '../src/components/Statistic.svelte';
  import Tag from '../src/components/Tag.svelte';
  import Button from '../src/components/ui/button/button.svelte';

  type StoryKind = 'page-container-loading' | 'page-container-watermark' | 'descriptions-card';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();
  let activeTab = $state('overview');
  let loading = $state(false);

  const items: ProDescriptionItem[] = [
    { key: 'service', label: 'Service', value: 'identity-gateway', type: 'code', copyable: true },
    { key: 'status', label: 'Status', value: 'Healthy', type: 'badge', tone: 'success' },
    { key: 'budget', label: 'Monthly Quota', value: 12400, type: 'currency', currency: 'USD' },
    { key: 'uptime', label: 'SLA Uptime', value: 0.9995, type: 'percent' },
  ];
</script>

<div class="p-6 bg-background text-foreground" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'page-container-loading'}
    <PageContainer
      title="Service Overview"
      subTitle="Skeleton & Tab Extra"
      tabs={[
        { key: 'overview', label: 'Overview' },
        { key: 'audit', label: 'Audit Trail' },
      ]}
      bind:activeTab
      {loading}
      loadingType="descriptions"
    >
      {#snippet tabBarExtraContent()}
        <Button type="button" size="sm" variant="outline" onclick={() => { loading = !loading; }}>
          {loading ? 'Stop Loading' : 'Simulate Loading'}
        </Button>
      {/snippet}
      <ProCard title="Active Workspace">Tab: {activeTab}</ProCard>
    </PageContainer>
  {:else if kind === 'page-container-watermark'}
    <PageContainer title="Protected Ledger" watermark={{ content: 'CONFIDENTIAL', opacity: 0.14 }}>
      {#snippet extra()}<Tag color="blue">Audited</Tag>{/snippet}
      <Statistic title="Settled Volume" value={842910} prefix="$" groupSeparator />
    </PageContainer>
  {:else}
    <ProDescriptions title="Cluster Diagnostics" {items} columns={2} bordered />
  {/if}
</div>
