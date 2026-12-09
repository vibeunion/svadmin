<script lang="ts">
  import Menu from './Menu.svelte';
  import MenuItem from './MenuItem.svelte';
  import SubMenu from './SubMenu.svelte';
  import MenuItemGroup from './MenuItemGroup.svelte';
  import Collapse from './Collapse.svelte';
  import CollapseItem from './CollapseItem.svelte';
  import Timeline from './Timeline.svelte';
  import TimelineItem from './TimelineItem.svelte';
  import Anchor from './Anchor.svelte';
  import AnchorLink from './AnchorLink.svelte';
  import InputGroup from './InputGroup.svelte';
  import { Input } from './ui/input/index.js';
  import { Button } from './ui/button/index.js';

  interface Props {
    menuSelected?: string | undefined;
    menuOpenKeys?: string[] | undefined;
    collapseOpenIds?: (string | number)[] | undefined;
    onMenuSelect?: ((id: string) => void) | undefined;
    onAnchorSelect?: ((id: string) => void) | undefined;
  }

  let {
    menuSelected = $bindable('home'),
    menuOpenKeys = $bindable<string[]>([]),
    collapseOpenIds = $bindable<(string | number)[]>(['c1']),
    onMenuSelect,
    onAnchorSelect,
  }: Props = $props();
</script>

<div data-testid="declarative-host">
  <Menu
    bind:selected={menuSelected}
    bind:openKeys={menuOpenKeys}
    accordion
    onselect={(entry) => onMenuSelect?.(entry.id)}
  >
    <MenuItemGroup title="Navigation">
      <MenuItem id="home" label="Home" />
      <MenuItem id="docs" label="Docs" href="#docs" badge="New" />
    </MenuItemGroup>
    <SubMenu id="settings" title="Settings">
      <MenuItem id="profile" label="Profile" />
      <MenuItem id="billing" label="Billing" disabled />
    </SubMenu>
  </Menu>

  <Collapse bind:openIds={collapseOpenIds} accordion>
    <CollapseItem id="c1" header="Panel One">
      <p>Panel One Body</p>
    </CollapseItem>
    <CollapseItem id="c2" header="Panel Two" description="Second panel">
      <p>Panel Two Body</p>
    </CollapseItem>
  </Collapse>

  <CollapseItem id="standalone-c" header="Standalone Disclosure" defaultOpen>
    <p>Standalone Body</p>
  </CollapseItem>

  <Timeline mode="alternate" labelPosition="same">
    <TimelineItem time="09:00" title="Created" tone="info" active />
    <TimelineItem time="10:00" title="Deployed" tone="success">
      <span>Custom child slot</span>
    </TimelineItem>
  </Timeline>

  <ul data-testid="standalone-timeline-list">
    <TimelineItem title="Standalone Milestone" tone="warning" />
  </ul>

  <Anchor onselect={(id) => onAnchorSelect?.(id)}>
    <AnchorLink href="#overview" title="Overview">
      <AnchorLink href="#details" title="Details" />
    </AnchorLink>
    <AnchorLink href="#api" title="API" />
  </Anchor>

  <InputGroup compact size="small" addBefore="https://" label="Compact URL">
    <Input value="example" />
    <Button type="button">Go</Button>
  </InputGroup>
</div>
