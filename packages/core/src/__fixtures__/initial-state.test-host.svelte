<script lang="ts">
  import { provideInitialState, useInitialState } from '../initial-state.svelte.js';

  let { fetcher }: { fetcher: () => Promise<{ user: { name: string }; role: string }> } = $props();

  const ctx = provideInitialState(() => fetcher());
  const readBack = useInitialState<{ user: { name: string }; role: string }>();
</script>

<div data-testid="initial-state-host">
  <span data-loading={readBack.loading ? 'true' : 'false'}>{ctx.initialState?.user.name ?? 'empty'}</span>
  <button
    type="button"
    data-update-state
    onclick={() => readBack.setInitialState({ user: { name: 'Bob' }, role: 'editor' })}
  >
    Update
  </button>
</div>
