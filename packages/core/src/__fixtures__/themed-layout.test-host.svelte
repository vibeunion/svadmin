<script lang="ts">
  import { untrack } from 'svelte';
  import { provideThemedLayoutContext, useThemedLayoutContext } from '../hooks.svelte';

  interface Props {
    instance: string;
    initialCollapsed?: boolean;
  }

  let { instance, initialCollapsed = false }: Props = $props();

  untrack(() => {
    provideThemedLayoutContext({ initialCollapsed });
  });
  const layout = useThemedLayoutContext();
</script>

<div data-testid={`${instance}-state`}>{String(layout.sidebarCollapsed)}</div>
<button
  type="button"
  data-testid={`${instance}-toggle`}
  onclick={() => layout.toggleSidebar()}
>
  Toggle
</button>
