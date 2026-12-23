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
  <div class="svadmin-copilot-artifact-dock flex max-h-[50%] min-h-0 overflow-auto border-t border-border bg-background p-2 [&_.svadmin-artifact-workspace]:grid-cols-[minmax(0,1fr)] [&_.svadmin-artifact-workspace__chat]:hidden" data-testid="copilot-artifact-dock">
    <ArtifactWorkspace {artifacts} onClose={() => onClose?.()} />
  </div>
{/if}
