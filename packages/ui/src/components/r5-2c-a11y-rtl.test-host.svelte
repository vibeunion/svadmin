<script lang="ts">
  import ConfigProvider from './ConfigProvider.svelte';
  import DataTable from './DataTable.svelte';
  import ItemList from './ItemList.svelte';
  import RichSelect from './RichSelect.svelte';
  import Tree from './Tree.svelte';
  import TreeSelect from './TreeSelect.svelte';
  import Cascader from './Cascader.svelte';
  import CascaderPanel from './CascaderPanel.svelte';
  import Transfer from './Transfer.svelte';
  import AutoComplete from './AutoComplete.svelte';
  import MentionsInput from './MentionsInput.svelte';
  import EmptyState from './EmptyState.svelte';
  import * as Tabs from './ui/tabs/index.js';
  import Steps from './Steps.svelte';
  import DescriptionList from './content/DescriptionList.svelte';
  import Collapse from './Collapse.svelte';
  import CollapseItem from './CollapseItem.svelte';
  import Timeline from './Timeline.svelte';
  import TimelineItem from './TimelineItem.svelte';
  import SegmentedControl from './SegmentedControl.svelte';
  import RadioGroup from './RadioGroup.svelte';
  import CheckboxGroup from './CheckboxGroup.svelte';
  import Slider from './Slider.svelte';
  import RangeSlider from './RangeSlider.svelte';
  import Rate from './Rate.svelte';
  import FileUpload from './FileUpload.svelte';
  import InputSearch from './InputSearch.svelte';
  import PasswordInput from './PasswordInput.svelte';
  import TagsInput from './TagsInput.svelte';
  import OtpInput from './OtpInput.svelte';
  import Menu from './Menu.svelte';
  import Breadcrumbs from './Breadcrumbs.svelte';
  import PageHeader from './PageHeader.svelte';
  import Anchor from './Anchor.svelte';
  import AnchorLink from './AnchorLink.svelte';
  import * as ProgressNs from './ui/progress/index.js';
  import Result from './Result.svelte';
  import Spin from './Spin.svelte';
  import * as SkeletonNs from './ui/skeleton/index.js';
  import TimeRangePicker from './TimeRangePicker.svelte';
  import DropdownButton from './DropdownButton.svelte';
  import Trigger from './Trigger.svelte';
  import Calendar from './Calendar.svelte';
  import Popconfirm from './Popconfirm.svelte';
  import { Badge } from './ui/badge/index.js';
  import { Avatar } from './ui/avatar/index.js';
  import Splitter from './Splitter.svelte';
  import SplitterPanel from './SplitterPanel.svelte';
  import Tour from './Tour.svelte';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import CommentThread from './CommentThread.svelte';
  import FloatButtonBackTop from './FloatButtonBackTop.svelte';
  import NotificationHost from './NotificationHost.svelte';

  interface Props {
    scenario: 'render-empty' | 'config-propagation' | 'rtl-locale' | 'a11y-controls';
    onSliderChange?: (val: number | [number, number]) => void;
    onRateChange?: (val: number) => void;
    onSplitterResize?: (sizes: number[]) => void;
  }

  let { scenario, onSliderChange, onRateChange, onSplitterResize }: Props = $props();

  let triggerPopupVisible = $state(false);
  let rateValue = $state(2);
  let sliderValue = $state(40);
  let rangeValue = $state({ min: 20, max: 60 });
  let tourCurrent = $state(0);
  let tourOpen = $state(true);
</script>

