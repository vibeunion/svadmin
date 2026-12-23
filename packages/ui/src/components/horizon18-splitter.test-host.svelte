<script lang="ts">
  import Splitter from './Splitter.svelte';
  import SplitterPanel from './SplitterPanel.svelte';
  import type { SplitterCollapsibleConfig } from './splitter-context.js';

  interface Props {
    leftDefaultSize?: number;
    rightDefaultSize?: number;
    leftMin?: number;
    leftCollapsible?: SplitterCollapsibleConfig;
    rightCollapsible?: SplitterCollapsibleConfig;
    snapCollapse?: boolean;
    snapThreshold?: number;
    onResize?: (sizes: number[]) => void;
    onResizeEnd?: (sizes: number[]) => void;
    onCollapse?: (collapsed: boolean[], sizes: number[]) => void;
  }

  let {
    leftDefaultSize = 30,
    rightDefaultSize = 70,
    leftMin = 15,
    leftCollapsible = false,
    rightCollapsible = false,
    snapCollapse = true,
    snapThreshold = 4,
    onResize,
    onResizeEnd,
    onCollapse,
  }: Props = $props();

  let splitterRef: ReturnType<typeof Splitter> | undefined = $state();

  export function triggerReset(): number[] {
    return splitterRef ? splitterRef.resetSizes() : [];
  }
</script>

<div style="width: 400px; height: 200px;">
  <Splitter
    bind:this={splitterRef}
    {snapCollapse}
    {snapThreshold}
    {...(onResize ? { onResize } : {})}
    {...(onResizeEnd ? { onResizeEnd } : {})}
    {...(onCollapse ? { onCollapse } : {})}
  >
    <SplitterPanel defaultSize={leftDefaultSize} min={leftMin} collapsible={leftCollapsible}>
      <div>Left Pane</div>
    </SplitterPanel>
    <SplitterPanel defaultSize={rightDefaultSize} min={15} collapsible={rightCollapsible}>
      <div>Right Pane</div>
    </SplitterPanel>
  </Splitter>
</div>
