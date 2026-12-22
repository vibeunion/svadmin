<script lang="ts">
  import ArtifactWorkspace, { type WorkspaceArtifactVersion } from './ArtifactWorkspace.svelte';

  type Props = {
    open: boolean;
    artifacts: readonly WorkspaceArtifactVersion[];
    onClose?: (() => void) | undefined;
  };

  let { open, artifacts, onClose }: Props = $props();
</script>

{#if open}
  <div class="svadmin-copilot-artifact-dock" data-testid="copilot-artifact-dock">
    <ArtifactWorkspace {artifacts} onClose={() => onClose?.()} />
  </div>
{/if}

<style>
  .svadmin-copilot-artifact-dock { display: flex; min-height: 0; max-height: 50%; overflow: auto; padding: 0.5rem; border-top: 1px solid var(--border); background: var(--background, transparent); }
  .svadmin-copilot-artifact-dock :global(.svadmin-artifact-workspace) { grid-template-columns: minmax(0, 1fr); }
  .svadmin-copilot-artifact-dock :global(.svadmin-artifact-workspace__chat) { display: none; }
</style>