{#snippet customEmpty()}
  <span data-testid="custom-render-empty">Custom Config Empty</span>
{/snippet}

{#if scenario === 'render-empty'}
  <ConfigProvider renderEmpty={customEmpty}>
    <div data-testid="empty-datatable">
      <DataTable columns={[{ key: 'name', title: 'Name' }]} data={[]} />
    </div>
    <div data-testid="empty-itemlist">
      <ItemList items={[]} />
    </div>
    <div data-testid="empty-richselect">
      <RichSelect options={[]} open={true} />
    </div>
    <div data-testid="empty-tree">
      <Tree nodes={[]} />
    </div>
    <div data-testid="empty-treeselect">
      <TreeSelect options={[]} />
    </div>
    <div data-testid="empty-cascader">
      <Cascader options={[]} mode="panel" />
    </div>
    <div data-testid="empty-cascaderpanel">
      <CascaderPanel options={[]} showSearch={true} searchTerm="nomatch" />
    </div>
    <div data-testid="empty-transfer">
      <Transfer dataSource={[]} />
    </div>
    <div data-testid="empty-autocomplete">
      <AutoComplete options={[]} />
    </div>
    <div data-testid="empty-mentions">
      <MentionsInput value="@unknown" options={[]} />
    </div>
    <div data-testid="empty-emptystate">
      <EmptyState />
    </div>
  </ConfigProvider>
{:else if scenario === 'config-propagation'}
  <ConfigProvider componentSize="sm" disabled={true}>
    <div data-testid="cfg-datatable">
      <DataTable columns={[{ key: 'name', title: 'Name' }]} data={[{ name: 'Alice' }]} />
    </div>
    <div data-testid="cfg-itemlist">
      <ItemList items={[{ id: '1', title: 'One' }]} />
    </div>
    <div data-testid="cfg-tree">
      <Tree nodes={[{ id: '1', label: 'Node' }]} />
    </div>
    <div data-testid="cfg-autocomplete">
      <AutoComplete options={[{ value: 'a', label: 'A' }]} />
    </div>
    <div data-testid="cfg-cascader">
      <Cascader options={[{ value: 'a', label: 'A' }]} />
    </div>
    <div data-testid="cfg-transfer">
      <Transfer dataSource={[{ key: '1', title: 'Item 1' }]} />
    </div>
    <div data-testid="cfg-tabs">
      <Tabs.Root value="t1">
        <Tabs.List>
          <Tabs.Trigger value="t1">Tab 1</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="t1">Panel 1</Tabs.Content>
      </Tabs.Root>
    </div>
    <div data-testid="cfg-steps">
      <Steps items={[{ title: 'Step 1' }]} />
    </div>
    <div data-testid="cfg-descriptions">
      <DescriptionList items={[{ label: 'Name', value: 'Alice' }]} />
    </div>
    <div data-testid="cfg-collapse">
      <Collapse>
        <CollapseItem id="p1" title="Collapse 1">Content</CollapseItem>
      </Collapse>
    </div>
    <div data-testid="cfg-timeline">
      <Timeline>
        <TimelineItem>Event 1</TimelineItem>
      </Timeline>
    </div>
    <div data-testid="cfg-segmented">
      <SegmentedControl options={[{ label: 'One', value: '1' }]} value="1" />
    </div>
    <div data-testid="cfg-radiogroup">
      <RadioGroup options={[{ label: 'R1', value: '1' }]} value="1" />
    </div>
    <div data-testid="cfg-checkboxgroup">
      <CheckboxGroup options={[{ label: 'C1', value: '1' }]} value={['1']} />
    </div>
    <div data-testid="cfg-slider">
      <Slider value={30} />
    </div>
    <div data-testid="cfg-rangeslider">
      <RangeSlider value={{ min: 10, max: 50 }} />
    </div>
    <div data-testid="cfg-rate">
      <Rate value={3} />
    </div>
    <div data-testid="cfg-fileupload">
      <FileUpload />
    </div>
    <div data-testid="cfg-inputsearch">
      <InputSearch />
    </div>
    <div data-testid="cfg-password">
      <PasswordInput id="cfg-pw" />
    </div>
    <div data-testid="cfg-tagsinput">
      <TagsInput value={['tag1']} />
    </div>
    <div data-testid="cfg-otp">
      <OtpInput />
    </div>
    <div data-testid="cfg-menu">
      <Menu items={[{ id: 'm1', label: 'Home' }]} />
    </div>
    <div data-testid="cfg-pageheader">
      <PageHeader title="Title" backIcon={true} />
    </div>
    <div data-testid="cfg-progress">
      <ProgressNs.Progress value={50} />
    </div>
    <div data-testid="cfg-result">
      <Result title="Done" />
    </div>
    <div data-testid="cfg-spin">
      <Spin />
    </div>
    <div data-testid="cfg-skeleton">
      <SkeletonNs.Skeleton />
    </div>
    <div data-testid="cfg-override-search">
      <InputSearch size="large" disabled={false} />
    </div>
    <div data-testid="cfg-override-slider">
      <Slider value={25} disabled={false} />
    </div>
  </ConfigProvider>
{:else if scenario === 'rtl-locale'}
  <ConfigProvider direction="rtl" locale="zh-CN">
    <div data-testid="rtl-slider">
      <Slider
        bind:value={sliderValue}
        tooltipVisible={true}
        ariaLabel="Volume"
        onchange={(v) => onSliderChange?.(v)}
      />
    </div>
    <div data-testid="rtl-rangeslider">
      <RangeSlider bind:value={rangeValue} showInput tooltipVisible={true} />
    </div>
    <div data-testid="rtl-progress">
      <ProgressNs.Progress value={40} />
    </div>
    <div data-testid="rtl-steps">
      <Steps type="arrow" items={[{ title: 'One' }, { title: 'Two' }]} />
    </div>
    <div data-testid="rtl-pageheader">
      <PageHeader title="Details" backIcon={true} />
    </div>
    <div data-testid="rtl-rate">
      <Rate
        bind:value={rateValue}
        ariaLabel="Score"
        onchange={(v) => onRateChange?.(v)}
      />
    </div>
    <div data-testid="rtl-otp">
      <OtpInput length={4} />
    </div>
    <div data-testid="rtl-badge">
      <Badge count={5} offset={[4, -2]}>
        <span>Mail</span>
      </Badge>
    </div>
    <div data-testid="rtl-avatar">
      <Avatar alt="User" fallback="U" triggerType="button">
        {#snippet triggerIcon()}
          <span>+</span>
        {/snippet}
      </Avatar>
    </div>
    <div data-testid="rtl-menu">
      <Menu
        mode="horizontal"
        items={[
          { id: 'a', label: 'Alpha' },
          { id: 'b', label: 'Beta' },
        ]}
      />
    </div>
    <div data-testid="rtl-transfer">
      <Transfer
        dataSource={[
          { key: '1', title: 'First' },
          { key: '2', title: 'Second' },
        ]}
      />
    </div>
    <div data-testid="rtl-splitter">
      <Splitter layout="horizontal" onResize={(s) => onSplitterResize?.(s)}>
        <SplitterPanel defaultSize={50}>Left</SplitterPanel>
        <SplitterPanel defaultSize={50}>Right</SplitterPanel>
      </Splitter>
    </div>
    <div data-testid="rtl-timepickerpanel">
      <TimePickerPanel value="08:30:00" use12Hours />
    </div>
    <div data-testid="rtl-comment">
      <CommentThread comments={[]} onsubmit={() => {}} />
    </div>
    <div data-testid="rtl-floatbutton-backtop">
      <FloatButtonBackTop visibilityHeight={0} />
    </div>
    <NotificationHost />
    <Tour
      bind:open={tourOpen}
      bind:current={tourCurrent}
      steps={[
        { title: 'Step A', description: 'First step' },
        { title: 'Step B', description: 'Second step' },
      ]}
    />
  </ConfigProvider>
{:else if scenario === 'a11y-controls'}
  <div data-testid="a11y-collapse">
    <Collapse>
      <CollapseItem id="panel-1" title="Section One">
        {#snippet extra()}
          <button type="button" data-testid="collapse-extra-btn">Extra</button>
        {/snippet}
        <p>Panel 1 content</p>
      </CollapseItem>
    </Collapse>
  </div>
  <div data-testid="a11y-breadcrumbs">
    <Breadcrumbs
      items={[
        { label: 'Home', href: '/' },
        { label: 'Users', href: '/users', droplist: [{ label: 'Admins', href: '/admins' }] },
        { label: 'Edit' },
      ]}
    />
  </div>
  <div data-testid="a11y-timerangepicker">
    <TimeRangePicker value={{ start: '08:00:00', end: '09:00:00' }} allowClear />
  </div>
  <div data-testid="a11y-fileupload">
    <FileUpload>
      <button type="button" data-testid="upload-native-btn">Pick Files</button>
    </FileUpload>
  </div>
  <div data-testid="a11y-dropdownbutton">
    <DropdownButton
      items={[
        {
          key: 'more',
          label: 'More',
          children: [{ key: 'sub1', label: 'Sub Action' }],
        },
      ]}
    >
      Actions
    </DropdownButton>
  </div>
  <div data-testid="a11y-trigger">
    <Trigger trigger="click" bind:popupVisible={triggerPopupVisible}>
      <input data-testid="trigger-input" value="type space here" />
      {#snippet popup()}
        <div data-testid="trigger-popup-body">Popup Content</div>
      {/snippet}
    </Trigger>
  </div>
  <div data-testid="a11y-anchor">
    <Anchor>
      <AnchorLink id="intro" title="Intro" />
    </Anchor>
  </div>
  <div data-testid="a11y-calendar">
    <Calendar headerType="select" />
  </div>
  <div data-testid="a11y-datatable">
    <DataTable
      resizable
      columns={[
        { key: 'name', title: 'Name', width: 120, minWidth: 80, maxWidth: 260 },
        { key: 'role', title: 'Role' },
      ]}
      data={[{ name: 'Alice', role: 'Admin' }]}
    />
  </div>
  <div data-testid="a11y-popconfirm">
    <Popconfirm title="Confirm?">
      Delete item
    </Popconfirm>
  </div>
{/if}
