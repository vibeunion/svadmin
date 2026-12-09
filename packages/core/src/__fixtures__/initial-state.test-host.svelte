<script lang="ts">
  import { untrack } from 'svelte';
  import { provideInitialState, useInitialState } from '../initial-state.svelte.js';

  type StateShape = { user: { name: string }; role: string };

  let {
    fetcher,
    initialValue,
    onController,
  }: {
    fetcher: () => Promise<StateShape>;
    initialValue?: StateShape;
    onController?: (ctrl: ReturnType<typeof useInitialState<StateShape>>) => void;
  } = $props();

  const ctx = provideInitialState(() => fetcher(), untrack(() => initialValue));
  const readBack = useInitialState<StateShape>();
  untrack(() => onController?.(readBack));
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
