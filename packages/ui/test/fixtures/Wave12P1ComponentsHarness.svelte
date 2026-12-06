<script lang="ts">
  import ConfigProvider from '../../src/components/ConfigProvider.svelte';
  import CheckCardGroup from '../../src/components/CheckCardGroup.svelte';
  import CheckCard from '../../src/components/CheckCard.svelte';
  import StatisticCardGroup from '../../src/components/StatisticCardGroup.svelte';
  import StatisticCard from '../../src/components/StatisticCard.svelte';
  import Splitter from '../../src/components/Splitter.svelte';
  import SplitterPanel from '../../src/components/SplitterPanel.svelte';
  import Masonry from '../../src/components/Masonry.svelte';
  import MentionsInput from '../../src/components/MentionsInput.svelte';
  import DatePicker from '../../src/components/DatePicker.svelte';
  import ModalForm from '../../src/components/ModalForm.svelte';
  import DrawerForm from '../../src/components/DrawerForm.svelte';
  import ThemeSettingsDrawer from '../../src/components/ThemeSettingsDrawer.svelte';
  import { Select } from '../../src/components/ui/select/index.js';
  import { Card, CardContent } from '../../src/components/ui/card/index.js';
  import { Badge } from '../../src/components/ui/badge/index.js';
  import { Alert } from '../../src/components/ui/alert/index.js';
  import type { ComponentPropDefaults } from '../../src/components/component-config.js';
  import type { MentionOption } from '../../src/components/MentionsInput.svelte';

  interface Props {
    mode: 'pro-cards' | 'splitter-masonry' | 'mentions' | 'config-defaults' | 'theme-drawer';
    multiple?: boolean;
    onCheckCardChange?: (value: unknown) => void;
    onSplitterResize?: (sizes: number[]) => void;
    onSearchMentions?: (query: string) => Promise<MentionOption[]> | MentionOption[];
    componentDefaults?: ComponentPropDefaults;
    themeOpen?: boolean;
    modalOpen?: boolean;
    drawerOpen?: boolean;
  }

  let {
    mode,
    multiple = false,
    onCheckCardChange,
    onSplitterResize,
    onSearchMentions,
    componentDefaults = {},
    themeOpen = false,
    modalOpen = false,
    drawerOpen = false,
  }: Props = $props();

  let selectedPlan = $state<unknown>(undefined);
  let mentionValue = $state('');
  let cardValue = $state<unknown>(undefined);
  let drawerState = $derived(drawerOpen);
  let modalState = $derived(modalOpen);
  let themeState = $derived(themeOpen);

  const masonryItems = [
    { id: 'm1', title: 'Alpha Tile' },
    { id: 'm2', title: 'Beta Tile' },
    { id: 'm3', title: 'Gamma Tile' },
    { id: 'm4', title: 'Delta Tile' },
  ];
</script>

{#if mode === 'pro-cards'}
  <div class="space-y-4">
    <CheckCardGroup
      bind:value={selectedPlan}
      {multiple}
      options={[
        { value: 'starter', title: 'Starter Plan', description: 'Up to 5 seats' },
        { value: 'pro', title: 'Pro Plan', description: 'Unlimited seats' },
      ]}
      onchange={onCheckCardChange}
    />

    <CheckCardGroup bind:value={cardValue} multiple columns={2}>
      <CheckCard value="a" title="Slot A" />
      <CheckCard value="b" title="Slot B" />
    </CheckCardGroup>

    <StatisticCardGroup title="Revenue Overview" direction="row" divided>
      <StatisticCard title="MRR" value={12800} prefix="$" />
      <StatisticCard title="Active Orgs" value={42} />
    </StatisticCardGroup>
  </div>
{:else if mode === 'splitter-masonry'}
  <div class="space-y-4">
    <Splitter layout="horizontal" onResize={onSplitterResize}>
      <SplitterPanel defaultSize={35} collapsible>
        <div data-pane-left>Left Pane</div>
      </SplitterPanel>
      <SplitterPanel defaultSize={65}>
        <div data-pane-right>Right Pane</div>
      </SplitterPanel>
    </Splitter>

    <Masonry items={masonryItems} columns={2} gutter={12}>
      {#snippet item(entry, idx)}
        <div data-masonry-item={entry.id} data-masonry-index={idx}>{entry.title}</div>
      {/snippet}
    </Masonry>
  </div>
{:else if mode === 'mentions'}
  <MentionsInput
    bind:value={mentionValue}
    onSearch={onSearchMentions}
    debounceMs={10}
    autoSize={{ minRows: 2, maxRows: 4 }}
    notFoundContent="No matching teammates"
  />
{:else if mode === 'config-defaults'}
  <ConfigProvider locale="en" {componentDefaults}>
    <div class="space-y-2">
      <Select aria-label="Configured select">
        <option value="one">One</option>
      </Select>
      <Card title="Configured Card">
        <CardContent>Card Body</CardContent>
      </Card>
      <Badge count={120} />
      <Alert title="Configured Alert" />
      <DatePicker panel />
      <ModalForm bind:open={modalState} title="Configured Modal">
        <p>Modal body</p>
      </ModalForm>
      <DrawerForm bind:open={drawerState} title="Configured Drawer">
        <p>Drawer body</p>
      </DrawerForm>
    </div>
  </ConfigProvider>
{:else if mode === 'theme-drawer'}
  <ThemeSettingsDrawer bind:open={themeState} showTrigger={false} />
{/if}
