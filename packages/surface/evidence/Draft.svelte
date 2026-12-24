<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '@svadmin/surface/svelte';
  let { props }: SurfaceWidgetRendererProps = $props();
  let note = $state('');
</script>
<label class="grid gap-2 font-medium">
  {String(props['label'])}
  <input
    bind:value={note}
    aria-label={String(props['label'])}
    placeholder="This local draft must survive a title edit"
    class="box-border w-full min-w-0 rounded-md border border-border bg-background p-3 text-foreground"
  />
</label>
