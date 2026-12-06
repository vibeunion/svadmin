<script lang="ts">
  import WorkspaceLayout from '../../../packages/ui/src/components/content/WorkspaceLayout.svelte';
  import DataPanel from '../../../packages/ui/src/components/content/DataPanel.svelte';
  import StatusBadge from '../../../packages/ui/src/components/content/StatusBadge.svelte';
</script>

<WorkspaceLayout label="Workspace cascade check" secondaryWidth="22rem">
  {#snippet summary()}
    <DataPanel title="Host Tailwind v4 @layer utilities simulation" padding="compact">
      <p class="text-sm text-muted-foreground">
        Primary and secondary columns must sit side-by-side at 1440px and 1920px even when the host emits
        <code>@layer utilities &#123; .grid-cols-1 &#125;</code> before <code>@layer utilities.svadmin-ui</code>.
      </p>
    </DataPanel>
  {/snippet}

  {#snippet primary()}
    <DataPanel title="Primary Column (1fr)" testId="cascade-primary">
      <p class="text-sm text-muted-foreground">Main workspace content stays in the left column on desktop.</p>
    </DataPanel>
  {/snippet}

  {#snippet secondary()}
    <DataPanel title="Secondary Aside (22rem)" testId="cascade-secondary" padding="compact">
      <div class="flex items-center justify-between">
        <span class="text-sm">Side rail status</span>
        <StatusBadge status="success" label="Healthy" />
      </div>
    </DataPanel>
  {/snippet}
</WorkspaceLayout>

<style>
  @layer utilities {
    :global(.grid-cols-1) {
      grid-template-columns: repeat(1, minmax(0, 1fr));
    }
  }
</style>
