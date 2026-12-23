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
  <div class="svadmin-copilot-approvals mb-3 flex flex-col gap-2" role="region" aria-label="Pending mutation approvals">
    {#each pendingApprovals as item (item.id)}
      {@const diffRows = extractApprovalDiffEntries(item.operation)}
      <div class="svadmin-copilot-approval-card rounded-[4px] border border-border bg-card px-3 py-2.5 text-xs" data-testid="copilot-approval-{item.id}">
        <div class="svadmin-copilot-approval-title mb-1.5 font-medium text-foreground">Confirm <code>{item.operation.kind}</code> on <code>{item.operation.resource}</code></div>
        {#if diffRows.length > 0}
          <dl class="svadmin-copilot-diff-list m-0 mb-2 grid gap-1 rounded-[2px] bg-muted px-2 py-1.5 font-mono text-[11px]" data-testid="copilot-approval-diff-{item.id}">
            {#each diffRows as row (row.key)}<div class="svadmin-copilot-diff-row flex justify-between gap-2"><dt class="text-muted-foreground">{row.key}</dt><dd class="m-0 truncate text-foreground">{row.nextVal}</dd></div>{/each}
          </dl>
        {/if}
        <div class="svadmin-copilot-approval-actions flex gap-2">
          <button type="button" class="svadmin-copilot-btn svadmin-copilot-btn--primary inline-flex h-8 cursor-pointer items-center justify-center rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50" onclick={() => onResolveApproval?.(item.id, true)}>Approve</button>
          <button type="button" class="svadmin-copilot-btn inline-flex h-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50" onclick={() => onResolveApproval?.(item.id, false)}>Reject</button>
        </div>
      </div>
    {/each}
  </div>
{/if}
