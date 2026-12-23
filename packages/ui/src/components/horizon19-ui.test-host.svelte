<script lang="ts">
  import FloatButton from './FloatButton.svelte';
  import FloatButtonGroup from './FloatButtonGroup.svelte';
  import InputGroup from './InputGroup.svelte';
  import Input from './ui/input/input.svelte';

  interface Props {
    compact?: boolean;
    invalid?: boolean;
    addBefore?: string;
    addAfter?: string;
    floatDefaultOpen?: boolean;
    onFloatOpenChange?: (open: boolean) => void;
    onChildFloatClick?: () => void;
  }

  let {
    compact = false,
    invalid = false,
    addBefore = 'ENV',
    addAfter = '.internal',
    floatDefaultOpen = false,
    onFloatOpenChange,
    onChildFloatClick,
  }: Props = $props();
</script>

<div data-testid="h19-input-group-wrap">
  {#if compact}
    <InputGroup compact label="Compact endpoint">
      <Input value="cluster-a" aria-label="Cluster" />
      <Input value="8443" aria-label="Port" />
    </InputGroup>
  {:else}
    <InputGroup {addBefore} {addAfter} {invalid} label="Service host">
      <Input value="gateway-01" aria-label="Host" />
    </InputGroup>
  {/if}
</div>

<FloatButtonGroup
  defaultOpen={floatDefaultOpen}
  ariaLabel="Quick actions"
  {...(onFloatOpenChange ? { onopenchange: onFloatOpenChange } : {})}
>
  <FloatButton
    ariaLabel="Create ticket"
    badge={3}
    {...(onChildFloatClick ? { onclick: onChildFloatClick } : {})}
  />
</FloatButtonGroup>
