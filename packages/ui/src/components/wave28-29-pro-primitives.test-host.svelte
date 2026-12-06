<script lang="ts">
  import type { FieldDefinition } from '@svadmin/core';
  import App from './App.svelte';
  import { useApp, type AppContextValue } from './app-context.svelte.js';
  import AutoTable from './AutoTable.svelte';
  import type { AutoTableRequestFn, AutoTableSummaryColumn } from './auto-table-request.js';
  import ButtonGroup from './ButtonGroup.svelte';
  import CheckableTag from './CheckableTag.svelte';
  import DirectoryTree from './DirectoryTree.svelte';
  import DropdownButton, { type DropdownButtonItem } from './DropdownButton.svelte';
  import FloatButtonBackTop from './FloatButtonBackTop.svelte';
  import InputSearch from './InputSearch.svelte';
  import LayoutContent from './LayoutContent.svelte';
  import LayoutFooter from './LayoutFooter.svelte';
  import LayoutHeader from './LayoutHeader.svelte';
  import LayoutSider from './LayoutSider.svelte';
  import ProFormFieldSet from './ProFormFieldSet.svelte';
  import RadioItem from './RadioItem.svelte';
  import SliderCaptcha from './SliderCaptcha.svelte';
  import StatisticTimer from './StatisticTimer.svelte';
  import { Button } from './ui/button/index.js';
  import { Card, CardGrid, CardMeta } from './ui/card/index.js';
  import TypographyParagraph from './TypographyParagraph.svelte';
  import { useBreakpoint } from '../breakpoint.svelte.js';

  let {
    mode = 'primitives',
    requestFn,
    fieldDefs = [],
    summaryColumns = [],
    childrenColumnName,
    defaultExpandAllRows = false,
    virtual = false,
    onsearch,
    oncaptchaVerify,
    ondropdownSelect,
    ontagChange,
    oncardGridClick,
    onappCaptured,
  }: {
    mode?: 'primitives' | 'standalone-table' | 'tree-table' | 'virtual-table';
    requestFn?: AutoTableRequestFn | undefined;
    fieldDefs?: FieldDefinition[] | undefined;
    summaryColumns?: AutoTableSummaryColumn[] | undefined;
    childrenColumnName?: string | undefined;
    defaultExpandAllRows?: boolean | undefined;
    virtual?: boolean | undefined;
    onsearch?: (value: string) => void;
    oncaptchaVerify?: (verified: boolean) => void;
    ondropdownSelect?: (key: string) => void;
    ontagChange?: (checked: boolean) => void;
    oncardGridClick?: () => void;
    onappCaptured?: (app: AppContextValue) => void;
  } = $props();

  let searchValue = $state('orders');
  let tagChecked = $state(false);
  let radioChecked = $state(false);
  let collapsedSider = $state(false);
  const bp = useBreakpoint();

  const treeNodes = [
    {
      key: 'src',
      title: 'src',
      children: [
        { key: 'src/index.ts', title: 'index.ts' },
      ],
    },
  ];

  const menuItems: DropdownButtonItem[] = [
    { key: 'publish', label: 'Publish' },
    { key: 'archive', label: 'Archive', destructive: true },
  ];

  function captureInnerApp(app: AppContextValue) {
    onappCaptured?.(app);
  }
</script>

{#snippet AppProbe()}
  {@const app = useApp()}
  <button type="button" data-test-capture-app onclick={() => captureInnerApp(app)}>
    CaptureApp
  </button>
{/snippet}

{#if mode === 'primitives'}
  <App>
    <div data-test-breakpoints data-xs={bp.xs ? 'true' : 'false'} data-md={bp.md ? 'true' : 'false'}>
      {@render AppProbe()}
    </div>

    <LayoutHeader>Header Bar</LayoutHeader>
    <LayoutSider bind:collapsed={collapsedSider} collapsible>Sider Nav</LayoutSider>
    <LayoutContent>
      <SliderCaptcha verified={false} onverify={oncaptchaVerify} />

      <ProFormFieldSet label="Shipping Group" type="group" name="shipping">
        <span>Street</span>
        <span>City</span>
      </ProFormFieldSet>

      <InputSearch
        bind:value={searchValue}
        enterButton="Find"
        allowClear
        placeholder="Search items"
        {onsearch}
      />

      <ButtonGroup size="sm" variant="outline">
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>

      <Card>
        <CardMeta title="Meta Title" description="Meta Description" />
        <div class="flex flex-wrap">
          <CardGrid onclick={oncardGridClick}>Tile A</CardGrid>
          <CardGrid hoverable={false}>Tile B</CardGrid>
        </div>
      </Card>

      <DropdownButton items={menuItems} onselect={ondropdownSelect}>Actions</DropdownButton>

      <CheckableTag bind:checked={tagChecked} onchange={ontagChange}>FilterActive</CheckableTag>

      <DirectoryTree nodes={treeNodes} defaultExpandAll searchable />

      <StatisticTimer type="countdown" value={Date.now() + 120_000} title="Remaining" />

      <RadioItem bind:checked={radioChecked} name="plan" value="pro" label="Pro Plan" />

      <TypographyParagraph text="Editable paragraph body" />

      <FloatButtonBackTop visibilityHeight={0} />
    </LayoutContent>
    <LayoutFooter>Footer Bar</LayoutFooter>
  </App>
{:else}
  <AutoTable
    resourceName="standalone-orders"
    syncWithLocation={false}
    request={requestFn}
    {fieldDefs}
    {summaryColumns}
    {childrenColumnName}
    {defaultExpandAllRows}
    {virtual}
    virtualRowHeight={36}
    virtualViewportHeight={144}
  />
{/if}
