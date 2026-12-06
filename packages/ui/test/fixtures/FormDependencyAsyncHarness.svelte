<script lang="ts">
  import FormDependency from '../../src/components/FormDependency.svelte';

  interface Props {
    name?: string | string[];
    values?: Record<string, unknown>;
    loadOptions?: (watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>;
    debounce?: number;
    onDependencyChange?: (watched: Record<string, unknown>, previous: Record<string, unknown>) => void;
  }

  let {
    name = 'country',
    values = {},
    loadOptions,
    debounce = 0,
    onDependencyChange,
  }: Props = $props();
</script>

<FormDependency {name} {values} {loadOptions} {debounce} {onDependencyChange}>
  {#snippet children(watched, state)}
    <div data-testid="watched">{JSON.stringify(watched)}</div>
    <div data-testid="loading">{String(state.loading)}</div>
    <div data-testid="error">{state.error ? state.error.message : ''}</div>
    <div data-testid="options">{JSON.stringify(state.options)}</div>
    <button type="button" data-testid="reload" onclick={() => state.reload()}>Reload</button>
  {/snippet}
</FormDependency>
