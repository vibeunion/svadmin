<script lang="ts">
  import InputSearch from '../src/components/InputSearch.svelte';
  import ButtonGroup from '../src/components/ButtonGroup.svelte';
  import Button from '../src/components/ui/button/button.svelte';
  import CheckableTag from '../src/components/CheckableTag.svelte';
  import StatisticTimer from '../src/components/StatisticTimer.svelte';

  let { kind = 'search-group' }: { kind?: 'search-group' | 'tag-timer' } = $props();
  let query = $state('orders');
  let selected = $state(false);
</script>

{#if kind === 'search-group'}
  <div class="space-y-4">
    <InputSearch bind:value={query} enterButton="Search" allowClear placeholder="Search resources" />
    <ButtonGroup>
      <Button variant="outline">Day</Button>
      <Button variant="outline">Week</Button>
    </ButtonGroup>
  </div>
{:else}
  <div class="space-y-4">
    <CheckableTag bind:checked={selected}>Active Filter</CheckableTag>
    <StatisticTimer type="countdown" value={Date.now() + 3_600_000} title="Session expires in" />
  </div>
{/if}
