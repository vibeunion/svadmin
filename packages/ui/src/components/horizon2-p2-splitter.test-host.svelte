<script lang="ts">
  import Splitter from './Splitter.svelte';
  import SplitterPanel from './SplitterPanel.svelte';
  import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';

  interface Props {
    storageKey?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Splitter'>>;
  }

  let { storageKey = '', classNames = {} }: Props = $props();
</script>

<Splitter {storageKey} {classNames}>
  <SplitterPanel collapsible={true}>Left Workspace</SplitterPanel>
  <SplitterPanel>Right Workspace</SplitterPanel>
</Splitter>
