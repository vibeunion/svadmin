<script lang="ts">
  type Props = {
    resource?: string | undefined;
    view?: string | undefined;
    selectedRecordId?: string | number | undefined;
    barClass?: string | undefined;
    barStyle?: string | undefined;
  };

  let { resource, view, selectedRecordId, barClass = '', barStyle = '' }: Props = $props();
</script>

<dl class={barClass} style={barStyle} data-slot="copilot-panel-context-bar">
  <dt class="text-muted-foreground">Resource</dt><dd class="truncate font-mono text-foreground">{resource ?? 'Dashboard'}</dd>
  <dt class="text-muted-foreground">View</dt><dd class="truncate font-mono capitalize text-foreground">{view ?? 'List'}</dd>
  {#if selectedRecordId !== undefined}
    <dt class="text-muted-foreground">Record ID</dt><dd class="truncate font-mono text-foreground">{selectedRecordId}</dd>
  {/if}
</dl>
