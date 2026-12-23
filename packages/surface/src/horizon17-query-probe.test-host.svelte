<script lang="ts">
  import type { SurfaceWidgetRendererProps } from './render-catalog.js';
  import { useSurfaceQueryState } from './openui-query-context.js';

  let { props }: SurfaceWidgetRendererProps = $props();
  const queryState = useSurfaceQueryState();
</script>

<div
  data-testid="surface-query-context-probe"
  data-loading={queryState.isLoading ? 'true' : 'false'}
  data-retrying={queryState.isRetrying ? 'true' : 'false'}
  data-error-count={String(queryState.errors.length)}
>
  {String(props['label'] ?? 'probe')}:{Object.keys(queryState.snapshots).join(',')}
</div>
