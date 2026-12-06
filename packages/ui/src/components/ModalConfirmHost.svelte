<script lang="ts">
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { getModalConfirmQueue, resolveTopModalConfirm } from './modal-confirm.svelte.js';

  const queue = $derived(getModalConfirmQueue());
  const current = $derived(queue[0]);

  function mapVariant(kind: string): 'primary' | 'danger' | 'warning' | 'info' | 'success' {
    if (kind === 'error') return 'danger';
    if (kind === 'warning') return 'warning';
    if (kind === 'success') return 'success';
    if (kind === 'info') return 'info';
    return 'primary';
  }
</script>

{#if current}
  <ConfirmDialog
    open={true}
    title={current.title}
    content={current.content}
    variant={mapVariant(current.kind)}
    showCancel={current.showCancel}
    {...(current.error !== undefined ? { error: current.error } : {})}
    {...(current.okText !== undefined ? { okText: current.okText } : {})}
    {...(current.cancelText !== undefined ? { cancelText: current.cancelText } : {})}
    confirming={current.confirming}
    onconfirm={() => { void resolveTopModalConfirm(current.id, true); }}
    oncancel={() => { void resolveTopModalConfirm(current.id, false); }}
  />
{/if}
