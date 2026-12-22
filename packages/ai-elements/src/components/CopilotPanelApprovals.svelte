<script lang="ts">
  import type { PendingGenerativeApproval } from '../chat-session.svelte.js';
  import { extractApprovalDiffEntries } from '../copilot-panel-helpers.js';

  type Props = {
    pendingApprovals: readonly PendingGenerativeApproval[];
    onResolveApproval?: ((approvalId: string, approved: boolean) => void) | undefined;
  };

  let { pendingApprovals, onResolveApproval }: Props = $props();
</script>

{#if pendingApprovals.length > 0}
  <div class="svadmin-copilot-approvals" role="region" aria-label="Pending mutation approvals">
    {#each pendingApprovals as item (item.id)}
      {@const diffRows = extractApprovalDiffEntries(item.operation)}
      <div class="svadmin-copilot-approval-card" data-testid="copilot-approval-{item.id}">
        <div class="svadmin-copilot-approval-title">Confirm <code>{item.operation.kind}</code> on <code>{item.operation.resource}</code></div>
        {#if diffRows.length > 0}
          <dl class="svadmin-copilot-diff-list" data-testid="copilot-approval-diff-{item.id}">
            {#each diffRows as row (row.key)}<div class="svadmin-copilot-diff-row"><dt>{row.key}</dt><dd>{row.nextVal}</dd></div>{/each}
          </dl>
        {/if}
        <div class="svadmin-copilot-approval-actions">
          <button type="button" class="svadmin-copilot-btn svadmin-copilot-btn--primary" onclick={() => onResolveApproval?.(item.id, true)}>Approve</button>
          <button type="button" class="svadmin-copilot-btn" onclick={() => onResolveApproval?.(item.id, false)}>Reject</button>
        </div>
      </div>
    {/each}
  </div>
{/if}
