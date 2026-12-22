<script lang="ts">
</script>

<style>
  :global(.svadmin-copilot-approvals) { display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 0.75rem; }
  :global(.svadmin-copilot-approval-card) { padding: 0.625rem 0.75rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); font-size: 0.75rem; }
  :global(.svadmin-copilot-approval-title) { margin-bottom: 0.375rem; color: var(--foreground); font-weight: 500; }
  :global(.svadmin-copilot-diff-list) { margin: 0 0 0.5rem; padding: 0.375rem 0.5rem; border-radius: 0.25rem; background: var(--muted); display: grid; gap: 0.1875rem; font-family: ui-monospace, monospace; font-size: 0.6875rem; }
  :global(.svadmin-copilot-diff-row) { display: flex; justify-content: space-between; gap: 0.5rem; }
  :global(.svadmin-copilot-diff-row dt) { color: var(--muted-foreground); }
  :global(.svadmin-copilot-diff-row dd) { margin: 0; color: var(--foreground); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  :global(.svadmin-copilot-approval-actions) { display: flex; gap: 0.5rem; }
  :global(.svadmin-copilot-chip) { padding: 0.25rem 0.5rem; border: 1px solid var(--border); border-radius: 999px; background: var(--card); color: var(--muted-foreground); font-size: 0.6875rem; cursor: pointer; text-align: start; }
  :global(.svadmin-copilot-chip:hover) { border-color: var(--primary); color: var(--primary); }
  :global(.svadmin-copilot-slot-pill) { padding: 0.125rem 0.375rem; border: 1px dashed var(--border); border-radius: 0.25rem; background: transparent; color: var(--muted-foreground); font-family: ui-monospace, monospace; font-size: 0.625rem; cursor: pointer; }
  :global(.svadmin-copilot-slot-pill:hover) { border-color: var(--primary); color: var(--primary); }
  :global(.svadmin-copilot-inline-fill) { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.125rem 0.375rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--muted); font-size: 0.6875rem; color: var(--foreground); }
  :global(.svadmin-copilot-inline-fill input) { width: 5.5rem; border: 0; background: transparent; color: var(--primary); font-family: ui-monospace, monospace; font-size: 0.6875rem; outline: none; }
  :global(.svadmin-copilot-att-chip) { display: inline-flex; align-items: center; gap: 0.3125rem; padding: 0.125rem 0.5rem; border: 1px solid var(--border); border-radius: 999px; background: var(--muted); font-size: 0.6875rem; color: var(--foreground); }
  :global(.svadmin-copilot-att-mini-thumb) { width: 1.125rem; height: 1.125rem; object-fit: cover; border-radius: 0.1875rem; }
  :global(.svadmin-copilot-composer) { display: flex; flex-direction: column; gap: 0.375rem; background: var(--card); }
  :global(.svadmin-copilot-input-row) { display: flex; align-items: center; gap: 0.375rem; }
  :global(.svadmin-copilot-input) { flex: 1; min-width: 0; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background, transparent); color: var(--foreground); font-size: 0.8125rem; outline: none; }
  :global(.svadmin-copilot-input:focus) { border-color: var(--primary); }
  :global(.svadmin-copilot-budget) { display: inline-flex; align-items: center; height: 1.5rem; padding: 0 0.375rem; border: 1px solid var(--border); border-radius: 999px; font-family: ui-monospace, monospace; font-size: 0.6875rem; color: var(--muted-foreground); }
  :global(.svadmin-copilot-budget[data-budget-status='warning']) { border-color: var(--warning); color: var(--warning); }
  :global(.svadmin-copilot-budget[data-budget-status='critical']) { border-color: var(--destructive); color: var(--destructive); }
  :global(.svadmin-copilot-btn) { display: inline-flex; align-items: center; justify-content: center; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); color: var(--foreground); font-size: 0.75rem; font-weight: 500; cursor: pointer; }
  :global(.svadmin-copilot-btn--primary) { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground, #ffffff); }
  :global(.svadmin-copilot-btn:disabled) { opacity: 0.5; cursor: not-allowed; }
</style>
